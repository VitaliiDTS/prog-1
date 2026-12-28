import { Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../common/env.js';

const MOST_DOUBLINGS = 6;

export type Attempt = () => Promise<boolean>;

@Injectable()
export class PaymentWatcher implements OnApplicationShutdown {
  private readonly logger = new Logger(PaymentWatcher.name);
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly seconds: number;

  constructor(config: ConfigService<Env, true>) {
    this.seconds = config.get('PAYMENT_CHECK_SECONDS', { infer: true });
  }

  watch(key: string, attempt: Attempt): void {
    if (this.seconds > 0 && !this.timers.has(key)) {
      this.schedule(key, attempt, 0);
    }
  }

  onApplicationShutdown(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
  }

  private schedule(key: string, attempt: Attempt, failures: number): void {
    const seconds = this.seconds * 2 ** Math.min(failures, MOST_DOUBLINGS);
    const timer = setTimeout(() => {
      void this.run(key, attempt, failures);
    }, seconds * 1000);
    timer.unref?.();
    this.timers.set(key, timer);
  }

  private async run(
    key: string,
    attempt: Attempt,
    failures: number,
  ): Promise<void> {
    let done = false;
    let failed = failures;
    try {
      done = await attempt();
      failed = 0;
    } catch (error) {
      failed += 1;
      this.logger.warn(`${key} will be tried again: ${String(error)}`);
    }
    if (!this.timers.has(key)) {
      return;
    }
    if (done) {
      this.timers.delete(key);
      return;
    }
    this.schedule(key, attempt, failed);
  }
}
