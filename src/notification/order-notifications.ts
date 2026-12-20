import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { DomainEvents } from '../events/domain-events.js';
import {
  ORDER_STATUS_CHANGED,
  type OrderStatusChanged,
} from '../ordering/order-events.js';
import { NotificationFactories } from './notification-factory.js';
import { NotificationStream } from './notification-stream.js';
import { NotificationRepository } from './notification.repository.js';

@Injectable()
export class OrderNotifications implements OnModuleInit {
  private readonly logger = new Logger(OrderNotifications.name);

  constructor(
    private readonly events: DomainEvents,
    private readonly factories: NotificationFactories,
    private readonly notifications: NotificationRepository,
    private readonly stream: NotificationStream,
  ) {}

  onModuleInit(): void {
    this.events.on<OrderStatusChanged>(ORDER_STATUS_CHANGED, (event) =>
      this.announce(event),
    );
  }

  private async announce(event: OrderStatusChanged): Promise<void> {
    const factory = this.factories.forStatus(event.status);
    if (factory === null) {
      return;
    }
    const stored = await this.notifications.save(factory.create(event));
    this.stream.push(event.customerId, stored);
    this.logger.log(
      `Told ${event.customerId} that ${event.orderId} is ${event.status}`,
    );
  }
}
