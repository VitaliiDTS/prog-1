import { Module } from '@nestjs/common';
import { MockBankApi } from './infrastructure/mock-bank.api.js';
import { MockBankGatewayAdapter } from './infrastructure/mock-bank-gateway.adapter.js';
import { PaymentGateway } from './payment.gateway.js';

@Module({
  providers: [
    MockBankApi,
    { provide: PaymentGateway, useClass: MockBankGatewayAdapter },
  ],
  exports: [PaymentGateway],
})
export class PaymentModule {}
