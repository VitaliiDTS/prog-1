import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type {
  ComboMealDto,
  CreatedDto,
  MenuComponentDto,
  RestaurantDetailDto,
  RestaurantSummaryDto,
} from '../src/catalog/catalog.dto.js';
import { Clock } from '../src/common/clock.js';
import type { SessionDto } from '../src/identity/identity.dto.js';
import type { PlacedOrderDto } from '../src/ordering/ordering.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

class NoonInKyiv extends Clock {
  now(): Date {
    return new Date('2026-12-15T10:00:00Z');
  }
}

const bistro = {
  name: `Test bistro ${randomUUID()}`,
  description: 'Soups and stews',
  address: 'Rynok Square 1, Lviv',
  lat: 49.8419,
  lng: 24.0315,
  cuisines: ['pizza', 'ukrainian'],
  priceLevel: 2,
  minOrder: '100',
  deliveryRadiusKm: 4.5,
  avgPrepMinutes: 25,
  opensAt: '09:00',
  closesAt: '22:00',
  photo: 'pizza-ham',
};

describe('Catalog admin (e2e, seeded database)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let customerToken: string;
  const userIds: string[] = [];
  let restaurantId: string;
  let soupsId: string;
  let combosId: string;
  let soupId: string;
  let stewId: string;
  let lunchId: string;
  let feastId: string;

  const http = () => request(app.getHttpServer());

  const signUp = async (role: 'ADMIN' | 'CUSTOMER') => {
    const account = {
      email: `catalog-${randomUUID()}@example.test`,
      password: 'correct horse',
    };
    const { user } = (
      await http()
        .post('/api/auth/register')
        .send({ ...account, name: 'Test Catalog' })
        .expect(201)
    ).body as SessionDto;
    userIds.push(user.id);
    await prisma.user.update({ where: { id: user.id }, data: { role } });
    const session = (
      await http().post('/api/auth/login').send(account).expect(200)
    ).body as SessionDto;
    return session.accessToken;
  };

  const asAdmin = (method: 'post' | 'patch' | 'delete', path: string) =>
    http()
      [method](`/api/admin/${path}`)
      .set('Authorization', `Bearer ${adminToken}`);

  const add = async (path: string, body: object) =>
    ((await asAdmin('post', path).send(body).expect(201)).body as CreatedDto)
      .id;

  const open = async () =>
    (await http().get(`/api/restaurants/${restaurantId}`).expect(200))
      .body as RestaurantDetailDto;

  const find = async (id: string) =>
    (await open()).menu
      .flatMap((section) => section.components)
      .find((component) => component.id === id) as MenuComponentDto;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Clock)
      .useValue(new NoonInKyiv())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    adminToken = await signUp('ADMIN');
    customerToken = await signUp('CUSTOMER');
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { customerId: { in: userIds } } });
    await prisma.restaurant.deleteMany({ where: { name: bistro.name } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  it('lets only an admin add a restaurant', async () => {
    await http().post('/api/admin/restaurants').send(bistro).expect(401);
    await http()
      .post('/api/admin/restaurants')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(bistro)
      .expect(403);
  });

  it('adds a restaurant that waits for its menu before taking orders', async () => {
    restaurantId = await add('restaurants', bistro);

    expect(await open()).toMatchObject({
      name: bistro.name,
      cuisines: ['Pizza', 'Ukrainian'],
      minOrder: '100.00',
      deliveryRadiusKm: 4.5,
      opensAt: '09:00',
      closesAt: '22:00',
      location: { lat: 49.8419, lng: 24.0315 },
      acceptingOrders: false,
      photo: 'pizza-ham',
      menu: [],
    });
  });

  it('names the fields that are wrong', async () => {
    const response = await asAdmin('post', 'restaurants')
      .send({ ...bistro, name: '', priceLevel: 9 })
      .expect(400);

    const fields = (response.body as { message: string[] }).message.map(
      (line) => line.split(':')[0],
    );
    expect(fields.sort()).toEqual(['name', 'priceLevel']);
    await asAdmin('post', 'restaurants')
      .send({ ...bistro, cuisines: ['martian'] })
      .expect(422);
  });

  it('changes the details of a restaurant', async () => {
    await asAdmin('patch', `restaurants/${restaurantId}`)
      .send({
        isOpen: true,
        cuisines: ['ukrainian'],
        minOrder: '80.50',
        address: 'Svobody Avenue 28, Lviv',
        lat: 49.8441,
        lng: 24.0262,
      })
      .expect(204);

    expect(await open()).toMatchObject({
      name: bistro.name,
      description: bistro.description,
      cuisines: ['Ukrainian'],
      minOrder: '80.50',
      address: 'Svobody Avenue 28, Lviv',
      location: { lat: 49.8441, lng: 24.0262 },
      isOpen: true,
    });
    await asAdmin('patch', `restaurants/${restaurantId}`)
      .send({ address: 'Only the words' })
      .expect(400);
  });

  it('builds a menu of sections, dishes and nested combos', async () => {
    soupsId = await add(`restaurants/${restaurantId}/sections`, {
      name: 'Soups',
    });
    combosId = await add(`restaurants/${restaurantId}/sections`, {
      name: 'Combos',
    });
    const dishes = `restaurants/${restaurantId}/dishes`;
    soupId = await add(dishes, {
      type: 'ITEM',
      sectionId: soupsId,
      name: 'Soup',
      price: '95.50',
      weightGrams: 300,
      photo: 'borscht',
    });
    stewId = await add(dishes, {
      type: 'ITEM',
      sectionId: soupsId,
      name: 'Stew',
      price: '180',
      weightGrams: 350,
    });
    lunchId = await add(dishes, {
      type: 'COMBO',
      sectionId: combosId,
      name: 'Lunch',
      discountPercent: 10,
      parts: [
        { componentId: soupId, quantity: 1 },
        { componentId: stewId, quantity: 1 },
      ],
    });
    feastId = await add(dishes, {
      type: 'COMBO',
      sectionId: combosId,
      name: 'Feast',
      parts: [{ componentId: lunchId, quantity: 2 }],
    });

    const { menu } = await open();
    expect(
      menu.map((section) => [
        section.name,
        section.components.map((component) => component.name),
      ]),
    ).toEqual([
      ['Soups', ['Soup', 'Stew']],
      ['Combos', ['Lunch', 'Feast']],
    ]);
    expect(await find(lunchId)).toMatchObject({
      price: '247.95',
      fullPrice: '275.50',
      weightGrams: 650,
    });
    expect((await find(feastId)).price).toBe('495.90');
    expect((await find(soupId)).photo).toBe('borscht');
    expect((await find(stewId)).photo).toBeNull();
  });

  it('takes a photo away again', async () => {
    await asAdmin('patch', `dishes/${soupId}`)
      .send({ photo: null })
      .expect(204);
    await asAdmin('patch', `restaurants/${restaurantId}`)
      .send({ photo: null })
      .expect(204);

    expect((await find(soupId)).photo).toBeNull();
    expect((await open()).photo).toBeNull();
  });

  it('refuses a section or a part from another restaurant', async () => {
    const [puzata] = (
      await http().get('/api/restaurants?q=Puzata%20Khata').expect(200)
    ).body as RestaurantSummaryDto[];
    const other = (
      await http().get(`/api/restaurants/${puzata.id}`).expect(200)
    ).body as RestaurantDetailDto;
    const [section] = other.menu;

    await asAdmin('post', `restaurants/${restaurantId}/dishes`)
      .send({
        type: 'ITEM',
        sectionId: section.id,
        name: 'Soup',
        price: '95',
      })
      .expect(422);
    await asAdmin('patch', `dishes/${lunchId}`)
      .send({
        parts: [{ componentId: section.components[0].id, quantity: 1 }],
      })
      .expect(422);
  });

  it('changes a dish and the price of every combo around it', async () => {
    await asAdmin('patch', `dishes/${soupId}`)
      .send({
        sectionId: soupsId,
        name: 'Borscht',
        price: '120',
        weightGrams: null,
      })
      .expect(204);

    const [soups] = (await open()).menu;
    expect(soups.components.map((component) => component.name)).toEqual([
      'Borscht',
      'Stew',
    ]);
    expect(await find(lunchId)).toMatchObject({
      price: '270.00',
      weightGrams: null,
    });
    expect((await find(feastId)).price).toBe('540.00');
  });

  it('changes what a combo includes but never lets it contain itself', async () => {
    await asAdmin('patch', `dishes/${lunchId}`)
      .send({ parts: [{ componentId: feastId, quantity: 1 }] })
      .expect(409);
    await asAdmin('patch', `dishes/${lunchId}`)
      .send({
        discountPercent: 0,
        parts: [{ componentId: stewId, quantity: 3 }],
      })
      .expect(204);

    const lunch = (await find(lunchId)) as ComboMealDto;
    expect(lunch.price).toBe('540.00');
    expect(lunch.parts).toHaveLength(1);
    await asAdmin('patch', `dishes/${lunchId}`)
      .send({ price: '1' })
      .expect(422);
  });

  it('moves a dish to the end of another section', async () => {
    await asAdmin('patch', `dishes/${soupId}`)
      .send({ sectionId: combosId })
      .expect(204);

    const [, combos] = (await open()).menu;
    expect(combos.components.map((component) => component.id)).toEqual([
      lunchId,
      feastId,
      soupId,
    ]);
  });

  it('keeps what is still in use', async () => {
    await asAdmin('delete', `sections/${soupsId}`).expect(409);
    await asAdmin('delete', `dishes/${stewId}`).expect(409);

    await http()
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        restaurantId,
        items: [{ componentId: soupId, quantity: 1 }],
        deliveryType: 'PICKUP',
        paymentMethod: 'CASH',
      })
      .expect(201);
    await asAdmin('delete', `restaurants/${restaurantId}`).expect(409);
  });

  it('leaves past orders alone when their dish is deleted', async () => {
    await asAdmin('delete', `dishes/${soupId}`).expect(204);

    const [order] = (
      await http()
        .get('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200)
    ).body as PlacedOrderDto['order'][];
    expect(order.lines.map((line) => [line.name, line.unitPrice])).toEqual([
      ['Borscht', '120.00'],
    ]);
  });

  it('deletes the menu and the restaurant once nothing needs them', async () => {
    await asAdmin('delete', `dishes/${feastId}`).expect(204);
    await asAdmin('delete', `dishes/${lunchId}`).expect(204);
    await asAdmin('delete', `sections/${combosId}`).expect(204);
    await asAdmin('patch', `sections/${soupsId}`)
      .send({ name: 'Hot dishes' })
      .expect(204);
    expect((await open()).menu.map((section) => section.name)).toEqual([
      'Hot dishes',
    ]);

    await prisma.order.deleteMany({ where: { restaurantId } });
    await asAdmin('delete', `restaurants/${restaurantId}`).expect(204);
    await http().get(`/api/restaurants/${restaurantId}`).expect(404);
  });

  it('answers 404 for things that do not exist', async () => {
    const id = randomUUID();

    await asAdmin('delete', `restaurants/${id}`).expect(404);
    await asAdmin('post', `restaurants/${id}/sections`)
      .send({ name: 'Soups' })
      .expect(404);
    await asAdmin('patch', `sections/${id}`)
      .send({ name: 'Soups' })
      .expect(404);
    await asAdmin('delete', `sections/${id}`).expect(404);
    await asAdmin('delete', `dishes/${id}`).expect(404);
  });
});
