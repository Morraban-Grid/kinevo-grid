import createClient from 'openapi-fetch';

import { createTokenStore } from '@/auth/storage';

import type { components, paths } from './schema';
import { createSessionManager } from './session';

export type User = components['schemas']['User'];
export type AuthResponse = components['schemas']['AuthResponse'];
export type Workout = components['schemas']['Workout'];
export type Session = components['schemas']['Session'];
export type WeeklyStats = components['schemas']['WeeklyStats'];
export type NutritionPlan = components['schemas']['NutritionPlan'];

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

export const tokenStore = createTokenStore();

const signedOutListeners = new Set<() => void>();
/** Subscribes to "refresh token rejected" events. Returns an unsubscribe function. */
export function onSignedOut(listener: () => void): () => void {
  signedOutListeners.add(listener);
  return () => signedOutListeners.delete(listener);
}

const session = createSessionManager({
  baseUrl: API_URL,
  store: tokenStore,
  fetchImpl: (request) => fetch(request),
  onSignedOut: () => signedOutListeners.forEach((listener) => listener()),
});

export const api = createClient<paths>({ baseUrl: API_URL, fetch: session.fetch });

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ApiResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** Awaits an API call and returns its data, or throws an `ApiError` with a readable message. */
export async function unwrap<T>(call: Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>;
  try {
    result = await call;
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.');
  }
  if (result.error !== undefined || result.data === undefined) {
    const body = result.error as components['schemas']['ErrorBody'] | undefined;
    throw new ApiError(body?.error?.message ?? 'Something went wrong.', result.response.status);
  }
  return result.data;
}
