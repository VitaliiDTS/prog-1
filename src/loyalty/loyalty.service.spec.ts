import { Clock } from '../common/clock.js';
import { Money } from '../common/money.js';
import { PaymentGateway, PaymentResult } from '../payment/payment.gateway.js';
import { LoyaltyAccount } from './domain/loyalty-account.js';
import { LoyaltyService } from './loyalty.service.js';
import {
  type LoyaltyEntry,
  LoyaltyRepository,
  type PointsChange,
} from './loyalty.repository.js';

class FakeClock extends Clock {
  current = new Date('2026-12-21T10:00:00Z');

  now(): Date {
    return this.current;
  }
}

class FakeBank extends PaymentGateway {
  readonly provider = 'fake-bank';
  readonly charged: Money[] = [];

  async charge(
    _reference: string,
    amount: Money,
    approve: boolean,
  ): Promise<PaymentResult> {
    this.charged.push(amount);
    return approve
      ? PaymentResult.approved('tx-1')
      : PaymentResult.declined('Not enough money on the card');
  }

  async refund(): Promise<void> {}
}

class FakeAccounts extends LoyaltyRepository {
  points = 0;
  deliveredOrders = 0;
  plusUntil: Date | null = null;
  readonly entries: LoyaltyEntry[] = [];

  async find(userId: string): Promise<LoyaltyAccount | null> {
    return this.account(userId);
  }

  async changePoints(change: PointsChange): Promise<LoyaltyAccount> {
    this.points += change.points;
    this.entries.unshift({
      id: `e${this.entries.length + 1}`,
      orderId: change.orderId,
      points: change.points,
      reason: change.reason,
      createdAt: change.at,
    });
    return this.account(change.userId);
  }

  async countDelivered(userId: string): Promise<LoyaltyAccount> {
    this.deliveredOrders += 1;
    return this.account(userId);
  }

  async extendPlus(userId: string, until: Date): Promise<LoyaltyAccount> {
    this.plusUntil = until;
    return this.account(userId);
  }

  async history(_userId: string, limit: number): Promise<LoyaltyEntry[]> {
    return this.entries.slice(0, limit);
  }

  async hasEntryFor(orderId: string, reason: string): Promise<boolean> {
    return this.entries.some(
      (entry) => entry.orderId === orderId && entry.reason === reason,
    );
  }

  private account(userId: string): LoyaltyAccount {
    return new LoyaltyAccount({
      userId,
      points: this.points,
      deliveredOrders: this.deliveredOrders,
      plusUntil: this.plusUntil,
    });
  }
}

describe('LoyaltyService', () => {
  const ann = 'ann';
  let accounts: FakeAccounts;
  let bank: FakeBank;
  let clock: FakeClock;
  let service: LoyaltyService;

  beforeEach(() => {
    accounts = new FakeAccounts();
    bank = new FakeBank();
    clock = new FakeClock();
    service = new LoyaltyService(accounts, bank, clock);
  });

  it('gives an empty account to a customer who has never ordered', async () => {
    expect(await service.statusFor(ann)).toEqual({
      points: 0,
      regular: false,
      plus: false,
    });
  });

  it('awards points once for a delivered order', async () => {
    await service.award(ann, 'order-1', Money.parse('250'));
    await service.award(ann, 'order-1', Money.parse('250'));

    expect(accounts.points).toBe(25);
    expect(accounts.deliveredOrders).toBe(1);
  });

  it('counts a delivered order even when it earns no points', async () => {
    await service.award(ann, 'order-1', Money.parse('5'));

    expect(accounts.points).toBe(0);
    expect(accounts.deliveredOrders).toBe(1);
  });

  it('turns a customer into a regular after five orders', async () => {
    for (let n = 1; n <= 5; n += 1) {
      await service.award(ann, `order-${n}`, Money.parse('200'));
    }

    expect((await service.statusFor(ann)).regular).toBe(true);
  });

  it('spends points and gives them back when the order is cancelled', async () => {
    await service.award(ann, 'order-1', Money.parse('500'));
    await service.spend(ann, 'order-2', 30);

    expect(accounts.points).toBe(20);

    await service.refund(ann, 'order-2');

    expect(accounts.points).toBe(50);
  });

  it('ignores a refund for an order that spent nothing', async () => {
    await service.award(ann, 'order-1', Money.parse('500'));

    await service.refund(ann, 'order-1');

    expect(accounts.points).toBe(50);
  });

  it('sells Leleka Plus through the bank', async () => {
    const bought = await service.buyPlus(ann, true);

    expect(bought.bought).toBe(true);
    expect(bank.charged[0]).toEqual(Money.parse('199'));
    expect((await service.statusFor(ann)).plus).toBe(true);
    expect(bought.plusUntil).toBe(
      new Date('2027-01-20T10:00:00Z').toISOString(),
    );
  });

  it('keeps the card when the bank declines', async () => {
    const bought = await service.buyPlus(ann, false);

    expect(bought.bought).toBe(false);
    expect(bought.message).toBe('Not enough money on the card');
    expect((await service.statusFor(ann)).plus).toBe(false);
  });

  it('shows the balance, the card and the history', async () => {
    await service.award(ann, 'order-1', Money.parse('300'));
    await service.buyPlus(ann, true);

    const view = await service.view(ann);

    expect(view.points).toBe(30);
    expect(view.pointsValue).toBe('30.00');
    expect(view.ordersUntilRegular).toBe(4);
    expect(view.plus).toBe(true);
    expect(view.history[0].reason).toBe('Points for a delivered order');
  });
});
