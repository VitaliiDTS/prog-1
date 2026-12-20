import { GeoPoint } from '../../common/geo-point.js';
import { Route } from './route.js';

describe('Route', () => {
  const start = new GeoPoint(49.8355, 24.0143);
  const middle = new GeoPoint(49.84, 24.0143);
  const end = new GeoPoint(49.845, 24.0143);

  it('needs at least two points', () => {
    expect(() => new Route([start], 1, 2)).toThrow(RangeError);
  });

  it('draws a straight line at courier speed', () => {
    const route = Route.straight(start, end, 2.5);

    expect(route.points).toHaveLength(2);
    expect(route.km).toBe(2.5);
    expect(route.minutes).toBeCloseTo(6, 1);
  });

  it('stays at the ends outside the ride', () => {
    const route = new Route([start, middle, end], 1.1, 3);

    expect(route.positionAt(-1)).toBe(route.from);
    expect(route.positionAt(2)).toBe(route.to);
  });

  it('walks along the geometry', () => {
    const route = new Route([start, middle, end], 1.1, 3);

    const half = route.positionAt(0.5);

    expect(half.lng).toBeCloseTo(24.0143, 6);
    expect(half.lat).toBeGreaterThan(start.lat);
    expect(half.lat).toBeLessThan(end.lat);
    expect(route.positionAt(0.25).lat).toBeLessThan(half.lat);
  });
});
