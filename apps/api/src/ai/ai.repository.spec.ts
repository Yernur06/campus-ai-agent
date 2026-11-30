import { GoneException, NotFoundException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { AiPendingActionStatus, UserRole } from '../generated/prisma/enums';
import type { AuthenticatedUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { AiRepository } from './ai.repository';

describe('AiRepository pending actions', () => {
  const user: AuthenticatedUser = {
    userId: 'owner-user',
    role: UserRole.STUDENT,
    studentId: 'owner-student',
  };

  it('rejects expired actions and marks them expired', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 1 });
    const prisma = {
      aiPendingAction: {
        findUnique: jest.fn().mockResolvedValue({
          status: AiPendingActionStatus.PENDING,
          expiresAt: new Date('2020-01-01T00:00:00.000Z'),
          conversation: {
            userId: user.userId,
            user: { student: { id: user.studentId } },
          },
          payload: { title: 'Request', body: 'Text' },
        }),
        updateMany,
      },
    } as unknown as PrismaService;
    const repository = new AiRepository(prisma);

    await expect(
      repository.confirmPendingAction('action-id', user),
    ).rejects.toBeInstanceOf(GoneException);
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: AiPendingActionStatus.EXPIRED },
      }),
    );
  });

  it('does not disclose or execute another user’s pending action', async () => {
    const updateMany = jest.fn();
    const prisma = {
      aiPendingAction: {
        findUnique: jest.fn().mockResolvedValue({
          status: AiPendingActionStatus.PENDING,
          expiresAt: new Date(Date.now() + 60_000),
          conversation: {
            userId: 'other-user',
            user: { student: { id: 'other-student' } },
          },
          payload: { title: 'Request', body: 'Text' },
        }),
        updateMany,
      },
    } as unknown as PrismaService;
    const repository = new AiRepository(prisma);

    await expect(
      repository.confirmPendingAction('action-id', user),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(updateMany).not.toHaveBeenCalled();
  });
});
