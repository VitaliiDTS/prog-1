import { GeoPoint } from '../../common/geo-point.js';
import { Money } from '../../common/money.js';
import { Restaurant, type RestaurantProps } from './restaurant.js';

const props: RestaurantProps = {
  id: 'r1',
  name: 'Rynok Burgers',
  description: '',
  address: 'Rynok Square 1',
  location: new GeoPoint(49.8419, 24.0315),
  cuisines: ['Burgers'],
  priceLevel: 2,
  minOrder: Money.ofUah(150),
  deliveryRadiusKm: 3,
  avgPrepMinutes: 20,
  isOpen: true,
};

describe('Restaurant', () => {
  const restaurant = new Restaurant(props);

  it('delivers only inside its radius', () => {
    expect(restaurant.deliversTo(new GeoPoint(49.8441, 24.0262))).toBe(true);
    expect(restaurant.deliversTo(new GeoPoint(49.8, 24.1))).toBe(false);
  });

  it('estimates delivery as prep plus road plus courier queue', () => {
    expect(restaurant.estimatedDeliveryMinutes(props.location)).toBe(30);
  });

  it('validates its settings', () => {
    expect(() => new Restaurant({ ...props, priceLevel: 4 })).toThrow(
      RangeError,
    );
    expect(() => new Restaurant({ ...props, deliveryRadiusKm: 0 })).toThrow(
      RangeError,
    );
    expect(() => new Restaurant({ ...props, avgPrepMinutes: 0 })).toThrow(
      RangeError,
    );
  });
});
