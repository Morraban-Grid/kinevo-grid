import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { TokenStore, Tokens } from '@/api/session';

const KEY = 'kinevo.tokens';

/**
 * Persists tokens in the iOS Keychain / Android Keystore (SecureStore).
 * SecureStore is not available on web, where `localStorage` is used instead.
 */
export function createTokenStore(): TokenStore {
  if (Platform.OS === 'web') {
    return {
      async get() {
        const raw = globalThis.localStorage?.getItem(KEY);
        return raw ? (JSON.parse(raw) as Tokens) : null;
      },
      async set(tokens) {
        globalThis.localStorage?.setItem(KEY, JSON.stringify(tokens));
      },
      async clear() {
        globalThis.localStorage?.removeItem(KEY);
      },
    };
  }
  return {
    async get() {
      const raw = await SecureStore.getItemAsync(KEY);
      return raw ? (JSON.parse(raw) as Tokens) : null;
    },
    async set(tokens) {
      await SecureStore.setItemAsync(KEY, JSON.stringify(tokens));
    },
    async clear() {
      await SecureStore.deleteItemAsync(KEY);
    },
  };
}
