import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CatalogEditor, type PartDraft } from './catalog.editor.js';
import { CatalogRepository } from './catalog.repository.js';
import type { AddDishBody, EditDishBody } from './catalog-admin.schemas.js';
import { ComboMeal } from './domain/combo-meal.js';
import type { MenuComponent } from './domain/menu-component.js';
import type { MenuSection } from './domain/menu-section.js';

@Injectable()
export class MenuAdminService {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly editor: CatalogEditor,
  ) {}

  async addSection(restaurantId: string, name: string): Promise<string> {
    await this.menuOf(restaurantId);
    return this.editor.addSection(restaurantId, name);
  }

  async renameSection(id: string, name: string): Promise<void> {
    if (!(await this.editor.renameSection(id, name))) {
      throw new NotFoundException(`Menu section ${id} not found`);
    }
  }

  async removeSection(id: string): Promise<void> {
    const outcome = await this.editor.removeSection(id);
    if (outcome === 'MISSING') {
      throw new NotFoundException(`Menu section ${id} not found`);
    }
    if (outcome === 'IN_USE') {
      throw new ConflictException(
        'This section still has dishes. Move or delete them first.',
      );
    }
  }

  async addDish(restaurantId: string, body: AddDishBody): Promise<string> {
    const menu = await this.menuOf(restaurantId);
    requireSection(menu, body.sectionId);
    if (body.type === 'COMBO') {
      findParts(menu, body.parts);
    }
    return this.editor.addComponent(restaurantId, body);
  }

  async editDish(id: string, body: EditDishBody): Promise<void> {
    const restaurantId = await this.editor.restaurantOfComponent(id);
    if (restaurantId === null) {
      throw notFound(id);
    }
    const menu = await this.menuOf(restaurantId);
    const dish = componentsOf(menu).find((component) => component.id === id);
    if (dish === undefined) {
      throw notFound(id);
    }
    if (body.sectionId !== undefined) {
      requireSection(menu, body.sectionId);
    }
    if (dish instanceof ComboMeal) {
      requireComboFields(body);
      requireNoLoop(dish, findParts(menu, body.parts ?? []));
    } else {
      requireDishFields(body);
    }
    await this.editor.updateComponent(id, body);
  }

  async removeDish(id: string): Promise<void> {
    const outcome = await this.editor.removeComponent(id);
    if (outcome === 'MISSING') {
      throw notFound(id);
    }
    if (outcome === 'IN_USE') {
      throw new ConflictException(
        'A combo includes this dish. Take it out of the combo first.',
      );
    }
  }

  private async menuOf(restaurantId: string): Promise<MenuSection[]> {
    const found = await this.catalog.findRestaurantWithMenu(restaurantId);
    if (found === null) {
      throw new NotFoundException(`Restaurant ${restaurantId} not found`);
    }
    return found.menu;
  }
}

function notFound(id: string): NotFoundException {
  return new NotFoundException(`Menu item ${id} not found`);
}

function componentsOf(menu: readonly MenuSection[]): MenuComponent[] {
  return menu.flatMap((section) => section.components);
}

function requireSection(menu: readonly MenuSection[], id: string): void {
  if (!menu.some((section) => section.id === id)) {
    throw new UnprocessableEntityException(
      'This restaurant has no such menu section',
    );
  }
}

function findParts(
  menu: readonly MenuSection[],
  parts: readonly PartDraft[],
): MenuComponent[] {
  const components = componentsOf(menu);
  return parts.map((part) => {
    const component = components.find(({ id }) => id === part.componentId);
    if (component === undefined) {
      throw new UnprocessableEntityException(
        'A combo can only include dishes of the same restaurant',
      );
    }
    return component;
  });
}

function requireComboFields(body: EditDishBody): void {
  if (body.price !== undefined || body.weightGrams !== undefined) {
    throw new UnprocessableEntityException(
      'The price and the weight of a combo come from its dishes',
    );
  }
}

function requireDishFields(body: EditDishBody): void {
  if (body.discountPercent !== undefined || body.parts !== undefined) {
    throw new UnprocessableEntityException(
      'Only a combo has a discount and dishes inside',
    );
  }
}

function requireNoLoop(
  combo: ComboMeal,
  parts: readonly MenuComponent[],
): void {
  if (!parts.every((part) => combo.canContain(part))) {
    throw new ConflictException(`${combo.name} cannot contain itself`);
  }
}
