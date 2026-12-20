import { Injectable } from '@nestjs/common';
import { Clock } from '../../common/clock.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { FavoriteRepository } from '../favorite.repository.js';

@Injectable()
export class PrismaFavoriteRepository extends FavoriteRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {
    super();
  }

  async findRestaurantIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.favorite.findMany({
      where: { userId },
      select: { restaurantId: true },
      orderBy: [{ createdAt: 'desc' }, { restaurantId: 'asc' }],
    });
    return rows.map((row) => row.restaurantId);
  }

  async add(userId: string, restaurantId: string): Promise<void> {
    await this.prisma.favorite.upsert({
      where: { userId_restaurantId: { userId, restaurantId } },
      create: { userId, restaurantId, createdAt: this.clock.now() },
      update: {},
    });
  }

  async remove(userId: string, restaurantId: string): Promise<void> {
    await this.prisma.favorite.deleteMany({ where: { userId, restaurantId } });
  }
}
