import { Injectable } from '@nestjs/common';
import { GeoPoint } from '../../common/geo-point.js';
import { Money } from '../../common/money.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CatalogRepository,
  type Cuisine,
  type RestaurantChange,
  type RestaurantFilter,
  type RestaurantWithMenu,
} from '../catalog.repository.js';
import { OpeningHours } from '../domain/opening-hours.js';
import { Rating } from '../domain/rating.js';
import { Restaurant } from '../domain/restaurant.js';
import { toMenu } from './menu.mapper.js';

const withCuisines = {
  cuisines: { include: { cuisine: true } },
} satisfies Prisma.RestaurantInclude;

type RestaurantRow = Prisma.RestaurantGetPayload<{
  include: typeof withCuisines;
}>;

@Injectable()
export class PrismaCatalogRepository extends CatalogRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  findCuisines(): Promise<Cuisine[]> {
    return this.prisma.cuisine.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: 'asc' },
    });
  }

  async findRestaurants(filter: RestaurantFilter): Promise<Restaurant[]> {
    const rows = await this.prisma.restaurant.findMany({
      where: {
        id: filter.ids ? { in: filter.ids } : undefined,
        priceLevel: filter.priceLevel,
        cuisines: filter.cuisine
          ? { some: { cuisine: { slug: filter.cuisine } } }
          : undefined,
        name: filter.search
          ? { contains: escapeLikePattern(filter.search), mode: 'insensitive' }
          : undefined,
      },
      include: withCuisines,
    });
    return rows.map(toRestaurant);
  }

  async findRestaurantWithMenu(id: string): Promise<RestaurantWithMenu | null> {
    const row = await this.prisma.restaurant.findUnique({
      where: { id },
      include: {
        ...withCuisines,
        sections: { orderBy: [{ position: 'asc' }, { id: 'asc' }] },
        components: {
          include: { parts: true },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        },
      },
    });
    if (!row) {
      return null;
    }
    const components = row.components.map((component) => ({
      id: component.id,
      sectionId: component.sectionId,
      type: component.type,
      name: component.name,
      description: component.description,
      price: component.price === null ? null : component.price.toFixed(2),
      weightGrams: component.weightGrams,
      discountPercent: component.discountPercent,
      available: component.available,
      position: component.position,
      parts: component.parts.map((part) => ({
        componentId: part.componentId,
        qty: part.qty,
      })),
    }));
    return {
      restaurant: toRestaurant(row),
      menu: toMenu(row.sections, components),
    };
  }

  async updateRestaurant(
    id: string,
    change: RestaurantChange,
  ): Promise<boolean> {
    const changed = await this.prisma.restaurant.updateMany({
      where: { id },
      data: change,
    });
    return changed.count > 0;
  }

  async setComponentAvailable(id: string, available: boolean): Promise<boolean> {
    const changed = await this.prisma.menuComponent.updateMany({
      where: { id },
      data: { available },
    });
    return changed.count > 0;
  }

  async findRatings(ids: readonly string[]): Promise<Map<string, Rating>> {
    if (ids.length === 0) {
      return new Map();
    }
    const rows = await this.prisma.review.groupBy({
      by: ['restaurantId'],
      where: { restaurantId: { in: [...ids] } },
      _sum: { rating: true },
      _count: true,
    });
    return new Map(
      rows.map((row) => [
        row.restaurantId,
        new Rating(row._sum.rating ?? 0, row._count),
      ]),
    );
  }
}

function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}

function toRestaurant(row: RestaurantRow): Restaurant {
  return new Restaurant({
    id: row.id,
    name: row.name,
    description: row.description,
    address: row.address,
    location: new GeoPoint(row.lat.toNumber(), row.lng.toNumber()),
    cuisines: row.cuisines.map((link) => link.cuisine.name).sort(),
    priceLevel: row.priceLevel,
    minOrder: Money.parse(row.minOrder.toFixed(2)),
    deliveryRadiusKm: row.deliveryRadiusKm.toNumber(),
    avgPrepMinutes: row.avgPrepMinutes,
    acceptingOrders: row.isOpen,
    hours: new OpeningHours(row.opensMinute, row.closesMinute),
  });
}
