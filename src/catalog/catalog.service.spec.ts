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
import { Restaurant, type RestaurantProps } from './domain/restaurant.js';

const rynokSquare = new GeoPoint(49.8419, 24.0315);
const operaHouse = new GeoPoint(49.8441, 24.0262);

const restaurant = (overrides: Partial<RestaurantProps> & { id: string }) =>
  new Restaurant({
    name: overrides.id,
    description: '',
    address: '',
    location: rynokSquare,
    cuisines: ['Pizza'],
    priceLevel: 2,
    minOrder: Money.parse('150'),
    deliveryRadiusKm: 3,
    avgPrepMinutes: 20,
    isOpen: true,
    ...overrides,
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

const atRynok = { lat: rynokSquare.lat, lng: rynokSquare.lng };

const query = (overrides: Partial<ListRestaurantsQuery> = {}) =>
  ({ sort: 'name', ...overrides }) as ListRestaurantsQuery;

const ids = (summaries: { id: string }[]) => summaries.map(({ id }) => id);

describe('CatalogService', () => {
  const near = restaurant({
    id: 'near',
    location: operaHouse,
    avgPrepMinutes: 30,
  });
  const nearest = restaurant({ id: 'nearest', avgPrepMinutes: 15 });
  const far = restaurant({ id: 'far', location: new GeoPoint(49.8, 24.1) });
  const fastButOutOfRange = restaurant({
    id: 'tiny',
    location: operaHouse,
    avgPrepMinutes: 5,
    deliveryRadiusKm: 0.1,
  });
  const closed = restaurant({ id: 'closed', avgPrepMinutes: 5, isOpen: false });

  it('passes filters to the repository', async () => {
    const repository = new InMemoryCatalog([]);

    await new CatalogService(repository).listRestaurants(
      query({ cuisine: 'pizza', priceLevel: 2, q: 'napoli' }),
    );

    expect(repository.filters).toEqual([
      { cuisine: 'pizza', priceLevel: 2, search: 'napoli' },
    ]);
  });

  it('sorts by name and leaves out estimates without a location', async () => {
    const service = new CatalogService(
      new InMemoryCatalog([near, far, nearest]),
    );

    const result = await service.listRestaurants(query());

    expect(ids(result)).toEqual(['far', 'near', 'nearest']);
    expect(result[0].delivery).toBeNull();
    expect(result[0].minOrder).toBe('150.00');
  });

  it('sorts by delivery time and puts restaurants that cannot deliver last', async () => {
    const service = new CatalogService(
      new InMemoryCatalog([far, fastButOutOfRange, closed, near, nearest]),
    );

    const result = await service.listRestaurants(
      query({ ...atRynok, sort: 'eta' }),
    );

    expect(ids(result)).toEqual(['nearest', 'near', 'closed', 'tiny', 'far']);
    expect(result.map((summary) => summary.delivery?.available)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });

  it('keeps only restaurants that can deliver within maxEta', async () => {
    const service = new CatalogService(
      new InMemoryCatalog([far, near, nearest, fastButOutOfRange, closed]),
    );

    const result = await service.listRestaurants(
      query({ ...atRynok, maxEta: 30 }),
    );

    expect(ids(result)).toEqual(['nearest']);
  });

  it('reports delivery estimates for the customer location', async () => {
    const service = new CatalogService(new InMemoryCatalog([near]));

    const [summary] = await service.listRestaurants(query(atRynok));

    expect(summary.delivery).toEqual({
      available: true,
      distanceKm: 0.5,
      etaMinutes: 30 + 2 + 10,
    });
  });

  it('returns the menu with combo prices from the Composite', async () => {
    const fries = new MenuItem({
      id: 'fries',
      name: 'Fries',
      price: Money.parse('80'),
    });
    const lunch = new ComboMeal({
      id: 'lunch',
      name: 'Lunch',
      discountPercent: 50,
    }).add(fries, 2);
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

    const detail = await service.getRestaurant('near', atRynok);

    expect(detail.delivery?.etaMinutes).toBe(42);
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
