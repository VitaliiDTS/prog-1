import { GeoPoint } from '../../common/geo-point.js';

const COURIER_SPEED_KMH = 25;

export class Route {
  readonly points: readonly GeoPoint[];
  readonly km: number;
  readonly minutes: number;

  constructor(points: readonly GeoPoint[], km: number, minutes: number) {
    if (points.length < 2) {
      throw new RangeError('A route needs at least two points');
    }
    if (km < 0 || minutes < 0) {
      throw new RangeError('A route cannot be shorter than nothing');
    }
    this.points = [...points];
    this.km = km;
    this.minutes = minutes;
  }

  static straight(from: GeoPoint, to: GeoPoint, km: number): Route {
    return new Route([from, to], km, (km / COURIER_SPEED_KMH) * 60);
  }

  get from(): GeoPoint {
    return this.points[0];
  }

  get to(): GeoPoint {
    return this.points[this.points.length - 1];
  }

  positionAt(fraction: number): GeoPoint {
    if (fraction <= 0) {
      return this.from;
    }
    if (fraction >= 1) {
      return this.to;
    }
    const target = this.length() * fraction;
    let walked = 0;
    for (let index = 1; index < this.points.length; index += 1) {
      const start = this.points[index - 1];
      const end = this.points[index];
      const leg = start.distanceKm(end);
      if (walked + leg >= target) {
        return between(start, end, leg === 0 ? 0 : (target - walked) / leg);
      }
      walked += leg;
    }
    return this.to;
  }

  private length(): number {
    let total = 0;
    for (let index = 1; index < this.points.length; index += 1) {
      total += this.points[index - 1].distanceKm(this.points[index]);
    }
    return total;
  }
}

function between(from: GeoPoint, to: GeoPoint, fraction: number): GeoPoint {
  return new GeoPoint(
    from.lat + (to.lat - from.lat) * fraction,
    from.lng + (to.lng - from.lng) * fraction,
  );
}
