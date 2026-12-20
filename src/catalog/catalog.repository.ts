import type { MenuSection } from './domain/menu-section.js';
import type { Rating } from './domain/rating.js';
import type { Restaurant } from './domain/restaurant.js';

export interface Cuisine {
  id: string;
  name: string;
  slug: string;
}

export interface RestaurantFilter {
  cuisine?: string;
  priceLevel?: number;
  search?: string;
  ids?: string[];
}

export interface RestaurantChange {
  isOpen?: boolean;
  opensMinute?: number;
  closesMinute?: number;
}

export interface RestaurantWithMenu {
  restaurant: Restaurant;
  menu: MenuSection[];
}

export abstract class CatalogRepository {
  abstract findCuisines(): Promise<Cuisine[]>;

  abstract findRestaurants(filter: RestaurantFilter): Promise<Restaurant[]>;

  abstract findRestaurantWithMenu(
    id: string,
  ): Promise<RestaurantWithMenu | null>;

  abstract findRatings(ids: readonly string[]): Promise<Map<string, Rating>>;

  abstract updateRestaurant(
    id: string,
    change: RestaurantChange,
  ): Promise<boolean>;

  abstract setComponentAvailable(
    id: string,
    available: boolean,
  ): Promise<boolean>;
}
