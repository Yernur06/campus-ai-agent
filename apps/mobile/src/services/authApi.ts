import type { AuthUser, AuthenticationResponse } from '../types/api';
import { request, refreshSession } from './http';
import { clearTokens, getRefreshToken, storeTokens } from './tokenStorage';

const AUTH_PREFIX = '/api/v1/auth';

export async function login(
  email: string,
  password: string
): Promise<AuthenticationResponse> {
  const session = await request<AuthenticationResponse>(
    `${AUTH_PREFIX}/login`,
    {
      method: 'POST',
      body: { email, password },
      authenticated: false,
      retryOnUnauthorized: false
    }
  );
  await storeTokens(session);
  return session;
}

export async function refresh(): Promise<AuthenticationResponse> {
  return refreshSession();
}

export async function logout(): Promise<void> {
  try {
    const refreshToken = await getRefreshToken();
    if (refreshToken) {
      await request<AuthUser>(`${AUTH_PREFIX}/me`);
      const currentRefreshToken = await getRefreshToken();
      if (!currentRefreshToken) {
        return;
      }

      await request<{ success: true }>(`${AUTH_PREFIX}/logout`, {
        method: 'POST',
        body: { refreshToken: currentRefreshToken },
        retryOnUnauthorized: false
      });
    }
  } finally {
    await clearTokens();
  }
}

export async function me(
  options: { retryOnUnauthorized?: boolean } = {}
): Promise<AuthUser> {
  return request<AuthUser>(`${AUTH_PREFIX}/me`, options);
}
