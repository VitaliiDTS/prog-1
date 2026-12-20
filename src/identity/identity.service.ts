import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { SessionDto, UserDto } from './identity.dto.js';
import type {
  LoginBody,
  RegisterBody,
  UpdateProfileBody,
} from './identity.schemas.js';
import { PasswordHasher } from './password-hasher.js';
import { TokenService } from './token.service.js';
import {
  EmailTakenError,
  type UserRecord,
  UserRepository,
} from './user.repository.js';

@Injectable()
export class IdentityService {
  private decoyHash?: Promise<string>;

  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterBody): Promise<SessionDto> {
    const passwordHash = await this.hasher.hash(input.password);
    let user: UserRecord;
    try {
      user = await this.users.create({
        email: input.email,
        name: input.name,
        phone: input.phone ?? null,
        role: 'customer',
        passwordHash,
      });
    } catch (error) {
      if (error instanceof EmailTakenError) {
        throw new ConflictException('This email is already registered');
      }
      throw error;
    }
    return this.startSession(user);
  }

  async login(input: LoginBody): Promise<SessionDto> {
    const user = await this.users.findByEmail(input.email);
    const matches = await this.hasher.verify(
      input.password,
      user?.passwordHash ?? (await this.decoy()),
    );
    if (user === null || !matches) {
      throw new UnauthorizedException('Wrong email or password');
    }
    return this.startSession(user);
  }

  async profile(id: string): Promise<UserDto> {
    const user = await this.users.findById(id);
    if (user === null) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return toUserDto(user);
  }

  async updateProfile(id: string, input: UpdateProfileBody): Promise<UserDto> {
    const phone = input.phone?.trim();
    const user = await this.users.updateProfile(id, {
      name: input.name,
      phone: phone === undefined || phone === '' ? null : phone,
    });
    if (user === null) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return toUserDto(user);
  }

  async listUsers(): Promise<UserDto[]> {
    return (await this.users.findAll()).map(toUserDto);
  }

  private async startSession(user: UserRecord): Promise<SessionDto> {
    return {
      accessToken: await this.tokens.issue(user),
      tokenType: 'Bearer',
      expiresIn: this.tokens.ttlSeconds,
      user: toUserDto(user),
    };
  }

  private decoy(): Promise<string> {
    this.decoyHash ??= this.hasher.hash(randomUUID());
    return this.decoyHash;
  }
}

function toUserDto(user: UserRecord): UserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
  };
}
