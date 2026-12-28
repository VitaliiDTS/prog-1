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
import { Money } from '../src/common/money.js';
import type { SessionDto } from '../src/identity/identity.dto.js';
import type { LoyaltyDto, PlusPaymentDto } from '../src/loyalty/loyalty.dto.js';
import { LoyaltyService } from '../src/loyalty/loyalty.service.js';
import type {
  CartQuoteDto,
  PaymentPageDto,
  PlacedOrderDto,
} from '../src/ordering/ordering.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

class NoonInKyiv extends Clock {
  minutesLater = 0;

  now(): Date {
    return new Date(
      Date.parse('2026-12-15T10:00:00Z') + this.minutesLater * 60_000,
    );
  }
}

describe('Loyalty (e2e, seeded database)', () => {
  const clock = new NoonInKyiv();
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let customerId: string;
  let restaurant: RestaurantDetailDto;
  let dish: MenuComponentDto;

  const customer = {
    email: `loyal-${randomUUID()}@example.test`,
    password: 'correct horse',
    name: 'Test Loyal',
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Clock)
      .useValue(clock)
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

  const loyalty = async () =>
    (await authorized('get', '/api/loyalty').expect(200)).body as LoyaltyDto;

  const placeCashOrder = async (usePoints?: number) =>
    (
      await authorized('post', '/api/orders')
        .send({
          restaurantId: restaurant.id,
          items: [{ componentId: dish.id, quantity: 10 }],
          deliveryType: 'PICKUP',
          paymentMethod: 'CASH',
          usePoints,
        })
        .expect(201)
    ).body as PlacedOrderDto;

  const decide = (url: string | null, approved: boolean) =>
    http()
      .post(`/api/test-bank/${url?.split('/').at(-1)}`)
      .send({ approved })
      .expect(200);

  it('asks for a signed-in customer', async () => {
    await http().get('/api/loyalty').expect(401);
  });

  it('starts empty', async () => {
    const view = await loyalty();

    expect(view.points).toBe(0);
    expect(view.regular).toBe(false);
    expect(view.plus).toBe(false);
    expect(view.ordersUntilRegular).toBe(5);
  });

  it('awards points for a delivered order and spends them on the next one', async () => {
    const earned = await placeCashOrder();
    await app
      .get(LoyaltyService)
      .award(customerId, earned.order.id, Money.parse('250'));

    expect((await loyalty()).points).toBe(25);

    const placed = await placeCashOrder(20);

    expect(placed.order.adjustments.map((row) => row.label)).toContain(
      '20 points',
    );
    expect(Number(placed.order.total)).toBeCloseTo(
      Number(placed.order.foodSubtotal) +
        Number(placed.order.serviceFee) +
        Number(placed.order.deliveryFee) -
        20,
      2,
    );
    expect((await loyalty()).points).toBe(5);
  });

  it('gives the points back when the order is cancelled', async () => {
    const placed = await placeCashOrder(5);

    expect((await loyalty()).points).toBe(0);

    await authorized('post', `/api/orders/${placed.order.id}/cancel`)
      .send({})
      .expect(200);

    expect((await loyalty()).points).toBe(5);
  });

  it('gives the points back when the bank declines the card', async () => {
    const placed = (
      await authorized('post', '/api/orders')
        .send({
          restaurantId: restaurant.id,
          items: [{ componentId: dish.id, quantity: 10 }],
          deliveryType: 'PICKUP',
          paymentMethod: 'CARD_ONLINE',
          usePoints: 5,
        })
        .expect(201)
    ).body as PlacedOrderDto;
    expect((await loyalty()).points).toBe(0);

    const path = `/api/orders/${placed.order.id}/payment`;
    const page = (await authorized('post', path).expect(200))
      .body as PaymentPageDto;
    await decide(page.url, false);
    await authorized('post', `${path}/check`).expect(200);

    expect((await loyalty()).points).toBe(5);
  });

  it('never spends more points than the customer has', async () => {
    const placed = await placeCashOrder(1000);

    expect(placed.order.adjustments.map((row) => row.label)).toEqual([
      '5 points',
    ]);
    expect((await loyalty()).points).toBe(0);
  });

  it('sells Leleka Plus and makes standard delivery free', async () => {
    const buyPlus = async (approved: boolean) => {
      const page = (await authorized('post', '/api/loyalty/plus').expect(200))
        .body as PlusPaymentDto;
      await decide(page.url, approved);
      return (await authorized('post', '/api/loyalty/plus/check').expect(200))
        .body as LoyaltyDto;
    };

    expect((await buyPlus(false)).plus).toBe(false);
    clock.minutesLater = 1;
    expect((await buyPlus(true)).plus).toBe(true);
    const payments = await prisma.payment.findMany({
      where: { customerId, orderId: null },
      orderBy: { status: 'asc' },
    });
    expect(payments.map((payment) => payment.status)).toEqual([
      'CHARGED',
      'FAILED',
    ]);

    const quote = (
      await authorized('post', '/api/orders/quote')
        .send({
          restaurantId: restaurant.id,
          items: [{ componentId: dish.id, quantity: 10 }],
          address: {
            text: 'Lviv Polytechnic',
            lat: 49.8355,
            lng: 24.0143,
          },
        })
        .expect(200)
    ).body as CartQuoteDto;

    const standard = quote.options.find((option) => option.type === 'STANDARD');
    expect(quote.loyalty.plus).toBe(true);
    expect(standard?.adjustments.map((row) => row.label)).toContain(
      'Leleka Plus delivery',
    );
    expect(Number(standard?.total)).toBeCloseTo(
      Number(quote.foodSubtotal) + Number(standard?.serviceFee),
      2,
    );
  });

  it('prices a public quote without any loyalty', async () => {
    const quote = (
      await http()
        .post('/api/orders/quote')
        .send({
          restaurantId: restaurant.id,
          items: [{ componentId: dish.id, quantity: 10 }],
        })
        .expect(200)
    ).body as CartQuoteDto;

    expect(quote.loyalty).toEqual({ points: 0, regular: false, plus: false });
    expect(
      quote.options.every((option) => option.adjustments.length === 0),
    ).toBe(true);
  });
});
