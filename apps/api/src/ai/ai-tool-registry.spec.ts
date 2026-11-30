import { BadRequestException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { AuditActorType, UserRole } from '../generated/prisma/enums';
import type { AuthenticatedUser } from '../auth/auth.types';
import { AuditService } from '../audit/audit.service';
import { StudentService } from '../student/student.service';
import { AiRepository } from './ai.repository';
import { AiToolRegistry } from './ai-tool-registry';

describe('AiToolRegistry', () => {
  const user: AuthenticatedUser = {
    userId: 'user-current',
    role: UserRole.STUDENT,
    studentId: 'student-current',
  };
  let studentService: {
    getGpa: jest.Mock;
    getProfile: jest.Mock;
  };
  let aiRepository: { createPendingAction: jest.Mock };
  let auditService: { log: jest.Mock };
  let registry: AiToolRegistry;

  beforeEach(() => {
    studentService = {
      getGpa: jest.fn().mockResolvedValue({ overallGpa: 3.2 }),
      getProfile: jest.fn().mockResolvedValue({
        fullName: 'Student Example',
        studentCode: 'ST-1',
        iin: '********9012',
        group: { name: 'CS-1' },
        program: { name: 'CS' },
      }),
    };
    aiRepository = {
      createPendingAction: jest.fn().mockResolvedValue({
        id: 'action-1',
        title: 'Certificate request',
        body: 'Draft',
        expiresAt: new Date('2026-11-30T10:10:00.000Z'),
      }),
    };
    auditService = { log: jest.fn().mockResolvedValue(undefined) };
    registry = new AiToolRegistry(
      studentService as unknown as StudentService,
      aiRepository as unknown as AiRepository,
      auditService as unknown as AuditService,
    );
  });

  it('uses the authenticated student and rejects an injected studentId', async () => {
    await expect(
      registry.execute(
        'getGpa',
        { studentId: 'another-student' },
        user,
        'conversation-1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(studentService.getGpa).not.toHaveBeenCalled();

    await registry.execute('getGpa', {}, user, 'conversation-1');
    expect(studentService.getGpa).toHaveBeenCalledWith(user);
    expect(auditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        actorType: AuditActorType.AI,
        action: 'ai.tool.getGpa',
        confirmed: false,
      }),
    );
  });

  it('omits the IIN from profile tool results', async () => {
    const result = await registry.execute(
      'getProfile',
      {},
      user,
      'conversation-1',
    );
    expect(result.data).not.toHaveProperty('iin');
  });

  it('creates only a pending preview for a WRITE tool', async () => {
    const result = await registry.execute(
      'prepareApplication',
      { title: 'Certificate request', body: 'Please issue a certificate.' },
      user,
      'conversation-1',
    );

    expect(aiRepository.createPendingAction).toHaveBeenCalledWith(
      'conversation-1',
      'Certificate request',
      expect.stringContaining('Student: Student Example'),
    );
    expect(result.pendingAction?.id).toBe('action-1');
    expect(result.card?.type).toBe('application');
  });
});
