import { GeoPoint } from '../../common/geo-point.js';
import { Money } from '../../common/money.js';
import { Restaurant, type RestaurantProps } from './restaurant.js';

const rynokSquare = new GeoPoint(49.8419, 24.0315);
const operaHouse = new GeoPoint(49.8441, 24.0262);

const props: RestaurantProps = {
  id: 'r1',
  name: 'Rynok Burgers',
  description: '',
  address: 'Rynok Square 1',
  location: rynokSquare,
  cuisines: ['Burgers'],
  priceLevel: 2,
  minOrder: Money.parse('150'),
  deliveryRadiusKm: 3,
  avgPrepMinutes: 20,
  isOpen: true,
};

describe('Restaurant', () => {
  const restaurant = new Restaurant(props);

  it('delivers up to and including its radius', () => {
    const exact = new Restaurant({
      ...props,
      deliveryRadiusKm: rynokSquare.distanceKm(operaHouse),
    });
    const tooSmall = new Restaurant({
      ...props,
      deliveryRadiusKm: rynokSquare.distanceKm(operaHouse) - 0.001,
    });

    expect(exact.canDeliverTo(operaHouse)).toBe(true);
    expect(tooSmall.canDeliverTo(operaHouse)).toBe(false);
  });

  it('does not deliver while closed', () => {
    const closed = new Restaurant({ ...props, isOpen: false });

    expect(closed.canDeliverTo(operaHouse)).toBe(false);
    expect(closed.estimateDelivery(operaHouse).available).toBe(false);
  });

  it('estimates delivery as prep plus road plus courier queue', () => {
    const estimate = restaurant.estimateDelivery(operaHouse);

    expect(estimate.available).toBe(true);
    expect(estimate.distanceKm).toBeCloseTo(0.45, 2);
    expect(estimate.etaMinutes).toBe(20 + 2 + 10);
  });

  it('validates its settings', () => {
    expect(() => new Restaurant({ ...props, priceLevel: 4 })).toThrow(
      RangeError,
    );
    expect(() => new Restaurant({ ...props, deliveryRadiusKm: 0 })).toThrow(
      RangeError,
    );
    expect(
      () => new Restaurant({ ...props, deliveryRadiusKm: Number.NaN }),
    ).toThrow(RangeError);
    expect(() => new Restaurant({ ...props, avgPrepMinutes: 0 })).toThrow(
      RangeError,
    );
  });
});
