import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { DomainEvents } from '../events/domain-events.js';
import { LoyaltyService } from '../loyalty/loyalty.service.js';
import {
  ORDER_STATUS_CHANGED,
  type OrderStatusChanged,
} from './order-events.js';
import { OrderRepository } from './order.repository.js';

@Injectable()
export class OrderRewards implements OnModuleInit {
  private readonly logger = new Logger(OrderRewards.name);

  constructor(
    private readonly events: DomainEvents,
    private readonly orders: OrderRepository,
    private readonly loyalty: LoyaltyService,
  ) {}

  onModuleInit(): void {
    this.events.on<OrderStatusChanged>(ORDER_STATUS_CHANGED, async (event) => {
      if (event.status === 'DELIVERED') {
        await this.award(event.orderId);
      }
      if (event.status === 'CANCELLED' || event.status === 'REJECTED') {
        await this.loyalty.refund(event.customerId, event.orderId);
      }
    });
  }

  private async award(orderId: string): Promise<void> {
    const order = await this.orders.findById(orderId);
    if (order === null) {
      return;
    }
    await this.loyalty.award(
      order.customerId,
      order.id,
      order.price.foodSubtotal,
    );
    this.logger.log(`Points awarded for order ${order.id}`);
  }
}
