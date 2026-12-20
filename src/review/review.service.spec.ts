import { ConflictException, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../common/auth.js';
import { Clock } from '../common/clock.js';
import type { OrderView } from '../ordering/order.repository.js';
import type { OrderingService } from '../ordering/ordering.service.js';
import { Rating } from '../catalog/catalog.rating.js';
import type { Review } from './domain/review.js';
import { ReviewRepository, type ReviewAuthor } from './review.repository.js';
import { ReviewService } from './review.service.js';

class FixedClock extends Clock {
  now(): Date {
    return new Date('2026-12-21T12:00:00Z');
  }
}

class FakeReviews extends ReviewRepository {
  readonly written: Review[] = [];
  next = 1;

  nextId(): string {
    return `review-${this.next++}`;
  }

  async findForOrder(orderId: string): Promise<ReviewAuthor | null> {
    const review = this.written.find((row) => row.orderId === orderId);
    return review === undefined ? null : { review, authorName: 'Ann' };
  }

  async save(review: Review): Promise<ReviewAuthor> {
    this.written.push(review);
    return { review, authorName: 'Ann' };
  }

  async listForRestaurant(restaurantId: string): Promise<ReviewAuthor[]> {
    return this.written
      .filter((review) => review.restaurantId === restaurantId)
      .map((review) => ({ review, authorName: 'Ann' }));
  }

  async ratingOf(restaurantId: string): Promise<Rating> {
    const written = this.written.filter(
      (review) => review.restaurantId === restaurantId,
    );
    return new Rating(
      written.reduce((sum, review) => sum + review.rating, 0),
      written.length,
    );
  }
}

describe('ReviewService', () => {
  const ann: AuthUser = { id: 'ann', role: 'customer' };
  let reviews: FakeReviews;
  let status = 'DELIVERED';
  let service: ReviewService;

  const orders = {
    async view(id: string): Promise<OrderView> {
      if (id !== 'order-1') {
        throw new NotFoundException(`Order ${id} not found`);
      }
      return {
        order: {
          id,
          customerId: ann.id,
          restaurantId: 'puzata',
          status,
        },
      } as OrderView;
    },
  } as unknown as OrderingService;

  beforeEach(() => {
    reviews = new FakeReviews();
    status = 'DELIVERED';
    service = new ReviewService(reviews, orders, new FixedClock());
  });

  it('writes a review for a delivered order', async () => {
    const written = await service.leave('order-1', ann, {
      rating: 5,
      text: '  Hot and on time  ',
    });

    expect(written).toEqual({
      id: 'review-1',
      orderId: 'order-1',
      restaurantId: 'puzata',
      authorName: 'Ann',
      rating: 5,
      text: 'Hot and on time',
      createdAt: '2026-12-21T12:00:00.000Z',
    });
  });

  it('takes one review per order', async () => {
    await service.leave('order-1', ann, { rating: 4, text: '' });

    await expect(
      service.leave('order-1', ann, { rating: 1, text: '' }),
    ).rejects.toThrow(ConflictException);
  });

  it('refuses a review before the order is delivered', async () => {
    status = 'DELIVERING';

    await expect(
      service.leave('order-1', ann, { rating: 5, text: '' }),
    ).rejects.toThrow(ConflictException);
  });

  it('leaves an unknown order to the ordering service', async () => {
    await expect(
      service.leave('order-2', ann, { rating: 5, text: '' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('has nothing for an order without a review', async () => {
    expect(await service.forOrder('order-1', ann)).toEqual({ review: null });
  });

  it('counts the restaurant rating', async () => {
    await service.leave('order-1', ann, { rating: 4, text: 'Good' });

    expect(await service.forRestaurant('puzata')).toEqual({
      restaurantId: 'puzata',
      average: 4,
      count: 1,
      reviews: [expect.objectContaining({ text: 'Good' })],
    });
  });

  it('has an empty rating for a restaurant nobody reviewed', async () => {
    expect(await service.forRestaurant('kryivka')).toEqual({
      restaurantId: 'kryivka',
      average: 0,
      count: 0,
      reviews: [],
    });
  });
});
