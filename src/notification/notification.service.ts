import {
  Injectable,
  type MessageEvent,
  NotFoundException,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { Clock } from '../common/clock.js';
import type { NotificationDto, NotificationsDto } from './notification.dto.js';
import { NotificationStream } from './notification-stream.js';
import {
  NotificationRepository,
  type StoredNotification,
} from './notification.repository.js';

const PAGE_SIZE = 20;

@Injectable()
export class NotificationService {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly stream: NotificationStream,
    private readonly clock: Clock,
  ) {}

  async listFor(userId: string): Promise<NotificationsDto> {
    const [items, unread] = await Promise.all([
      this.notifications.listFor(userId, PAGE_SIZE),
      this.notifications.countUnread(userId),
    ]);
    return { items: items.map(toDto), unread };
  }

  async markRead(userId: string, id: string): Promise<NotificationsDto> {
    const found = await this.notifications.markRead(
      userId,
      id,
      this.clock.now(),
    );
    if (!found) {
      throw new NotFoundException(`Notification ${id} not found`);
    }
    return this.listFor(userId);
  }

  async markAllRead(userId: string): Promise<NotificationsDto> {
    await this.notifications.markAllRead(userId, this.clock.now());
    return this.listFor(userId);
  }

  async streamFor(userId: string): Promise<Observable<MessageEvent>> {
    const unread = await this.notifications.countUnread(userId);
    return this.stream.forUser(userId, unread);
  }
}

function toDto(notification: StoredNotification): NotificationDto {
  return {
    id: notification.id,
    orderId: notification.orderId,
    kind: notification.kind,
    title: notification.title,
    body: notification.body,
    read: notification.readAt !== null,
    createdAt: notification.createdAt.toISOString(),
  };
}
