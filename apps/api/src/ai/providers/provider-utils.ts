import { BadGatewayException, Logger } from '@nestjs/common';

const logger = new Logger('LlmProvider');
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 3;

export async function fetchProvider(
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<unknown> {
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (response.ok) {
        return (await response.json()) as unknown;
      }

      const retryable = response.status === 429 || response.status >= 500;
      await response.text();
      if (!retryable || attempt === MAX_ATTEMPTS - 1) {
        logger.error(`LLM provider returned HTTP ${response.status}`);
        throw new BadGatewayException('AI provider request failed');
      }
      lastError = new Error(`Provider HTTP ${response.status}`);
    } catch (error) {
      if (error instanceof BadGatewayException) {
        throw error;
      }
      lastError = error;
      if (attempt === MAX_ATTEMPTS - 1) {
        break;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
  }

  logger.error(
    `LLM provider request failed: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  );
  throw new BadGatewayException('AI provider is temporarily unavailable');
}

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

export function parseJson(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return {};
  }
}
