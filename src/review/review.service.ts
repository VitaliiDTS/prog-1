import { ConflictException, Injectable } from '@nestjs/common';
import { type AuthUser } from '../common/auth.js';
import { Clock } from '../common/clock.js';
import { OrderingService } from '../ordering/ordering.service.js';
import { Review } from './domain/review.js';
import type {
  OrderReviewDto,
  RestaurantReviewsDto,
  ReviewDto,
} from './review.dto.js';
import { type ReviewAuthor, ReviewRepository } from './review.repository.js';
import type { LeaveReviewBody } from './review.schemas.js';

const LIST_SIZE = 20;

@Injectable()
export class ReviewService {
  constructor(
    private readonly reviews: ReviewRepository,
    private readonly orders: OrderingService,
    private readonly clock: Clock,
  ) {}

  async forOrder(orderId: string, user: AuthUser): Promise<OrderReviewDto> {
    await this.orders.view(orderId, user);
    const written = await this.reviews.findForOrder(orderId);
    return { review: written === null ? null : toDto(written) };
  }

  async leave(
    orderId: string,
    user: AuthUser,
    body: LeaveReviewBody,
  ): Promise<ReviewDto> {
    const { order } = await this.orders.view(orderId, user);
    if (order.status !== 'DELIVERED') {
      throw new ConflictException('Only a delivered order can be reviewed');
    }
    if ((await this.reviews.findForOrder(orderId)) !== null) {
      throw new ConflictException('This order has already been reviewed');
    }
    const review = new Review({
      id: this.reviews.nextId(),
      orderId,
      customerId: order.customerId,
      restaurantId: order.restaurantId,
      rating: body.rating,
      text: body.text,
      createdAt: this.clock.now(),
    });
    return toDto(await this.reviews.save(review));
  }

  async forRestaurant(restaurantId: string): Promise<RestaurantReviewsDto> {
    const [rating, written] = await Promise.all([
      this.reviews.ratingOf(restaurantId),
      this.reviews.listForRestaurant(restaurantId, LIST_SIZE),
    ]);
    return {
      restaurantId,
      average: rating.average,
      count: rating.count,
      reviews: written.map(toDto),
    };
  }
}

function toDto({ review, authorName }: ReviewAuthor): ReviewDto {
  return {
    id: review.id,
    orderId: review.orderId,
    restaurantId: review.restaurantId,
    authorName,
    rating: review.rating,
    text: review.text,
    createdAt: review.createdAt.toISOString(),
  };
}
