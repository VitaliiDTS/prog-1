import type { LoyaltyAccount } from './domain/loyalty-account.js';

export interface LoyaltyEntry {
  id: string;
  orderId: string | null;
  points: number;
  reason: string;
  createdAt: Date;
}

export interface PointsChange {
  userId: string;
  orderId: string | null;
  points: number;
  reason: string;
  at: Date;
}

export abstract class LoyaltyRepository {
  abstract find(userId: string): Promise<LoyaltyAccount | null>;

  abstract changePoints(change: PointsChange): Promise<LoyaltyAccount>;

  abstract countDelivered(userId: string, at: Date): Promise<LoyaltyAccount>;

  abstract extendPlus(
    userId: string,
    until: Date,
    at: Date,
  ): Promise<LoyaltyAccount>;

  abstract history(userId: string, limit: number): Promise<LoyaltyEntry[]>;

  abstract hasEntryFor(orderId: string, reason: string): Promise<boolean>;

  abstract balanceOf(orderId: string): Promise<number>;
}
