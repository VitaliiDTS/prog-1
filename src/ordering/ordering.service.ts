import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/auth.js';
import { Clock } from '../common/clock.js';
import type { Order } from './domain/order.js';
import type { OrderStatus } from './domain/order-status.js';
import { IllegalOrderTransitionError } from './domain/ordering-errors.js';
import { OrderEvents } from './order-events.js';
import { OrderRepository, type OrderView } from './order.repository.js';
import { PaymentStrategies } from './payment-strategies.js';

@Injectable()
export class OrderingService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly payments: PaymentStrategies,
    private readonly publisher: OrderEvents,
    private readonly clock: Clock,
  ) {}

  listForCustomer(customerId: string): Promise<OrderView[]> {
    return this.orders.listForCustomer(customerId);
  }

  listRecent(limit: number): Promise<OrderView[]> {
    return this.orders.listRecent(limit);
  }

  async moveOn(
    id: string,
    user: AuthUser,
    next: OrderStatus,
    reason: string | null,
  ): Promise<OrderView> {
    const view = await this.view(id, user);
    const { order } = view;
    const previous = order.status;
    const at = this.clock.now();
    switch (next) {
      case 'ACCEPTED':
        order.accept(view.restaurantPrepMinutes, at);
        break;
      case 'PREPARING':
        order.startCooking(at);
        break;
      case 'READY':
        order.markReady(at);
        break;
      case 'DELIVERING':
        if (order.courierId === null) {
          order.assignCourier(this.orders.nextId());
        }
        order.pickUp(at);
        break;
      case 'DELIVERED':
        if (order.status === 'READY') {
          order.pickUp(at);
        } else {
          order.deliver(at);
        }
        break;
      default:
        order.reject(reason ?? 'The restaurant cannot take this order', at);
    }
    return this.save(view, previous);
  }

  async view(id: string, user: AuthUser): Promise<OrderView> {
    const view = await this.orders.findView(id);
    if (view === null) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    this.requireAccess(view.order, user);
    return view;
  }

  async openPayment(id: string, user: AuthUser): Promise<string | null> {
    await this.view(id, user);
    await this.settlePayment(id);
    const { order, restaurantName } = await this.view(id, user);
    if (order.status !== 'PENDING_PAYMENT') {
      return null;
    }
    return this.payments
      .forMethod(order.paymentMethod)
      .open(order, restaurantName);
  }

  async checkPayment(id: string, user: AuthUser): Promise<OrderView> {
    await this.view(id, user);
    await this.settlePayment(id);
    return this.view(id, user);
  }

  async settlePayment(id: string): Promise<boolean> {
    const view = await this.orders.findView(id);
    if (view === null || !isAwaitingPayment(view.order)) {
      return true;
    }
    const { order } = view;
    await this.payments
      .forMethod(order.paymentMethod)
      .settle(order, this.clock.now());
    if (isAwaitingPayment(order)) {
      return false;
    }
    if (await this.orders.updateStatus(order, 'PENDING_PAYMENT')) {
      await this.publisher.statusChanged(
        order,
        view.restaurantName,
        'PENDING_PAYMENT',
      );
    }
    return true;
  }

  async returnMoney(id: string): Promise<void> {
    const order = await this.orders.findById(id);
    if (order !== null) {
      await this.payments.forMethod(order.paymentMethod).refund(order);
    }
  }

  async cancel(
    id: string,
    user: AuthUser,
    reason: string | null,
  ): Promise<OrderView> {
    const view = await this.view(id, user);
    const previous = view.order.status;
    view.order.cancel(user.role, reason, this.clock.now());
    return this.save(view, previous);
  }

  private async save(
    view: OrderView,
    previous: OrderStatus,
  ): Promise<OrderView> {
    const { order } = view;
    if (!(await this.orders.updateStatus(order, previous))) {
      throw new IllegalOrderTransitionError(
        'This order has just moved on. Refresh the page and try again',
      );
    }
    await this.publisher.statusChanged(order, view.restaurantName, previous);
    return { ...view, order, history: await this.historyOf(order.id) };
  }

  private async historyOf(id: string): Promise<OrderView['history']> {
    const view = await this.orders.findView(id);
    return view?.history ?? [];
  }

  private requireAccess(order: Order, user: AuthUser): void {
    if (user.role !== 'admin' && order.customerId !== user.id) {
      throw new ForbiddenException('This order belongs to someone else');
    }
  }
}

function isAwaitingPayment(order: Order): boolean {
  return order.status === 'PENDING_PAYMENT';
}
