import type { GeoPoint } from './geo-point.js';

export const COURIER_QUEUE_MINUTES = 10;

const ROAD_DETOUR_FACTOR = 1.3;
const COURIER_SPEED_KMH = 25;

export function estimatedRoadKm(from: GeoPoint, to: GeoPoint): number {
  return from.distanceKm(to) * ROAD_DETOUR_FACTOR;
}

export function estimatedRoadMinutes(from: GeoPoint, to: GeoPoint): number {
  return Math.ceil((estimatedRoadKm(from, to) / COURIER_SPEED_KMH) * 60);
}

export function estimatedDeliveryMinutes(
  prepMinutes: number,
  roadMinutes: number,
): number {
  return prepMinutes + roadMinutes + COURIER_QUEUE_MINUTES;
}
