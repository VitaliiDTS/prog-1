import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CatalogModule } from '../catalog/catalog.module.js';
import { Clock, SystemClock } from '../common/clock.js';
import { EventsModule } from '../events/events.module.js';
import { LoyaltyModule } from '../loyalty/loyalty.module.js';
import { PaymentModule } from '../payment/payment.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CheckoutFacade } from './checkout.facade.js';
import { OrderValidator } from './domain/order-validator.js';
import { PrismaOrderRepository } from './infrastructure/prisma-order.repository.js';
import { OrderEvents } from './order-events.js';
import { OrderPayments } from './order-payments.js';
import { OrderProgress } from './order-progress.js';
import { OrderRewards } from './order-rewards.js';
import { OrderStream } from './order-stream.js';
import { OrderRepository } from './order.repository.js';
import { AdminOrderController } from './admin-order.controller.js';
import { OrderingController } from './ordering.controller.js';
import { OrderingExceptionFilter } from './ordering.filter.js';
import { OrderingService } from './ordering.service.js';
import { PaymentStrategies } from './payment-strategies.js';

@Module({
  imports: [
    PrismaModule,
    EventsModule,
    CatalogModule,
    PaymentModule,
    LoyaltyModule,
  ],
  controllers: [OrderingController, AdminOrderController],
  providers: [
    CheckoutFacade,
    OrderingService,
    OrderEvents,
    OrderStream,
    OrderPayments,
    OrderProgress,
    OrderRewards,
    PaymentStrategies,
    OrderValidator,
    { provide: Clock, useClass: SystemClock },
    { provide: OrderRepository, useClass: PrismaOrderRepository },
    { provide: APP_FILTER, useClass: OrderingExceptionFilter },
  ],
  exports: [OrderingService, OrderEvents, OrderRepository],
})
export class OrderingModule {}
