import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock.js';
import { EventsModule } from '../events/events.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaNotificationRepository } from './infrastructure/prisma-notification.repository.js';
import { NotificationController } from './notification.controller.js';
import { NotificationFactories } from './notification-factory.js';
import { NotificationRepository } from './notification.repository.js';
import { NotificationService } from './notification.service.js';
import { NotificationStream } from './notification-stream.js';
import { OrderNotifications } from './order-notifications.js';

@Module({
  imports: [PrismaModule, EventsModule],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    NotificationStream,
    NotificationFactories,
    OrderNotifications,
    { provide: Clock, useClass: SystemClock },
    { provide: NotificationRepository, useClass: PrismaNotificationRepository },
  ],
})
export class NotificationModule {}
