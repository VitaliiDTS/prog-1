import type {
  MenuComponentDto,
  MenuSectionDto,
  RestaurantDetailDto,
  RestaurantSummaryDto,
} from './catalog.dto.js';
import { ComboMeal } from './domain/combo-meal.js';
import type { DeliveryEstimate } from './domain/delivery-estimate.js';
import type { MenuComponent } from './domain/menu-component.js';
import type { MenuSection } from './domain/menu-section.js';
import type { Restaurant } from './domain/restaurant.js';

export function toRestaurantSummary(
  restaurant: Restaurant,
  estimate: DeliveryEstimate | null,
): RestaurantSummaryDto {
  return {
    id: restaurant.id,
    name: restaurant.name,
    description: restaurant.description,
    address: restaurant.address,
    cuisines: [...restaurant.cuisines],
    priceLevel: restaurant.priceLevel,
    minOrder: restaurant.minOrder.toString(),
    avgPrepMinutes: restaurant.avgPrepMinutes,
    isOpen: restaurant.isOpen,
    location: { lat: restaurant.location.lat, lng: restaurant.location.lng },
    delivery: estimate && {
      available: estimate.available,
      distanceKm: roundToTenths(estimate.distanceKm),
      etaMinutes: estimate.etaMinutes,
    },
  };
}

export function toRestaurantDetail(
  restaurant: Restaurant,
  menu: readonly MenuSection[],
  estimate: DeliveryEstimate | null,
): RestaurantDetailDto {
  return {
    ...toRestaurantSummary(restaurant, estimate),
    menu: menu.map(toMenuSection),
  };
}

function toMenuSection(section: MenuSection): MenuSectionDto {
  return {
    id: section.id,
    name: section.name,
    components: section.components.map(toMenuComponent),
  };
}

function toMenuComponent(component: MenuComponent): MenuComponentDto {
  if (component instanceof ComboMeal) {
    return {
      type: 'COMBO',
      id: component.id,
      name: component.name,
      description: component.description,
      price: component.price().toString(),
      fullPrice: component.fullPrice().toString(),
      discountPercent: component.discountPercent,
      available: component.isAvailable(),
      parts: component.contents().map((part) => ({
        quantity: part.quantity,
        component: toMenuComponent(part.component),
      })),
    };
  }
  return {
    type: 'ITEM',
    id: component.id,
    name: component.name,
    description: component.description,
    price: component.price().toString(),
    available: component.isAvailable(),
  };
}

function roundToTenths(value: number): number {
  return Math.round(value * 10) / 10;
}
