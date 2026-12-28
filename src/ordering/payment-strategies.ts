import { Injectable } from '@nestjs/common';
import {
  NOT_PAID_IN_TIME,
  PaymentService,
} from '../payment/payment.service.js';
import type { Order } from './domain/order.js';
import type { PaymentMethod } from './domain/payment-method.js';

export interface PaymentStrategy {
  readonly method: PaymentMethod;
  readonly nextStep: string;

  open(order: Order, restaurantName: string): Promise<string | null>;

  settle(order: Order, at: Date): Promise<void>;

  refund(order: Order): Promise<void>;
}

export class CardOnlinePayment implements PaymentStrategy {
  readonly method = 'CARD_ONLINE';
  readonly nextStep = 'Pay for the order on the page of the bank';

  constructor(private readonly payments: PaymentService) {}

  open(order: Order, restaurantName: string): Promise<string> {
    return this.payments.open({
      ...subjectOf(order),
      purpose: `Order ${order.id.slice(0, 8)} at ${restaurantName}`,
      amount: order.price.total(),
    });
  }

  async settle(order: Order, at: Date): Promise<void> {
    const { payment } = await this.payments.settle(subjectOf(order));
    if (payment === null) {
      if (this.payments.isOverdue(order.createdAt)) {
        order.failPayment(NOT_PAID_IN_TIME, at);
      }
      return;
    }
    if (payment.status === 'CHARGED') {
      order.confirmPayment(payment.providerRef, at);
    }
    if (payment.status === 'FAILED') {
      order.failPayment(payment.failReason ?? 'The bank declined it', at);
    }
  }

  refund(order: Order): Promise<void> {
    return this.payments.giveBack(subjectOf(order));
  }
}

export class CashOnDelivery implements PaymentStrategy {
  readonly method = 'CASH';
  readonly nextStep = 'Pay the courier when the order arrives';

  open(): Promise<null> {
    return Promise.resolve(null);
  }

  settle(order: Order, at: Date): Promise<void> {
    order.confirmCash(at);
    return Promise.resolve();
  }

  refund(): Promise<void> {
    return Promise.resolve();
  }
}

@Injectable()
export class PaymentStrategies {
  private readonly byMethod: Readonly<Record<PaymentMethod, PaymentStrategy>>;

  constructor(payments: PaymentService) {
    this.byMethod = {
      CARD_ONLINE: new CardOnlinePayment(payments),
      CASH: new CashOnDelivery(),
    };
  }

  forMethod(method: PaymentMethod): PaymentStrategy {
    return this.byMethod[method];
  }
}

function subjectOf(order: Order): { customerId: string; orderId: string } {
  return { customerId: order.customerId, orderId: order.id };
}
