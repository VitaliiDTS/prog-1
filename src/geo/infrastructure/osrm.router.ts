import { z } from 'zod';
import { GeoPoint } from '../../common/geo-point.js';
import { Route } from '../domain/route.js';
import { Router } from '../router.port.js';

const TIMEOUT_MS = 2500;

const answerSchema = z.object({
  code: z.literal('Ok'),
  routes: z
    .array(
      z.object({
        distance: z.number().nonnegative(),
        duration: z.number().nonnegative(),
        geometry: z.object({
          coordinates: z.array(z.tuple([z.number(), z.number()])).min(2),
        }),
      }),
    )
    .min(1),
});

export class OsrmRouter extends Router {
  constructor(
    private readonly baseUrl: string,
    private readonly userAgent: string,
  ) {
    super();
  }

  async route(from: GeoPoint, to: GeoPoint): Promise<Route> {
    const path = `${from.lng},${from.lat};${to.lng},${to.lat}`;
    const url = new URL(`${this.baseUrl}/route/v1/driving/${path}`);
    url.searchParams.set('overview', 'full');
    url.searchParams.set('geometries', 'geojson');
    const response = await fetch(url, {
      headers: { 'user-agent': this.userAgent },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`OSRM answered ${response.status}`);
    }
    const answer = answerSchema.parse(await response.json());
    const best = answer.routes[0];
    return new Route(
      best.geometry.coordinates.map(([lng, lat]) => new GeoPoint(lat, lng)),
      best.distance / 1000,
      best.duration / 60,
    );
  }
}
