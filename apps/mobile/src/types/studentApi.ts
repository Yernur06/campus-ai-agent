export interface StudentProfileResponse {
  photoUrl: string | null;
  fullName: string;
  studentCode: string;
  iin: string | null;
  group: { id: string; name: string; code: string };
  course: number;
  program: { id: string; name: string; code: string };
  institute: { id: string; name: string };
  department: { id: string; name: string; code: string };
  studyForm: string;
  studyLanguage: string;
  academicStatus: string;
  gpa: number;
  earnedCredits: number;
}

export interface StudentScheduleLesson {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  lessonType: string;
  status: 'ACTIVE' | 'CANCELLED' | 'CHANGED';
  subject: { id: string; code: string; name: string };
  classroom: { id: string; building: string; roomNumber: string };
  teacher: { id: string; fullName: string };
}

export interface StudentScheduleOccurrence {
  date: string;
  lesson: StudentScheduleLesson;
}

export interface StudentDashboardResponse {
  gpa: number;
  currentSemester: {
    id: string;
    number: number;
    startDate: string;
    endDate: string;
  } | null;
  earnedCredits: number;
  academicDebtsCount: number;
  nextLessons: StudentScheduleOccurrence[];
  importantUnreadNotifications: Array<{
    id: string;
    type: string;
    title: string;
    body: string;
    priority: string;
    createdAt: string;
  }>;
  attendance: Array<Record<string, unknown>>;
  exams: Array<Record<string, unknown>>;
  assignments: Array<Record<string, unknown>>;
}
