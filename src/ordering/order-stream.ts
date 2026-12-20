import {
  Injectable,
  type MessageEvent,
  type OnModuleInit,
} from '@nestjs/common';
import {
  filter,
  interval,
  map,
  merge,
  type Observable,
  of,
  startWith,
  Subject,
  takeWhile,
} from 'rxjs';
import { DomainEvents } from '../events/domain-events.js';
import type { Order } from './domain/order.js';
import { isTerminal, type OrderStatus } from './domain/order-status.js';
import {
  ORDER_STATUS_CHANGED,
  type OrderStatusChanged,
} from './order-events.js';

const HEARTBEAT_MS = 25_000;

export interface OrderStatusMessage {
  orderId: string;
  status: OrderStatus;
  at: string;
  etaMinutes: number;
  closeReason: string | null;
}

type Tick =
  { kind: 'status'; event: OrderStatusChanged } | { kind: 'heartbeat' };

@Injectable()
export class OrderStream implements OnModuleInit {
  private readonly changes = new Subject<OrderStatusChanged>();

  constructor(private readonly events: DomainEvents) {}

  onModuleInit(): void {
    this.events.on<OrderStatusChanged>(ORDER_STATUS_CHANGED, (event) => {
      this.changes.next(event);
    });
  }

  forOrder(order: Order): Observable<MessageEvent> {
    const opening = snapshot(order);
    if (isTerminal(order.status)) {
      return of(opening);
    }
    const statuses = this.changes.pipe(
      filter((event) => event.orderId === order.id),
      map((event): Tick => ({ kind: 'status', event })),
    );
    const heartbeats = interval(HEARTBEAT_MS).pipe(
      map((): Tick => ({ kind: 'heartbeat' })),
    );
    return merge(statuses, heartbeats).pipe(
      takeWhile(
        (tick) => tick.kind === 'heartbeat' || !isTerminal(tick.event.status),
        true,
      ),
      map(toMessage),
      startWith(opening),
    );
  }
}

function toMessage(tick: Tick): MessageEvent {
  if (tick.kind === 'heartbeat') {
    return { type: 'heartbeat', data: {} };
  }
  const { event } = tick;
  return {
    type: 'status',
    data: {
      orderId: event.orderId,
      status: event.status,
      at: event.at.toISOString(),
      etaMinutes: event.etaMinutes,
      closeReason: event.closeReason,
    } satisfies OrderStatusMessage,
  };
}

function snapshot(order: Order): MessageEvent {
  return {
    type: 'status',
    data: {
      orderId: order.id,
      status: order.status,
      at: order.statusChangedAt.toISOString(),
      etaMinutes: order.etaMinutes,
      closeReason: order.closeReason,
    } satisfies OrderStatusMessage,
  };
}
