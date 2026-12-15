import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { z } from 'zod';
import { type AuthUser, ROLES } from '../common/auth.js';
import type { Env } from '../common/env.js';

const payloadSchema = z.object({
  sub: z.uuid(),
  role: z.enum(ROLES),
});

@Injectable()
export class TokenService {
  readonly ttlSeconds: number;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService<Env, true>,
  ) {
    this.ttlSeconds = config.get('JWT_TTL_SECONDS', { infer: true });
  }

  issue(user: AuthUser): Promise<string> {
    return this.jwt.signAsync({ sub: user.id, role: user.role });
  }

  async verify(token: string): Promise<AuthUser | null> {
    try {
      const payload = payloadSchema.safeParse(
        await this.jwt.verifyAsync(token),
      );
      return payload.success
        ? { id: payload.data.sub, role: payload.data.role }
        : null;
    } catch {
      return null;
    }
  }
}
