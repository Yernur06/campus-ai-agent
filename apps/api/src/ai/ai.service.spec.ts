import { jest } from '@jest/globals';
import { AiMessageRole, UserRole } from '../generated/prisma/enums';
import type { AuthenticatedUser } from '../auth/auth.types';
import { AuditService } from '../audit/audit.service';
import { AiRepository } from './ai.repository';
import { AiService } from './ai.service';
import { AiToolRegistry } from './ai-tool-registry';
import type { LlmProvider } from './ai.types';
import { AuditActorType } from '../generated/prisma/enums';

describe('AiService', () => {
  it('runs tools through the mocked provider and persists the answer', async () => {
    const provider = {
      complete: jest
        .fn()
        .mockResolvedValueOnce({
          toolCalls: [{ id: 'call-1', name: 'getGpa', arguments: {} }],
        })
        .mockResolvedValueOnce({ text: 'Your GPA is 3.42.' }),
    };
    const repository = {
      createConversation: jest.fn().mockResolvedValue({ id: 'conversation-1' }),
      addMessage: jest.fn().mockResolvedValue(undefined),
      getRecentMessages: jest
        .fn()
        .mockResolvedValue([
          { role: AiMessageRole.USER, content: 'What is my GPA?' },
        ]),
    };
    const toolRegistry = {
      definitions: jest.fn().mockReturnValue([]),
      execute: jest.fn().mockResolvedValue({
        data: { overallGpa: 3.42 },
        card: { type: 'gpa', data: { overallGpa: 3.42 } },
      }),
    };
    const service = new AiService(
      repository as unknown as AiRepository,
      toolRegistry as unknown as AiToolRegistry,
      {
        log: jest.fn().mockResolvedValue(undefined),
      } as unknown as AuditService,
      provider as unknown as LlmProvider,
    );
    const user: AuthenticatedUser = {
      userId: 'user-1',
      studentId: 'student-1',
      role: UserRole.STUDENT,
    };

    const response = await service.chat(user, 'What is my GPA?');

    expect(toolRegistry.execute).toHaveBeenCalledWith(
      'getGpa',
      {},
      user,
      'conversation-1',
    );
    expect(response).toEqual({
      conversationId: 'conversation-1',
      reply: 'Your GPA is 3.42.',
      cards: [{ type: 'gpa', data: { overallGpa: 3.42 } }],
    });
    expect(repository.addMessage).toHaveBeenCalledWith(
      'conversation-1',
      AiMessageRole.ASSISTANT,
      'Your GPA is 3.42.',
    );
  });

  it('audits a confirmed action with the AI actor and confirmed flag', async () => {
    const auditLog = jest.fn().mockResolvedValue(undefined);
    const service = new AiService(
      {
        confirmPendingAction: jest.fn().mockResolvedValue({
          applicationId: 'application-1',
        }),
      } as unknown as AiRepository,
      {} as AiToolRegistry,
      { log: auditLog } as unknown as AuditService,
      {} as LlmProvider,
    );
    const user: AuthenticatedUser = {
      userId: 'user-1',
      studentId: 'student-1',
      role: UserRole.STUDENT,
    };

    await service.confirmAction(user, 'action-1');

    expect(auditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actorType: AuditActorType.AI,
        action: 'ai.application.confirmed',
        confirmed: true,
      }),
    );
  });

  it('audits a cancelled action without confirmation', async () => {
    const auditLog = jest.fn().mockResolvedValue(undefined);
    const service = new AiService(
      {
        cancelPendingAction: jest.fn().mockResolvedValue(undefined),
      } as unknown as AiRepository,
      {} as AiToolRegistry,
      { log: auditLog } as unknown as AuditService,
      {} as LlmProvider,
    );
    const user: AuthenticatedUser = {
      userId: 'user-1',
      studentId: 'student-1',
      role: UserRole.STUDENT,
    };

    await service.cancelAction(user, 'action-1');

    expect(auditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actorType: AuditActorType.AI,
        action: 'ai.application.cancelled',
        confirmed: false,
      }),
    );
  });
});
