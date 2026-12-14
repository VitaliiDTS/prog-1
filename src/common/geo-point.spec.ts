import { GeoPoint } from './geo-point.js';

describe('GeoPoint', () => {
  const rynokSquare = new GeoPoint(49.8419, 24.0315);
  const operaHouse = new GeoPoint(49.8441, 24.0262);

  it('measures the straight-line distance', () => {
    expect(rynokSquare.distanceKm(operaHouse)).toBeCloseTo(0.45, 2);
  });

  it('is zero for the same point', () => {
    expect(rynokSquare.distanceKm(rynokSquare)).toBe(0);
  });

  it('rejects impossible coordinates', () => {
    expect(() => new GeoPoint(91, 0)).toThrow(RangeError);
    expect(() => new GeoPoint(0, 181)).toThrow(RangeError);
    expect(() => new GeoPoint(Number.NaN, 0)).toThrow(RangeError);
  });
});
