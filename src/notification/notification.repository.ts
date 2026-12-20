import type { Notification } from './domain/notification.js';

export interface StoredNotification {
  id: string;
  orderId: string | null;
  kind: string;
  title: string;
  body: string;
  readAt: Date | null;
  createdAt: Date;
}

export abstract class NotificationRepository {
  abstract save(notification: Notification): Promise<StoredNotification>;

  abstract listFor(
    userId: string,
    limit: number,
  ): Promise<StoredNotification[]>;

  abstract countUnread(userId: string): Promise<number>;

  abstract markRead(userId: string, id: string, at: Date): Promise<boolean>;

  abstract markAllRead(userId: string, at: Date): Promise<number>;
}
