import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/auth.js';
import { Clock } from '../common/clock.js';
import { LoyaltyService } from '../loyalty/loyalty.service.js';
import type { Order } from './domain/order.js';
import { OrderEvents } from './order-events.js';
import { OrderRepository, type OrderView } from './order.repository.js';
import { PaymentStrategies } from './payment-strategies.js';

@Injectable()
export class OrderingService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly payments: PaymentStrategies,
    private readonly publisher: OrderEvents,
    private readonly loyalty: LoyaltyService,
    private readonly clock: Clock,
  ) {}

  listForCustomer(customerId: string): Promise<OrderView[]> {
    return this.orders.listForCustomer(customerId);
  }

  async view(id: string, user: AuthUser): Promise<OrderView> {
    const view = await this.orders.findView(id);
    if (view === null) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    this.requireAccess(view.order, user);
    return view;
  }

  async confirmPayment(
    id: string,
    user: AuthUser,
    approved: boolean,
  ): Promise<OrderView> {
    const view = await this.view(id, user);
    const { order } = view;
    const previous = order.status;
    const outcome = await this.payments
      .forMethod(order.paymentMethod)
      .pay(order, approved, this.clock.now());
    await this.orders.updateStatus(
      order,
      outcome.success && order.paymentRef !== null
        ? {
            provider: 'mock-bank',
            providerRef: order.paymentRef,
            amount: order.price.total(),
            status: 'CHARGED',
          }
        : null,
    );
    await this.publisher.statusChanged(order, view.restaurantName, previous);
    return { ...view, order, history: await this.historyOf(id) };
  }

  async cancel(
    id: string,
    user: AuthUser,
    reason: string | null,
  ): Promise<OrderView> {
    const view = await this.view(id, user);
    const { order } = view;
    const previous = order.status;
    order.cancel(user.role, reason, this.clock.now());
    await this.payments.forMethod(order.paymentMethod).refund(order);
    await this.orders.markRefunded(order.id);
    await this.loyalty.refund(order.customerId, order.id);
    await this.orders.updateStatus(order, null);
    await this.publisher.statusChanged(order, view.restaurantName, previous);
    return { ...view, order, history: await this.historyOf(id) };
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
