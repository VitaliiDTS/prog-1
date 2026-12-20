import { Injectable } from '@nestjs/common';
import type { Notification as NotificationRow } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Notification } from '../domain/notification.js';
import {
  NotificationRepository,
  type StoredNotification,
} from '../notification.repository.js';

@Injectable()
export class PrismaNotificationRepository extends NotificationRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async save(notification: Notification): Promise<StoredNotification> {
    const row = await this.prisma.notification.create({
      data: {
        userId: notification.userId,
        orderId: notification.orderId,
        kind: notification.kind,
        title: notification.title,
        body: notification.body,
        createdAt: notification.createdAt,
      },
    });
    return toStored(row);
  }

  async listFor(userId: string, limit: number): Promise<StoredNotification[]> {
    const rows = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(toStored);
  }

  countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { userId, readAt: null },
    });
  }

  async markRead(userId: string, id: string, at: Date): Promise<boolean> {
    const { count } = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { readAt: at },
    });
    return count > 0;
  }

  async markAllRead(userId: string, at: Date): Promise<number> {
    const { count } = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: at },
    });
    return count;
  }
}

function toStored(row: NotificationRow): StoredNotification {
  return {
    id: row.id,
    orderId: row.orderId,
    kind: row.kind,
    title: row.title,
    body: row.body,
    readAt: row.readAt,
    createdAt: row.createdAt,
  };
}
