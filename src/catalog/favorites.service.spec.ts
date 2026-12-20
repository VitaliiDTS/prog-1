import { NotFoundException } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { CatalogRepository } from './catalog.repository.js';
import type { RestaurantFilter } from './catalog.repository.js';
import { CatalogService } from './catalog.service.js';
import { FavoriteRepository } from './favorite.repository.js';
import { FavoritesService } from './favorites.service.js';
import { OpeningHours } from './domain/opening-hours.js';
import type { Rating } from './domain/rating.js';
import { Restaurant } from './domain/restaurant.js';
import { Money } from '../common/money.js';
import { GeoPoint } from '../common/geo-point.js';

class FakeCatalog extends CatalogRepository {
  constructor(private readonly restaurants: Restaurant[]) {
    super();
  }

  async findCuisines() {
    return [];
  }

  async findRestaurants(filter: RestaurantFilter): Promise<Restaurant[]> {
    return filter.ids === undefined
      ? this.restaurants
      : this.restaurants.filter((restaurant) =>
          filter.ids?.includes(restaurant.id),
        );
  }

  async findRestaurantWithMenu() {
    return null;
  }

  async findRatings(): Promise<Map<string, Rating>> {
    return new Map();
  }

  async updateRestaurant(): Promise<boolean> {
    return true;
  }

  async setComponentAvailable(): Promise<boolean> {
    return true;
  }
}

class FakeFavorites extends FavoriteRepository {
  readonly saved = new Map<string, string[]>();

  async findRestaurantIds(userId: string): Promise<string[]> {
    return this.saved.get(userId) ?? [];
  }

  async add(userId: string, restaurantId: string): Promise<void> {
    const ids = this.saved.get(userId) ?? [];
    this.saved.set(userId, [
      restaurantId,
      ...ids.filter((id) => id !== restaurantId),
    ]);
  }

  async remove(userId: string, restaurantId: string): Promise<void> {
    const ids = this.saved.get(userId) ?? [];
    this.saved.set(
      userId,
      ids.filter((id) => id !== restaurantId),
    );
  }
}

class FixedClock extends Clock {
  now(): Date {
    return new Date('2026-12-21T12:00:00Z');
  }
}

function restaurant(id: string, name: string): Restaurant {
  return new Restaurant({
    id,
    name,
    description: '',
    address: 'Lviv',
    location: new GeoPoint(49.84, 24.03),
    priceLevel: 2,
    minOrder: Money.parse('150'),
    deliveryRadiusKm: 5,
    avgPrepMinutes: 15,
    acceptingOrders: true,
    hours: OpeningHours.AROUND_THE_CLOCK,
    cuisines: [],
  });
}

describe('FavoritesService', () => {
  const ann = 'ann';
  let favorites: FakeFavorites;
  let service: FavoritesService;

  beforeEach(() => {
    const catalog = new FakeCatalog([
      restaurant('r1', 'Puzata Khata'),
      restaurant('r2', 'Kryivka'),
    ]);
    favorites = new FakeFavorites();
    service = new FavoritesService(
      favorites,
      new CatalogService(catalog, new FixedClock()),
      catalog,
    );
  });

  it('keeps the newest favourite first', async () => {
    await service.add(ann, 'r1');
    await service.add(ann, 'r2');

    const listed = await service.list(ann, {});

    expect(listed.map((row) => row.name)).toEqual(['Kryivka', 'Puzata Khata']);
  });

  it('adding the same restaurant twice changes nothing', async () => {
    await service.add(ann, 'r1');
    await service.add(ann, 'r1');

    expect(await service.listIds(ann)).toEqual(['r1']);
  });

  it('refuses a restaurant that does not exist', async () => {
    await expect(service.add(ann, 'ghost')).rejects.toThrow(NotFoundException);
  });

  it('removes a favourite', async () => {
    await service.add(ann, 'r1');
    await service.remove(ann, 'r1');

    expect(await service.list(ann, {})).toEqual([]);
  });
});
