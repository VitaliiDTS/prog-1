import { ConfigService } from '@nestjs/config';
import type { Env } from '../common/env.js';
import { PaymentWatcher } from './payment-watcher.js';

describe('PaymentWatcher', () => {
  const build = (seconds: number) =>
    new PaymentWatcher(
      new ConfigService<Env, true>({ PAYMENT_CHECK_SECONDS: seconds }),
    );

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks again until the attempt is done', async () => {
    const attempt = vi
      .fn<() => Promise<boolean>>()
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);
    build(5).watch('order-1', attempt);

    await vi.advanceTimersByTimeAsync(4_000);
    expect(attempt).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(60_000);
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('gives a failing bank more and more time', async () => {
    const attempt = vi
      .fn<() => Promise<boolean>>()
      .mockRejectedValue(new Error('no answer'));
    build(5).watch('order-1', attempt);

    await vi.advanceTimersByTimeAsync(5_000);
    expect(attempt).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(9_000);
    expect(attempt).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1_000);
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('watches one thing once and stops with the application', async () => {
    const attempt = vi.fn<() => Promise<boolean>>().mockResolvedValue(false);
    const watcher = build(5);
    watcher.watch('order-1', attempt);
    watcher.watch('order-1', attempt);

    await vi.advanceTimersByTimeAsync(5_000);
    expect(attempt).toHaveBeenCalledTimes(1);

    watcher.onApplicationShutdown();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(attempt).toHaveBeenCalledTimes(1);
  });

  it('can be switched off', async () => {
    const attempt = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    build(0).watch('order-1', attempt);

    await vi.advanceTimersByTimeAsync(60_000);
    expect(attempt).not.toHaveBeenCalled();
  });
});
