/**
 * Session management for the API client: attaches the access token, and when a
 * request is rejected with 401 refreshes the session once (single-flight) and retries.
 *
 * This module has no React or platform dependencies so it can be unit-tested.
 */

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface TokenStore {
  get(): Promise<Tokens | null>;
  set(tokens: Tokens): Promise<void>;
  clear(): Promise<void>;
}

export interface SessionDeps {
  baseUrl: string;
  store: TokenStore;
  fetchImpl: (request: Request) => Promise<Response>;
  /** Called when the refresh token is rejected and the user must log in again. */
  onSignedOut?: () => void;
}

function withBearer(request: Request, token: string | undefined): Request {
  if (!token) return request;
  const headers = new Headers(request.headers);
  headers.set('authorization', `Bearer ${token}`);
  return new Request(request, { headers });
}

function isAuthEndpoint(url: string): boolean {
  return new URL(url).pathname.startsWith('/auth/');
}

export function createSessionManager({ baseUrl, store, fetchImpl, onSignedOut }: SessionDeps) {
  let inFlight: Promise<Tokens | null> | null = null;

  async function requestRefresh(): Promise<Tokens | null> {
    const current = await store.get();
    if (!current) return null;

    const response = await fetchImpl(
      new Request(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refresh_token: current.refreshToken }),
      }),
    );
    if (!response.ok) {
      await store.clear();
      onSignedOut?.();
      return null;
    }
    const body = (await response.json()) as { access_token: string; refresh_token: string };
    const tokens = { accessToken: body.access_token, refreshToken: body.refresh_token };
    await store.set(tokens);
    return tokens;
  }

  /** Concurrent callers share one refresh call (refresh tokens are single-use). */
  function refresh(): Promise<Tokens | null> {
    if (!inFlight) {
      inFlight = requestRefresh().finally(() => {
        inFlight = null;
      });
    }
    return inFlight;
  }

  /** Drop-in `fetch` for the API client. */
  async function authenticatedFetch(request: Request): Promise<Response> {
    const retryCopy = request.clone();
    const used = await store.get();
    const first = await fetchImpl(withBearer(request, used?.accessToken));

    if (first.status !== 401 || !used || isAuthEndpoint(request.url)) return first;

    // Another request may already have refreshed the session while this one was in flight.
    const latest = await store.get();
    const fresh =
      latest && latest.accessToken !== used.accessToken ? latest : await refresh();
    if (!fresh) return first;
    return fetchImpl(withBearer(retryCopy, fresh.accessToken));
  }

  return { fetch: authenticatedFetch, refresh };
}
