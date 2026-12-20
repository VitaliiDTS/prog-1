import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Rating } from '../../catalog/catalog.rating.js';
import { Review } from '../domain/review.js';
import { ReviewRepository, type ReviewAuthor } from '../review.repository.js';

interface ReviewRow {
  id: string;
  orderId: string;
  customerId: string;
  restaurantId: string;
  rating: number;
  text: string;
  createdAt: Date;
  customer: { name: string };
}

@Injectable()
export class PrismaReviewRepository extends ReviewRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  nextId(): string {
    return randomUUID();
  }

  async findForOrder(orderId: string): Promise<ReviewAuthor | null> {
    const row = await this.prisma.review.findUnique({
      where: { orderId },
      include: { customer: { select: { name: true } } },
    });
    return row === null ? null : toAuthor(row);
  }

  async save(review: Review): Promise<ReviewAuthor> {
    const row = await this.prisma.review.create({
      include: { customer: { select: { name: true } } },
      data: {
        id: review.id,
        orderId: review.orderId,
        customerId: review.customerId,
        restaurantId: review.restaurantId,
        rating: review.rating,
        text: review.text,
        createdAt: review.createdAt,
      },
    });
    return toAuthor(row);
  }

  async listForRestaurant(
    restaurantId: string,
    limit: number,
  ): Promise<ReviewAuthor[]> {
    const rows = await this.prisma.review.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { customer: { select: { name: true } } },
    });
    return rows.map(toAuthor);
  }

  async ratingOf(restaurantId: string): Promise<Rating> {
    const total = await this.prisma.review.aggregate({
      where: { restaurantId },
      _sum: { rating: true },
      _count: true,
    });
    return new Rating(total._sum.rating ?? 0, total._count);
  }
}

function toAuthor(row: ReviewRow): ReviewAuthor {
  return { review: new Review(row), authorName: row.customer.name };
}
