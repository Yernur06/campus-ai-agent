import { CAMPUS_API_URL } from '../constants/config';
import { ApiError, type AuthenticationResponse } from '../types/api';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  storeTokens
} from './tokenStorage';

const REQUEST_TIMEOUT_MS = 10_000;
const AUTH_PREFIX = '/api/v1/auth';

export type ApiRequestOptions = Omit<RequestInit, 'body' | 'signal'> & {
  body?: unknown;
  authenticated?: boolean;
  retryOnUnauthorized?: boolean;
  timeoutMs?: number;
};

type HttpResponse = {
  status: number;
  statusText: string;
  data: unknown;
};

let sessionExpiredHandler: (() => void) | null = null;
let refreshInProgress: Promise<AuthenticationResponse> | null = null;

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  sessionExpiredHandler = handler;
}

function getApiUrl(path: string): string {
  const baseUrl = CAMPUS_API_URL?.trim();
  if (!baseUrl) {
    throw new ApiError(0, 'Campus API URL is not configured.');
  }

  return `${baseUrl.replace(/\/+$/, '')}${path}`;
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const message = data.message;
    if (typeof message === 'string') {
      return message;
    }
    if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
      return message.join('\n');
    }
  }

  return fallback || 'The request failed.';
}

async function sendRequest(
  path: string,
  options: ApiRequestOptions,
  accessToken: string | null
): Promise<HttpResponse> {
  const {
    body,
    authenticated: _authenticated,
    retryOnUnauthorized: _retryOnUnauthorized,
    timeoutMs = REQUEST_TIMEOUT_MS,
    headers: requestHeaders,
    ...requestOptions
  } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const headers = new Headers(requestHeaders);

  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  try {
    const response = await fetch(getApiUrl(path), {
      ...requestOptions,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal
    });
    const responseText = await response.text();
    let data: unknown;

    if (responseText) {
      try {
        data = JSON.parse(responseText) as unknown;
      } catch {
        data = responseText;
      }
    }

    return {
      status: response.status,
      statusText: response.statusText,
      data
    };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (controller.signal.aborted) {
      throw new ApiError(0, 'The request timed out.');
    }
    throw new ApiError(0, 'The server could not be reached.');
  } finally {
    clearTimeout(timeout);
  }
}

function parseResponse<T>(response: HttpResponse): T {
  if (response.status < 200 || response.status >= 300) {
    throw new ApiError(response.status, getErrorMessage(response.data, response.statusText));
  }
  if (typeof response.data === 'string') {
    throw new ApiError(response.status, 'The server returned an invalid response.');
  }

  return response.data as T;
}

export async function refreshSession(): Promise<AuthenticationResponse> {
  if (refreshInProgress) {
    return refreshInProgress;
  }

  refreshInProgress = (async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) {
      throw new ApiError(401, 'No refresh token is available.');
    }

    const response = await sendRequest(
      `${AUTH_PREFIX}/refresh`,
      {
        method: 'POST',
        body: { refreshToken },
        authenticated: false,
        retryOnUnauthorized: false
      },
      null
    );
    const session = parseResponse<AuthenticationResponse>(response);
    await storeTokens(session);
    return session;
  })();

  try {
    return await refreshInProgress;
  } finally {
    refreshInProgress = null;
  }
}

async function expireSession(): Promise<void> {
  try {
    await clearTokens();
  } finally {
    sessionExpiredHandler?.();
  }
}

export async function request<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const authenticated = options.authenticated !== false;
  const retryOnUnauthorized = options.retryOnUnauthorized !== false;
  const accessToken = authenticated ? await getAccessToken() : null;
  let response = await sendRequest(path, options, accessToken);

  if (response.status === 401 && authenticated && retryOnUnauthorized) {
    try {
      await refreshSession();
    } catch {
      await expireSession();
      throw new ApiError(401, 'Your session has expired. Please sign in again.');
    }

    const refreshedAccessToken = await getAccessToken();
    if (!refreshedAccessToken) {
      await expireSession();
      throw new ApiError(401, 'Your session has expired. Please sign in again.');
    }

    response = await sendRequest(path, options, refreshedAccessToken);
    if (response.status === 401) {
      await expireSession();
      throw new ApiError(401, 'Your session has expired. Please sign in again.');
    }
  }

  return parseResponse<T>(response);
}
