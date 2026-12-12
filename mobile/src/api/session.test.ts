/** @jest-environment node */
import { createSessionManager, type TokenStore, type Tokens } from './session';

const BASE = 'http://api.test';

function memoryStore(initial: Tokens | null): TokenStore & { current: Tokens | null } {
  const store = {
    current: initial,
    get: async () => store.current,
    set: async (t: Tokens) => {
      store.current = t;
    },
    clear: async () => {
      store.current = null;
    },
  };
  return store;
}

/** Fake API: /data accepts only the token "fresh"; /auth/refresh issues it. */
function fakeApi(opts: { refreshOk?: boolean } = {}) {
  const calls: string[] = [];
  const refreshOk = opts.refreshOk ?? true;
  const fetchImpl = async (request: Request): Promise<Response> => {
    const path = new URL(request.url).pathname;
    calls.push(path);
    if (path === '/auth/refresh') {
      return refreshOk
        ? Response.json({ access_token: 'fresh', refresh_token: 'refresh-2' })
        : Response.json({ error: { code: 'unauthorized' } }, { status: 401 });
    }
    if (path === '/auth/login') return Response.json({}, { status: 401 });
    const ok = request.headers.get('authorization') === 'Bearer fresh';
    return ok ? Response.json({ hello: 'world' }) : Response.json({}, { status: 401 });
  };
  return { calls, fetchImpl };
}

const expired: Tokens = { accessToken: 'expired', refreshToken: 'refresh-1' };

describe('session manager', () => {
  it('sends the stored access token', async () => {
    const store = memoryStore({ accessToken: 'fresh', refreshToken: 'r' });
    const api = fakeApi();
    const session = createSessionManager({ baseUrl: BASE, store, fetchImpl: api.fetchImpl });

    const res = await session.fetch(new Request(`${BASE}/data`));
    expect(res.status).toBe(200);
    expect(api.calls).toEqual(['/data']);
  });

  // AC3
  it('refreshes once on 401 and retries the request', async () => {
    const store = memoryStore(expired);
    const api = fakeApi();
    const session = createSessionManager({ baseUrl: BASE, store, fetchImpl: api.fetchImpl });

    const res = await session.fetch(new Request(`${BASE}/data`));
    expect(res.status).toBe(200);
    expect(api.calls).toEqual(['/data', '/auth/refresh', '/data']);
    expect(store.current).toEqual({ accessToken: 'fresh', refreshToken: 'refresh-2' });
  });

  it('retries a POST with its body intact', async () => {
    const store = memoryStore(expired);
    let retriedBody = '';
    const api = fakeApi();
    const session = createSessionManager({
      baseUrl: BASE,
      store,
      fetchImpl: async (request) => {
        if (new URL(request.url).pathname === '/data' && request.headers.get('authorization') === 'Bearer fresh') {
          retriedBody = await request.clone().text();
        }
        return api.fetchImpl(request);
      },
    });

    await session.fetch(
      new Request(`${BASE}/data`, { method: 'POST', body: '{"a":1}', headers: { 'content-type': 'application/json' } }),
    );
    expect(retriedBody).toBe('{"a":1}');
  });

  it('shares a single refresh between concurrent requests', async () => {
    const store = memoryStore(expired);
    const api = fakeApi();
    const session = createSessionManager({ baseUrl: BASE, store, fetchImpl: api.fetchImpl });

    const results = await Promise.all([
      session.fetch(new Request(`${BASE}/data`)),
      session.fetch(new Request(`${BASE}/data`)),
      session.fetch(new Request(`${BASE}/data`)),
    ]);
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(api.calls.filter((p) => p === '/auth/refresh')).toHaveLength(1);
  });

  it('signs the user out when the refresh is rejected', async () => {
    const store = memoryStore(expired);
    const api = fakeApi({ refreshOk: false });
    const onSignedOut = jest.fn();
    const session = createSessionManager({ baseUrl: BASE, store, fetchImpl: api.fetchImpl, onSignedOut });

    const res = await session.fetch(new Request(`${BASE}/data`));
    expect(res.status).toBe(401);
    expect(store.current).toBeNull();
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });

  it('does not try to refresh when logging in with bad credentials', async () => {
    const store = memoryStore(expired);
    const api = fakeApi();
    const session = createSessionManager({ baseUrl: BASE, store, fetchImpl: api.fetchImpl });

    const res = await session.fetch(new Request(`${BASE}/auth/login`, { method: 'POST', body: '{}' }));
    expect(res.status).toBe(401);
    expect(api.calls).toEqual(['/auth/login']);
  });
});
