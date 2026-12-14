import {
  estimatedDeliveryMinutes,
  estimatedRoadKm,
  estimatedRoadMinutes,
} from './delivery-time.js';
import { GeoPoint } from './geo-point.js';

describe('delivery time', () => {
  const rynokSquare = new GeoPoint(49.8419, 24.0315);
  const tenKmNorth = new GeoPoint(49.8419 + 10 / 111.195, 24.0315);

  it('estimates the road as 1.3 times the straight line', () => {
    expect(estimatedRoadKm(rynokSquare, tenKmNorth)).toBeCloseTo(13, 1);
  });

  it('estimates road minutes at 25 km/h, rounded up', () => {
    expect(estimatedRoadMinutes(rynokSquare, tenKmNorth)).toBe(32);
    expect(estimatedRoadMinutes(rynokSquare, rynokSquare)).toBe(0);
  });

  it('adds preparation, road and the courier queue', () => {
    expect(estimatedDeliveryMinutes(20, 32)).toBe(62);
  });
});
