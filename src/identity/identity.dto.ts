import type { Role } from '../common/auth.js';

export interface UserDto {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
}

export interface SessionDto {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: UserDto;
}
