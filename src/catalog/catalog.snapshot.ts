import type { GeoPoint } from '../common/geo-point.js';
import type { Money } from '../common/money.js';

export interface OrderableItem {
  id: string;
  name: string;
  price: Money;
  available: boolean;
}

export interface RestaurantForOrdering {
  id: string;
  name: string;
  address: string;
  location: GeoPoint;
  minOrder: Money;
  deliveryRadiusKm: number;
  avgPrepMinutes: number;
  isOpen: boolean;
  items: readonly OrderableItem[];
}
