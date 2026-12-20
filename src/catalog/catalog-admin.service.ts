import { Injectable, NotFoundException } from '@nestjs/common';
import { CatalogRepository } from './catalog.repository.js';
import type { RestaurantChange } from './catalog.repository.js';
import type { EditRestaurantBody } from './catalog.schemas.js';
import { parseTime } from './domain/opening-hours.js';

@Injectable()
export class CatalogAdminService {
  constructor(private readonly catalog: CatalogRepository) {}

  async editRestaurant(id: string, body: EditRestaurantBody): Promise<void> {
    const change: RestaurantChange = {};
    if (body.isOpen !== undefined) {
      change.isOpen = body.isOpen;
    }
    if (body.opensAt !== undefined) {
      change.opensMinute = parseTime(body.opensAt);
    }
    if (body.closesAt !== undefined) {
      change.closesMinute = parseTime(body.closesAt);
    }
    const found = await this.catalog.updateRestaurant(id, change);
    if (!found) {
      throw new NotFoundException(`Restaurant ${id} not found`);
    }
  }

  async setDishAvailable(id: string, available: boolean): Promise<void> {
    const found = await this.catalog.setComponentAvailable(id, available);
    if (!found) {
      throw new NotFoundException(`Menu item ${id} not found`);
    }
  }
}
