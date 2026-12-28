import { Injectable, NotFoundException } from '@nestjs/common';
import { MockBankApi } from './infrastructure/mock-bank.api.js';
import { MockBankGatewayAdapter } from './infrastructure/mock-bank-gateway.adapter.js';
import { PaymentRepository } from './payment.repository.js';
import { PaymentService } from './payment.service.js';
import type { TestBankPaymentDto } from './test-bank.dto.js';

@Injectable()
export class TestBankService {
  constructor(
    private readonly bank: MockBankApi,
    private readonly gateway: MockBankGatewayAdapter,
    private readonly payments: PaymentRepository,
    private readonly service: PaymentService,
  ) {}

  async show(paymentRef: string): Promise<TestBankPaymentDto> {
    const payment = await this.payments.findByRef(
      this.gateway.provider,
      paymentRef,
    );
    if (payment === null) {
      throw new NotFoundException('The test bank does not know this payment');
    }
    const state = await this.gateway.check(paymentRef);
    return {
      purpose: payment.purpose,
      amount: payment.amount.toString(),
      open: payment.status === 'PENDING' && state.kind === 'WAITING',
      returnUrl: this.service.returnUrlOf(payment),
    };
  }

  async decide(
    paymentRef: string,
    approved: boolean,
  ): Promise<TestBankPaymentDto> {
    const payment = await this.show(paymentRef);
    if (payment.open) {
      this.bank.decide(paymentRef, approved);
    }
    return { ...payment, open: false };
  }
}
