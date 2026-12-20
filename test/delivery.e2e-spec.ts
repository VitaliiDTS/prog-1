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
import type { DeliveryDto } from '../src/delivery/delivery.dto.js';
import type { SessionDto } from '../src/identity/identity.dto.js';
import type { PlacedOrderDto } from '../src/ordering/ordering.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

class NoonInKyiv extends Clock {
  now(): Date {
    return new Date('2026-12-15T10:00:00Z');
  }
}

const polytechnic = { text: 'Bandery St 12', lat: 49.8355, lng: 24.0143 };

describe('Delivery (e2e, seeded database)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let customerId: string;
  let restaurant: RestaurantDetailDto;
  let dish: MenuComponentDto;

  const customer = {
    email: `rider-${randomUUID()}@example.test`,
    password: 'correct horse',
    name: 'Test Rider',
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
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { customerId } });
    await prisma.user.delete({ where: { id: customerId } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const authorized = (method: 'get' | 'post', path: string) =>
    http()[method](path).set('Authorization', `Bearer ${token}`);

  const place = async (deliveryType: 'STANDARD' | 'PICKUP') =>
    (
      await authorized('post', '/api/orders')
        .send({
          restaurantId: restaurant.id,
          items: [{ componentId: dish.id, quantity: 10 }],
          deliveryType,
          paymentMethod: 'CASH',
          ...(deliveryType === 'PICKUP' ? {} : { address: polytechnic }),
        })
        .expect(201)
    ).body as PlacedOrderDto;

  it('draws the way from the restaurant to the address', async () => {
    const placed = await place('STANDARD');

    const plan = (
      await authorized('get', `/api/orders/${placed.order.id}/delivery`).expect(
        200,
      )
    ).body as DeliveryDto;

    expect(plan.restaurant.label).toBe(restaurant.name);
    expect(plan.destination?.label).toBe(polytechnic.text);
    expect(plan.route.length).toBeGreaterThanOrEqual(2);
    expect(plan.route[0]).toEqual([
      plan.restaurant.lng,
      plan.restaurant.lat,
    ]);
    expect(plan.distanceKm).toBeGreaterThan(0);
    expect(plan.courier).toBeNull();
  });

  it('has nowhere to ride for a pickup order', async () => {
    const placed = await place('PICKUP');

    const plan = (
      await authorized('get', `/api/orders/${placed.order.id}/delivery`).expect(
        200,
      )
    ).body as DeliveryDto;

    expect(plan.destination).toBeNull();
    expect(plan.route).toEqual([]);
  });

  it('keeps the way to someone else\u2019s order private', async () => {
    const placed = await place('STANDARD');
    const other = (
      await http()
        .post('/api/auth/register')
        .send({
          email: `peeker-${randomUUID()}@example.test`,
          password: 'correct horse',
          name: 'Test Peeker',
        })
        .expect(201)
    ).body as SessionDto;

    await http()
      .get(`/api/orders/${placed.order.id}/delivery`)
      .set('Authorization', `Bearer ${other.accessToken}`)
      .expect(403);

    await prisma.user.delete({ where: { id: other.user.id } });
  });
});
