import { Injectable, NotFoundException } from '@nestjs/common';
import { GeoPoint } from '../common/geo-point.js';
import type {
  CuisineDto,
  RestaurantDetailDto,
  RestaurantSummaryDto,
} from './catalog.dto.js';
import { toRestaurantDetail, toRestaurantSummary } from './catalog.mapper.js';
import { CatalogRepository } from './catalog.repository.js';
import type { ListRestaurantsQuery, LocationQuery } from './catalog.schemas.js';

@Injectable()
export class CatalogService {
  constructor(private readonly catalog: CatalogRepository) {}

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
    const summaries = restaurants
      .map((restaurant) => toRestaurantSummary(restaurant, customer))
      .filter((summary) => withinEta(summary, query.maxEta));
    return query.sort === 'eta' ? summaries.sort(byEta) : summaries;
  }

  async getRestaurant(
    id: string,
    location: LocationQuery,
  ): Promise<RestaurantDetailDto> {
    const found = await this.catalog.findRestaurantWithMenu(id);
    if (!found) {
      throw new NotFoundException(`Restaurant ${id} not found`);
    }
    return toRestaurantDetail(found.restaurant, found.menu, toPoint(location));
  }
}

function toPoint(location: LocationQuery): GeoPoint | null {
  return location.lat === undefined || location.lng === undefined
    ? null
    : new GeoPoint(location.lat, location.lng);
}

function withinEta(
  summary: RestaurantSummaryDto,
  maxEta: number | undefined,
): boolean {
  if (maxEta === undefined) {
    return true;
  }
  return (
    summary.delivery !== null &&
    summary.delivery.available &&
    summary.delivery.etaMinutes <= maxEta
  );
}

function byEta(a: RestaurantSummaryDto, b: RestaurantSummaryDto): number {
  return rank(a) - rank(b);
}

function rank(summary: RestaurantSummaryDto): number {
  if (summary.delivery === null || !summary.delivery.available) {
    return Number.MAX_SAFE_INTEGER;
  }
  return summary.delivery.etaMinutes;
}
