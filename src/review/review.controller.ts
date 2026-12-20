import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { type AuthUser, CurrentUser, Public } from '../common/auth.js';
import type {
  OrderReviewDto,
  RestaurantReviewsDto,
  ReviewDto,
} from './review.dto.js';
import { idSchema, leaveReviewSchema } from './review.schemas.js';
import type { LeaveReviewBody } from './review.schemas.js';
import { ReviewService } from './review.service.js';

@Controller()
export class ReviewController {
  constructor(private readonly reviews: ReviewService) {}

  @Public()
  @Get('restaurants/:id/reviews')
  forRestaurant(
    @Param('id', { schema: idSchema }) id: string,
  ): Promise<RestaurantReviewsDto> {
    return this.reviews.forRestaurant(id);
  }

  @Get('orders/:id/review')
  forOrder(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
  ): Promise<OrderReviewDto> {
    return this.reviews.forOrder(id, user);
  }

  @Post('orders/:id/review')
  leave(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: leaveReviewSchema }) body: LeaveReviewBody,
  ): Promise<ReviewDto> {
    return this.reviews.leave(id, user, body);
  }
}
