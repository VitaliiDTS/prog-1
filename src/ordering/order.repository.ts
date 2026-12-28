import type { Order } from './domain/order.js';
import type { OrderStatus } from './domain/order-status.js';

export interface StatusEntry {
  status: OrderStatus;
  at: Date;
}

export interface OrderView {
  order: Order;
  restaurantName: string;
  restaurantPrepMinutes: number;
  history: StatusEntry[];
}

export abstract class OrderRepository {
  abstract nextId(): string;

  abstract create(order: Order): Promise<void>;

  abstract updateStatus(order: Order, previous: OrderStatus): Promise<boolean>;

  abstract findById(id: string): Promise<Order | null>;

  abstract findView(id: string): Promise<OrderView | null>;

  abstract listForCustomer(customerId: string): Promise<OrderView[]>;

  abstract listOpen(): Promise<OrderView[]>;

  abstract listRecent(limit: number): Promise<OrderView[]>;

  abstract listAwaitingPayment(): Promise<string[]>;

  abstract listOwingMoney(): Promise<string[]>;
}
