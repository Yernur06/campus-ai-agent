import {
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AiMessageRole,
  AiPendingActionStatus,
  ApplicationCreator,
  ApplicationStatus,
  NotificationPriority,
  NotificationType,
  UserRole,
} from '../generated/prisma/enums';
import type { Prisma } from '../generated/prisma/client';
import type { AuthenticatedUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AiConversationDetail,
  AiConversationList,
  AiConversationSummary,
  AiPendingActionPreview,
} from './ai.types';

const HISTORY_LIMIT = 40;
const ACTION_TTL_MS = 10 * 60 * 1000;

@Injectable()
export class AiRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createConversation(
    userId: string,
    title: string,
  ): Promise<AiConversationSummary> {
    return this.prisma.aiConversation.create({
      data: { userId, title: title.slice(0, 100) },
      select: { id: true, title: true, createdAt: true, updatedAt: true },
    });
  }

  async assertConversationOwner(
    conversationId: string,
    userId: string,
  ): Promise<void> {
    const conversation = await this.prisma.aiConversation.findFirst({
      where: { id: conversationId, userId },
      select: { id: true },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
  }

  async listConversations(
    userId: string,
    page: number,
    limit: number,
  ): Promise<AiConversationList> {
    const where = { userId };
    const [items, total] = await Promise.all([
      this.prisma.aiConversation.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: { id: true, title: true, createdAt: true, updatedAt: true },
      }),
      this.prisma.aiConversation.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  async getConversation(
    conversationId: string,
    userId: string,
  ): Promise<AiConversationDetail> {
    const conversation = await this.prisma.aiConversation.findFirst({
      where: { id: conversationId, userId },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        messages: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, role: true, content: true, createdAt: true },
        },
      },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }

  async getRecentMessages(
    conversationId: string,
  ): Promise<Array<{ role: AiMessageRole; content: string }>> {
    return this.prisma.aiMessage
      .findMany({
        where: { conversationId },
        orderBy: { createdAt: 'desc' },
        take: HISTORY_LIMIT,
        select: { role: true, content: true },
      })
      .then((messages) => messages.reverse());
  }

  async addMessage(
    conversationId: string,
    role: AiMessageRole,
    content: string,
    metadata?: Prisma.InputJsonValue,
  ): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.aiMessage.create({
        data: {
          conversationId,
          role,
          content,
          ...(metadata ? { metadata } : {}),
        },
      });
      await transaction.aiConversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });
    });
  }

  async createPendingAction(
    conversationId: string,
    title: string,
    body: string,
  ): Promise<AiPendingActionPreview> {
    const expiresAt = new Date(Date.now() + ACTION_TTL_MS);
    const action = await this.prisma.aiPendingAction.create({
      data: {
        conversationId,
        actionType: 'APPLICATION',
        status: AiPendingActionStatus.PENDING,
        expiresAt,
        payload: { title, body },
      },
      select: { id: true, expiresAt: true },
    });
    return {
      id: action.id,
      title,
      body,
      expiresAt: action.expiresAt ?? expiresAt,
    };
  }

  async confirmPendingAction(
    actionId: string,
    user: AuthenticatedUser,
  ): Promise<{ applicationId: string; title: string; body: string }> {
    const action = await this.prisma.aiPendingAction.findUnique({
      where: { id: actionId },
      include: {
        conversation: {
          include: {
            user: { select: { id: true, student: { select: { id: true } } } },
          },
        },
      },
    });
    if (!action || action.conversation.userId !== user.userId) {
      throw new NotFoundException('Pending action not found');
    }
    const studentId = user.studentId;
    if (
      user.role !== UserRole.STUDENT ||
      !studentId ||
      action.conversation.user.student?.id !== studentId
    ) {
      throw new NotFoundException('Pending action not found');
    }
    if (action.status !== AiPendingActionStatus.PENDING) {
      throw new ConflictException('Pending action is no longer available');
    }
    const now = new Date();
    if (!action.expiresAt || action.expiresAt <= now) {
      await this.prisma.aiPendingAction.updateMany({
        where: { id: actionId, status: AiPendingActionStatus.PENDING },
        data: { status: AiPendingActionStatus.EXPIRED },
      });
      throw new GoneException('Pending action has expired');
    }
    const payload = asApplicationPayload(action.payload);

    return this.prisma.$transaction(async (transaction) => {
      const claimed = await transaction.aiPendingAction.updateMany({
        where: {
          id: actionId,
          status: AiPendingActionStatus.PENDING,
          expiresAt: { gt: now },
        },
        data: { status: AiPendingActionStatus.CONFIRMED, confirmedAt: now },
      });
      if (claimed.count !== 1) {
        throw new ConflictException('Pending action is no longer available');
      }

      const application = await transaction.application.create({
        data: {
          studentId,
          title: payload.title,
          body: payload.body,
          status: ApplicationStatus.SUBMITTED,
          createdBy: ApplicationCreator.AI,
        },
        select: { id: true, title: true },
      });
      await transaction.applicationStatusHistory.create({
        data: {
          applicationId: application.id,
          fromStatus: null,
          toStatus: ApplicationStatus.SUBMITTED,
          changedById: user.userId,
          comment: 'Submitted after student confirmation',
        },
      });
      await transaction.notification.create({
        data: {
          userId: user.userId,
          type: NotificationType.APPLICATION,
          priority: NotificationPriority.NORMAL,
          title: 'Application submitted',
          body: `Your application "${application.title}" was submitted.`,
        },
      });
      await transaction.aiPendingAction.update({
        where: { id: actionId },
        data: { status: AiPendingActionStatus.EXECUTED, executedAt: now },
      });
      return {
        applicationId: application.id,
        title: payload.title,
        body: payload.body,
      };
    });
  }

  async cancelPendingAction(
    actionId: string,
    user: AuthenticatedUser,
  ): Promise<void> {
    const action = await this.prisma.aiPendingAction.findUnique({
      where: { id: actionId },
      include: { conversation: { select: { userId: true } } },
    });
    if (!action || action.conversation.userId !== user.userId) {
      throw new NotFoundException('Pending action not found');
    }
    if (action.status !== AiPendingActionStatus.PENDING) {
      throw new ConflictException('Pending action is no longer available');
    }
    const now = new Date();
    if (!action.expiresAt || action.expiresAt <= now) {
      await this.prisma.aiPendingAction.updateMany({
        where: { id: actionId, status: AiPendingActionStatus.PENDING },
        data: { status: AiPendingActionStatus.EXPIRED },
      });
      throw new GoneException('Pending action has expired');
    }
    const result = await this.prisma.aiPendingAction.updateMany({
      where: {
        id: actionId,
        status: AiPendingActionStatus.PENDING,
        expiresAt: { gt: now },
      },
      data: { status: AiPendingActionStatus.REJECTED },
    });
    if (result.count !== 1) {
      throw new ConflictException('Pending action is no longer available');
    }
  }
}

function asApplicationPayload(payload: Prisma.JsonValue): {
  title: string;
  body: string;
} {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    Array.isArray(payload) ||
    typeof payload.title !== 'string' ||
    typeof payload.body !== 'string'
  ) {
    throw new ConflictException('Pending action payload is invalid');
  }
  return { title: payload.title, body: payload.body };
}
