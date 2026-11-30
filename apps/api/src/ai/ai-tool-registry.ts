import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditActorType } from '../generated/prisma/enums';
import type { AuthenticatedUser } from '../auth/auth.types';
import { AuditService } from '../audit/audit.service';
import { StudentService } from '../student/student.service';
import type {
  AiPendingActionPreview,
  AiToolResult,
  LlmToolDefinition,
  RegisteredAiTool,
} from './ai.types';
import { AiRepository } from './ai.repository';
import { z } from 'zod';

const scheduleInput = z
  .object({
    period: z.enum(['today', 'tomorrow', 'week']),
  })
  .strict();
const freeWindowsInput = z
  .object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((date) => {
        const parsed = new Date(`${date}T00:00:00.000Z`);
        return (
          !Number.isNaN(parsed.getTime()) &&
          parsed.toISOString().slice(0, 10) === date
        );
      }),
  })
  .strict();
const campusInput = z
  .object({
    query: z.string().min(1).max(120),
  })
  .strict();
const applicationInput = z
  .object({
    title: z.string().min(3).max(120),
    body: z.string().min(5).max(2000),
  })
  .strict();
const emptyInput = z.object({}).strict();

@Injectable()
export class AiToolRegistry {
  readonly tools: readonly RegisteredAiTool[] = [
    this.define(
      'getProfile',
      'Get the current student profile (no IIN)',
      emptyInput,
      'READ',
    ),
    this.define(
      'getGpa',
      'Get the student GPA and semester trend',
      emptyInput,
      'READ',
      'gpa',
    ),
    this.define(
      'getGrades',
      'Get the current student grades',
      emptyInput,
      'READ',
    ),
    this.define(
      'getSchedule',
      'Get the student schedule for today, tomorrow, or this week',
      scheduleInput,
      'READ',
      'schedule',
    ),
    this.define(
      'getFreeWindows',
      'Get free windows between the student lessons for a date',
      freeWindowsInput,
      'READ',
      'schedule',
    ),
    this.define(
      'getCurriculumProgress',
      'Get curriculum completion and credit progress',
      emptyInput,
      'READ',
      'curriculum',
    ),
    this.define(
      'getAcademicDebt',
      'Get current academic debts',
      emptyInput,
      'READ',
      'debts',
    ),
    this.define(
      'searchCampus',
      'Search campus objects such as buildings, library, dean office, labs, and canteen',
      campusInput,
      'READ',
      'campus',
    ),
    this.define(
      'listDocumentTypes',
      'List document types available for students',
      emptyInput,
      'READ',
    ),
    this.define(
      'prepareApplication',
      'Draft a student application; it will only be submitted after explicit confirmation',
      applicationInput,
      'WRITE',
      'application',
    ),
  ];

  private readonly toolMap = new Map(
    this.tools.map((tool) => [tool.name, tool]),
  );

  constructor(
    private readonly studentService: StudentService,
    private readonly aiRepository: AiRepository,
    private readonly auditService: AuditService,
  ) {}

  definitions(): LlmToolDefinition[] {
    return this.tools.map(({ name, description, inputSchema }) => ({
      name,
      description,
      inputSchema,
    }));
  }

  async execute(
    name: string,
    rawInput: unknown,
    user: AuthenticatedUser,
    conversationId: string,
  ): Promise<AiToolResult> {
    const tool = this.toolMap.get(name);
    let succeeded = false;
    try {
      if (!tool) throw new NotFoundException('AI tool not found');
      const parsed = tool.schema.safeParse(rawInput);
      if (!parsed.success)
        throw new BadRequestException('Invalid AI tool input');
      const result = await this.runTool(
        name,
        parsed.data as Record<string, unknown>,
        user,
        conversationId,
        tool.cardType,
      );
      succeeded = true;
      return result;
    } finally {
      await this.auditToolCall(user, name, tool?.kind ?? 'READ', succeeded);
    }
  }

  private async runTool(
    name: string,
    input: Record<string, unknown>,
    user: AuthenticatedUser,
    conversationId: string,
    cardType: RegisteredAiTool['cardType'],
  ): Promise<AiToolResult> {
    let data: unknown;
    let pendingAction: AiPendingActionPreview | undefined;
    switch (name) {
      case 'getProfile': {
        const { iin: _iin, ...profile } =
          await this.studentService.getProfile(user);
        data = profile;
        break;
      }
      case 'getGpa':
        data = await this.studentService.getGpa(user);
        break;
      case 'getGrades':
        data = await this.studentService.getGrades(user, {});
        break;
      case 'getSchedule':
        if (input.period === 'today')
          data = await this.studentService.getScheduleToday(user);
        else if (input.period === 'tomorrow')
          data = await this.studentService.getScheduleTomorrow(user);
        else data = await this.studentService.getScheduleWeek(user);
        break;
      case 'getFreeWindows':
        data = await this.studentService.getFreeWindows(
          user,
          String(input.date),
        );
        break;
      case 'getCurriculumProgress': {
        const curriculum = await this.studentService.getCurriculum(user);
        data = curriculum.progress;
        break;
      }
      case 'getAcademicDebt':
        data = await this.studentService.getAcademicDebts(user);
        break;
      case 'searchCampus':
        data = await this.studentService.searchCampus(
          user,
          String(input.query),
        );
        break;
      case 'listDocumentTypes':
        data = await this.studentService.getDocumentTypes(user);
        break;
      case 'prepareApplication': {
        const profile = await this.studentService.getProfile(user);
        const title = String(input.title).trim();
        const body = [
          String(input.body).trim(),
          '',
          `Student: ${profile.fullName}`,
          `Student code: ${profile.studentCode}`,
          `Group: ${profile.group.name}`,
          `Program: ${profile.program.name}`,
        ].join('\n');
        pendingAction = await this.aiRepository.createPendingAction(
          conversationId,
          title,
          body,
        );
        data = { title, body };
        break;
      }
      default:
        throw new NotFoundException('AI tool not found');
    }

    return {
      data,
      ...(cardType ? { card: { type: cardType, data } } : {}),
      ...(pendingAction ? { pendingAction } : {}),
    };
  }

  private async auditToolCall(
    user: AuthenticatedUser,
    name: string,
    kind: 'READ' | 'WRITE',
    succeeded: boolean,
  ): Promise<void> {
    await this.auditService.log({
      actorId: user.userId,
      actorType: AuditActorType.AI,
      action: `ai.tool.${name}`,
      entityType: 'AiTool',
      after: { tool: name, kind, succeeded },
      confirmed: false,
    });
  }

  private define(
    name: string,
    description: string,
    schema: z.ZodType,
    kind: 'READ' | 'WRITE',
    cardType?: RegisteredAiTool['cardType'],
  ): RegisteredAiTool {
    return {
      name,
      description,
      kind,
      schema,
      inputSchema: z.toJSONSchema(schema) as Record<string, unknown>,
      ...(cardType ? { cardType } : {}),
    };
  }
}
