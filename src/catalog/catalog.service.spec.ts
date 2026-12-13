import { NotFoundException } from '@nestjs/common';
import { GeoPoint } from '../common/geo-point.js';
import { Money } from '../common/money.js';
import {
  CatalogRepository,
  type Cuisine,
  type RestaurantFilter,
  type RestaurantWithMenu,
} from './catalog.repository.js';
import type { ListRestaurantsQuery } from './catalog.schemas.js';
import { CatalogService } from './catalog.service.js';
import { ComboMeal } from './domain/combo-meal.js';
import { MenuItem } from './domain/menu-item.js';
import { Restaurant } from './domain/restaurant.js';

const rynokSquare = new GeoPoint(49.8419, 24.0315);

const restaurant = (
  id: string,
  name: string,
  location: GeoPoint,
  avgPrepMinutes = 20,
  deliveryRadiusKm = 3,
) =>
  new Restaurant({
    id,
    name,
    description: '',
    address: '',
    location,
    cuisines: ['Pizza'],
    priceLevel: 2,
    minOrder: Money.ofUah(150),
    deliveryRadiusKm,
    avgPrepMinutes,
    isOpen: true,
  });

class InMemoryCatalog extends CatalogRepository {
  readonly filters: RestaurantFilter[] = [];

  constructor(
    private readonly restaurants: Restaurant[],
    private readonly menus = new Map<string, RestaurantWithMenu>(),
  ) {
    super();
  }

  async findCuisines(): Promise<Cuisine[]> {
    return [];
  }

  async findRestaurants(filter: RestaurantFilter): Promise<Restaurant[]> {
    this.filters.push(filter);
    return this.restaurants;
  }

  async findRestaurantWithMenu(id: string): Promise<RestaurantWithMenu | null> {
    return this.menus.get(id) ?? null;
  }
}

const query = (overrides: Partial<ListRestaurantsQuery> = {}) =>
  ({ sort: 'name', ...overrides }) as ListRestaurantsQuery;

describe('CatalogService', () => {
  const near = restaurant('near', 'Near', new GeoPoint(49.8441, 24.0262), 30);
  const nearest = restaurant('nearest', 'Nearest', rynokSquare, 15);
  const far = restaurant('far', 'Far', new GeoPoint(49.8, 24.1));

  it('passes filters to the repository', async () => {
    const repository = new InMemoryCatalog([]);
    const service = new CatalogService(repository);

    await service.listRestaurants(
      query({ cuisine: 'pizza', priceLevel: 2, q: 'napoli' }),
    );

    expect(repository.filters).toEqual([
      { cuisine: 'pizza', priceLevel: 2, search: 'napoli' },
    ]);
  });

  it('leaves out delivery estimates without a location', async () => {
    const service = new CatalogService(new InMemoryCatalog([near]));

    const [summary] = await service.listRestaurants(query());

    expect(summary.delivery).toBeNull();
    expect(summary.minOrder).toBe('150.00');
  });

  it('sorts by delivery time and puts restaurants out of range last', async () => {
    const service = new CatalogService(
      new InMemoryCatalog([far, near, nearest]),
    );

    const result = await service.listRestaurants(
      query({ lat: rynokSquare.lat, lng: rynokSquare.lng, sort: 'eta' }),
    );

    expect(result.map((summary) => summary.id)).toEqual([
      'nearest',
      'near',
      'far',
    ]);
    expect(result[2].delivery?.available).toBe(false);
  });

  it('drops restaurants slower than maxEta or out of range', async () => {
    const fastButTooFar = restaurant(
      'tiny',
      'Tiny',
      new GeoPoint(49.8441, 24.0262),
      5,
      0.1,
    );
    const service = new CatalogService(
      new InMemoryCatalog([far, near, nearest, fastButTooFar]),
    );

    const result = await service.listRestaurants(
      query({ lat: rynokSquare.lat, lng: rynokSquare.lng, maxEta: 30 }),
    );

    expect(result.map((summary) => summary.id)).toEqual(['nearest']);
  });

  it('returns the menu with combo prices from the Composite', async () => {
    const fries = new MenuItem('fries', 'Fries', '', Money.ofUah(80));
    const lunch = new ComboMeal('lunch', 'Lunch', '', 50).add(fries, 2);
    const service = new CatalogService(
      new InMemoryCatalog(
        [],
        new Map([
          [
            'near',
            {
              restaurant: near,
              menu: [{ id: 's1', name: 'Combos', components: [lunch] }],
            },
          ],
        ]),
      ),
    );

    const detail = await service.getRestaurant('near', {});

    expect(detail.menu[0].components[0]).toMatchObject({
      type: 'COMBO',
      price: '80.00',
      fullPrice: '160.00',
      parts: [{ quantity: 2, component: { id: 'fries', price: '80.00' } }],
    });
  });

  it('throws NotFoundException for an unknown restaurant', async () => {
    const service = new CatalogService(new InMemoryCatalog([]));

    await expect(service.getRestaurant('missing', {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
