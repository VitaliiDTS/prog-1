import { Injectable, type MessageEvent } from '@nestjs/common';
import {
  filter,
  interval,
  map,
  merge,
  type Observable,
  startWith,
  Subject,
} from 'rxjs';

const HEARTBEAT_MS = 25_000;

export interface CourierPosition {
  orderId: string;
  lat: number;
  lng: number;
  progress: number;
  arrived: boolean;
}

@Injectable()
export class CourierStream {
  private readonly moves = new Subject<CourierPosition>();

  push(position: CourierPosition): void {
    this.moves.next(position);
  }

  forOrder(
    orderId: string,
    current: CourierPosition | null,
  ): Observable<MessageEvent> {
    const positions = this.moves.pipe(
      filter((position) => position.orderId === orderId),
      map((position): MessageEvent => ({ type: 'courier', data: position })),
    );
    const heartbeats = interval(HEARTBEAT_MS).pipe(
      map((): MessageEvent => ({ type: 'heartbeat', data: {} })),
    );
    const live = merge(positions, heartbeats);
    return current === null
      ? live
      : live.pipe(startWith<MessageEvent>({ type: 'courier', data: current }));
  }
}
