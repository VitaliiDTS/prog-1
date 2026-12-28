import { Injectable } from '@nestjs/common';
import type { Money } from '../../common/money.js';
import { PaymentError } from '../payment.errors.js';
import {
  PaymentGateway,
  type PaymentPage,
  type PaymentRequest,
  type PaymentState,
} from '../payment.gateway.js';
import { MockBankApi } from './mock-bank.api.js';

const MERCHANT_ID = 'leleka-demo';

const REASONS: Record<string, string> = {
  '13': 'The bank rejected the amount',
  '17': 'The payment was withdrawn',
  '21': 'The bank has already closed this payment',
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

  async open(request: PaymentRequest): Promise<PaymentPage> {
    const response = this.bank.register(
      MERCHANT_ID,
      request.amount.kop,
      'UAH',
      request.reference,
    );
    if (response.transactionId === null) {
      throw new PaymentError(reasonFor(response.responseCode));
    }
    return {
      paymentRef: response.transactionId,
      url: new URL(
        `/test-bank/${response.transactionId}`,
        request.returnUrl,
      ).toString(),
    };
  }

  async check(paymentRef: string): Promise<PaymentState> {
    const { responseCode } = this.bank.inquire(paymentRef);
    switch (responseCode) {
      case '00':
        return { kind: 'PAID' };
      case '09':
        return { kind: 'WAITING' };
      default:
        return { kind: 'CLOSED', reason: reasonFor(responseCode) };
    }
  }

  async withdraw(paymentRef: string): Promise<void> {
    accepted(this.bank.annul(paymentRef).responseCode);
  }

  async refund(paymentRef: string, amount: Money): Promise<void> {
    accepted(this.bank.reverse(paymentRef, amount.kop).responseCode);
  }
}

function accepted(responseCode: string): void {
  if (responseCode !== '00') {
    throw new PaymentError(reasonFor(responseCode));
  }
}

function reasonFor(responseCode: string): string {
  return (
    REASONS[responseCode] ?? `The bank declined the payment (${responseCode})`
  );
}
