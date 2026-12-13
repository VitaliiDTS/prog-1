export interface CuisineDto {
  id: string;
  name: string;
  slug: string;
}

export interface DeliveryEstimateDto {
  available: boolean;
  distanceKm: number;
  etaMinutes: number;
}

export interface RestaurantSummaryDto {
  id: string;
  name: string;
  description: string;
  address: string;
  cuisines: string[];
  priceLevel: number;
  minOrder: string;
  avgPrepMinutes: number;
  isOpen: boolean;
  location: { lat: number; lng: number };
  delivery: DeliveryEstimateDto | null;
}

export interface MenuItemDto {
  type: 'ITEM';
  id: string;
  name: string;
  description: string;
  price: string;
  available: boolean;
}

export interface ComboPartDto {
  quantity: number;
  component: MenuComponentDto;
}

export interface ComboMealDto {
  type: 'COMBO';
  id: string;
  name: string;
  description: string;
  price: string;
  fullPrice: string;
  discountPercent: number;
  available: boolean;
  parts: ComboPartDto[];
}

export type MenuComponentDto = MenuItemDto | ComboMealDto;

export interface MenuSectionDto {
  id: string;
  name: string;
  components: MenuComponentDto[];
}

export interface RestaurantDetailDto extends RestaurantSummaryDto {
  menu: MenuSectionDto[];
}
