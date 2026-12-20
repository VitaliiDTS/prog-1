import type { Role } from '../common/auth.js';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  passwordHash: string;
}

export type NewUser = Omit<UserRecord, 'id'>;

export class EmailTakenError extends Error {
  constructor(email: string) {
    super(`Email ${email} is already registered`);
  }
}

export abstract class UserRepository {
  abstract findByEmail(email: string): Promise<UserRecord | null>;

  abstract findById(id: string): Promise<UserRecord | null>;

  abstract findAll(): Promise<UserRecord[]>;

  abstract create(user: NewUser): Promise<UserRecord>;

  abstract updateProfile(
    id: string,
    profile: { name: string; phone: string | null },
  ): Promise<UserRecord | null>;
}
