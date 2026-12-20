import { Injectable } from '@nestjs/common';
import type { DomainEvent } from '../events/domain-events.js';
import { DomainEvents } from '../events/domain-events.js';
import type { DeliveryType } from './domain/delivery-type.js';
import type { Order } from './domain/order.js';
import type { OrderStatus } from './domain/order-status.js';

export type { DeliveryType, OrderStatus };

export const ORDER_STATUS_CHANGED = 'ordering.order-status-changed';

export interface OrderStatusChanged extends DomainEvent {
  readonly name: typeof ORDER_STATUS_CHANGED;
  readonly orderId: string;
  readonly customerId: string;
  readonly restaurantId: string;
  readonly restaurantName: string;
  readonly status: OrderStatus;
  readonly previousStatus: OrderStatus | null;
  readonly deliveryType: DeliveryType;
  readonly etaMinutes: number;
  readonly prepMinutes: number | null;
  readonly closeReason: string | null;
}

@Injectable()
export class OrderEvents {
  constructor(private readonly events: DomainEvents) {}

  statusChanged(
    order: Order,
    restaurantName: string,
    previousStatus: OrderStatus | null,
  ): Promise<void> {
    if (order.status === previousStatus) {
      return Promise.resolve();
    }
    return this.events.publish<OrderStatusChanged>({
      name: ORDER_STATUS_CHANGED,
      at: order.statusChangedAt,
      orderId: order.id,
      customerId: order.customerId,
      restaurantId: order.restaurantId,
      restaurantName,
      status: order.status,
      previousStatus,
      deliveryType: order.deliveryType,
      etaMinutes: order.etaMinutes,
      prepMinutes: order.prepMinutes,
      closeReason: order.closeReason,
    });
  }
}
