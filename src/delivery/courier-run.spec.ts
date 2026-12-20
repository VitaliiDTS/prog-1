import { GeoPoint } from '../common/geo-point.js';
import { Route } from '../geo/router.port.js';
import { CourierRun } from './courier-run.js';

describe('CourierRun', () => {
  const start = new GeoPoint(49.8355, 24.0143);
  const end = new GeoPoint(49.845, 24.0143);
  const route = Route.straight(start, end, 1.2);
  const startedAt = new Date('2026-12-20T12:00:00Z');
  const run = new CourierRun('order-1', 'courier-1', route, startedAt, 60);

  const after = (seconds: number) =>
    new Date(startedAt.getTime() + seconds * 1000);

  it('refuses a ride with no time in it', () => {
    expect(() => new CourierRun('order-1', 'c', route, startedAt, 0)).toThrow(
      RangeError,
    );
  });

  it('waits at the restaurant when it starts', () => {
    expect(run.progressAt(startedAt)).toBe(0);
    expect(run.positionAt(startedAt)).toEqual(start);
    expect(run.isOver(startedAt)).toBe(false);
  });

  it('is halfway after half the time', () => {
    expect(run.progressAt(after(30))).toBeCloseTo(0.5, 5);
    expect(run.positionAt(after(30)).lat).toBeCloseTo(
      (start.lat + end.lat) / 2,
      5,
    );
  });

  it('arrives and stays there', () => {
    expect(run.isOver(after(60))).toBe(true);
    expect(run.positionAt(after(90))).toEqual(end);
    expect(run.progressAt(after(90))).toBe(1);
  });
});
