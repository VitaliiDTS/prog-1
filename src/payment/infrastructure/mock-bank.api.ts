import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

export interface BankResponse {
  responseCode: string;
  transactionId: string | null;
}

const APPROVED = '00';
const IN_PROGRESS = '09';
const CANCELLED_BY_SHOP = '17';
const NO_ACTION_TAKEN = '21';
const UNKNOWN_TRANSACTION = '25';
const FORMAT_ERROR = '30';
const INVALID_AMOUNT = '13';
const INSUFFICIENT_FUNDS = '51';

@Injectable()
export class MockBankApi {
  private readonly decisions = new Map<string, string>();

  register(
    merchantId: string,
    amountMinor: number,
    currency: string,
    reference: string,
  ): BankResponse {
    if (merchantId === '' || currency !== 'UAH' || reference === '') {
      return { responseCode: FORMAT_ERROR, transactionId: null };
    }
    if (amountMinor <= 0) {
      return { responseCode: INVALID_AMOUNT, transactionId: null };
    }
    return { responseCode: IN_PROGRESS, transactionId: `TXN-${randomUUID()}` };
  }

  decide(transactionId: string, approve: boolean): BankResponse {
    if (!this.knows(transactionId)) {
      return { responseCode: UNKNOWN_TRANSACTION, transactionId };
    }
    if (this.decisions.has(transactionId)) {
      return { responseCode: NO_ACTION_TAKEN, transactionId };
    }
    const responseCode = approve ? APPROVED : INSUFFICIENT_FUNDS;
    this.decisions.set(transactionId, responseCode);
    return { responseCode, transactionId };
  }

  inquire(transactionId: string): BankResponse {
    if (!this.knows(transactionId)) {
      return { responseCode: UNKNOWN_TRANSACTION, transactionId };
    }
    return {
      responseCode: this.decisions.get(transactionId) ?? IN_PROGRESS,
      transactionId,
    };
  }

  annul(transactionId: string): BankResponse {
    const { responseCode } = this.inquire(transactionId);
    if (responseCode !== IN_PROGRESS) {
      return { responseCode: NO_ACTION_TAKEN, transactionId };
    }
    this.decisions.set(transactionId, CANCELLED_BY_SHOP);
    return { responseCode: APPROVED, transactionId };
  }

  reverse(transactionId: string, amountMinor: number): BankResponse {
    if (!this.knows(transactionId)) {
      return { responseCode: UNKNOWN_TRANSACTION, transactionId };
    }
    if (amountMinor <= 0) {
      return { responseCode: INVALID_AMOUNT, transactionId };
    }
    return { responseCode: APPROVED, transactionId };
  }

  private knows(transactionId: string): boolean {
    return transactionId.startsWith('TXN-');
  }
}
