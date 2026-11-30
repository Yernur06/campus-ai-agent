import { Injectable } from '@nestjs/common';
import type {
  LlmCompletion,
  LlmMessage,
  LlmProvider,
  LlmToolDefinition,
} from '../ai.types';
import { asRecord, asString, fetchProvider } from './provider-utils';

@Injectable()
export class AnthropicProvider implements LlmProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async complete(
    messages: readonly LlmMessage[],
    tools: readonly LlmToolDefinition[],
  ): Promise<LlmCompletion> {
    const system = messages.find(
      (message) => message.role === 'system',
    )?.content;
    const content: Array<Record<string, unknown>> = [];
    for (const message of messages) {
      if (message.role === 'system') continue;
      if (message.role === 'tool') {
        content.push({
          role: 'user',
          content: [
            {
              type: 'tool_result',
              tool_use_id: message.toolCallId ?? '',
              content: message.content,
            },
          ],
        });
      } else if (message.role === 'assistant' && message.toolCalls?.length) {
        content.push({
          role: 'assistant',
          content: [
            ...(message.content
              ? [{ type: 'text', text: message.content }]
              : []),
            ...message.toolCalls.map((call) => ({
              type: 'tool_use',
              id: call.id,
              name: call.name,
              input: call.arguments,
            })),
          ],
        });
      } else {
        content.push({ role: message.role, content: message.content });
      }
    }

    const body: Record<string, unknown> = {
      model: this.model,
      max_tokens: 1200,
      ...(system ? { system } : {}),
      messages: content,
      ...(tools.length
        ? {
            tools: tools.map((tool) => ({
              name: tool.name,
              description: tool.description,
              input_schema: tool.inputSchema,
            })),
          }
        : {}),
    };
    const result = asRecord(
      await fetchProvider(
        'https://api.anthropic.com/v1/messages',
        {
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body,
      ),
    );
    const blocks = Array.isArray(result?.content) ? result.content : [];
    const text = blocks
      .map((block) => asRecord(block))
      .filter((block) => block?.type === 'text')
      .map((block) => asString(block?.text) ?? '')
      .join('');
    const toolCalls = blocks
      .map((block) => asRecord(block))
      .filter((block) => block?.type === 'tool_use')
      .map((block) => ({
        id: asString(block?.id) ?? '',
        name: asString(block?.name) ?? '',
        arguments: block?.input ?? {},
      }))
      .filter((call) => call.id && call.name);

    return {
      ...(text ? { text } : {}),
      ...(toolCalls.length ? { toolCalls } : {}),
    };
  }
}
