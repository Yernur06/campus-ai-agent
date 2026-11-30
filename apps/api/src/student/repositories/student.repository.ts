import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const PROFILE_INCLUDE = {
  group: true,
  program: {
    include: {
      department: {
        include: { institute: true },
      },
    },
  },
} satisfies Prisma.StudentInclude;

export type StudentProfileRecord = Prisma.StudentGetPayload<{
  include: typeof PROFILE_INCLUDE;
}>;

@Injectable()
export class StudentRepository {
  constructor(private readonly prisma: PrismaService) {}

  findProfile(studentId: string): Promise<StudentProfileRecord | null> {
    return this.prisma.student.findUnique({
      where: { id: studentId },
      include: PROFILE_INCLUDE,
    });
  }

  updatePhoto(studentId: string, photoUrl: string | null): Promise<void> {
    return this.prisma.student
      .update({
        where: { id: studentId },
        data: { photoUrl },
        select: { id: true },
      })
      .then(() => undefined);
  }

  findImportantUnreadNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: {
        userId,
        isRead: false,
        priority: { in: ['HIGH', 'URGENT'] },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      take: 10,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        priority: true,
        createdAt: true,
      },
    });
  }

  findCurrentSemester() {
    return this.prisma.semester.findFirst({
      where: { isCurrent: true },
      orderBy: { number: 'desc' },
      select: { id: true, number: true, startDate: true, endDate: true },
    });
  }

  findDocumentTypes() {
    return this.prisma.documentType.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, description: true },
    });
  }

  findCampusObjects(query: string) {
    return this.prisma.campusObject.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { location: { contains: query, mode: 'insensitive' } },
          { department: { name: { contains: query, mode: 'insensitive' } } },
        ],
      },
      orderBy: { name: 'asc' },
      take: 10,
      select: {
        id: true,
        type: true,
        name: true,
        description: true,
        location: true,
        workingHours: true,
        department: { select: { name: true } },
      },
    });
  }
}
