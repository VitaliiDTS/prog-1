import { Injectable, Logger } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import type { Money } from '../common/money.js';
import { PaymentGateway } from '../payment/payment.gateway.js';
import { LoyaltyAccount } from './domain/loyalty-account.js';
import {
  MAX_POINTS_SHARE,
  PLUS_DAYS,
  PLUS_PRICE,
  pointsWorth,
  REGULAR_AFTER_ORDERS,
  REGULAR_DISCOUNT_PERCENT,
} from './domain/loyalty-rules.js';
import type { LoyaltyDto, PlusPurchaseDto } from './loyalty.dto.js';
import { LoyaltyRepository } from './loyalty.repository.js';
import type { LoyaltyStatus } from './loyalty.status.js';

const HISTORY_SIZE = 20;
const EARNED = 'Points for a delivered order';
const SPENT = 'Points spent on an order';

@Injectable()
export class LoyaltyService {
  private readonly logger = new Logger(LoyaltyService.name);

  constructor(
    private readonly accounts: LoyaltyRepository,
    private readonly bank: PaymentGateway,
    private readonly clock: Clock,
  ) {}

  async statusFor(userId: string): Promise<LoyaltyStatus> {
    const account = await this.account(userId);
    return {
      points: account.points,
      regular: account.isRegular(),
      plus: account.hasPlus(this.clock.now()),
    };
  }

  async view(userId: string): Promise<LoyaltyDto> {
    const account = await this.account(userId);
    const history = await this.accounts.history(userId, HISTORY_SIZE);
    const plus = account.hasPlus(this.clock.now());
    return {
      points: account.points,
      pointsValue: pointsWorth(account.points).toString(),
      deliveredOrders: account.deliveredOrders,
      regular: account.isRegular(),
      ordersUntilRegular: Math.max(
        0,
        REGULAR_AFTER_ORDERS - account.deliveredOrders,
      ),
      regularDiscountPercent: REGULAR_DISCOUNT_PERCENT,
      plus,
      plusUntil: plus ? (account.plusUntil?.toISOString() ?? null) : null,
      plusPrice: PLUS_PRICE.toString(),
      plusDays: PLUS_DAYS,
      maxShareOfOrderPercent: Math.round(MAX_POINTS_SHARE * 100),
      history: history.map((entry) => ({
        id: entry.id,
        orderId: entry.orderId,
        points: entry.points,
        reason: entry.reason,
        createdAt: entry.createdAt.toISOString(),
      })),
    };
  }

  async award(
    userId: string,
    orderId: string,
    foodSubtotal: Money,
  ): Promise<void> {
    if (await this.accounts.hasEntryFor(orderId, EARNED)) {
      return;
    }
    const now = this.clock.now();
    const account = await this.accounts.countDelivered(userId, now);
    const points = account.earn(foodSubtotal);
    if (points === 0) {
      return;
    }
    await this.accounts.changePoints({
      userId,
      orderId,
      points,
      reason: EARNED,
      at: now,
    });
  }

  async spend(userId: string, orderId: string, points: number): Promise<void> {
    if (points <= 0) {
      return;
    }
    await this.accounts.changePoints({
      userId,
      orderId,
      points: -points,
      reason: SPENT,
      at: this.clock.now(),
    });
  }

  async refund(userId: string, orderId: string): Promise<void> {
    const spent = (await this.accounts.history(userId, HISTORY_SIZE)).find(
      (entry) => entry.orderId === orderId && entry.points < 0,
    );
    if (spent === undefined) {
      return;
    }
    await this.accounts.changePoints({
      userId,
      orderId,
      points: -spent.points,
      reason: 'Points back from a cancelled order',
      at: this.clock.now(),
    });
  }

  async buyPlus(userId: string, approved: boolean): Promise<PlusPurchaseDto> {
    const now = this.clock.now();
    const account = await this.account(userId);
    const result = await this.bank.charge(
      `plus-${userId}-${now.getTime()}`,
      PLUS_PRICE,
      approved,
    );
    if (!result.approved) {
      return {
        bought: false,
        message: result.declineReason ?? 'The bank declined the payment',
        plusUntil: account.hasPlus(now)
          ? (account.plusUntil?.toISOString() ?? null)
          : null,
      };
    }
    const renewed = await this.accounts.extendPlus(
      userId,
      account.plusRenewedAt(now),
      now,
    );
    this.logger.log(`Leleka Plus bought by ${userId}`);
    return {
      bought: true,
      message: 'Leleka Plus is yours. Standard delivery is free.',
      plusUntil: renewed.plusUntil?.toISOString() ?? null,
    };
  }

  private async account(userId: string): Promise<LoyaltyAccount> {
    return (await this.accounts.find(userId)) ?? LoyaltyAccount.empty(userId);
  }
}
