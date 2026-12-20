import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock.js';
import { PaymentModule } from '../payment/payment.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaLoyaltyRepository } from './infrastructure/prisma-loyalty.repository.js';
import { LoyaltyController } from './loyalty.controller.js';
import { LoyaltyRepository } from './loyalty.repository.js';
import { LoyaltyService } from './loyalty.service.js';

@Module({
  imports: [PrismaModule, PaymentModule],
  controllers: [LoyaltyController],
  providers: [
    LoyaltyService,
    { provide: Clock, useClass: SystemClock },
    { provide: LoyaltyRepository, useClass: PrismaLoyaltyRepository },
  ],
  exports: [LoyaltyService],
})
export class LoyaltyModule {}
