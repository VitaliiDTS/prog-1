import { GeoPoint } from '../../common/geo-point.js';
import { Money } from '../../common/money.js';
import { OpeningHours, parseTime } from './opening-hours.js';
import { Restaurant, type RestaurantProps } from './restaurant.js';

const rynokSquare = new GeoPoint(49.8419, 24.0315);
const operaHouse = new GeoPoint(49.8441, 24.0262);
const noon = parseTime('12:00');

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
  acceptingOrders: true,
  hours: OpeningHours.AROUND_THE_CLOCK,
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

    expect(exact.canDeliverTo(operaHouse, noon)).toBe(true);
    expect(tooSmall.canDeliverTo(operaHouse, noon)).toBe(false);
  });

  it('does not deliver while it is not taking orders', () => {
    const paused = new Restaurant({ ...props, acceptingOrders: false });

    expect(paused.isOpenAt(noon)).toBe(false);
    expect(paused.canDeliverTo(operaHouse, noon)).toBe(false);
    expect(paused.estimateDelivery(operaHouse, noon).available).toBe(false);
  });

  it('is open only within its opening hours', () => {
    const lunchOnly = new Restaurant({
      ...props,
      hours: OpeningHours.parse('12:00', '16:00'),
    });

    expect(lunchOnly.isOpenAt(parseTime('11:59'))).toBe(false);
    expect(lunchOnly.isOpenAt(noon)).toBe(true);
    expect(lunchOnly.canDeliverTo(operaHouse, parseTime('16:00'))).toBe(false);
  });

  it('estimates delivery time and fee from the road distance', () => {
    const estimate = restaurant.estimateDelivery(operaHouse, noon);
    const far = restaurant.estimateDelivery(
      new GeoPoint(49.8355, 24.0143),
      noon,
    );

    expect(estimate.available).toBe(true);
    expect(estimate.distanceKm).toBeCloseTo(0.45, 2);
    expect(estimate.etaMinutes).toBe(20 + 2 + 10);
    expect(estimate.fee.toString()).toBe('29.00');
    expect(far.fee.toString()).toBe('39.00');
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
