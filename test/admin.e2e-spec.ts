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
import type {
  OrderDto,
  PaymentPageDto,
  PlacedOrderDto,
} from '../src/ordering/ordering.dto.js';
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
  let managed: RestaurantDetailDto;
  let dish: MenuComponentDto;
  let managedDish: MenuComponentDto;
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
      await request(app.getHttpServer()).get('/api/restaurants').expect(200)
    ).body as RestaurantSummaryDto[];
    const open = async (wanted: string) => {
      const found = list.find(({ name }) => name === wanted);
      return (
        await request(app.getHttpServer())
          .get(`/api/restaurants/${found?.id}`)
          .expect(200)
      ).body as RestaurantDetailDto;
    };
    restaurant = await open('Puzata Khata');
    dish = restaurant.menu.flatMap((section) => section.components)[0];
    managed = await open('Epic Cheeseburger Cafe');
    managedDish = managed.menu.flatMap((section) => section.components)[0];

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
    await asAdmin('patch', `/api/admin/restaurants/${managed.id}`).send({
      isOpen: managed.acceptingOrders,
      opensAt: managed.opensAt,
      closesAt: managed.closesAt,
    });
    await asAdmin('patch', `/api/admin/dishes/${managedDish.id}`).send({
      available: managedDish.available,
    });
    await prisma.order.deleteMany({ where: { customerId } });
    await prisma.user.delete({ where: { id: customerId } });
    await prisma.user.delete({ where: { id: adminId } });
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

  it('returns the money and the points of an order it rejects', async () => {
    const asCustomer = (path: string) =>
      http().post(path).set('Authorization', `Bearer ${customerToken}`);
    const points = async () =>
      (
        await prisma.loyaltyAccount.findUniqueOrThrow({
          where: { userId: customerId },
        })
      ).points;
    const before = await points();
    const { order } = (
      await asCustomer('/api/orders')
        .send({
          restaurantId: restaurant.id,
          items: [{ componentId: dish.id, quantity: 10 }],
          deliveryType: 'PICKUP',
          paymentMethod: 'CARD_ONLINE',
          usePoints: 20,
        })
        .expect(201)
    ).body as PlacedOrderDto;
    const { url } = (
      await asCustomer(`/api/orders/${order.id}/payment`).expect(200)
    ).body as PaymentPageDto;
    await http()
      .post(`/api/test-bank/${url?.split('/').at(-1)}`)
      .send({ approved: true })
      .expect(200);
    await asCustomer(`/api/orders/${order.id}/payment/check`).expect(200);
    expect(await points()).toBe(before - 20);

    await asAdmin('post', `/api/admin/orders/${order.id}/status`)
      .send({ status: 'REJECTED', reason: 'Out of borscht' })
      .expect(200);

    const payment = await prisma.payment.findFirstOrThrow({
      where: { orderId: order.id },
    });
    expect(payment.status).toBe('REFUNDED');
    expect(await points()).toBe(before);
  });

  it('closes a restaurant and changes its hours', async () => {
    await asAdmin('patch', `/api/admin/restaurants/${managed.id}`)
      .send({ isOpen: false, opensAt: '09:30', closesAt: '21:00' })
      .expect(204);

    const after = (
      await http().get(`/api/restaurants/${managed.id}`).expect(200)
    ).body as RestaurantDetailDto;
    expect(after.isOpen).toBe(false);
    expect(after.opensAt).toBe('09:30');
    expect(after.closesAt).toBe('21:00');
  });

  it('refuses hours that are not HH:MM', async () => {
    await asAdmin('patch', `/api/admin/restaurants/${managed.id}`)
      .send({ opensAt: '25:00', closesAt: '21:00' })
      .expect(400);
    await asAdmin('patch', `/api/admin/restaurants/${managed.id}`)
      .send({})
      .expect(400);
  });

  it('takes a dish off the menu', async () => {
    await asAdmin('patch', `/api/admin/dishes/${managedDish.id}`)
      .send({ available: false })
      .expect(204);

    const after = (
      await http().get(`/api/restaurants/${managed.id}`).expect(200)
    ).body as RestaurantDetailDto;
    const changed = after.menu
      .flatMap((section) => section.components)
      .find((component) => component.id === managedDish.id);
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
