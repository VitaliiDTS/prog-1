import { randomUUID } from 'node:crypto';
import {
  type ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { type AuthRequest, Public, Roles } from '../common/auth.js';
import type { Env } from '../common/env.js';
import { AuthGuard } from './auth.guard.js';
import { RolesGuard } from './roles.guard.js';
import { TokenService } from './token.service.js';

class Routes {
  @Public()
  open(): void {}

  closed(): void {}

  @Roles('admin', 'courier')
  staffOnly(): void {}
}

@Public()
class PublicRoutes {
  anything(): void {}
}

function contextFor(
  controller: object,
  handler: (...args: never[]) => unknown,
  request: AuthRequest,
): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

const tokens = new TokenService(
  new JwtService({ secret: 'a'.repeat(32), signOptions: { expiresIn: 60 } }),
  new ConfigService<Env, true>({ JWT_TTL_SECONDS: 60 }),
);
const reflector = new Reflector();

describe('AuthGuard', () => {
  const guard = new AuthGuard(reflector, tokens);
  const closed = (request: AuthRequest) =>
    guard.canActivate(contextFor(Routes, Routes.prototype.closed, request));

  it('lets anyone reach a public route', async () => {
    const request: AuthRequest = { headers: {} };

    await expect(
      guard.canActivate(contextFor(Routes, Routes.prototype.open, request)),
    ).resolves.toBe(true);
  });

  it('lets anyone reach every route of a public controller', async () => {
    const request: AuthRequest = { headers: {} };

    await expect(
      guard.canActivate(
        contextFor(PublicRoutes, PublicRoutes.prototype.anything, request),
      ),
    ).resolves.toBe(true);
  });

  it.each([
    undefined,
    'Bearer',
    'Basic dXNlcjpwYXNz',
    'Bearer not-a-token',
    'Bearer two tokens',
  ])('rejects the authorization header %j', async (authorization) => {
    await expect(closed({ headers: { authorization } })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('attaches the user from a valid token', async () => {
    const user = { id: randomUUID(), role: 'customer' as const };
    const request: AuthRequest = {
      headers: { authorization: `Bearer ${await tokens.issue(user)}` },
    };

    await expect(closed(request)).resolves.toBe(true);
    expect(request.user).toEqual(user);
  });
});

describe('RolesGuard', () => {
  const guard = new RolesGuard(reflector);
  const staffOnly = (request: AuthRequest) =>
    guard.canActivate(contextFor(Routes, Routes.prototype.staffOnly, request));

  it('allows routes without a role list', () => {
    expect(
      guard.canActivate(
        contextFor(Routes, Routes.prototype.closed, { headers: {} }),
      ),
    ).toBe(true);
  });

  it('allows a listed role', () => {
    expect(
      staffOnly({ headers: {}, user: { id: randomUUID(), role: 'courier' } }),
    ).toBe(true);
  });

  it('forbids a role that is not listed', () => {
    expect(() =>
      staffOnly({ headers: {}, user: { id: randomUUID(), role: 'customer' } }),
    ).toThrow(ForbiddenException);
  });

  it('forbids a request without a user', () => {
    expect(() => staffOnly({ headers: {} })).toThrow(ForbiddenException);
  });
});
