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
import type {
  CartQuoteDto,
  OrderDto,
  PaymentPageDto,
  PlacedOrderDto,
} from '../src/ordering/ordering.dto.js';
import type { TestBankPaymentDto } from '../src/payment/test-bank.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

class NoonInKyiv extends Clock {
  minutesLater = 0;

  now(): Date {
    return new Date(
      Date.parse('2026-12-15T10:00:00Z') + this.minutesLater * 60_000,
    );
  }
}

const polytechnic = { text: 'Bandery St 12', lat: 49.8355, lng: 24.0143 };
const vynnyky = { text: 'Vynnyky', lat: 49.8311, lng: 24.1322 };

describe('Ordering (e2e, seeded database)', () => {
  const clock = new NoonInKyiv();
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let customerId: string;
  let restaurant: RestaurantDetailDto;
  let dish: MenuComponentDto;

  const customer = {
    email: `buyer-${randomUUID()}@example.test`,
    password: 'correct horse',
    name: 'Test Buyer',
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

  const cart = (quantity = 10) => ({
    restaurantId: restaurant.id,
    items: [{ componentId: dish.id, quantity, note: 'No onions, please' }],
  });

  const placeCardOrder = async (quantity = 10) =>
    (
      await authorized('post', '/api/orders')
        .send({
          ...cart(quantity),
          deliveryType: 'STANDARD',
          paymentMethod: 'CARD_ONLINE',
          address: polytechnic,
        })
        .expect(201)
    ).body as PlacedOrderDto;

  const openPayment = async (orderId: string) =>
    (
      (await authorized('post', `/api/orders/${orderId}/payment`).expect(200))
        .body as PaymentPageDto
    ).url;

  const decide = async (orderId: string, approved: boolean) => {
    const url = await openPayment(orderId);
    const paymentRef = url?.split('/').at(-1);
    await http()
      .post(`/api/test-bank/${paymentRef}`)
      .send({ approved })
      .expect(200);
    return (
      await authorized('post', `/api/orders/${orderId}/payment/check`).expect(
        200,
      )
    ).body as OrderDto;
  };

  const paymentOf = (orderId: string) =>
    prisma.payment.findFirstOrThrow({ where: { orderId } });

  it('quotes all three delivery options without signing in', async () => {
    const quote = (
      await http()
        .post('/api/orders/quote')
        .send({ ...cart(), address: polytechnic })
        .expect(200)
    ).body as CartQuoteDto;

    expect(quote.restaurantName).toBe(restaurant.name);
    expect(quote.options.map((option) => option.type)).toEqual([
      'STANDARD',
      'EXPRESS',
      'PICKUP',
    ]);
    const [standard, express, pickup] = quote.options;
    expect(Number(express.deliveryFee) - Number(standard.deliveryFee)).toBe(30);
    expect(express.etaMinutes).toBeLessThan(standard.etaMinutes);
    expect(pickup.deliveryFee).toBe('0.00');
    expect(pickup.available).toBe(true);
  });

  it('marks delivery as unavailable outside the zone', async () => {
    const quote = (
      await http()
        .post('/api/orders/quote')
        .send({ ...cart(), address: vynnyky })
        .expect(200)
    ).body as CartQuoteDto;

    expect(quote.options[0].available).toBe(false);
    expect(quote.options[0].unavailableReason).toContain('outside');
    expect(quote.options[2].available).toBe(true);
  });

  it('needs a signed-in customer to place an order', async () => {
    await http()
      .post('/api/orders')
      .send({
        ...cart(),
        deliveryType: 'PICKUP',
        paymentMethod: 'CASH',
      })
      .expect(401);
  });

  it('places a cash pickup order straight away', async () => {
    const placed = (
      await authorized('post', '/api/orders')
        .send({ ...cart(), deliveryType: 'PICKUP', paymentMethod: 'CASH' })
        .expect(201)
    ).body as PlacedOrderDto;

    expect(placed.paid).toBe(true);
    expect(placed.order.status).toBe('PLACED');
    expect(placed.order.address).toBeNull();
    expect(placed.order.deliveryFee).toBe('0.00');
    expect(placed.order.history.map((entry) => entry.status)).toEqual([
      'PENDING_PAYMENT',
      'PLACED',
    ]);
  });

  it('takes the price from the database, not from the client', async () => {
    const placed = await placeCardOrder();
    const expected = Number(dish.price) * 10;

    expect(placed.order.foodSubtotal).toBe(expected.toFixed(2));
    expect(placed.order.lines[0].unitPrice).toBe(dish.price);
    expect(placed.order.lines[0].note).toBe('No onions, please');
    expect(placed.order.status).toBe('PENDING_PAYMENT');
    expect(placed.order.needsPayment).toBe(true);
  });

  it('opens one page of the bank for one order', async () => {
    const placed = await placeCardOrder();

    const url = await openPayment(placed.order.id);
    const again = await openPayment(placed.order.id);

    expect(url).toContain('/test-bank/TXN-');
    expect(again).toBe(url);
    const page = (
      await http()
        .get(`/api/test-bank/${url?.split('/').at(-1)}`)
        .expect(200)
    ).body as TestBankPaymentDto;
    expect(page).toMatchObject({
      purpose: `Order ${placed.order.id.slice(0, 8)} at ${restaurant.name}`,
      amount: placed.order.total,
      open: true,
    });
    expect(page.returnUrl).toContain(`/pay/return/${placed.order.id}`);
  });

  it('believes the bank, not the browser', async () => {
    const placed = await placeCardOrder();
    await openPayment(placed.order.id);

    const checked = (
      await authorized('post', `/api/orders/${placed.order.id}/payment/check`)
        .send({ approved: true })
        .expect(200)
    ).body as OrderDto;

    expect(checked.status).toBe('PENDING_PAYMENT');
  });

  it('places the order when the test bank approves the payment', async () => {
    const placed = await placeCardOrder();

    const paid = await decide(placed.order.id, true);

    expect(paid.status).toBe('PLACED');
    expect(paid.needsPayment).toBe(false);
    expect(paid.history.map((entry) => entry.status)).toEqual([
      'PENDING_PAYMENT',
      'PLACED',
    ]);
    expect((await paymentOf(placed.order.id)).status).toBe('CHARGED');
    expect(await openPayment(placed.order.id)).toBeNull();
  });

  it('cancels the order when the test bank declines the payment', async () => {
    const placed = await placeCardOrder();

    const declined = await decide(placed.order.id, false);

    expect(declined.status).toBe('CANCELLED');
    expect(declined.closeReason).toBe('Not enough money on the card');
    expect((await paymentOf(placed.order.id)).status).toBe('FAILED');
  });

  it('cancels an order nobody has paid for in fifteen minutes', async () => {
    const opened = await placeCardOrder();
    await openPayment(opened.order.id);
    const forgotten = await placeCardOrder();
    clock.minutesLater = 16;

    try {
      for (const { order } of [opened, forgotten]) {
        const late = (
          await authorized(
            'post',
            `/api/orders/${order.id}/payment/check`,
          ).expect(200)
        ).body as OrderDto;
        expect(late.status).toBe('CANCELLED');
        expect(late.closeReason).toBe('The payment was not made in time');
      }
    } finally {
      clock.minutesLater = 0;
    }
  });

  it('keeps strangers away from the payment of an order', async () => {
    const placed = await placeCardOrder();

    await http().post(`/api/orders/${placed.order.id}/payment`).expect(401);
    await http().get('/api/test-bank/not-a-payment').expect(400);
    await http().get(`/api/test-bank/TXN-${randomUUID()}`).expect(404);
  });

  it('refuses a cart below the minimum order', async () => {
    await authorized('post', '/api/orders')
      .send({
        ...cart(1),
        deliveryType: 'PICKUP',
        paymentMethod: 'CASH',
      })
      .expect(422);
  });

  it('refuses delivery outside the zone', async () => {
    const response = await authorized('post', '/api/orders')
      .send({
        ...cart(),
        deliveryType: 'STANDARD',
        paymentMethod: 'CASH',
        address: vynnyky,
      })
      .expect(422);

    expect(response.body).toMatchObject({ problem: 'OUT_OF_DELIVERY_ZONE' });
  });

  it('rejects a body that mixes pickup with an address', async () => {
    await authorized('post', '/api/orders')
      .send({
        ...cart(),
        deliveryType: 'PICKUP',
        paymentMethod: 'CASH',
        address: polytechnic,
      })
      .expect(400);
  });

  it('lets the customer cancel a paid order and refuses it twice', async () => {
    const placed = await placeCardOrder();
    await decide(placed.order.id, true);

    const cancelled = (
      await authorized('post', `/api/orders/${placed.order.id}/cancel`)
        .send({ reason: 'Changed my mind' })
        .expect(200)
    ).body as OrderDto;

    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.closeReason).toBe('Changed my mind');
    expect((await paymentOf(placed.order.id)).status).toBe('REFUNDED');
    await authorized('post', `/api/orders/${placed.order.id}/cancel`)
      .send({})
      .expect(409);
  });

  it('shows the customer only their own orders', async () => {
    const orders = (await authorized('get', '/api/orders').expect(200))
      .body as OrderDto[];

    expect(orders.length).toBeGreaterThan(0);
    expect(orders[0].createdAt >= orders[orders.length - 1].createdAt).toBe(
      true,
    );

    const other = (
      await http()
        .post('/api/auth/register')
        .send({
          email: `stranger-${randomUUID()}@example.test`,
          password: 'correct horse',
          name: 'Stranger',
        })
        .expect(201)
    ).body as SessionDto;
    await http()
      .get(`/api/orders/${orders[0].id}`)
      .set('Authorization', `Bearer ${other.accessToken}`)
      .expect(403);
    await prisma.user.delete({ where: { id: other.user.id } });
  });
});
