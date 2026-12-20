export interface LoyaltyEntryDto {
  id: string;
  orderId: string | null;
  points: number;
  reason: string;
  createdAt: string;
}

export interface LoyaltyDto {
  points: number;
  pointsValue: string;
  deliveredOrders: number;
  regular: boolean;
  ordersUntilRegular: number;
  regularDiscountPercent: number;
  plus: boolean;
  plusUntil: string | null;
  plusPrice: string;
  plusDays: number;
  maxShareOfOrderPercent: number;
  history: LoyaltyEntryDto[];
}

export interface PlusPurchaseDto {
  bought: boolean;
  message: string;
  plusUntil: string | null;
}
