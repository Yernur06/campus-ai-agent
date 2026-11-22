import { request } from './http';
import type { StudentDashboardResponse, StudentProfileResponse } from '../types/studentApi';

const STUDENT_PREFIX = '/api/v1/student';

export function getProfile(): Promise<StudentProfileResponse> {
  return request<StudentProfileResponse>(`${STUDENT_PREFIX}/profile`);
}

export function getDashboard(): Promise<StudentDashboardResponse> {
  return request<StudentDashboardResponse>(`${STUDENT_PREFIX}/dashboard`);
}
