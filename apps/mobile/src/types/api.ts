export type UserRole = 'STUDENT' | 'ADMIN' | 'TEACHER' | 'CURATOR' | 'DEAN_OFFICE';

export type AuthUser = {
  userId: string;
  role: UserRole;
  studentId?: string;
  teacherId?: string;
  email: string;
};

export type AuthenticationResponse = {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: AuthUser;
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
