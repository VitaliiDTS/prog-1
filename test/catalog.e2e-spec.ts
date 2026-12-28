import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { restaurants as seeds } from '../prisma/catalog-data.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type {
  ComboMealDto,
  MenuItemDto,
  RestaurantDetailDto,
  RestaurantSummaryDto,
} from '../src/catalog/catalog.dto.js';
import { Clock } from '../src/common/clock.js';

class HalfPastElevenInKyiv extends Clock {
  now(): Date {
    return new Date('2026-12-15T09:30:00Z');
  }
}

const seeded = new Set(seeds.map((seed) => seed.name));

const lvivPolytechnic = '?lat=49.8355&lng=24.0143';

describe('Catalog (e2e, seeded database)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Clock)
      .useValue(new HalfPastElevenInKyiv())
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);

  const listRestaurants = async (query = '') =>
    (
      (await get(`/api/restaurants${query}`).expect(200))
        .body as RestaurantSummaryDto[]
    ).filter((restaurant) => seeded.has(restaurant.name));

  const names = (restaurants: RestaurantSummaryDto[]) =>
    restaurants.map((restaurant) => restaurant.name);

  it('lists the seeded restaurants by name', async () => {
    expect(names(await listRestaurants())).toEqual([
      'Avocado',
      'Ayda',
      'Epic Cheeseburger Cafe',
      'Khinkalnia',
      'LA Piec',
      'Lviv Croissants',
      'Lviv Handmade Chocolate',
      'Magic Bowls',
      'Na Mangal Kebab House',
      'Puzata Khata',
      'RAMEN MO',
      'Rebernya pid Arsenalom',
      'SHOco',
      'Sushiya',
      'Tretie Mistse',
    ]);
  });

  it('filters by cuisine, price level and name', async () => {
    expect(names(await listRestaurants('?cuisine=pizza'))).toEqual(['LA Piec']);
    expect(names(await listRestaurants('?priceLevel=1'))).toEqual([
      'Lviv Croissants',
      'Na Mangal Kebab House',
      'Puzata Khata',
    ]);
    expect(names(await listRestaurants('?q=sushi'))).toEqual(['Sushiya']);
  });

  it('treats search wildcards as plain text', async () => {
    expect(await listRestaurants('?q=%25')).toEqual([]);
  });

  it('reports opening hours and who is open right now', async () => {
    const restaurants = await listRestaurants();
    const byName = new Map(restaurants.map((r) => [r.name, r]));

    expect(byName.get('Sushiya')).toMatchObject({
      isOpen: false,
      opensAt: '12:00',
      closesAt: '21:00',
    });
    expect(byName.get('Lviv Croissants')?.isOpen).toBe(true);
    expect(restaurants.filter((r) => r.isOpen)).toHaveLength(11);
  });

  it('sorts by delivery time and puts closed restaurants last', async () => {
    const restaurants = await listRestaurants(`${lvivPolytechnic}&sort=eta`);
    const open = restaurants.filter((r) => r.delivery?.available);
    const etas = open.map((r) => r.delivery?.etaMinutes ?? 0);

    expect(open).toHaveLength(11);
    expect(etas).toEqual([...etas].sort((a, b) => a - b));
    expect(names(restaurants.slice(11)).sort()).toEqual([
      'Ayda',
      'RAMEN MO',
      'Rebernya pid Arsenalom',
      'Sushiya',
    ]);
  });

  it('includes the delivery fee in the estimate', async () => {
    const [croissants] = await listRestaurants(
      `${lvivPolytechnic}&q=Lviv%20Croissants`,
    );

    expect(croissants.delivery).toMatchObject({
      available: true,
      fee: '39.00',
    });
  });

  it('rejects invalid query parameters', async () => {
    await get('/api/restaurants?lat=49.84').expect(400);
    await get('/api/restaurants?priceLevel=4').expect(400);
    await get('/api/restaurants?lat=&lng=').expect(400);
  });

  it('returns a menu with weights and nested combo prices', async () => {
    const [puzata] = await listRestaurants('?q=Puzata');

    const detail = (await get(`/api/restaurants/${puzata.id}`).expect(200))
      .body as RestaurantDetailDto;
    const components = detail.menu.flatMap((section) => section.components);
    const borscht = components.find(
      (component) => component.name === 'Homestyle borscht with meat',
    ) as MenuItemDto;
    const familyDinner = components.find(
      (component) => component.name === 'Family dinner',
    ) as ComboMealDto;

    expect(borscht.weightGrams).toBe(390);
    expect(familyDinner.price).toBe('1451.98');
    expect(familyDinner.parts).toContainEqual(
      expect.objectContaining({
        quantity: 2,
        component: expect.objectContaining({
          type: 'COMBO',
          name: 'Lunch for two',
          price: '646.20',
        }),
      }),
    );
  });

  it('answers 404 for an unknown restaurant and 400 for a malformed id', async () => {
    await get('/api/restaurants/3f2504e0-4f89-41d3-9a0c-0305e82c3301').expect(
      404,
    );
    await get('/api/restaurants/not-an-id').expect(400);
  });
});
