import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
} from '@nestjs/common';
import { type AuthUser, CurrentUser, Public, Roles } from '../common/auth.js';
import type { SessionDto, UserDto } from './identity.dto.js';
import {
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from './identity.schemas.js';
import type {
  LoginBody,
  RegisterBody,
  UpdateProfileBody,
} from './identity.schemas.js';
import { IdentityService } from './identity.service.js';

@Controller()
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}

  @Public()
  @Post('auth/register')
  register(
    @Body({ schema: registerSchema }) body: RegisterBody,
  ): Promise<SessionDto> {
    return this.identity.register(body);
  }

  @Public()
  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  login(@Body({ schema: loginSchema }) body: LoginBody): Promise<SessionDto> {
    return this.identity.login(body);
  }

  @Get('auth/me')
  me(@CurrentUser() user: AuthUser): Promise<UserDto> {
    return this.identity.profile(user.id);
  }

  @Patch('auth/me')
  updateMe(
    @CurrentUser() user: AuthUser,
    @Body({ schema: updateProfileSchema }) body: UpdateProfileBody,
  ): Promise<UserDto> {
    return this.identity.updateProfile(user.id, body);
  }

  @Roles('admin')
  @Get('users')
  users(): Promise<UserDto[]> {
    return this.identity.listUsers();
  }
}
