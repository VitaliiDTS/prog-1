import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../common/env.js';
import type { GeoPoint } from '../common/geo-point.js';
import type { Route } from './domain/route.js';
import { OsrmRouter } from './infrastructure/osrm.router.js';
import { Router } from './router.port.js';
import { StraightLineRouter } from './straight-line.router.js';

@Injectable()
export class RoutingService extends Router {
  private readonly logger = new Logger(RoutingService.name);
  private readonly fallback = new StraightLineRouter();
  private readonly osrm: OsrmRouter | null;

  constructor(config: ConfigService<Env, true>) {
    super();
    const url = config.get('OSRM_URL', { infer: true });
    const userAgent = config.get('OSM_USER_AGENT', { infer: true });
    this.osrm = url === '' ? null : new OsrmRouter(url, userAgent);
  }

  async route(from: GeoPoint, to: GeoPoint): Promise<Route> {
    if (this.osrm === null) {
      return this.fallback.route(from, to);
    }
    try {
      return await this.osrm.route(from, to);
    } catch (error) {
      this.logger.warn(
        `OSRM is not answering, drawing a straight line: ${String(error)}`,
      );
      return this.fallback.route(from, to);
    }
  }
}
