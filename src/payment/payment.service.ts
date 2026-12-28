import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import type { Env } from '../common/env.js';
import type { Money } from '../common/money.js';
import type { PaymentState } from './payment.gateway.js';
import { PaymentGateways } from './payment.gateways.js';
import {
  type Payment,
  PaymentRepository,
  type PaymentSubject,
} from './payment.repository.js';

export const PAYMENT_WINDOW_SECONDS = 15 * 60;
export const NOT_PAID_IN_TIME = 'The payment was not made in time';

const WITHDRAWN = 'The payment was withdrawn';

export interface PaymentOrder extends PaymentSubject {
  readonly purpose: string;
  readonly amount: Money;
}

export interface Settlement {
  readonly payment: Payment | null;
  readonly changed: boolean;
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);
  private readonly webOrigin: string;

  constructor(
    private readonly gateways: PaymentGateways,
    private readonly payments: PaymentRepository,
    private readonly clock: Clock,
    config: ConfigService<Env, true>,
  ) {
    this.webOrigin = config.get('WEB_ORIGIN', { infer: true });
  }

  async open(order: PaymentOrder): Promise<string> {
    const running = await this.payments.latestByCard(order);
    if (running?.status === 'PENDING' && running.pageUrl !== null) {
      return running.pageUrl;
    }
    const gateway = this.gateways.current;
    const page = await gateway.open({
      reference: order.orderId ?? order.customerId,
      purpose: order.purpose,
      amount: order.amount,
      returnUrl: this.returnUrlOf(order),
      validSeconds: PAYMENT_WINDOW_SECONDS,
    });
    await this.payments.add({
      customerId: order.customerId,
      orderId: order.orderId,
      purpose: order.purpose,
      amount: order.amount,
      provider: gateway.provider,
      providerRef: page.paymentRef,
      pageUrl: page.url,
      createdAt: this.clock.now(),
    });
    return page.url;
  }

  async settle(subject: PaymentSubject): Promise<Settlement> {
    const payment = await this.payments.latestByCard(subject);
    if (payment === null || payment.status !== 'PENDING') {
      return { payment, changed: false };
    }
    const state = await this.gateways
      .byProvider(payment.provider)
      .check(payment.providerRef);
    return this.apply(payment, state);
  }

  async giveBack(subject: PaymentSubject): Promise<void> {
    const { payment } = await this.settle(subject);
    if (payment === null) {
      return;
    }
    const gateway = this.gateways.byProvider(payment.provider);
    if (payment.status === 'PENDING') {
      await gateway.withdraw(payment.providerRef);
      await this.payments.move(payment, 'FAILED', WITHDRAWN);
    }
    if (payment.status === 'CHARGED') {
      await gateway.refund(payment.providerRef, payment.amount);
      await this.payments.move(payment, 'REFUNDED');
      this.logger.log(
        `Returned ${payment.amount} UAH for "${payment.purpose}"`,
      );
    }
  }

  async awaitingWithoutOrder(): Promise<string[]> {
    const pending = await this.payments.listPending();
    return pending
      .filter((payment) => payment.orderId === null)
      .map((payment) => payment.customerId);
  }

  isOverdue(since: Date): boolean {
    const age = this.clock.now().getTime() - since.getTime();
    return age > PAYMENT_WINDOW_SECONDS * 1000;
  }

  returnUrlOf(subject: PaymentSubject): string {
    return new URL(
      `/pay/return/${subject.orderId ?? 'plus'}`,
      this.webOrigin,
    ).toString();
  }

  private async apply(
    payment: Payment,
    state: PaymentState,
  ): Promise<Settlement> {
    if (state.kind === 'PAID') {
      return this.close(payment, 'CHARGED', null);
    }
    if (state.kind === 'CLOSED') {
      return this.close(payment, 'FAILED', state.reason);
    }
    if (this.isOverdue(payment.createdAt) && (await this.withdrawn(payment))) {
      return this.close(payment, 'FAILED', NOT_PAID_IN_TIME);
    }
    return { payment, changed: false };
  }

  private async close(
    payment: Payment,
    status: 'CHARGED' | 'FAILED',
    failReason: string | null,
  ): Promise<Settlement> {
    const changed = await this.payments.move(
      payment,
      status,
      failReason ?? undefined,
    );
    return { payment: { ...payment, status, failReason }, changed };
  }

  private async withdrawn(payment: Payment): Promise<boolean> {
    try {
      await this.gateways
        .byProvider(payment.provider)
        .withdraw(payment.providerRef);
      return true;
    } catch (error) {
      this.logger.warn(
        `Could not withdraw "${payment.purpose}": ${String(error)}`,
      );
      return false;
    }
  }
}
