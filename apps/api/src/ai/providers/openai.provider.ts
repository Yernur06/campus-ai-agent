import { Injectable } from '@nestjs/common';
import type {
  LlmCompletion,
  LlmMessage,
  LlmProvider,
  LlmToolDefinition,
} from '../ai.types';
import { asRecord, asString, fetchProvider, parseJson } from './provider-utils';

@Injectable()
export class OpenAiProvider implements LlmProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async complete(
    messages: readonly LlmMessage[],
    tools: readonly LlmToolDefinition[],
  ): Promise<LlmCompletion> {
    const body: Record<string, unknown> = {
      model: this.model,
      messages: messages.map((message) => {
        if (message.role === 'tool') {
          return {
            role: 'tool',
            tool_call_id: message.toolCallId ?? '',
            content: message.content,
          };
        }
        if (message.role === 'assistant' && message.toolCalls?.length) {
          return {
            role: 'assistant',
            content: message.content || null,
            tool_calls: message.toolCalls.map((call) => ({
              id: call.id,
              type: 'function',
              function: {
                name: call.name,
                arguments: JSON.stringify(call.arguments),
              },
            })),
          };
        }
        return { role: message.role, content: message.content };
      }),
      ...(tools.length
        ? {
            tools: tools.map((tool) => ({
              type: 'function',
              function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.inputSchema,
              },
            })),
            tool_choice: 'auto',
          }
        : {}),
    };
    const result = asRecord(
      await fetchProvider(
        'https://api.openai.com/v1/chat/completions',
        { authorization: `Bearer ${this.apiKey}` },
        body,
      ),
    );
    const choices = Array.isArray(result?.choices) ? result.choices : [];
    const message = asRecord(asRecord(choices[0])?.message);
    const calls = Array.isArray(message?.tool_calls) ? message.tool_calls : [];
    const toolCalls = calls
      .map((call) => {
        const record = asRecord(call);
        const fn = asRecord(record?.function);
        return {
          id: asString(record?.id) ?? '',
          name: asString(fn?.name) ?? '',
          arguments: parseJson(asString(fn?.arguments) ?? '{}'),
        };
      })
      .filter((call) => call.id && call.name);
    const text = asString(message?.content);

    return {
      ...(text ? { text } : {}),
      ...(toolCalls.length ? { toolCalls } : {}),
    };
  }
}
