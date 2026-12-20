import type { GeoPoint } from '../common/geo-point.js';
import type { Route } from '../geo/router.port.js';

export class CourierRun {
  constructor(
    readonly orderId: string,
    readonly courierId: string,
    readonly route: Route,
    readonly startedAt: Date,
    readonly seconds: number,
  ) {
    if (seconds <= 0) {
      throw new RangeError('A ride takes some time');
    }
  }

  progressAt(now: Date): number {
    const elapsed = (now.getTime() - this.startedAt.getTime()) / 1000;
    return Math.min(1, Math.max(0, elapsed / this.seconds));
  }

  positionAt(now: Date): GeoPoint {
    return this.route.positionAt(this.progressAt(now));
  }

  isOver(now: Date): boolean {
    return this.progressAt(now) >= 1;
  }
}
