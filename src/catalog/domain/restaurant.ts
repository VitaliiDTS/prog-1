import type { GeoPoint } from '../../common/geo-point.js';
import type { Money } from '../../common/money.js';

export interface RestaurantProps {
  id: string;
  name: string;
  description: string;
  address: string;
  location: GeoPoint;
  cuisines: readonly string[];
  priceLevel: number;
  minOrder: Money;
  deliveryRadiusKm: number;
  avgPrepMinutes: number;
  isOpen: boolean;
}

export class Restaurant {
  static readonly COURIER_QUEUE_MINUTES = 10;

  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly address: string;
  readonly location: GeoPoint;
  readonly cuisines: readonly string[];
  readonly priceLevel: number;
  readonly minOrder: Money;
  readonly deliveryRadiusKm: number;
  readonly avgPrepMinutes: number;
  readonly isOpen: boolean;

  constructor(props: RestaurantProps) {
    if (![1, 2, 3].includes(props.priceLevel)) {
      throw new RangeError(`Price level must be 1..3: ${props.priceLevel}`);
    }
    if (props.deliveryRadiusKm <= 0) {
      throw new RangeError('Delivery radius must be positive');
    }
    if (!Number.isInteger(props.avgPrepMinutes) || props.avgPrepMinutes <= 0) {
      throw new RangeError('Preparation time must be a positive integer');
    }
    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.address = props.address;
    this.location = props.location;
    this.cuisines = [...props.cuisines];
    this.priceLevel = props.priceLevel;
    this.minOrder = props.minOrder;
    this.deliveryRadiusKm = props.deliveryRadiusKm;
    this.avgPrepMinutes = props.avgPrepMinutes;
    this.isOpen = props.isOpen;
  }

  deliversTo(point: GeoPoint): boolean {
    return this.location.distanceKm(point) <= this.deliveryRadiusKm;
  }

  estimatedDeliveryMinutes(to: GeoPoint): number {
    return (
      this.avgPrepMinutes +
      this.location.estimatedRoadMinutes(to) +
      Restaurant.COURIER_QUEUE_MINUTES
    );
  }
}
