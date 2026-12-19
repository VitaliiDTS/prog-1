import { Money } from '../../common/money.js';
import { DeliveryEstimate as Estimate } from './delivery-estimate.js';

const fee = Money.parse('29');

class DeliveryEstimate extends Estimate {
  constructor(available: boolean, distanceKm: number, etaMinutes: number) {
    super(available, distanceKm, etaMinutes, fee);
  }
}

describe('DeliveryEstimate', () => {
  it('arrives within a limit only when delivery is available', () => {
    expect(new DeliveryEstimate(true, 1, 30).arrivesWithin(30)).toBe(true);
    expect(new DeliveryEstimate(true, 1, 31).arrivesWithin(30)).toBe(false);
    expect(new DeliveryEstimate(false, 1, 10).arrivesWithin(30)).toBe(false);
  });

  it('orders available estimates first, then by time', () => {
    const slow = new DeliveryEstimate(true, 3, 50);
    const fast = new DeliveryEstimate(true, 1, 20);
    const unavailable = new DeliveryEstimate(false, 9, 10);

    expect([unavailable, slow, fast].sort((a, b) => a.compareTo(b))).toEqual([
      fast,
      slow,
      unavailable,
    ]);
  });
});
