import { Injectable, NotFoundException } from '@nestjs/common';
import type { RestaurantSummaryDto } from './catalog.dto.js';
import { CatalogRepository } from './catalog.repository.js';
import { CatalogService } from './catalog.service.js';
import type { LocationQuery } from './catalog.schemas.js';
import { FavoriteRepository } from './favorite.repository.js';

@Injectable()
export class FavoritesService {
  constructor(
    private readonly favorites: FavoriteRepository,
    private readonly catalog: CatalogService,
    private readonly restaurants: CatalogRepository,
  ) {}

  listIds(userId: string): Promise<string[]> {
    return this.favorites.findRestaurantIds(userId);
  }

  async list(
    userId: string,
    location: LocationQuery,
  ): Promise<RestaurantSummaryDto[]> {
    const ids = await this.favorites.findRestaurantIds(userId);
    return this.catalog.listByIds(ids, location);
  }

  async add(userId: string, restaurantId: string): Promise<void> {
    const found = await this.restaurants.findRestaurants({
      ids: [restaurantId],
    });
    if (found.length === 0) {
      throw new NotFoundException(`Restaurant ${restaurantId} not found`);
    }
    await this.favorites.add(userId, restaurantId);
  }

  remove(userId: string, restaurantId: string): Promise<void> {
    return this.favorites.remove(userId, restaurantId);
  }
}
