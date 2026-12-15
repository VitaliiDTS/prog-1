import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Env } from '../common/env.js';
import { TokenService } from './token.service.js';

const secret = 'a'.repeat(32);

function tokenService(jwtSecret = secret): TokenService {
  const jwt = new JwtService({
    secret: jwtSecret,
    signOptions: { expiresIn: 60 },
  });
  const config = new ConfigService<Env, true>({ JWT_TTL_SECONDS: 60 });
  return new TokenService(jwt, config);
}

describe('TokenService', () => {
  const user = { id: randomUUID(), role: 'courier' as const };

  afterEach(() => {
    vi.useRealTimers();
  });

  it('issues a token that verifies back to the same user', async () => {
    const tokens = tokenService();

    await expect(tokens.verify(await tokens.issue(user))).resolves.toEqual(
      user,
    );
  });

  it('exposes the token lifetime', () => {
    expect(tokenService().ttlSeconds).toBe(60);
  });

  it('rejects a token signed with another secret', async () => {
    const token = await tokenService('b'.repeat(32)).issue(user);

    await expect(tokenService().verify(token)).resolves.toBeNull();
  });

  it('rejects an expired token', async () => {
    const tokens = tokenService();
    const token = await tokens.issue(user);
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 61_000);

    await expect(tokens.verify(token)).resolves.toBeNull();
  });

  it('rejects a token with an unknown role', async () => {
    const token = await new JwtService({ secret }).signAsync({
      sub: user.id,
      role: 'owner',
    });

    await expect(tokenService().verify(token)).resolves.toBeNull();
  });

  it('rejects text that is not a token', async () => {
    await expect(tokenService().verify('not-a-token')).resolves.toBeNull();
  });
});
