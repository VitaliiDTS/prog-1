import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock.js';
import { OrderingModule } from '../ordering/ordering.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaReviewRepository } from './infrastructure/prisma-review.repository.js';
import { ReviewController } from './review.controller.js';
import { ReviewRepository } from './review.repository.js';
import { ReviewService } from './review.service.js';

@Module({
  imports: [PrismaModule, OrderingModule],
  controllers: [ReviewController],
  providers: [
    ReviewService,
    { provide: Clock, useClass: SystemClock },
    { provide: ReviewRepository, useClass: PrismaReviewRepository },
  ],
  exports: [ReviewService],
})
export class ReviewModule {}
