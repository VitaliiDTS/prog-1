export class DeliveryEstimate {
  constructor(
    readonly available: boolean,
    readonly distanceKm: number,
    readonly etaMinutes: number,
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
