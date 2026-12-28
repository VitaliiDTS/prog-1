import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CatalogEditor } from './catalog.editor.js';
import { CatalogRepository } from './catalog.repository.js';
import type {
  AddRestaurantBody,
  EditRestaurantBody,
} from './catalog-admin.schemas.js';
import { parseTime } from './domain/opening-hours.js';

@Injectable()
export class CatalogAdminService {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly editor: CatalogEditor,
  ) {}

  async addRestaurant(body: AddRestaurantBody): Promise<string> {
    await this.requireCuisines(body.cuisines);
    const { opensAt, closesAt, ...fields } = body;
    return this.editor.addRestaurant({
      ...fields,
      opensMinute: parseTime(opensAt),
      closesMinute: parseTime(closesAt),
    });
  }

  async editRestaurant(id: string, body: EditRestaurantBody): Promise<void> {
    await this.requireCuisines(body.cuisines ?? []);
    const { opensAt, closesAt, ...fields } = body;
    const found = await this.editor.updateRestaurant(id, {
      ...fields,
      opensMinute: opensAt === undefined ? undefined : parseTime(opensAt),
      closesMinute: closesAt === undefined ? undefined : parseTime(closesAt),
    });
    if (!found) {
      throw new NotFoundException(`Restaurant ${id} not found`);
    }
  }

  async removeRestaurant(id: string): Promise<void> {
    const outcome = await this.editor.removeRestaurant(id);
    if (outcome === 'MISSING') {
      throw new NotFoundException(`Restaurant ${id} not found`);
    }
    if (outcome === 'IN_USE') {
      throw new ConflictException(
        'This restaurant has orders, so it cannot be deleted. Pause it instead.',
      );
    }
  }

  private async requireCuisines(slugs: readonly string[]): Promise<void> {
    if (slugs.length === 0) {
      return;
    }
    const known = new Set(
      (await this.catalog.findCuisines()).map((cuisine) => cuisine.slug),
    );
    const unknown = slugs.find((slug) => !known.has(slug));
    if (unknown !== undefined) {
      throw new UnprocessableEntityException(
        `There is no cuisine called "${unknown}"`,
      );
    }
  }
}
