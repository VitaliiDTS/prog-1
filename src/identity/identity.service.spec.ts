import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Env } from '../common/env.js';
import { IdentityService } from './identity.service.js';
import { PasswordHasher } from './password-hasher.js';
import { TokenService } from './token.service.js';
import {
  EmailTakenError,
  type NewUser,
  type UserRecord,
  UserRepository,
} from './user.repository.js';

class InMemoryUsers extends UserRepository {
  readonly users: UserRecord[] = [];

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((user) => user.email === email) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.find((user) => user.id === id) ?? null;
  }

  async findAll(): Promise<UserRecord[]> {
    return [...this.users];
  }

  async create(user: NewUser): Promise<UserRecord> {
    if (this.users.some((existing) => existing.email === user.email)) {
      throw new EmailTakenError(user.email);
    }
    const created = { id: randomUUID(), ...user };
    this.users.push(created);
    return created;
  }

  async updateProfile(
    id: string,
    profile: { name: string; phone: string | null },
  ): Promise<UserRecord | null> {
    const user = this.users.find((candidate) => candidate.id === id);
    if (user === undefined) {
      return null;
    }
    Object.assign(user, profile);
    return user;
  }
}

class ReversingHasher extends PasswordHasher {
  readonly checked: string[] = [];

  async hash(password: string): Promise<string> {
    return `hashed:${[...password].reverse().join('')}`;
  }

  async verify(password: string, hash: string): Promise<boolean> {
    this.checked.push(hash);
    return hash === (await this.hash(password));
  }
}

describe('IdentityService', () => {
  let users: InMemoryUsers;
  let hasher: ReversingHasher;
  let tokens: TokenService;
  let service: IdentityService;

  const ann = {
    email: 'ann@example.com',
    password: 'correct horse',
    name: 'Ann',
  };

  beforeEach(() => {
    users = new InMemoryUsers();
    hasher = new ReversingHasher();
    tokens = new TokenService(
      new JwtService({
        secret: 'a'.repeat(32),
        signOptions: { expiresIn: 3600 },
      }),
      new ConfigService<Env, true>({ JWT_TTL_SECONDS: 3600 }),
    );
    service = new IdentityService(users, hasher, tokens);
  });

  it('registers a customer and stores only the password hash', async () => {
    const session = await service.register({ ...ann, phone: '+380671234567' });

    expect(session.user).toEqual({
      id: users.users[0].id,
      email: ann.email,
      name: ann.name,
      phone: '+380671234567',
      role: 'customer',
    });
    expect(session).toMatchObject({ tokenType: 'Bearer', expiresIn: 3600 });
    expect(users.users[0].passwordHash).toBe('hashed:esroh tcerroc');
    await expect(tokens.verify(session.accessToken)).resolves.toEqual({
      id: session.user.id,
      role: 'customer',
    });
  });

  it('refuses a second account with the same email', async () => {
    await service.register(ann);

    await expect(service.register(ann)).rejects.toThrow(ConflictException);
  });

  it('logs in with the right password', async () => {
    const registered = await service.register(ann);

    const session = await service.login({
      email: ann.email,
      password: ann.password,
    });

    expect(session.user.id).toBe(registered.user.id);
  });

  it('refuses a wrong password', async () => {
    await service.register(ann);

    await expect(
      service.login({ email: ann.email, password: 'wrong horse' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('checks a decoy hash for an unknown email', async () => {
    await expect(
      service.login({ email: 'nobody@example.com', password: 'whatever' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(hasher.checked).toHaveLength(1);
  });

  it('returns the profile without the password hash', async () => {
    const { user } = await service.register(ann);

    const profile = await service.profile(user.id);

    expect(profile).toEqual(user);
    expect(profile).not.toHaveProperty('passwordHash');
  });

  it('reports a missing user', async () => {
    await expect(service.profile(randomUUID())).rejects.toThrow(
      NotFoundException,
    );
  });

  it('changes the name and the phone', async () => {
    const session = await service.register(ann);

    const updated = await service.updateProfile(session.user.id, {
      name: 'Ann Smith',
      phone: '+380 97 123 45 67',
    });

    expect(updated.name).toBe('Ann Smith');
    expect(updated.phone).toBe('+380 97 123 45 67');
  });

  it('clears the phone when it comes back empty', async () => {
    const session = await service.register({ ...ann, phone: '+380971234567' });

    const updated = await service.updateProfile(session.user.id, {
      name: 'Ann',
      phone: '',
    });

    expect(updated.phone).toBeNull();
  });

  it('reports a missing user when changing the profile', async () => {
    await expect(
      service.updateProfile(randomUUID(), { name: 'Ghost' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('lists users without password hashes', async () => {
    await service.register(ann);
    await service.register({ ...ann, email: 'bob@example.com', name: 'Bob' });

    const listed = await service.listUsers();

    expect(listed.map((user) => user.email)).toEqual([
      'ann@example.com',
      'bob@example.com',
    ]);
    expect(listed.every((user) => !('passwordHash' in user))).toBe(true);
  });
});
