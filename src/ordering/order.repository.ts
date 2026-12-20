import type { Money } from '../common/money.js';
import type { Order } from './domain/order.js';
import type { OrderStatus } from './domain/order-status.js';

export interface StatusEntry {
  status: OrderStatus;
  at: Date;
}

export interface PaymentRecord {
  provider: string;
  providerRef: string;
  amount: Money;
  status: 'CHARGED' | 'REFUNDED' | 'CASH';
}

export interface OrderView {
  order: Order;
  restaurantName: string;
  restaurantPrepMinutes: number;
  history: StatusEntry[];
}

export abstract class OrderRepository {
  abstract nextId(): string;

  abstract create(order: Order, payment: PaymentRecord | null): Promise<void>;

  abstract updateStatus(
    order: Order,
    payment: PaymentRecord | null,
  ): Promise<void>;

  abstract findById(id: string): Promise<Order | null>;

  abstract findView(id: string): Promise<OrderView | null>;

  abstract listForCustomer(customerId: string): Promise<OrderView[]>;

  abstract listOpen(): Promise<OrderView[]>;

  abstract listRecent(limit: number): Promise<OrderView[]>;

  abstract markRefunded(orderId: string): Promise<void>;
}
