import type { Money } from '../common/money.js';

export type Removal = 'REMOVED' | 'MISSING' | 'IN_USE';

export interface RestaurantDraft {
  readonly name: string;
  readonly description: string;
  readonly address: string;
  readonly lat: number;
  readonly lng: number;
  readonly cuisines: readonly string[];
  readonly priceLevel: number;
  readonly minOrder: Money;
  readonly deliveryRadiusKm: number;
  readonly avgPrepMinutes: number;
  readonly opensMinute: number;
  readonly closesMinute: number;
  readonly photo: string | null;
}

export interface RestaurantChange extends Partial<RestaurantDraft> {
  readonly isOpen?: boolean;
}

export interface PartDraft {
  readonly componentId: string;
  readonly quantity: number;
}

interface ComponentDraft {
  readonly sectionId: string;
  readonly name: string;
  readonly description: string;
  readonly photo: string | null;
}

export interface DishDraft extends ComponentDraft {
  readonly type: 'ITEM';
  readonly price: Money;
  readonly weightGrams: number | null;
}

export interface ComboDraft extends ComponentDraft {
  readonly type: 'COMBO';
  readonly discountPercent: number;
  readonly parts: readonly PartDraft[];
}

export type MenuDraft = DishDraft | ComboDraft;

export interface MenuChange extends Partial<ComponentDraft> {
  readonly available?: boolean;
  readonly price?: Money;
  readonly weightGrams?: number | null;
  readonly discountPercent?: number;
  readonly parts?: readonly PartDraft[];
}

export abstract class CatalogEditor {
  abstract addRestaurant(draft: RestaurantDraft): Promise<string>;

  abstract updateRestaurant(
    id: string,
    change: RestaurantChange,
  ): Promise<boolean>;

  abstract removeRestaurant(id: string): Promise<Removal>;

  abstract addSection(restaurantId: string, name: string): Promise<string>;

  abstract renameSection(id: string, name: string): Promise<boolean>;

  abstract removeSection(id: string): Promise<Removal>;

  abstract restaurantOfComponent(id: string): Promise<string | null>;

  abstract addComponent(
    restaurantId: string,
    draft: MenuDraft,
  ): Promise<string>;

  abstract updateComponent(id: string, change: MenuChange): Promise<void>;

  abstract removeComponent(id: string): Promise<Removal>;
}
