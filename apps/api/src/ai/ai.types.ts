import type { z } from 'zod';

export type AiCardType =
  'schedule' | 'gpa' | 'curriculum' | 'debts' | 'campus' | 'application';

export interface AiCard {
  type: AiCardType;
  data: unknown;
}

export interface AiPendingActionPreview {
  id: string;
  title: string;
  body: string;
  expiresAt: Date;
}

export interface AiToolResult {
  data: unknown;
  card?: AiCard;
  pendingAction?: AiPendingActionPreview;
}

export interface LlmToolCall {
  id: string;
  name: string;
  arguments: unknown;
}

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
  toolCalls?: LlmToolCall[];
}

export interface LlmToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface LlmCompletion {
  text?: string;
  toolCalls?: LlmToolCall[];
}

export interface LlmProvider {
  complete(
    messages: readonly LlmMessage[],
    tools: readonly LlmToolDefinition[],
  ): Promise<LlmCompletion>;
}

export interface RegisteredAiTool<TSchema extends z.ZodType = z.ZodType> {
  name: string;
  description: string;
  kind: 'READ' | 'WRITE';
  schema: TSchema;
  inputSchema: Record<string, unknown>;
  cardType?: AiCardType;
}

export interface AiChatResponse {
  conversationId: string;
  reply: string;
  cards: AiCard[];
  pendingAction?: AiPendingActionPreview;
}

export interface AiConversationSummary {
  id: string;
  title: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AiConversationList {
  items: AiConversationSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface AiConversationDetail extends AiConversationSummary {
  messages: Array<{
    id: string;
    role: 'USER' | 'ASSISTANT' | 'TOOL';
    content: string;
    createdAt: Date;
  }>;
}
