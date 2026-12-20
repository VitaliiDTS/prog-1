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
import type { NotificationsDto } from '../src/notification/notification.dto.js';
import type { OrderDto, PlacedOrderDto } from '../src/ordering/ordering.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

class NoonInKyiv extends Clock {
  now(): Date {
    return new Date('2026-12-15T10:00:00Z');
  }
}

describe('Notifications (e2e, seeded database)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let customerId: string;
  let restaurant: RestaurantDetailDto;
  let dish: MenuComponentDto;

  const customer = {
    email: `watcher-${randomUUID()}@example.test`,
    password: 'correct horse',
    name: 'Test Watcher',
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

  const placeCashOrder = async () =>
    (
      await authorized('post', '/api/orders')
        .send({
          restaurantId: restaurant.id,
          items: [{ componentId: dish.id, quantity: 10 }],
          deliveryType: 'PICKUP',
          paymentMethod: 'CASH',
        })
        .expect(201)
    ).body as PlacedOrderDto;

  const notifications = async () =>
    (await authorized('get', '/api/notifications').expect(200))
      .body as NotificationsDto;

  it('asks for a signed-in customer', async () => {
    await http().get('/api/notifications').expect(401);
  });

  it('writes a notification when an order is placed', async () => {
    const placed = await placeCashOrder();

    const inbox = await notifications();

    expect(inbox.unread).toBeGreaterThan(0);
    expect(inbox.items[0].kind).toBe('PLACED');
    expect(inbox.items[0].orderId).toBe(placed.order.id);
    expect(inbox.items[0].read).toBe(false);
    expect(inbox.items[0].title).toBe('We have your order');
  });

  it('marks one notification as read', async () => {
    const inbox = await notifications();
    const unreadBefore = inbox.unread;

    const updated = (
      await authorized(
        'post',
        `/api/notifications/${inbox.items[0].id}/read`,
      ).expect(200)
    ).body as NotificationsDto;

    expect(updated.unread).toBe(unreadBefore - 1);
    expect(updated.items[0].read).toBe(true);
  });

  it('marks everything as read at once', async () => {
    await placeCashOrder();

    const updated = (
      await authorized('post', '/api/notifications/read').expect(200)
    ).body as NotificationsDto;

    expect(updated.unread).toBe(0);
    expect(updated.items.every((item) => item.read)).toBe(true);
  });

  it('does not read a notification that belongs to nobody', async () => {
    await authorized('post', `/api/notifications/${randomUUID()}/read`).expect(
      404,
    );
  });

  it('streams the status of a finished order and closes', async () => {
    const placed = await placeCashOrder();
    const cancelled = (
      await authorized('post', `/api/orders/${placed.order.id}/cancel`)
        .send({ reason: 'Changed my mind' })
        .expect(200)
    ).body as OrderDto;

    const response = await authorized(
      'get',
      `/api/orders/${cancelled.id}/stream`,
    ).expect(200);

    expect(response.headers['content-type']).toContain('text/event-stream');
    expect(response.text).toContain('event: status');
    expect(response.text).toContain('"status":"CANCELLED"');
  });

  it('keeps the stream of someone else\u2019s order closed', async () => {
    const placed = await placeCashOrder();
    const other = (
      await http()
        .post('/api/auth/register')
        .send({
          email: `nosy-${randomUUID()}@example.test`,
          password: 'correct horse',
          name: 'Test Stranger',
        })
        .expect(201)
    ).body as SessionDto;

    await http()
      .get(`/api/orders/${placed.order.id}/stream`)
      .set('Authorization', `Bearer ${other.accessToken}`)
      .expect(403);

    await prisma.user.delete({ where: { id: other.user.id } });
  });
});
