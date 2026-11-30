import { request } from './http';
import type {
  AiCancelActionResponse,
  AiChatRequest,
  AiChatResponse,
  AiConfirmActionResponse,
  AiConversationDetail,
  AiConversationList
} from '../types/ai';

const AI_PREFIX = '/api/v1/ai';
const CHAT_TIMEOUT_MS = 15_000;

export function sendMessage(body: AiChatRequest): Promise<AiChatResponse> {
  return request<AiChatResponse>(`${AI_PREFIX}/chat`, {
    method: 'POST',
    body,
    timeoutMs: CHAT_TIMEOUT_MS
  });
}

export function getConversations(
  page = 1,
  limit = 20
): Promise<AiConversationList> {
  const query = `?page=${encodeURIComponent(String(page))}&limit=${encodeURIComponent(String(limit))}`;
  return request<AiConversationList>(`${AI_PREFIX}/conversations${query}`);
}

export function getConversation(id: string): Promise<AiConversationDetail> {
  return request<AiConversationDetail>(
    `${AI_PREFIX}/conversations/${encodeURIComponent(id)}`
  );
}

export function confirmAction(id: string): Promise<AiConfirmActionResponse> {
  return request<AiConfirmActionResponse>(
    `${AI_PREFIX}/actions/${encodeURIComponent(id)}/confirm`,
    { method: 'POST' }
  );
}

export function cancelAction(id: string): Promise<AiCancelActionResponse> {
  return request<AiCancelActionResponse>(
    `${AI_PREFIX}/actions/${encodeURIComponent(id)}/cancel`,
    { method: 'POST' }
  );
}
