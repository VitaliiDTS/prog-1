import { Injectable } from '@nestjs/common';
import type { Role } from '../../common/auth.js';
import {
  Prisma,
  type User as UserRow,
  type UserRole,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  EmailTakenError,
  type NewUser,
  type UserRecord,
  UserRepository,
} from '../user.repository.js';

const UNIQUE_VIOLATION = 'P2002';
const RECORD_NOT_FOUND = 'P2025';

const toRole: Record<UserRole, Role> = {
  CUSTOMER: 'customer',
  COURIER: 'courier',
  ADMIN: 'admin',
};

const toUserRole: Record<Role, UserRole> = {
  customer: 'CUSTOMER',
  courier: 'COURIER',
  admin: 'ADMIN',
};

@Injectable()
export class PrismaUserRepository extends UserRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row && toRecord(row);
  }

  async findById(id: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row && toRecord(row);
  }

  async findAll(): Promise<UserRecord[]> {
    const rows = await this.prisma.user.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
    return rows.map(toRecord);
  }

  async create(user: NewUser): Promise<UserRecord> {
    try {
      const row = await this.prisma.user.create({
        data: { ...user, role: toUserRole[user.role] },
      });
      return toRecord(row);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        throw new EmailTakenError(user.email);
      }
      throw error;
    }
  }

  async updateProfile(
    id: string,
    profile: { name: string; phone: string | null },
  ): Promise<UserRecord | null> {
    try {
      const row = await this.prisma.user.update({
        where: { id },
        data: profile,
      });
      return toRecord(row);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === RECORD_NOT_FOUND
      ) {
        return null;
      }
      throw error;
    }
  }
}

function toRecord(row: UserRow): UserRecord {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    role: toRole[row.role],
    passwordHash: row.passwordHash,
  };
}
