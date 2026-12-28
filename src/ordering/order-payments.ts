import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { DomainEvents } from '../events/domain-events.js';
import { PaymentWatcher } from '../payment/payment-watcher.js';
import {
  ORDER_STATUS_CHANGED,
  type OrderStatusChanged,
} from './order-events.js';
import { OrderRepository } from './order.repository.js';
import { OrderingService } from './ordering.service.js';

@Injectable()
export class OrderPayments implements OnModuleInit {
  private readonly logger = new Logger(OrderPayments.name);

  constructor(
    private readonly events: DomainEvents,
    private readonly orders: OrderRepository,
    private readonly ordering: OrderingService,
    private readonly watcher: PaymentWatcher,
  ) {}

  async onModuleInit(): Promise<void> {
    this.events.on<OrderStatusChanged>(ORDER_STATUS_CHANGED, (event) =>
      this.follow(event),
    );
    for (const id of await this.orders.listAwaitingPayment()) {
      this.awaitPayment(id);
    }
    for (const id of await this.orders.listOwingMoney()) {
      this.retryRefund(id);
    }
  }

  private async follow(event: OrderStatusChanged): Promise<void> {
    if (event.status === 'PENDING_PAYMENT') {
      this.awaitPayment(event.orderId);
    }
    if (event.status === 'CANCELLED' || event.status === 'REJECTED') {
      await this.returnMoney(event.orderId);
    }
  }

  private async returnMoney(orderId: string): Promise<void> {
    try {
      await this.ordering.returnMoney(orderId);
    } catch (error) {
      this.logger.warn(`Order ${orderId} owes a refund: ${String(error)}`);
      this.retryRefund(orderId);
    }
  }

  private awaitPayment(orderId: string): void {
    this.watcher.watch(`payment of ${orderId}`, () =>
      this.ordering.settlePayment(orderId),
    );
  }

  private retryRefund(orderId: string): void {
    this.watcher.watch(`refund of ${orderId}`, async () => {
      await this.ordering.returnMoney(orderId);
      return true;
    });
  }
}
