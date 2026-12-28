import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CatalogEditor,
  type MenuChange,
  type MenuDraft,
  type PartDraft,
  type Removal,
  type RestaurantChange,
  type RestaurantDraft,
} from '../catalog.editor.js';

const STILL_REFERENCED = 'P2003';

@Injectable()
export class PrismaCatalogEditor extends CatalogEditor {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async addRestaurant(draft: RestaurantDraft): Promise<string> {
    const { cuisines, minOrder, ...fields } = draft;
    const { id } = await this.prisma.restaurant.create({
      data: {
        ...fields,
        minOrder: minOrder.toString(),
        isOpen: false,
        cuisines: { create: cuisines.map(linkToCuisine) },
      },
    });
    return id;
  }

  async updateRestaurant(
    id: string,
    change: RestaurantChange,
  ): Promise<boolean> {
    if (!(await this.prisma.restaurant.findUnique({ where: { id } }))) {
      return false;
    }
    const { cuisines, minOrder, ...fields } = change;
    await this.prisma.restaurant.update({
      where: { id },
      data: {
        ...fields,
        minOrder: minOrder?.toString(),
        cuisines: cuisines && {
          deleteMany: {},
          create: cuisines.map(linkToCuisine),
        },
      },
    });
    return true;
  }

  removeRestaurant(id: string): Promise<Removal> {
    return removal(this.prisma.restaurant.deleteMany({ where: { id } }));
  }

  async addSection(restaurantId: string, name: string): Promise<string> {
    const last = await this.prisma.menuSection.aggregate({
      where: { restaurantId },
      _max: { position: true },
    });
    const { id } = await this.prisma.menuSection.create({
      data: { restaurantId, name, position: after(last._max.position) },
    });
    return id;
  }

  async renameSection(id: string, name: string): Promise<boolean> {
    const changed = await this.prisma.menuSection.updateMany({
      where: { id },
      data: { name },
    });
    return changed.count > 0;
  }

  async removeSection(id: string): Promise<Removal> {
    const removed = await this.prisma.menuSection.deleteMany({
      where: { id, components: { none: {} } },
    });
    if (removed.count > 0) {
      return 'REMOVED';
    }
    const left = await this.prisma.menuSection.count({ where: { id } });
    return left > 0 ? 'IN_USE' : 'MISSING';
  }

  async restaurantOfComponent(id: string): Promise<string | null> {
    const found = await this.prisma.menuComponent.findUnique({
      where: { id },
      select: { restaurantId: true },
    });
    return found?.restaurantId ?? null;
  }

  async addComponent(restaurantId: string, draft: MenuDraft): Promise<string> {
    const { sectionId, name, description, photo } = draft;
    const { id } = await this.prisma.menuComponent.create({
      data: {
        restaurantId,
        sectionId,
        name,
        description,
        photo,
        type: draft.type,
        position: await this.endOf(sectionId),
        ...(draft.type === 'ITEM'
          ? { price: draft.price.toString(), weightGrams: draft.weightGrams }
          : {
              discountPercent: draft.discountPercent,
              parts: { create: draft.parts.map(toPartRow) },
            }),
      },
    });
    return id;
  }

  async updateComponent(id: string, change: MenuChange): Promise<void> {
    const { price, parts, ...fields } = change;
    await this.prisma.menuComponent.update({
      where: { id },
      data: {
        ...fields,
        price: price?.toString(),
        position: await this.positionAfterMove(id, change.sectionId),
        parts: parts && { deleteMany: {}, create: parts.map(toPartRow) },
      },
    });
  }

  removeComponent(id: string): Promise<Removal> {
    return removal(this.prisma.menuComponent.deleteMany({ where: { id } }));
  }

  private async positionAfterMove(
    id: string,
    sectionId: string | undefined,
  ): Promise<number | undefined> {
    if (sectionId === undefined) {
      return undefined;
    }
    const alreadyThere = await this.prisma.menuComponent.count({
      where: { id, sectionId },
    });
    return alreadyThere > 0 ? undefined : this.endOf(sectionId);
  }

  private async endOf(sectionId: string): Promise<number> {
    const last = await this.prisma.menuComponent.aggregate({
      where: { sectionId },
      _max: { position: true },
    });
    return after(last._max.position);
  }
}

function linkToCuisine(slug: string) {
  return { cuisine: { connect: { slug } } };
}

function toPartRow(part: PartDraft) {
  return { componentId: part.componentId, qty: part.quantity };
}

function after(position: number | null): number {
  return position === null ? 0 : position + 1;
}

async function removal(query: Promise<{ count: number }>): Promise<Removal> {
  try {
    return (await query).count > 0 ? 'REMOVED' : 'MISSING';
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === STILL_REFERENCED
    ) {
      return 'IN_USE';
    }
    throw error;
  }
}
