import { PaymentError } from './payment.errors.js';
import type { PaymentGateway } from './payment.gateway.js';

export class PaymentGateways {
  constructor(
    readonly current: PaymentGateway,
    private readonly others: readonly PaymentGateway[] = [],
  ) {}

  byProvider(provider: string): PaymentGateway {
    const gateway = [this.current, ...this.others].find(
      (candidate) => candidate.provider === provider,
    );
    if (gateway === undefined) {
      throw new PaymentError(`The bank "${provider}" is not connected`);
    }
    return gateway;
  }
}
