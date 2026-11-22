import { request } from './http';
import type {
  StudentDashboardResponse,
  StudentAcademicProfileResponse,
  StudentCurriculumResponse,
  StudentFreeWindowsResponse,
  StudentGpaResponse,
  StudentGradesResponse,
  StudentProfileResponse,
  StudentScheduleLesson,
  StudentScheduleOccurrence
} from '../types/studentApi';

const STUDENT_PREFIX = '/api/v1/student';

function dateRangePath(from: string, to: string): string {
  return `${STUDENT_PREFIX}/schedule?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
}

export function getProfile(): Promise<StudentProfileResponse> {
  return request<StudentProfileResponse>(`${STUDENT_PREFIX}/profile`);
}

export function getDashboard(): Promise<StudentDashboardResponse> {
  return request<StudentDashboardResponse>(`${STUDENT_PREFIX}/dashboard`);
}

export function getSchedule(
  from: string,
  to: string
): Promise<StudentScheduleOccurrence[]> {
  return request<StudentScheduleOccurrence[]>(dateRangePath(from, to));
}

export function getToday(): Promise<StudentScheduleLesson[]> {
  return request<StudentScheduleLesson[]>(`${STUDENT_PREFIX}/schedule/today`);
}

export function getTomorrow(): Promise<StudentScheduleLesson[]> {
  return request<StudentScheduleLesson[]>(`${STUDENT_PREFIX}/schedule/tomorrow`);
}

export function getWeek(): Promise<StudentScheduleOccurrence[]> {
  return request<StudentScheduleOccurrence[]>(`${STUDENT_PREFIX}/schedule/week`);
}

export function getFreeWindows(date: string): Promise<StudentFreeWindowsResponse> {
  return request<StudentFreeWindowsResponse>(
    `${STUDENT_PREFIX}/schedule/free-windows?date=${encodeURIComponent(date)}`
  );
}

export function getGrades(semesterId?: string): Promise<StudentGradesResponse> {
  const query = semesterId ? `?semesterId=${encodeURIComponent(semesterId)}` : '';
  return request<StudentGradesResponse>(`${STUDENT_PREFIX}/grades${query}`);
}

export function getGpa(): Promise<StudentGpaResponse> {
  return request<StudentGpaResponse>(`${STUDENT_PREFIX}/gpa`);
}

export function getCurriculum(): Promise<StudentCurriculumResponse> {
  return request<StudentCurriculumResponse>(`${STUDENT_PREFIX}/curriculum`);
}

export function getAcademicProfile(): Promise<StudentAcademicProfileResponse> {
  return request<StudentAcademicProfileResponse>(`${STUDENT_PREFIX}/academic-profile`);
}
