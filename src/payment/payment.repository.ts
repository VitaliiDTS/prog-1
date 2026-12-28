import type { Money } from '../common/money.js';

export type PaymentStatus =
  'PENDING' | 'CHARGED' | 'FAILED' | 'REFUNDED' | 'CASH';

export interface PaymentSubject {
  readonly customerId: string;
  readonly orderId: string | null;
}

export interface NewPayment extends PaymentSubject {
  readonly purpose: string;
  readonly amount: Money;
  readonly provider: string;
  readonly providerRef: string;
  readonly pageUrl: string;
  readonly createdAt: Date;
}

export interface Payment extends PaymentSubject {
  readonly id: string;
  readonly purpose: string;
  readonly amount: Money;
  readonly provider: string;
  readonly providerRef: string;
  readonly pageUrl: string | null;
  readonly status: PaymentStatus;
  readonly failReason: string | null;
  readonly createdAt: Date;
}

export abstract class PaymentRepository {
  abstract add(payment: NewPayment): Promise<void>;

  abstract latestByCard(subject: PaymentSubject): Promise<Payment | null>;

  abstract findByRef(
    provider: string,
    providerRef: string,
  ): Promise<Payment | null>;

  abstract listPending(): Promise<Payment[]>;

  abstract move(
    payment: Payment,
    next: PaymentStatus,
    failReason?: string,
  ): Promise<boolean>;
}
