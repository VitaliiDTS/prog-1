export interface CreatedDto {
  id: string;
}

export interface CuisineDto {
  id: string;
  name: string;
  slug: string;
}

export interface DeliveryEstimateDto {
  available: boolean;
  distanceKm: number;
  etaMinutes: number;
  fee: string;
}

export interface RatingDto {
  average: number;
  count: number;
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
  acceptingOrders: boolean;
  opensAt: string;
  closesAt: string;
  location: { lat: number; lng: number };
  photo: string | null;
  rating: RatingDto;
  delivery: DeliveryEstimateDto | null;
}

export interface MenuItemDto {
  type: 'ITEM';
  id: string;
  name: string;
  description: string;
  price: string;
  weightGrams: number | null;
  available: boolean;
  photo: string | null;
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
  weightGrams: number | null;
  available: boolean;
  photo: string | null;
  parts: ComboPartDto[];
}

export type MenuComponentDto = MenuItemDto | ComboMealDto;

export interface MenuSectionDto {
  id: string;
  name: string;
  components: MenuComponentDto[];
}

export interface RestaurantDetailDto extends RestaurantSummaryDto {
  deliveryRadiusKm: number;
  menu: MenuSectionDto[];
}
