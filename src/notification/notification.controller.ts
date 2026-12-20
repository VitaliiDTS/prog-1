import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  type MessageEvent,
  Param,
  Post,
  Sse,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { type AuthUser, CurrentUser } from '../common/auth.js';
import type { NotificationsDto } from './notification.dto.js';
import { notificationIdSchema } from './notification.schemas.js';
import { NotificationService } from './notification.service.js';

@Controller()
export class NotificationController {
  constructor(private readonly notifications: NotificationService) {}

  @Get('notifications')
  list(@CurrentUser() user: AuthUser): Promise<NotificationsDto> {
    return this.notifications.listFor(user.id);
  }

  @Sse('notifications/stream')
  stream(@CurrentUser() user: AuthUser): Promise<Observable<MessageEvent>> {
    return this.notifications.streamFor(user.id);
  }

  @Post('notifications/read')
  @HttpCode(HttpStatus.OK)
  readAll(@CurrentUser() user: AuthUser): Promise<NotificationsDto> {
    return this.notifications.markAllRead(user.id);
  }

  @Post('notifications/:id/read')
  @HttpCode(HttpStatus.OK)
  read(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: notificationIdSchema }) id: string,
  ): Promise<NotificationsDto> {
    return this.notifications.markRead(user.id, id);
  }
}
