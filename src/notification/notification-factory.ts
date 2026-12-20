import { Injectable } from '@nestjs/common';
import type {
  OrderStatus,
  OrderStatusChanged,
} from '../ordering/order-events.js';
import { Notification } from './domain/notification.js';

export abstract class OrderNotificationFactory {
  abstract readonly status: OrderStatus;

  abstract create(event: OrderStatusChanged): Notification;

  protected notification(
    event: OrderStatusChanged,
    title: string,
    body: string,
  ): Notification {
    return new Notification(
      event.customerId,
      event.orderId,
      event.status,
      title,
      body,
      event.at,
    );
  }
}

class OrderPlaced extends OrderNotificationFactory {
  readonly status = 'PLACED';

  create(event: OrderStatusChanged): Notification {
    return this.notification(
      event,
      'We have your order',
      `${event.restaurantName} is looking at it now. You will hear from us in a moment.`,
    );
  }
}

class OrderAccepted extends OrderNotificationFactory {
  readonly status = 'ACCEPTED';

  create(event: OrderStatusChanged): Notification {
    const minutes = event.prepMinutes;
    return this.notification(
      event,
      `${event.restaurantName} accepted your order`,
      minutes === null
        ? 'The kitchen will start cooking shortly.'
        : `The kitchen needs about ${minutes} minutes to cook it.`,
    );
  }
}

class OrderPreparing extends OrderNotificationFactory {
  readonly status = 'PREPARING';

  create(event: OrderStatusChanged): Notification {
    return this.notification(
      event,
      'Your food is being cooked',
      `${event.restaurantName} started on your order.`,
    );
  }
}

class OrderReady extends OrderNotificationFactory {
  readonly status = 'READY';

  create(event: OrderStatusChanged): Notification {
    return event.deliveryType === 'PICKUP'
      ? this.notification(
          event,
          'Ready to collect',
          `Your order is waiting for you at ${event.restaurantName}.`,
        )
      : this.notification(
          event,
          'Your order is ready',
          'A courier is picking it up right now.',
        );
  }
}

class OrderDelivering extends OrderNotificationFactory {
  readonly status = 'DELIVERING';

  create(event: OrderStatusChanged): Notification {
    return this.notification(
      event,
      'The courier is on the way',
      'You can follow the delivery on the order page.',
    );
  }
}

class OrderDelivered extends OrderNotificationFactory {
  readonly status = 'DELIVERED';

  create(event: OrderStatusChanged): Notification {
    return event.deliveryType === 'PICKUP'
      ? this.notification(
          event,
          'Enjoy your meal',
          `You collected your order at ${event.restaurantName}.`,
        )
      : this.notification(
          event,
          'Enjoy your meal',
          `Your order from ${event.restaurantName} has arrived.`,
        );
  }
}

class OrderCancelled extends OrderNotificationFactory {
  readonly status = 'CANCELLED';

  create(event: OrderStatusChanged): Notification {
    return this.notification(
      event,
      'Your order was cancelled',
      event.closeReason ?? 'Nothing else will be charged for it.',
    );
  }
}

class OrderRejected extends OrderNotificationFactory {
  readonly status = 'REJECTED';

  create(event: OrderStatusChanged): Notification {
    return this.notification(
      event,
      `${event.restaurantName} could not take your order`,
      event.closeReason ?? 'Anything you paid goes back to your card.',
    );
  }
}

@Injectable()
export class NotificationFactories {
  private readonly byStatus: ReadonlyMap<
    OrderStatus,
    OrderNotificationFactory
  > = new Map(
    [
      new OrderPlaced(),
      new OrderAccepted(),
      new OrderPreparing(),
      new OrderReady(),
      new OrderDelivering(),
      new OrderDelivered(),
      new OrderCancelled(),
      new OrderRejected(),
    ].map((factory) => [factory.status, factory]),
  );

  forStatus(status: OrderStatus): OrderNotificationFactory | null {
    return this.byStatus.get(status) ?? null;
  }
}
