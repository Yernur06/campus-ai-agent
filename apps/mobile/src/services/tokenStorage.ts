import * as SecureStore from 'expo-secure-store';
import type { AuthenticationResponse } from '../types/api';

const ACCESS_TOKEN_KEY = 'campus.accessToken';
const REFRESH_TOKEN_KEY = 'campus.refreshToken';

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function hasStoredTokens(): Promise<boolean> {
  const [accessToken, refreshToken] = await Promise.all([
    getAccessToken(),
    getRefreshToken()
  ]);
  return Boolean(accessToken || refreshToken);
}

export async function storeTokens(response: AuthenticationResponse): Promise<void> {
  try {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, response.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, response.refreshToken)
    ]);
  } catch (error) {
    await clearTokens();
    throw error;
  }
}

export async function clearTokens(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY)
  ]);
}
