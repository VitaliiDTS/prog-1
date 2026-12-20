import { Injectable, type MessageEvent } from '@nestjs/common';
import {
  filter,
  interval,
  map,
  merge,
  type Observable,
  startWith,
  Subject,
} from 'rxjs';
import type { StoredNotification } from './notification.repository.js';

const HEARTBEAT_MS = 25_000;

interface Delivery {
  userId: string;
  notification: StoredNotification;
}

@Injectable()
export class NotificationStream {
  private readonly deliveries = new Subject<Delivery>();

  push(userId: string, notification: StoredNotification): void {
    this.deliveries.next({ userId, notification });
  }

  forUser(userId: string, unread: number): Observable<MessageEvent> {
    const notifications = this.deliveries.pipe(
      filter((delivery) => delivery.userId === userId),
      map((delivery): MessageEvent => ({
        type: 'notification',
        data: toMessage(delivery.notification),
      })),
    );
    const heartbeats = interval(HEARTBEAT_MS).pipe(
      map((): MessageEvent => ({ type: 'heartbeat', data: {} })),
    );
    return merge(notifications, heartbeats).pipe(
      startWith<MessageEvent>({ type: 'unread', data: { unread } }),
    );
  }
}

function toMessage(notification: StoredNotification): Record<string, unknown> {
  return {
    id: notification.id,
    orderId: notification.orderId,
    kind: notification.kind,
    title: notification.title,
    body: notification.body,
    createdAt: notification.createdAt.toISOString(),
  };
}
