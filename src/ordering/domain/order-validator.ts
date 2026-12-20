import type { GeoPoint } from '../../common/geo-point.js';
import type { Money } from '../../common/money.js';
import type { DeliveryAddress } from './delivery-address.js';
import { type DeliveryType, needsCourier } from './delivery-type.js';
import { CASH_LIMIT } from './ordering-settings.js';
import { OrderValidationError } from './ordering-errors.js';
import type { PaymentMethod } from './payment-method.js';
import type { PriceBreakdown } from './price-breakdown.js';

export interface OrderedItem {
  name: string;
  available: boolean;
}

export interface RestaurantRules {
  name: string;
  location: GeoPoint;
  minOrder: Money;
  deliveryRadiusKm: number;
  isOpen: boolean;
}

export class OrderValidator {
  beforePricing(
    restaurant: RestaurantRules,
    items: readonly OrderedItem[],
    foodSubtotal: Money,
    deliveryType: DeliveryType,
    address: DeliveryAddress | null,
  ): void {
    if (!restaurant.isOpen) {
      throw new OrderValidationError(
        'RESTAURANT_CLOSED',
        `${restaurant.name} is closed right now`,
      );
    }
    const unavailable = items.find((item) => !item.available);
    if (unavailable !== undefined) {
      throw new OrderValidationError(
        'ITEM_UNAVAILABLE',
        `${unavailable.name} is not available right now`,
      );
    }
    if (
      needsCourier(deliveryType) &&
      address !== null &&
      restaurant.location.distanceKm(address.point) >
        restaurant.deliveryRadiusKm
    ) {
      throw new OrderValidationError(
        'OUT_OF_DELIVERY_ZONE',
        `${restaurant.name} does not deliver to this address`,
      );
    }
    if (foodSubtotal.kop < restaurant.minOrder.kop) {
      throw new OrderValidationError(
        'BELOW_MINIMUM_ORDER',
        `The minimum order at ${restaurant.name} is ${restaurant.minOrder} UAH`,
      );
    }
  }

  afterPricing(method: PaymentMethod, price: PriceBreakdown): void {
    if (method === 'CASH' && price.total().kop > CASH_LIMIT.kop) {
      throw new OrderValidationError(
        'CASH_LIMIT_EXCEEDED',
        `Cash on delivery is limited to ${CASH_LIMIT} UAH`,
      );
    }
  }
}
