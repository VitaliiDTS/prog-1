import type { GeoPoint } from '../common/geo-point.js';
import { estimatedRoadKm } from '../common/delivery-time.js';
import { Route } from './domain/route.js';
import { Router } from './router.port.js';

export class StraightLineRouter extends Router {
  route(from: GeoPoint, to: GeoPoint): Promise<Route> {
    return Promise.resolve(Route.straight(from, to, estimatedRoadKm(from, to)));
  }
}
