import {
  Injectable,
  Logger,
  type OnApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import type { Env } from '../common/env.js';
import { DomainEvents } from '../events/domain-events.js';
import { needsCourier } from './domain/delivery-type.js';
import type { Order } from './domain/order.js';
import type { OrderStatus } from './domain/order-status.js';
import {
  ORDER_STATUS_CHANGED,
  OrderEvents,
  type OrderStatusChanged,
} from './order-events.js';
import { OrderRepository, type OrderView } from './order.repository.js';

const ANSWER_SECONDS = 4;
const COURIER_SECONDS = 3;

interface Step {
  readonly next: OrderStatus;
  readonly seconds: number;
  apply(order: Order, view: OrderView, at: Date): void;
}

@Injectable()
export class OrderProgress implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(OrderProgress.name);
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly enabled: boolean;
  private readonly minuteSeconds: number;

  constructor(
    private readonly orders: OrderRepository,
    private readonly events: DomainEvents,
    private readonly publisher: OrderEvents,
    private readonly clock: Clock,
    config: ConfigService<Env, true>,
  ) {
    this.enabled = config.get('ORDER_AUTO_PROGRESS', { infer: true });
    this.minuteSeconds = config.get('ORDER_MINUTE_SECONDS', { infer: true });
  }

  async onModuleInit(): Promise<void> {
    if (!this.enabled) {
      return;
    }
    this.events.on<OrderStatusChanged>(ORDER_STATUS_CHANGED, (event) => {
      this.follow(event.orderId);
    });
    for (const view of await this.orders.listOpen()) {
      this.follow(view.order.id);
    }
  }

  onApplicationShutdown(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
  }

  follow(orderId: string): void {
    if (!this.enabled) {
      return;
    }
    const running = this.timers.get(orderId);
    if (running !== undefined) {
      clearTimeout(running);
      this.timers.delete(orderId);
    }
    void this.schedule(orderId);
  }

  private async schedule(orderId: string): Promise<void> {
    const view = await this.orders.findView(orderId);
    if (view === null) {
      return;
    }
    const step = this.stepFor(view);
    if (step === null) {
      return;
    }
    const timer = setTimeout(() => {
      this.timers.delete(orderId);
      void this.advance(orderId, step.next);
    }, step.seconds * 1000);
    timer.unref?.();
    this.timers.set(orderId, timer);
  }

  private async advance(orderId: string, expected: OrderStatus): Promise<void> {
    const view = await this.orders.findView(orderId);
    if (view === null) {
      return;
    }
    const step = this.stepFor(view);
    if (step === null || step.next !== expected) {
      return;
    }
    const { order } = view;
    const previous = order.status;
    try {
      step.apply(order, view, this.clock.now());
    } catch (error) {
      this.logger.warn(`Order ${orderId} could not move on: ${String(error)}`);
      return;
    }
    await this.orders.updateStatus(order, null);
    await this.publisher.statusChanged(order, view.restaurantName, previous);
  }

  private stepFor(view: OrderView): Step | null {
    const { order } = view;
    switch (order.status) {
      case 'PLACED':
        return {
          next: 'ACCEPTED',
          seconds: ANSWER_SECONDS,
          apply: (target, source, at) => {
            target.accept(source.restaurantPrepMinutes, at);
          },
        };
      case 'ACCEPTED':
        return {
          next: 'PREPARING',
          seconds: ANSWER_SECONDS,
          apply: (target, _source, at) => {
            target.startCooking(at);
          },
        };
      case 'PREPARING':
        return {
          next: 'READY',
          seconds: this.cookingSeconds(view),
          apply: (target, _source, at) => {
            target.markReady(at);
          },
        };
      case 'READY':
        return needsCourier(order.deliveryType)
          ? {
              next: 'DELIVERING',
              seconds: COURIER_SECONDS,
              apply: (target, _source, at) => {
                if (target.courierId === null) {
                  target.assignCourier(this.orders.nextId());
                }
                target.pickUp(at);
              },
            }
          : null;
      case 'DELIVERING':
        return {
          next: 'DELIVERED',
          seconds: this.ridingSeconds(view),
          apply: (target, _source, at) => {
            target.deliver(at);
          },
        };
      default:
        return null;
    }
  }

  private cookingSeconds(view: OrderView): number {
    const minutes = view.order.prepMinutes ?? view.restaurantPrepMinutes;
    return Math.max(1, Math.round(minutes * this.minuteSeconds));
  }

  private ridingSeconds(view: OrderView): number {
    const { order } = view;
    const cooking = order.prepMinutes ?? view.restaurantPrepMinutes;
    const minutes = Math.max(1, order.etaMinutes - cooking);
    return Math.max(1, Math.round(minutes * this.minuteSeconds));
  }
}
