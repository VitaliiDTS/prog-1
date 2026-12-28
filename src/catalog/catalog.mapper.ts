import type {
  MenuComponentDto,
  MenuSectionDto,
  RestaurantDetailDto,
  RestaurantSummaryDto,
} from './catalog.dto.js';
import { ComboMeal } from './domain/combo-meal.js';
import type { DeliveryEstimate } from './domain/delivery-estimate.js';
import { formatTime } from './domain/opening-hours.js';
import { Rating } from './domain/rating.js';
import type { MenuComponent } from './domain/menu-component.js';
import type { MenuSection } from './domain/menu-section.js';
import type { Restaurant } from './domain/restaurant.js';

export function toRestaurantSummary(
  restaurant: Restaurant,
  estimate: DeliveryEstimate | null,
  minuteOfDay: number,
  rating: Rating = Rating.NONE,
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
    isOpen: restaurant.isOpenAt(minuteOfDay),
    acceptingOrders: restaurant.acceptingOrders,
    opensAt: formatTime(restaurant.hours.opensAt),
    closesAt: formatTime(restaurant.hours.closesAt),
    location: { lat: restaurant.location.lat, lng: restaurant.location.lng },
    photo: restaurant.photo,
    rating: { average: rating.average, count: rating.count },
    delivery: estimate && {
      available: estimate.available,
      distanceKm: roundToTenths(estimate.distanceKm),
      etaMinutes: estimate.etaMinutes,
      fee: estimate.fee.toString(),
    },
  };
}

export function toRestaurantDetail(
  restaurant: Restaurant,
  menu: readonly MenuSection[],
  estimate: DeliveryEstimate | null,
  minuteOfDay: number,
  rating: Rating = Rating.NONE,
): RestaurantDetailDto {
  return {
    ...toRestaurantSummary(restaurant, estimate, minuteOfDay, rating),
    deliveryRadiusKm: restaurant.deliveryRadiusKm,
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
      weightGrams: component.weightGrams(),
      available: component.isAvailable(),
      photo: component.photo,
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
    weightGrams: component.weightGrams(),
    available: component.isAvailable(),
    photo: component.photo,
  };
}

function roundToTenths(value: number): number {
  return Math.round(value * 10) / 10;
}
