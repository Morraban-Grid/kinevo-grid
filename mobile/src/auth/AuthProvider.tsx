import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, onSignedOut, tokenStore, unwrap, type AuthResponse, type User } from '@/api/client';

type Status = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: Status;
  user: User | null;
  logIn(email: string, password: string): Promise<void>;
  register(email: string, password: string): Promise<void>;
  logOut(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<User | null>(null);

  const clearLocalSession = useCallback(() => {
    setUser(null);
    setStatus('signedOut');
    queryClient.clear();
  }, [queryClient]);

  // Restore the session at startup (the client refreshes an expired access token by itself).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const tokens = await tokenStore.get();
      if (!tokens) {
        if (!cancelled) setStatus('signedOut');
        return;
      }
      try {
        const me = await unwrap(api.GET('/me'));
        if (cancelled) return;
        setUser(me);
        setStatus('signedIn');
      } catch {
        if (cancelled) return;
        // Offline errors keep the tokens; an explicit auth failure was already cleaned up by the client.
        setStatus('signedOut');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // The refresh token was rejected somewhere in the app: go back to the login screen.
  useEffect(() => onSignedOut(clearLocalSession), [clearLocalSession]);

  const startSession = useCallback(async (auth: AuthResponse) => {
    await tokenStore.set({ accessToken: auth.access_token, refreshToken: auth.refresh_token });
    setUser(auth.user);
    setStatus('signedIn');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      async logIn(email, password) {
        await startSession(await unwrap(api.POST('/auth/login', { body: { email, password } })));
      },
      async register(email, password) {
        await startSession(await unwrap(api.POST('/auth/register', { body: { email, password } })));
      },
      async logOut() {
        const tokens = await tokenStore.get();
        if (tokens) {
          // Best effort: the local session is cleared even if the server is unreachable.
          await api
            .POST('/auth/logout', { body: { refresh_token: tokens.refreshToken } })
            .catch(() => undefined);
        }
        await tokenStore.clear();
        clearLocalSession();
      },
    }),
    [status, user, startSession, clearLocalSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
