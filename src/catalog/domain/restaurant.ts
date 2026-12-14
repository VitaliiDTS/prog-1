import {
  estimatedDeliveryMinutes,
  estimatedRoadMinutes,
} from '../../common/delivery-time.js';
import type { GeoPoint } from '../../common/geo-point.js';
import type { Money } from '../../common/money.js';
import { DeliveryEstimate } from './delivery-estimate.js';

export const MIN_PRICE_LEVEL = 1;
export const MAX_PRICE_LEVEL = 3;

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
    if (
      !Number.isInteger(props.priceLevel) ||
      props.priceLevel < MIN_PRICE_LEVEL ||
      props.priceLevel > MAX_PRICE_LEVEL
    ) {
      throw new RangeError(
        `Price level must be ${MIN_PRICE_LEVEL}..${MAX_PRICE_LEVEL}: ${props.priceLevel}`,
      );
    }
    if (
      !Number.isFinite(props.deliveryRadiusKm) ||
      props.deliveryRadiusKm <= 0
    ) {
      throw new RangeError('Delivery radius must be a positive number');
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

  canDeliverTo(point: GeoPoint): boolean {
    return (
      this.isOpen && this.location.distanceKm(point) <= this.deliveryRadiusKm
    );
  }

  estimateDelivery(to: GeoPoint): DeliveryEstimate {
    return new DeliveryEstimate(
      this.canDeliverTo(to),
      this.location.distanceKm(to),
      estimatedDeliveryMinutes(
        this.avgPrepMinutes,
        estimatedRoadMinutes(this.location, to),
      ),
    );
  }
}
