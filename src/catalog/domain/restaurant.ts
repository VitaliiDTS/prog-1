import { standardDeliveryFee } from '../../common/delivery-fee.js';
import {
  estimatedDeliveryMinutes,
  estimatedRoadKm,
  estimatedRoadMinutes,
} from '../../common/delivery-time.js';
import type { GeoPoint } from '../../common/geo-point.js';
import type { Money } from '../../common/money.js';
import { DeliveryEstimate } from './delivery-estimate.js';
import type { OpeningHours } from './opening-hours.js';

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
  acceptingOrders: boolean;
  hours: OpeningHours;
  photo?: string | null;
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
  readonly acceptingOrders: boolean;
  readonly hours: OpeningHours;
  readonly photo: string | null;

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
    this.acceptingOrders = props.acceptingOrders;
    this.hours = props.hours;
    this.photo = props.photo ?? null;
  }

  isOpenAt(minuteOfDay: number): boolean {
    return this.acceptingOrders && this.hours.isOpenAt(minuteOfDay);
  }

  canDeliverTo(point: GeoPoint, minuteOfDay: number): boolean {
    return (
      this.isOpenAt(minuteOfDay) &&
      this.location.distanceKm(point) <= this.deliveryRadiusKm
    );
  }

  estimateDelivery(to: GeoPoint, minuteOfDay: number): DeliveryEstimate {
    return new DeliveryEstimate(
      this.canDeliverTo(to, minuteOfDay),
      this.location.distanceKm(to),
      estimatedDeliveryMinutes(
        this.avgPrepMinutes,
        estimatedRoadMinutes(this.location, to),
      ),
      standardDeliveryFee(estimatedRoadKm(this.location, to)),
    );
  }
}
