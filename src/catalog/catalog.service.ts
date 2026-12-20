import { Injectable, NotFoundException } from '@nestjs/common';
import { Clock, minuteOfDay } from '../common/clock.js';
import { GeoPoint } from '../common/geo-point.js';
import type {
  CuisineDto,
  RestaurantDetailDto,
  RestaurantSummaryDto,
} from './catalog.dto.js';
import { toRestaurantDetail, toRestaurantSummary } from './catalog.mapper.js';
import { CatalogRepository } from './catalog.repository.js';
import type {
  OrderableItem,
  RestaurantForOrdering,
} from './catalog.snapshot.js';
import type { ListRestaurantsQuery, LocationQuery } from './catalog.schemas.js';
import type { DeliveryEstimate } from './domain/delivery-estimate.js';
import type { MenuComponent } from './domain/menu-component.js';
import type { Restaurant } from './domain/restaurant.js';

interface Listing {
  restaurant: Restaurant;
  estimate: DeliveryEstimate | null;
}

@Injectable()
export class CatalogService {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly clock: Clock,
  ) {}

  listCuisines(): Promise<CuisineDto[]> {
    return this.catalog.findCuisines();
  }

  async listRestaurants(
    query: ListRestaurantsQuery,
  ): Promise<RestaurantSummaryDto[]> {
    const restaurants = await this.catalog.findRestaurants({
      cuisine: query.cuisine,
      priceLevel: query.priceLevel,
      search: query.q,
    });
    const customer = toPoint(query);
    const now = minuteOfDay(this.clock.now());
    const { maxEta } = query;
    const listed = restaurants
      .map((restaurant) => ({
        restaurant,
        estimate: customer && restaurant.estimateDelivery(customer, now),
      }))
      .filter(
        ({ estimate }) =>
          maxEta === undefined || (estimate?.arrivesWithin(maxEta) ?? false),
      )
      .sort(query.sort === 'eta' ? byDeliveryTime : byName);
    const ratings = await this.catalog.findRatings(
      listed.map(({ restaurant }) => restaurant.id),
    );
    return listed.map(({ restaurant, estimate }) =>
      toRestaurantSummary(restaurant, estimate, now, ratings.get(restaurant.id)),
    );
  }

  async listByIds(
    ids: string[],
    location: LocationQuery,
  ): Promise<RestaurantSummaryDto[]> {
    if (ids.length === 0) {
      return [];
    }
    const restaurants = await this.catalog.findRestaurants({ ids });
    const customer = toPoint(location);
    const now = minuteOfDay(this.clock.now());
    const wanted = new Map(ids.map((id, index) => [id, index]));
    const ratings = await this.catalog.findRatings(ids);
    return restaurants
      .sort((a, b) => (wanted.get(a.id) ?? 0) - (wanted.get(b.id) ?? 0))
      .map((restaurant) =>
        toRestaurantSummary(
          restaurant,
          customer && restaurant.estimateDelivery(customer, now),
          now,
          ratings.get(restaurant.id),
        ),
      );
  }

  async getRestaurant(
    id: string,
    location: LocationQuery,
  ): Promise<RestaurantDetailDto> {
    const found = await this.catalog.findRestaurantWithMenu(id);
    if (!found) {
      throw new NotFoundException(`Restaurant ${id} not found`);
    }
    const customer = toPoint(location);
    const now = minuteOfDay(this.clock.now());
    const ratings = await this.catalog.findRatings([id]);
    return toRestaurantDetail(
      found.restaurant,
      found.menu,
      customer && found.restaurant.estimateDelivery(customer, now),
      now,
      ratings.get(id),
    );
  }

  async findForOrdering(id: string): Promise<RestaurantForOrdering | null> {
    const found = await this.catalog.findRestaurantWithMenu(id);
    if (!found) {
      return null;
    }
    const { restaurant } = found;
    return {
      id: restaurant.id,
      name: restaurant.name,
      address: restaurant.address,
      location: restaurant.location,
      minOrder: restaurant.minOrder,
      deliveryRadiusKm: restaurant.deliveryRadiusKm,
      avgPrepMinutes: restaurant.avgPrepMinutes,
      isOpen: restaurant.isOpenAt(minuteOfDay(this.clock.now())),
      items: found.menu.flatMap((section) =>
        section.components.map(toOrderable),
      ),
    };
  }
}

function toOrderable(component: MenuComponent): OrderableItem {
  return {
    id: component.id,
    name: component.name,
    price: component.price(),
    available: component.isAvailable(),
  };
}

function toPoint(location: LocationQuery): GeoPoint | null {
  return location.lat === undefined || location.lng === undefined
    ? null
    : new GeoPoint(location.lat, location.lng);
}

function byName(a: Listing, b: Listing): number {
  return a.restaurant.name.localeCompare(b.restaurant.name);
}

function byDeliveryTime(a: Listing, b: Listing): number {
  if (a.estimate === null || b.estimate === null) {
    return byName(a, b);
  }
  return a.estimate.compareTo(b.estimate) || byName(a, b);
}
