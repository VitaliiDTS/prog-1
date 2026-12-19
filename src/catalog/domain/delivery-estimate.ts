import type { Money } from '../../common/money.js';

export class DeliveryEstimate {
  constructor(
    readonly available: boolean,
    readonly distanceKm: number,
    readonly etaMinutes: number,
    readonly fee: Money,
  ) {}

  arrivesWithin(minutes: number): boolean {
    return this.available && this.etaMinutes <= minutes;
  }

  compareTo(other: DeliveryEstimate): number {
    if (this.available !== other.available) {
      return this.available ? -1 : 1;
    }
    return this.etaMinutes - other.etaMinutes;
  }
}
