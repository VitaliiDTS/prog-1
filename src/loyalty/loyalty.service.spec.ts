import { Clock } from '../common/clock.js';
import { Money } from '../common/money.js';
import type { Payment } from '../payment/payment.repository.js';
import type { PaymentService, Settlement } from '../payment/payment.service.js';
import type { Attempt, PaymentWatcher } from '../payment/payment-watcher.js';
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

class FakePayments {
  status: 'PENDING' | 'CHARGED' | 'FAILED' | null = null;
  settled = false;
  readonly opened: { purpose: string; amount: Money }[] = [];

  async open(order: { purpose: string; amount: Money }): Promise<string> {
    this.opened.push(order);
    this.status = 'PENDING';
    this.settled = false;
    return 'https://bank.test/plus';
  }

  async settle(): Promise<Settlement> {
    const changed = !this.settled && this.status !== 'PENDING';
    this.settled ||= changed;
    return {
      payment:
        this.status === null ? null : ({ status: this.status } as Payment),
      changed: this.status !== null && changed,
    };
  }

  async awaitingWithoutOrder(): Promise<string[]> {
    return this.status === 'PENDING' ? ['ann'] : [];
  }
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

  async balanceOf(orderId: string): Promise<number> {
    return this.entries
      .filter((entry) => entry.orderId === orderId)
      .reduce((sum, entry) => sum + entry.points, 0);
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
  let payments: FakePayments;
  let watched: Map<string, Attempt>;
  let clock: FakeClock;
  let service: LoyaltyService;

  beforeEach(() => {
    accounts = new FakeAccounts();
    payments = new FakePayments();
    watched = new Map();
    clock = new FakeClock();
    service = new LoyaltyService(
      accounts,
      payments as unknown as PaymentService,
      {
        watch: (key: string, attempt: Attempt) => watched.set(key, attempt),
      } as unknown as PaymentWatcher,
      clock,
    );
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

  it('gives the points back only once', async () => {
    await service.award(ann, 'order-1', Money.parse('500'));
    await service.spend(ann, 'order-2', 30);

    await service.refund(ann, 'order-2');
    await service.refund(ann, 'order-2');

    expect(accounts.points).toBe(50);
  });

  it('finds the spent points behind a long history', async () => {
    await service.award(ann, 'order-0', Money.parse('500'));
    await service.spend(ann, 'order-old', 30);
    for (let n = 1; n <= 25; n += 1) {
      await service.award(ann, `order-${n}`, Money.parse('10'));
    }

    await service.refund(ann, 'order-old');

    expect(accounts.points).toBe(75);
  });

  it('ignores a refund for an order that spent nothing', async () => {
    await service.award(ann, 'order-1', Money.parse('500'));

    await service.refund(ann, 'order-1');

    expect(accounts.points).toBe(50);
  });

  it('sells Leleka Plus once the bank has the money', async () => {
    const url = await service.openPlus(ann);

    expect(url).toBe('https://bank.test/plus');
    expect(payments.opened).toEqual([
      {
        customerId: ann,
        orderId: null,
        purpose: 'Leleka Plus for 30 days',
        amount: Money.parse('199'),
      },
    ]);
    expect((await service.statusFor(ann)).plus).toBe(false);

    payments.status = 'CHARGED';
    const view = await service.checkPlus(ann);
    await service.checkPlus(ann);

    expect(view.plus).toBe(true);
    expect(accounts.plusUntil).toEqual(new Date('2027-01-20T10:00:00Z'));
  });

  it('keeps watching a payment after the customer closed the page', async () => {
    await service.openPlus(ann);
    const [attempt] = watched.values();

    expect(await attempt()).toBe(false);

    payments.status = 'CHARGED';
    expect(await attempt()).toBe(true);
    expect((await service.statusFor(ann)).plus).toBe(true);
  });

  it('goes back to unfinished payments after a restart', async () => {
    payments.status = 'PENDING';

    await service.onModuleInit();

    expect([...watched.keys()]).toEqual(['Leleka Plus of ann']);
  });

  it('sells nothing when the bank declines', async () => {
    await service.openPlus(ann);
    payments.status = 'FAILED';

    expect((await service.checkPlus(ann)).plus).toBe(false);
  });

  it('shows the balance, the card and the history', async () => {
    await service.award(ann, 'order-1', Money.parse('300'));
    await service.openPlus(ann);
    payments.status = 'CHARGED';
    await service.checkPlus(ann);

    const view = await service.view(ann);

    expect(view.points).toBe(30);
    expect(view.pointsValue).toBe('30.00');
    expect(view.ordersUntilRegular).toBe(4);
    expect(view.plus).toBe(true);
    expect(view.history[0].reason).toBe('Points for a delivered order');
  });
});
