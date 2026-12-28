import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import type { Money } from '../common/money.js';
import { PaymentService } from '../payment/payment.service.js';
import { PaymentWatcher } from '../payment/payment-watcher.js';
import { LoyaltyAccount } from './domain/loyalty-account.js';
import {
  MAX_POINTS_SHARE,
  PLUS_DAYS,
  PLUS_PRICE,
  pointsWorth,
  REGULAR_AFTER_ORDERS,
  REGULAR_DISCOUNT_PERCENT,
} from './domain/loyalty-rules.js';
import type { LoyaltyDto } from './loyalty.dto.js';
import { LoyaltyRepository } from './loyalty.repository.js';
import type { LoyaltyStatus } from './loyalty.status.js';

const HISTORY_SIZE = 20;
const EARNED = 'Points for a delivered order';
const SPENT = 'Points spent on an order';
const RETURNED = 'Points back from a cancelled order';

@Injectable()
export class LoyaltyService implements OnModuleInit {
  private readonly logger = new Logger(LoyaltyService.name);

  constructor(
    private readonly accounts: LoyaltyRepository,
    private readonly payments: PaymentService,
    private readonly watcher: PaymentWatcher,
    private readonly clock: Clock,
  ) {}

  async onModuleInit(): Promise<void> {
    for (const userId of await this.payments.awaitingWithoutOrder()) {
      this.awaitPlus(userId);
    }
  }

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
    const balance = await this.accounts.balanceOf(orderId);
    if (balance >= 0) {
      return;
    }
    await this.accounts.changePoints({
      userId,
      orderId,
      points: -balance,
      reason: RETURNED,
      at: this.clock.now(),
    });
  }

  async openPlus(userId: string): Promise<string> {
    await this.settlePlus(userId);
    const url = await this.payments.open({
      customerId: userId,
      orderId: null,
      purpose: `Leleka Plus for ${PLUS_DAYS} days`,
      amount: PLUS_PRICE,
    });
    this.awaitPlus(userId);
    return url;
  }

  async checkPlus(userId: string): Promise<LoyaltyDto> {
    await this.settlePlus(userId);
    return this.view(userId);
  }

  private awaitPlus(userId: string): void {
    this.watcher.watch(`Leleka Plus of ${userId}`, () =>
      this.settlePlus(userId),
    );
  }

  private async settlePlus(userId: string): Promise<boolean> {
    const { payment, changed } = await this.payments.settle({
      customerId: userId,
      orderId: null,
    });
    if (changed && payment?.status === 'CHARGED') {
      const now = this.clock.now();
      const account = await this.account(userId);
      await this.accounts.extendPlus(userId, account.plusRenewedAt(now), now);
      this.logger.log(`Leleka Plus bought by ${userId}`);
    }
    return payment?.status !== 'PENDING';
  }

  private async account(userId: string): Promise<LoyaltyAccount> {
    return (await this.accounts.find(userId)) ?? LoyaltyAccount.empty(userId);
  }
}
