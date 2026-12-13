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

  it('estimates road minutes from a 1.3 detour and 25 km/h', () => {
    const tenKmNorth = new GeoPoint(49.8419 + 10 / 111.195, 24.0315);

    expect(rynokSquare.estimatedRoadKm(tenKmNorth)).toBeCloseTo(13, 1);
    expect(rynokSquare.estimatedRoadMinutes(tenKmNorth)).toBe(32);
  });

  it('rejects impossible coordinates', () => {
    expect(() => new GeoPoint(91, 0)).toThrow(RangeError);
    expect(() => new GeoPoint(0, 181)).toThrow(RangeError);
  });
});
