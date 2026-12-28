import { Injectable } from '@nestjs/common';
import type { LoyaltyAccount as AccountRow } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { LoyaltyAccount } from '../domain/loyalty-account.js';
import {
  type LoyaltyEntry,
  LoyaltyRepository,
  type PointsChange,
} from '../loyalty.repository.js';

@Injectable()
export class PrismaLoyaltyRepository extends LoyaltyRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async find(userId: string): Promise<LoyaltyAccount | null> {
    const row = await this.prisma.loyaltyAccount.findUnique({
      where: { userId },
    });
    return row && toAccount(row);
  }

  async changePoints(change: PointsChange): Promise<LoyaltyAccount> {
    const [, account] = await this.prisma.$transaction([
      this.prisma.loyaltyAccount.upsert({
        where: { userId: change.userId },
        create: {
          userId: change.userId,
          points: Math.max(0, change.points),
          updatedAt: change.at,
        },
        update: {
          points: { increment: change.points },
          updatedAt: change.at,
        },
      }),
      this.prisma.loyaltyEntry.create({
        data: {
          userId: change.userId,
          orderId: change.orderId,
          points: change.points,
          reason: change.reason,
          createdAt: change.at,
        },
        select: { account: true },
      }),
    ]);
    return toAccount(account.account);
  }

  async countDelivered(userId: string, at: Date): Promise<LoyaltyAccount> {
    const row = await this.prisma.loyaltyAccount.upsert({
      where: { userId },
      create: { userId, deliveredOrders: 1, updatedAt: at },
      update: { deliveredOrders: { increment: 1 }, updatedAt: at },
    });
    return toAccount(row);
  }

  async extendPlus(
    userId: string,
    until: Date,
    at: Date,
  ): Promise<LoyaltyAccount> {
    const row = await this.prisma.loyaltyAccount.upsert({
      where: { userId },
      create: { userId, plusUntil: until, updatedAt: at },
      update: { plusUntil: until, updatedAt: at },
    });
    return toAccount(row);
  }

  async history(userId: string, limit: number): Promise<LoyaltyEntry[]> {
    return this.prisma.loyaltyEntry.findMany({
      where: { userId },
      select: {
        id: true,
        orderId: true,
        points: true,
        reason: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: limit,
    });
  }

  async hasEntryFor(orderId: string, reason: string): Promise<boolean> {
    const found = await this.prisma.loyaltyEntry.findFirst({
      where: { orderId, reason },
      select: { id: true },
    });
    return found !== null;
  }

  async balanceOf(orderId: string): Promise<number> {
    const { _sum } = await this.prisma.loyaltyEntry.aggregate({
      where: { orderId },
      _sum: { points: true },
    });
    return _sum.points ?? 0;
  }
}

function toAccount(row: AccountRow): LoyaltyAccount {
  return new LoyaltyAccount({
    userId: row.userId,
    points: row.points,
    deliveredOrders: row.deliveredOrders,
    plusUntil: row.plusUntil,
  });
}
