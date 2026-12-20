import { Injectable } from '@nestjs/common';
import { PaymentGateway } from '../payment/payment.gateway.js';
import type { Order } from './domain/order.js';
import type { PaymentMethod } from './domain/payment-method.js';

export class PaymentOutcome {
  constructor(
    readonly success: boolean,
    readonly message: string,
  ) {}
}

export interface PaymentStrategy {
  readonly method: PaymentMethod;

  pay(order: Order, approve: boolean, at: Date): Promise<PaymentOutcome>;

  refund(order: Order): Promise<void>;
}

export class CardOnlinePayment implements PaymentStrategy {
  readonly method = 'CARD_ONLINE';

  constructor(private readonly gateway: PaymentGateway) {}

  async pay(order: Order, approve: boolean, at: Date): Promise<PaymentOutcome> {
    const result = await this.gateway.charge(
      order.id,
      order.price.total(),
      approve,
    );
    if (result.approved && result.paymentRef !== null) {
      order.confirmPayment(result.paymentRef, at);
      return new PaymentOutcome(true, 'The bank approved the payment');
    }
    const reason = result.declineReason ?? 'The bank declined the payment';
    order.failPayment(reason, at);
    return new PaymentOutcome(false, reason);
  }

  async refund(order: Order): Promise<void> {
    if (order.paymentRef !== null) {
      await this.gateway.refund(order.paymentRef, order.price.total());
    }
  }
}

export class CashOnDelivery implements PaymentStrategy {
  readonly method = 'CASH';

  pay(order: Order, _approve: boolean, at: Date): Promise<PaymentOutcome> {
    order.confirmCash(at);
    return Promise.resolve(
      new PaymentOutcome(true, 'Pay the courier when the order arrives'),
    );
  }

  refund(_order: Order): Promise<void> {
    return Promise.resolve();
  }
}

@Injectable()
export class PaymentStrategies {
  private readonly byMethod: Readonly<Record<PaymentMethod, PaymentStrategy>>;

  constructor(gateway: PaymentGateway) {
    this.byMethod = {
      CARD_ONLINE: new CardOnlinePayment(gateway),
      CASH: new CashOnDelivery(),
    };
  }

  forMethod(method: PaymentMethod): PaymentStrategy {
    return this.byMethod[method];
  }
}
