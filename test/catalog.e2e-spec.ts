import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type {
  ComboMealDto,
  RestaurantDetailDto,
  RestaurantSummaryDto,
} from '../src/catalog/catalog.dto.js';

describe('Catalog (e2e, seeded database)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);

  const listRestaurants = async (query = '') =>
    (await get(`/api/restaurants${query}`).expect(200))
      .body as RestaurantSummaryDto[];

  it('lists the seeded restaurants by name', async () => {
    const restaurants = await listRestaurants();

    expect(restaurants.map((restaurant) => restaurant.name)).toEqual([
      'Green Bowl',
      'Old Town Coffee',
      'Opera Pizza',
      'Rynok Burgers',
      'Sakura Roll',
      'Varenyky Hall',
    ]);
  });

  it('filters by cuisine, price level and name', async () => {
    const pizza = await listRestaurants('?cuisine=pizza');
    const cheap = await listRestaurants('?priceLevel=1');
    const search = await listRestaurants('?q=roll');

    expect(pizza.map((restaurant) => restaurant.name)).toEqual(['Opera Pizza']);
    expect(cheap.map((restaurant) => restaurant.name)).toEqual([
      'Old Town Coffee',
      'Varenyky Hall',
    ]);
    expect(search.map((restaurant) => restaurant.name)).toEqual([
      'Sakura Roll',
    ]);
  });

  it('treats search wildcards as plain text', async () => {
    expect(await listRestaurants('?q=%25')).toEqual([]);
  });

  it('sorts by delivery time from a location', async () => {
    const restaurants = await listRestaurants(
      '?lat=49.8419&lng=24.0315&sort=eta',
    );
    const etas = restaurants.map(
      (restaurant) => restaurant.delivery?.etaMinutes ?? Infinity,
    );

    expect(restaurants).toHaveLength(6);
    expect(etas).toEqual([...etas].sort((a, b) => a - b));
  });

  it('rejects invalid query parameters', async () => {
    await get('/api/restaurants?lat=49.84').expect(400);
    await get('/api/restaurants?priceLevel=4').expect(400);
    await get('/api/restaurants?lat=&lng=').expect(400);
  });

  it('returns a restaurant with nested combo prices', async () => {
    const [burgers] = await listRestaurants('?q=Rynok');

    const detail = (await get(`/api/restaurants/${burgers.id}`).expect(200))
      .body as RestaurantDetailDto;
    const combos = detail.menu.find((section) => section.name === 'Combos');
    const familyBox = combos?.components.find(
      (component) => component.name === 'Family Box',
    ) as ComboMealDto;

    const classicCombo = familyBox.parts.find(
      (part) => part.component.name === 'Classic Combo',
    );

    expect(familyBox.price).toBe('779.00');
    expect(classicCombo).toMatchObject({
      quantity: 2,
      component: { type: 'COMBO', price: '315.00' },
    });
  });

  it('answers 404 for an unknown restaurant and 400 for a malformed id', async () => {
    await get('/api/restaurants/3f2504e0-4f89-41d3-9a0c-0305e82c3301').expect(
      404,
    );
    await get('/api/restaurants/not-an-id').expect(400);
  });
});
