import type { Money } from '../common/money.js';

export class PaymentResult {
  private constructor(
    readonly approved: boolean,
    readonly paymentRef: string | null,
    readonly declineReason: string | null,
  ) {}

  static approved(paymentRef: string): PaymentResult {
    return new PaymentResult(true, paymentRef, null);
  }

  static declined(reason: string): PaymentResult {
    return new PaymentResult(false, null, reason);
  }
}

export abstract class PaymentGateway {
  abstract readonly provider: string;

  abstract charge(
    orderId: string,
    amount: Money,
    approve: boolean,
  ): Promise<PaymentResult>;

  abstract refund(paymentRef: string, amount: Money): Promise<void>;
}
