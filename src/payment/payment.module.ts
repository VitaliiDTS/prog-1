import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { Clock, SystemClock } from '../common/clock.js';
import type { Env } from '../common/env.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { MockBankApi } from './infrastructure/mock-bank.api.js';
import { MockBankGatewayAdapter } from './infrastructure/mock-bank-gateway.adapter.js';
import { MonobankApi } from './infrastructure/monobank.api.js';
import { MonobankGatewayAdapter } from './infrastructure/monobank-gateway.adapter.js';
import { PrismaPaymentRepository } from './infrastructure/prisma-payment.repository.js';
import { PaymentExceptionFilter } from './payment.filter.js';
import { PaymentGateways } from './payment.gateways.js';
import { PaymentRepository } from './payment.repository.js';
import { PaymentService } from './payment.service.js';
import { PaymentWatcher } from './payment-watcher.js';
import { TestBankController } from './test-bank.controller.js';
import { TestBankService } from './test-bank.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [TestBankController],
  providers: [
    MockBankApi,
    MockBankGatewayAdapter,
    {
      provide: PaymentGateways,
      inject: [ConfigService, MockBankGatewayAdapter],
      useFactory: (
        config: ConfigService<Env, true>,
        testBank: MockBankGatewayAdapter,
      ) => {
        const token = config.get('MONOBANK_TOKEN', { infer: true });
        return token === ''
          ? new PaymentGateways(testBank)
          : new PaymentGateways(
              new MonobankGatewayAdapter(new MonobankApi(token)),
              [testBank],
            );
      },
    },
    PaymentService,
    PaymentWatcher,
    TestBankService,
    { provide: Clock, useClass: SystemClock },
    { provide: PaymentRepository, useClass: PrismaPaymentRepository },
    { provide: APP_FILTER, useClass: PaymentExceptionFilter },
  ],
  exports: [PaymentService, PaymentWatcher],
})
export class PaymentModule {}
