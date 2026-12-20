import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

export interface BankResponse {
  responseCode: string;
  transactionId: string | null;
  message: string;
}

@Injectable()
export class MockBankApi {
  debit(
    merchantId: string,
    amountMinor: number,
    currency: string,
    reference: string,
    approve: boolean,
  ): BankResponse {
    if (merchantId === '' || currency !== 'UAH' || reference === '') {
      return {
        responseCode: '30',
        transactionId: null,
        message: 'Format error',
      };
    }
    if (amountMinor <= 0) {
      return {
        responseCode: '13',
        transactionId: null,
        message: 'Invalid amount',
      };
    }
    if (!approve) {
      return {
        responseCode: '51',
        transactionId: null,
        message: 'Insufficient funds',
      };
    }
    return {
      responseCode: '00',
      transactionId: `TXN-${randomUUID()}`,
      message: 'Approved',
    };
  }

  reverse(transactionId: string, amountMinor: number): BankResponse {
    if (!transactionId.startsWith('TXN-')) {
      return {
        responseCode: '25',
        transactionId,
        message: 'Unknown transaction',
      };
    }
    if (amountMinor <= 0) {
      return { responseCode: '13', transactionId, message: 'Invalid amount' };
    }
    return { responseCode: '00', transactionId, message: 'Reversed' };
  }
}
