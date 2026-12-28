import type { DeliveryType } from './domain/delivery-type.js';
import type { OrderStatus } from './domain/order-status.js';
import type { LoyaltyStatus } from '../loyalty/loyalty.status.js';
import type { PaymentMethod } from './domain/payment-method.js';

export interface DeliveryOptionQuoteDto {
  type: DeliveryType;
  available: boolean;
  unavailableReason: string | null;
  deliveryFee: string;
  serviceFee: string;
  adjustments: AdjustmentDto[];
  total: string;
  etaMinutes: number;
  pointsUsed: number;
}

export interface CartQuoteDto {
  loyalty: LoyaltyStatus;
  restaurantId: string;
  restaurantName: string;
  isOpen: boolean;
  minOrder: string;
  foodSubtotal: string;
  belowMinimum: boolean;
  unavailableItems: string[];
  options: DeliveryOptionQuoteDto[];
}

export interface OrderLineDto {
  componentId: string | null;
  name: string;
  unitPrice: string;
  quantity: number;
  note: string;
  total: string;
}

export interface AdjustmentDto {
  label: string;
  amount: string;
}

export interface OrderStatusEntryDto {
  status: OrderStatus;
  at: string;
}

export interface OrderDto {
  id: string;
  restaurantId: string;
  restaurantName: string;
  status: OrderStatus;
  deliveryType: DeliveryType;
  paymentMethod: PaymentMethod;
  address: string | null;
  comment: string;
  lines: OrderLineDto[];
  foodSubtotal: string;
  deliveryFee: string;
  serviceFee: string;
  adjustments: AdjustmentDto[];
  total: string;
  etaMinutes: number;
  closeReason: string | null;
  canCancel: boolean;
  needsPayment: boolean;
  createdAt: string;
  statusChangedAt: string;
  history: OrderStatusEntryDto[];
}

export interface PaymentPageDto {
  url: string | null;
}

export interface PlacedOrderDto {
  order: OrderDto;
  message: string;
  paid: boolean;
}
