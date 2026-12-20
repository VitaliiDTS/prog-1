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
import type { SessionDto, UserDto } from '../src/identity/identity.dto.js';
import type { OrderDto, PlacedOrderDto } from '../src/ordering/ordering.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

class NoonInKyiv extends Clock {
  now(): Date {
    return new Date('2026-12-15T10:00:00Z');
  }
}

describe('Admin (e2e, seeded database)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminId: string;
  let adminToken: string;
  let customerToken: string;
  let customerId: string;
  let restaurant: RestaurantDetailDto;
  let dish: MenuComponentDto;
  let orderId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Clock)
      .useValue(new NoonInKyiv())
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const staff = {
      email: `staff-${randomUUID()}@example.test`,
      password: 'correct horse',
      name: 'Test Staff',
    };
    const registered = (
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(staff)
        .expect(201)
    ).body as SessionDto;
    adminId = registered.user.id;
    await prisma.user.update({
      where: { id: adminId },
      data: { role: 'ADMIN' },
    });
    const admin = (
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: staff.email, password: staff.password })
        .expect(200)
    ).body as SessionDto;
    adminToken = admin.accessToken;

    const customer = (
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: `board-${randomUUID()}@example.test`,
          password: 'correct horse',
          name: 'Test Board',
        })
        .expect(201)
    ).body as SessionDto;
    customerToken = customer.accessToken;
    customerId = customer.user.id;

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
        .set('Authorization', `Bearer ${customerToken}`)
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
    await prisma.user.delete({ where: { id: adminId } });
    await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: { isOpen: true, opensMinute: 480, closesMinute: 1320 },
    });
    await prisma.menuComponent.update({
      where: { id: dish.id },
      data: { available: true },
    });
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const asAdmin = (method: 'get' | 'post' | 'patch', path: string) =>
    http()[method](path).set('Authorization', `Bearer ${adminToken}`);

  it('keeps everybody but an admin out', async () => {
    await http().get('/api/admin/orders').expect(401);
    await http()
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
    await http()
      .patch(`/api/admin/restaurants/${restaurant.id}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ isOpen: false })
      .expect(403);
  });

  it('shows the newest orders on the board', async () => {
    const board = (await asAdmin('get', '/api/admin/orders').expect(200))
      .body as OrderDto[];

    expect(board.map((order) => order.id)).toContain(orderId);
  });

  it('walks an order through the kitchen', async () => {
    for (const status of ['ACCEPTED', 'PREPARING', 'READY', 'DELIVERED']) {
      const moved = (
        await asAdmin('post', `/api/admin/orders/${orderId}/status`)
          .send({ status })
          .expect(200)
      ).body as OrderDto;
      expect(moved.status).toBe(status);
    }
  });

  it('refuses a step the order cannot take', async () => {
    await asAdmin('post', `/api/admin/orders/${orderId}/status`)
      .send({ status: 'PREPARING' })
      .expect(409);
  });

  it('closes a restaurant and changes its hours', async () => {
    await asAdmin('patch', `/api/admin/restaurants/${restaurant.id}`)
      .send({ isOpen: false, opensAt: '09:30', closesAt: '21:00' })
      .expect(204);

    const after = (
      await http().get(`/api/restaurants/${restaurant.id}`).expect(200)
    ).body as RestaurantDetailDto;
    expect(after.isOpen).toBe(false);
    expect(after.opensAt).toBe('09:30');
    expect(after.closesAt).toBe('21:00');
  });

  it('refuses hours that are not HH:MM', async () => {
    await asAdmin('patch', `/api/admin/restaurants/${restaurant.id}`)
      .send({ opensAt: '25:00', closesAt: '21:00' })
      .expect(400);
    await asAdmin('patch', `/api/admin/restaurants/${restaurant.id}`)
      .send({})
      .expect(400);
  });

  it('takes a dish off the menu', async () => {
    await asAdmin('patch', `/api/admin/dishes/${dish.id}`)
      .send({ available: false })
      .expect(204);

    const after = (
      await http().get(`/api/restaurants/${restaurant.id}`).expect(200)
    ).body as RestaurantDetailDto;
    const changed = after.menu
      .flatMap((section) => section.components)
      .find((component) => component.id === dish.id);
    expect(changed?.available).toBe(false);
  });

  it('answers 404 for a restaurant or a dish that does not exist', async () => {
    await asAdmin('patch', `/api/admin/restaurants/${randomUUID()}`)
      .send({ isOpen: true })
      .expect(404);
    await asAdmin('patch', `/api/admin/dishes/${randomUUID()}`)
      .send({ available: true })
      .expect(404);
  });

  it('lists the users for an admin only', async () => {
    const users = (await asAdmin('get', '/api/users').expect(200))
      .body as UserDto[];

    expect(users.some((user) => user.id === customerId)).toBe(true);
  });
});
