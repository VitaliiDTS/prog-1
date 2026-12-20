import type { Money } from '../../common/money.js';
import {
  maxPointsFor,
  pointsEarnedFor,
  PLUS_DAYS,
  REGULAR_AFTER_ORDERS,
} from './loyalty-rules.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface LoyaltyAccountProps {
  userId: string;
  points: number;
  deliveredOrders: number;
  plusUntil: Date | null;
}

export class LoyaltyAccount {
  readonly userId: string;
  readonly points: number;
  readonly deliveredOrders: number;
  readonly plusUntil: Date | null;

  constructor(props: LoyaltyAccountProps) {
    if (props.points < 0) {
      throw new RangeError('An account cannot hold fewer than zero points');
    }
    this.userId = props.userId;
    this.points = props.points;
    this.deliveredOrders = props.deliveredOrders;
    this.plusUntil = props.plusUntil;
  }

  static empty(userId: string): LoyaltyAccount {
    return new LoyaltyAccount({
      userId,
      points: 0,
      deliveredOrders: 0,
      plusUntil: null,
    });
  }

  isRegular(): boolean {
    return this.deliveredOrders >= REGULAR_AFTER_ORDERS;
  }

  hasPlus(now: Date): boolean {
    return this.plusUntil !== null && this.plusUntil.getTime() > now.getTime();
  }

  spendable(gross: Money): number {
    return maxPointsFor(gross, this.points);
  }

  earn(foodSubtotal: Money): number {
    return pointsEarnedFor(foodSubtotal);
  }

  plusRenewedAt(now: Date): Date {
    const from =
      this.plusUntil !== null && this.plusUntil.getTime() > now.getTime()
        ? this.plusUntil
        : now;
    return new Date(from.getTime() + PLUS_DAYS * DAY_MS);
  }
}
