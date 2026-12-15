import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type AuthRequest, type Role, ROLES_KEY } from '../common/auth.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (roles === undefined || roles.length === 0) {
      return true;
    }
    const { user } = context.switchToHttp().getRequest<AuthRequest>();
    if (user === undefined || !roles.includes(user.role)) {
      throw new ForbiddenException();
    }
    return true;
  }
}
