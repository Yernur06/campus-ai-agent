import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditModule } from '../audit/audit.module';
import { StudentModule } from '../student/student.module';
import { AiController } from './ai.controller';
import { AiRepository } from './ai.repository';
import { AiService, LLM_PROVIDER } from './ai.service';
import { AiToolRegistry } from './ai-tool-registry';
import { AnthropicProvider } from './providers/anthropic.provider';
import { OpenAiProvider } from './providers/openai.provider';
import { RulesProvider } from './providers/rules.provider';

@Module({
  imports: [AuditModule, StudentModule],
  controllers: [AiController],
  providers: [
    AiRepository,
    AiToolRegistry,
    AiService,
    {
      provide: LLM_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const apiKey = config.get<string>('LLM_API_KEY') ?? '';
        const provider = apiKey
          ? (config.get<string>('LLM_PROVIDER') ?? 'rules')
          : 'rules';
        const model = config.get<string>('LLM_MODEL') ?? 'gpt-4o-mini';
        if (provider === 'anthropic')
          return new AnthropicProvider(apiKey, model);
        if (provider === 'openai') return new OpenAiProvider(apiKey, model);
        return new RulesProvider();
      },
    },
  ],
})
export class AiModule {}
