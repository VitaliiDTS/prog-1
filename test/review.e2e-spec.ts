import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type {
  MenuComponentDto,
  RestaurantDetailDto,
  RestaurantSummaryDto,
} from '../src/catalog/catalog.dto.js';
import { Clock } from '../src/common/clock.js';
import type { SessionDto } from '../src/identity/identity.dto.js';
import type { PlacedOrderDto } from '../src/ordering/ordering.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import type {
  OrderReviewDto,
  RestaurantReviewsDto,
  ReviewDto,
} from '../src/review/review.dto.js';

class NoonInKyiv extends Clock {
  now(): Date {
    return new Date('2026-12-15T10:00:00Z');
  }
}

describe('Reviews (e2e, seeded database)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let customerId: string;
  let restaurant: RestaurantDetailDto;
  let dish: MenuComponentDto;
  let orderId: string;

  const customer = {
    email: `critic-${randomUUID()}@example.test`,
    password: 'correct horse',
    name: 'Test Critic',
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Clock)
      .useValue(new NoonInKyiv())
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const session = (
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(customer)
        .expect(201)
    ).body as SessionDto;
    token = session.accessToken;
    customerId = session.user.id;

    const list = (
      await request(app.getHttpServer())
        .get('/api/restaurants?q=Puzata')
        .expect(200)
    ).body as RestaurantSummaryDto[];
    restaurant = (
      await request(app.getHttpServer())
        .get(`/api/restaurants/${list[0].id}`)
        .expect(200)
    ).body as RestaurantDetailDto;
    dish = restaurant.menu.flatMap((section) => section.components)[0];

    const placed = (
      await request(app.getHttpServer())
        .post('/api/orders')
        .set('Authorization', `Bearer ${token}`)
        .send({
          restaurantId: restaurant.id,
          items: [{ componentId: dish.id, quantity: 10 }],
          deliveryType: 'PICKUP',
          paymentMethod: 'CASH',
        })
        .expect(201)
    ).body as PlacedOrderDto;
    orderId = placed.order.id;
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { customerId } });
    await prisma.user.delete({ where: { id: customerId } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const authorized = (method: 'get' | 'post', path: string) =>
    http()[method](path).set('Authorization', `Bearer ${token}`);

  const deliver = () =>
    prisma.order.update({
      where: { id: orderId },
      data: { status: 'DELIVERED' },
    });

  it('asks for a signed-in customer', async () => {
    await http().post(`/api/orders/${orderId}/review`).send({ rating: 5 });
    await http().get(`/api/orders/${orderId}/review`).expect(401);
  });

  it('refuses a review before the order is delivered', async () => {
    await authorized('post', `/api/orders/${orderId}/review`)
      .send({ rating: 5, text: 'Too early' })
      .expect(409);
  });

  it('refuses a rating outside one to five stars', async () => {
    await deliver();

    await authorized('post', `/api/orders/${orderId}/review`)
      .send({ rating: 6 })
      .expect(400);
    await authorized('post', `/api/orders/${orderId}/review`)
      .send({ rating: 0 })
      .expect(400);
  });

  it('writes one review and shows it on the restaurant', async () => {
    await deliver();

    const written = (
      await authorized('post', `/api/orders/${orderId}/review`)
        .send({ rating: 5, text: '  Hot and on time  ' })
        .expect(201)
    ).body as ReviewDto;

    expect(written.text).toBe('Hot and on time');
    expect(written.authorName).toBe(customer.name);

    const mine = (
      await authorized('get', `/api/orders/${orderId}/review`).expect(200)
    ).body as OrderReviewDto;
    expect(mine.review?.id).toBe(written.id);

    const page = (
      await http().get(`/api/restaurants/${restaurant.id}/reviews`).expect(200)
    ).body as RestaurantReviewsDto;
    expect(page.count).toBeGreaterThan(0);
    expect(page.reviews.map((review) => review.id)).toContain(written.id);

    const detail = (
      await http().get(`/api/restaurants/${restaurant.id}`).expect(200)
    ).body as RestaurantDetailDto;
    expect(detail.rating).toEqual({
      average: page.average,
      count: page.count,
    });
  });

  it('takes one review per order', async () => {
    await authorized('post', `/api/orders/${orderId}/review`)
      .send({ rating: 1, text: 'Again' })
      .expect(409);
  });

  it('keeps a stranger away from the order', async () => {
    const other = (
      await http()
        .post('/api/auth/register')
        .send({
          email: `stranger-${randomUUID()}@example.test`,
          password: 'correct horse',
          name: 'Test Stranger',
        })
        .expect(201)
    ).body as SessionDto;

    await http()
      .get(`/api/orders/${orderId}/review`)
      .set('Authorization', `Bearer ${other.accessToken}`)
      .expect(403);

    await prisma.user.delete({ where: { id: other.user.id } });
  });

  it('answers with an empty rating for a restaurant nobody reviewed', async () => {
    const list = (await http().get('/api/restaurants?q=Sushiya').expect(200))
      .body as RestaurantSummaryDto[];

    const page = (
      await http().get(`/api/restaurants/${list[0].id}/reviews`).expect(200)
    ).body as RestaurantReviewsDto;

    expect(page).toEqual({
      restaurantId: list[0].id,
      average: 0,
      count: 0,
      reviews: [],
    });
    expect(list[0].rating).toEqual({ average: 0, count: 0 });
  });
});
