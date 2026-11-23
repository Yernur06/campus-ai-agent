import { EVENTS_API_URL } from '../constants/config';
import type { EventItem } from '../types/events';

const REQUEST_TIMEOUT_MS = 10_000;

export class EventsApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'EventsApiError';
  }
}

function getErrorMessage(body: string, status: number, statusText: string): string {
  if (body) {
    try {
      const data: unknown = JSON.parse(body);
      if (
        typeof data === 'object' &&
        data !== null &&
        'error' in data &&
        typeof data.error === 'string'
      ) {
        return data.error;
      }
    } catch {
      // Use the HTTP status when the error body is not JSON.
    }
  }

  return statusText || `The events request failed with HTTP status ${status}.`;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  parseBody: (response: Response) => Promise<T> = async (response) =>
    (await response.json()) as T
): Promise<T> {
  const baseUrl = EVENTS_API_URL?.trim();
  if (!baseUrl) {
    throw new EventsApiError(0, 'The events API URL is not configured.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');

  try {
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
      ...options,
      headers,
      signal: controller.signal
    });

    if (!response.ok) {
      throw new EventsApiError(
        response.status,
        getErrorMessage(await response.text(), response.status, response.statusText)
      );
    }

    try {
      return await parseBody(response);
    } catch (error) {
      if (controller.signal.aborted) {
        throw error;
      }
      throw new EventsApiError(response.status, 'The events server returned invalid JSON.');
    }
  } catch (error) {
    if (error instanceof EventsApiError) {
      throw error;
    }
    if (controller.signal.aborted) {
      throw new EventsApiError(0, 'The events request timed out after 10 seconds.');
    }
    if (error instanceof TypeError) {
      throw new EventsApiError(
        0,
        'Could not reach the events server. Check that it is running and that the configured URL is reachable.'
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getEvents(): Promise<EventItem[]> {
  return request<EventItem[]>('/events');
}

export async function getEvent(id: number): Promise<EventItem> {
  return request<EventItem>(`/events/${id}`);
}

export async function createEvent(title: string, seats: number): Promise<EventItem> {
  return request<EventItem>('/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, seats })
  });
}

export async function deleteEvent(id: number): Promise<void> {
  await request<void>(`/events/${id}`, { method: 'DELETE' }, async () => undefined);
}
