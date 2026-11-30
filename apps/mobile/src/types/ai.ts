import type {
  StudentFreeWindowsResponse,
  StudentGpaResponse,
  StudentScheduleLesson,
  StudentScheduleOccurrence
} from './studentApi';

export type AiCard =
  | {
      type: 'schedule';
      data:
        | StudentScheduleLesson[]
        | StudentScheduleOccurrence[]
        | StudentFreeWindowsResponse;
    }
  | { type: 'gpa'; data: StudentGpaResponse }
  | {
      type: 'curriculum';
      data: { totalCredits: number; earnedCredits: number; percent: number };
    }
  | {
      type: 'debts';
      data: Array<{ subjectId: string; code: string; name: string }>;
    }
  | {
      type: 'campus';
      data: Array<{
        id: string;
        type: string;
        name: string;
        description: string | null;
        location: string | null;
        workingHours: string | null;
        department: { name: string } | null;
      }>;
    }
  | { type: 'application'; data: { title: string; body: string } };

export interface AiPendingAction {
  id: string;
  title: string;
  body: string;
  expiresAt: string;
}

export interface AiChatRequest {
  message: string;
  conversationId?: string;
}

export interface AiChatResponse {
  conversationId: string;
  reply: string;
  cards: AiCard[];
  pendingAction?: AiPendingAction;
}

export interface AiConversationSummary {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AiConversationList {
  items: AiConversationSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface AiConversationMessage {
  id: string;
  role: 'USER' | 'ASSISTANT' | 'TOOL';
  content: string;
  createdAt: string;
}

export interface AiConversationDetail extends AiConversationSummary {
  messages: AiConversationMessage[];
}

export interface AiConfirmActionResponse {
  success: true;
  applicationId: string;
}

export interface AiCancelActionResponse {
  success: true;
}
