import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import type { Env } from '../common/env.js';
import { NominatimApi } from './infrastructure/nominatim.api.js';
import type { Place } from './place.js';

const MIN_QUERY_LENGTH = 3;
const RESULT_LIMIT = 6;
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_SIZE = 200;
const MIN_GAP_MS = 1100;

interface CacheEntry {
  places: Place[];
  at: number;
}

@Injectable()
export class PlacesService {
  private readonly logger = new Logger(PlacesService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly api: NominatimApi;
  private queue: Promise<unknown> = Promise.resolve();
  private lastCall = 0;

  constructor(
    config: ConfigService<Env, true>,
    private readonly clock: Clock,
  ) {
    this.api = new NominatimApi(
      config.get('NOMINATIM_URL', { infer: true }),
      config.get('NOMINATIM_USER_AGENT', { infer: true }),
    );
  }

  async search(query: string): Promise<Place[]> {
    const key = query.trim().toLowerCase();
    if (key.length < MIN_QUERY_LENGTH) {
      return [];
    }
    const cached = this.cache.get(key);
    const now = this.clock.now().getTime();
    if (cached !== undefined && now - cached.at < CACHE_TTL_MS) {
      return cached.places;
    }
    try {
      const places = await this.oneAtATime(() =>
        this.api.search(key, RESULT_LIMIT),
      );
      this.remember(key, places, now);
      return places;
    } catch (error) {
      this.logger.warn(`Nominatim is not answering: ${String(error)}`);
      return cached?.places ?? [];
    }
  }

  private remember(key: string, places: Place[], at: number): void {
    if (this.cache.size >= CACHE_SIZE) {
      const oldest = this.cache.keys().next();
      if (!oldest.done) {
        this.cache.delete(oldest.value);
      }
    }
    this.cache.set(key, { places, at });
  }

  private oneAtATime<T>(call: () => Promise<T>): Promise<T> {
    const answer = this.queue.then(async () => {
      const wait = MIN_GAP_MS - (Date.now() - this.lastCall);
      if (wait > 0) {
        await new Promise((resume) => setTimeout(resume, wait));
      }
      this.lastCall = Date.now();
      return call();
    });
    this.queue = answer.catch(() => undefined);
    return answer;
  }
}
