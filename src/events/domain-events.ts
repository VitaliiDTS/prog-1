import { Injectable, Logger } from '@nestjs/common';

export interface DomainEvent {
  readonly name: string;
  readonly at: Date;
}

export type EventHandler<E extends DomainEvent> = (
  event: E,
) => void | Promise<void>;

@Injectable()
export class DomainEvents {
  private readonly logger = new Logger(DomainEvents.name);
  private readonly handlers = new Map<string, EventHandler<never>[]>();

  on<E extends DomainEvent>(name: E['name'], handler: EventHandler<E>): void {
    const existing = this.handlers.get(name);
    if (existing === undefined) {
      this.handlers.set(name, [handler as EventHandler<never>]);
      return;
    }
    existing.push(handler as EventHandler<never>);
  }

  async publish<E extends DomainEvent>(event: E): Promise<void> {
    const handlers = this.handlers.get(event.name) ?? [];
    await Promise.all(
      handlers.map(async (handler) => {
        try {
          await (handler as EventHandler<E>)(event);
        } catch (error) {
          this.logger.error(
            `A subscriber of ${event.name} failed`,
            error instanceof Error ? error.stack : String(error),
          );
        }
      }),
    );
  }
}
