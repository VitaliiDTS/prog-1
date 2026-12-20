import type { Rating } from '../catalog/catalog.rating.js';
import type { Review } from './domain/review.js';

export interface ReviewAuthor {
  review: Review;
  authorName: string;
}

export abstract class ReviewRepository {
  abstract nextId(): string;

  abstract findForOrder(orderId: string): Promise<ReviewAuthor | null>;

  abstract save(review: Review): Promise<ReviewAuthor>;

  abstract listForRestaurant(
    restaurantId: string,
    limit: number,
  ): Promise<ReviewAuthor[]>;

  abstract ratingOf(restaurantId: string): Promise<Rating>;
}
