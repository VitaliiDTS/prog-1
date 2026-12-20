import { Money } from '../../common/money.js';
import { LoyaltyAccount } from './loyalty-account.js';
import { pointsEarnedFor } from './loyalty-rules.js';

const now = new Date('2026-12-21T10:00:00Z');

const account = (props: Partial<ConstructorParameters<typeof LoyaltyAccount>[0]> = {}) =>
  new LoyaltyAccount({
    userId: 'ann',
    points: 0,
    deliveredOrders: 0,
    plusUntil: null,
    ...props,
  });

describe('LoyaltyAccount', () => {
  it('refuses a negative balance', () => {
    expect(() => account({ points: -1 })).toThrow(RangeError);
  });

  it('earns one point for every ten hryvnias of food', () => {
    expect(pointsEarnedFor(Money.parse('250'))).toBe(25);
    expect(pointsEarnedFor(Money.parse('259.99'))).toBe(25);
    expect(pointsEarnedFor(Money.parse('9.99'))).toBe(0);
  });

  it('counts a customer as regular after five delivered orders', () => {
    expect(account({ deliveredOrders: 4 }).isRegular()).toBe(false);
    expect(account({ deliveredOrders: 5 }).isRegular()).toBe(true);
  });

  it('spends at most a third of the order and never more than the balance', () => {
    expect(account({ points: 1000 }).spendable(Money.parse('300'))).toBe(90);
    expect(account({ points: 20 }).spendable(Money.parse('300'))).toBe(20);
    expect(account().spendable(Money.parse('300'))).toBe(0);
  });

  it('knows whether the card is still valid', () => {
    const expired = new Date('2026-12-20T10:00:00Z');
    const later = new Date('2026-12-30T10:00:00Z');

    expect(account({ plusUntil: expired }).hasPlus(now)).toBe(false);
    expect(account({ plusUntil: later }).hasPlus(now)).toBe(true);
    expect(account().hasPlus(now)).toBe(false);
  });

  it('adds thirty days to a card that is still valid', () => {
    const later = new Date('2026-12-30T10:00:00Z');

    expect(account({ plusUntil: later }).plusRenewedAt(now)).toEqual(
      new Date('2027-01-29T10:00:00Z'),
    );
    expect(account().plusRenewedAt(now)).toEqual(
      new Date('2027-01-20T10:00:00Z'),
    );
  });
});
