import { DomainEvents, type DomainEvent } from './domain-events.js';

interface Pinged extends DomainEvent {
  readonly name: 'pinged';
  readonly value: number;
}

const pinged = (value: number): Pinged => ({
  name: 'pinged',
  at: new Date('2026-12-20T10:00:00Z'),
  value,
});

describe('DomainEvents', () => {
  it('calls every subscriber of the published event', async () => {
    const events = new DomainEvents();
    const seen: number[] = [];
    events.on<Pinged>('pinged', (event) => {
      seen.push(event.value);
    });
    events.on<Pinged>('pinged', (event) => {
      seen.push(event.value * 2);
    });

    await events.publish(pinged(3));

    expect(seen).toEqual([3, 6]);
  });

  it('ignores events nobody subscribed to', async () => {
    const events = new DomainEvents();

    await expect(events.publish(pinged(1))).resolves.toBeUndefined();
  });

  it('keeps the other subscribers running when one fails', async () => {
    const events = new DomainEvents();
    const seen: number[] = [];
    events.on<Pinged>('pinged', () => {
      throw new Error('this subscriber is broken');
    });
    events.on<Pinged>('pinged', (event) => {
      seen.push(event.value);
    });

    await events.publish(pinged(7));

    expect(seen).toEqual([7]);
  });

  it('waits for asynchronous subscribers', async () => {
    const events = new DomainEvents();
    const seen: number[] = [];
    events.on<Pinged>('pinged', async (event) => {
      await Promise.resolve();
      seen.push(event.value);
    });

    await events.publish(pinged(5));

    expect(seen).toEqual([5]);
  });
});
