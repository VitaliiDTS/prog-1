import type { GeoPoint } from '../common/geo-point.js';
import { Route } from './domain/route.js';

export { Route };

export abstract class Router {
  abstract route(from: GeoPoint, to: GeoPoint): Promise<Route>;
}
