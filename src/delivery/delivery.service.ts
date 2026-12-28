import {
  Injectable,
  Logger,
  type MessageEvent,
  NotFoundException,
  type OnApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Observable } from 'rxjs';
import { CatalogService } from '../catalog/catalog.service.js';
import type { AuthUser } from '../common/auth.js';
import { Clock } from '../common/clock.js';
import type { Env } from '../common/env.js';
import { DomainEvents } from '../events/domain-events.js';
import { Router, type Route } from '../geo/router.port.js';
import {
  ORDER_STATUS_CHANGED,
  OrderEvents,
  type OrderStatusChanged,
} from '../ordering/order-events.js';
import {
  OrderRepository,
  type OrderView,
} from '../ordering/order.repository.js';
import { OrderingService } from '../ordering/ordering.service.js';
import { CourierRun } from './courier-run.js';
import { CourierStream, type CourierPosition } from './courier-stream.js';
import type { DeliveryDto } from './delivery.dto.js';

const TICK_MS = 1000;
const SHORTEST_RIDE_SECONDS = 15;

@Injectable()
export class DeliveryService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(DeliveryService.name);
  private readonly runs = new Map<string, CourierRun>();
  private readonly routes = new Map<string, Route>();
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly minuteSeconds: number;

  constructor(
    private readonly ordering: OrderingService,
    private readonly orders: OrderRepository,
    private readonly catalog: CatalogService,
    private readonly router: Router,
    private readonly events: DomainEvents,
    private readonly publisher: OrderEvents,
    private readonly stream: CourierStream,
    private readonly clock: Clock,
    config: ConfigService<Env, true>,
  ) {
    this.minuteSeconds = config.get('ORDER_MINUTE_SECONDS', { infer: true });
  }

  async onModuleInit(): Promise<void> {
    this.events.on<OrderStatusChanged>(ORDER_STATUS_CHANGED, (event) => {
      if (event.status === 'DELIVERING') {
        void this.ride(event.orderId);
      }
    });
    for (const view of await this.orders.listOpen()) {
      if (view.order.status === 'DELIVERING') {
        void this.ride(view.order.id);
      }
    }
  }

  onApplicationShutdown(): void {
    for (const timer of this.timers.values()) {
      clearInterval(timer);
    }
    this.timers.clear();
    this.runs.clear();
  }

  async plan(id: string, user: AuthUser): Promise<DeliveryDto> {
    const view = await this.ordering.view(id, user);
    const { order } = view;
    const restaurant = await this.catalog.findForOrdering(order.restaurantId);
    if (restaurant === null) {
      throw new NotFoundException(`Restaurant ${order.restaurantId} not found`);
    }
    const base = {
      orderId: order.id,
      status: order.status,
      restaurant: {
        label: restaurant.name,
        lat: restaurant.location.lat,
        lng: restaurant.location.lng,
      },
    };
    if (order.address === null) {
      return {
        ...base,
        destination: null,
        route: [],
        distanceKm: 0,
        courier: null,
      };
    }
    const route = await this.routeFor(view);
    const run = this.runs.get(order.id);
    const now = this.clock.now();
    return {
      ...base,
      destination: {
        label: order.address.text,
        lat: order.address.point.lat,
        lng: order.address.point.lng,
      },
      route: route.points.map((point) => [point.lng, point.lat]),
      distanceKm: Math.round(route.km * 10) / 10,
      courier:
        run === undefined
          ? null
          : {
              lat: run.positionAt(now).lat,
              lng: run.positionAt(now).lng,
              progress: run.progressAt(now),
            },
    };
  }

  async streamFor(
    id: string,
    user: AuthUser,
  ): Promise<Observable<MessageEvent>> {
    await this.ordering.view(id, user);
    const run = this.runs.get(id);
    return this.stream.forOrder(
      id,
      run === undefined ? null : this.positionOf(run),
    );
  }

  private async ride(orderId: string): Promise<void> {
    if (this.timers.has(orderId)) {
      return;
    }
    const view = await this.orders.findView(orderId);
    if (view === null || view.order.status !== 'DELIVERING') {
      return;
    }
    const { order } = view;
    if (order.address === null) {
      return;
    }
    const route = await this.routeFor(view);
    const run = new CourierRun(
      order.id,
      order.courierId ?? order.id,
      route,
      order.statusChangedAt,
      Math.max(
        SHORTEST_RIDE_SECONDS,
        Math.round(route.minutes * this.minuteSeconds),
      ),
    );
    this.runs.set(orderId, run);
    this.logger.log(
      `Courier of ${orderId} rides ${route.km.toFixed(1)} km in ${run.seconds} s`,
    );
    this.tick(run);
    const timer = setInterval(() => {
      this.tick(run);
    }, TICK_MS);
    timer.unref?.();
    this.timers.set(orderId, timer);
  }

  private tick(run: CourierRun): void {
    this.stream.push(this.positionOf(run));
    if (run.isOver(this.clock.now())) {
      this.stop(run.orderId);
      void this.arrive(run.orderId);
    }
  }

  private stop(orderId: string): void {
    const timer = this.timers.get(orderId);
    if (timer !== undefined) {
      clearInterval(timer);
      this.timers.delete(orderId);
    }
  }

  private async arrive(orderId: string): Promise<void> {
    const view = await this.orders.findView(orderId);
    if (view === null || view.order.status !== 'DELIVERING') {
      return;
    }
    const { order } = view;
    order.deliver(this.clock.now());
    if (await this.orders.updateStatus(order, 'DELIVERING')) {
      await this.publisher.statusChanged(
        order,
        view.restaurantName,
        'DELIVERING',
      );
    }
    this.runs.delete(orderId);
  }

  private positionOf(run: CourierRun): CourierPosition {
    const now = this.clock.now();
    const point = run.positionAt(now);
    return {
      orderId: run.orderId,
      lat: point.lat,
      lng: point.lng,
      progress: run.progressAt(now),
      arrived: run.isOver(now),
    };
  }

  private async routeFor(view: OrderView): Promise<Route> {
    const known = this.routes.get(view.order.id);
    if (known !== undefined) {
      return known;
    }
    const restaurant = await this.catalog.findForOrdering(
      view.order.restaurantId,
    );
    if (restaurant === null || view.order.address === null) {
      throw new NotFoundException('This order has nowhere to go');
    }
    const route = await this.router.route(
      restaurant.location,
      view.order.address.point,
    );
    this.routes.set(view.order.id, route);
    return route;
  }
}
