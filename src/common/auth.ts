import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';

export const ROLES = ['customer', 'courier', 'admin'] as const;

export type Role = (typeof ROLES)[number];

export interface AuthUser {
  id: string;
  role: Role;
}

export interface AuthRequest {
  headers: { authorization?: string };
  user?: AuthUser;
}

export const IS_PUBLIC_KEY = 'auth:public';
export const ROLES_KEY = 'auth:roles';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const OptionalUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser | undefined =>
    context.switchToHttp().getRequest<AuthRequest>().user,
);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => {
    const { user } = context.switchToHttp().getRequest<AuthRequest>();
    if (user === undefined) {
      throw new UnauthorizedException();
    }
    return user;
  },
);
