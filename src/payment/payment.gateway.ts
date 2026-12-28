import type { Money } from '../common/money.js';

export interface PaymentRequest {
  readonly reference: string;
  readonly purpose: string;
  readonly amount: Money;
  readonly returnUrl: string;
  readonly validSeconds: number;
}

export interface PaymentPage {
  readonly paymentRef: string;
  readonly url: string;
}

export type PaymentState =
  | { readonly kind: 'WAITING' }
  | { readonly kind: 'PAID' }
  | { readonly kind: 'CLOSED'; readonly reason: string };

export abstract class PaymentGateway {
  abstract readonly provider: string;

  abstract open(request: PaymentRequest): Promise<PaymentPage>;

  abstract check(paymentRef: string): Promise<PaymentState>;

  abstract withdraw(paymentRef: string): Promise<void>;

  abstract refund(paymentRef: string, amount: Money): Promise<void>;
}
