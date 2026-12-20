import { Injectable } from '@nestjs/common';
import type { Money } from '../../common/money.js';
import { PaymentGateway, PaymentResult } from '../payment.gateway.js';
import { MockBankApi } from './mock-bank.api.js';

const MERCHANT_ID = 'leleka-demo';

const DECLINE_REASONS: Record<string, string> = {
  '13': 'The bank rejected the amount',
  '25': 'The bank does not know this payment',
  '30': 'The bank rejected the request',
  '51': 'Not enough money on the card',
};

@Injectable()
export class MockBankGatewayAdapter extends PaymentGateway {
  readonly provider = 'mock-bank';

  constructor(private readonly bank: MockBankApi) {
    super();
  }

  async charge(
    orderId: string,
    amount: Money,
    approve: boolean,
  ): Promise<PaymentResult> {
    const response = this.bank.debit(
      MERCHANT_ID,
      amount.kop,
      'UAH',
      orderId,
      approve,
    );
    if (response.responseCode === '00' && response.transactionId !== null) {
      return PaymentResult.approved(response.transactionId);
    }
    return PaymentResult.declined(reasonFor(response.responseCode));
  }

  async refund(paymentRef: string, amount: Money): Promise<void> {
    const response = this.bank.reverse(paymentRef, amount.kop);
    if (response.responseCode !== '00') {
      throw new Error(`Refund failed: ${reasonFor(response.responseCode)}`);
    }
  }
}

function reasonFor(responseCode: string): string {
  return (
    DECLINE_REASONS[responseCode] ??
    `The bank declined the payment (${responseCode})`
  );
}
