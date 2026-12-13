const EARTH_RADIUS_KM = 6371;
const ROAD_TO_STRAIGHT_RATIO = 1.3;
const COURIER_SPEED_KMH = 25;

export class GeoPoint {
  constructor(
    readonly lat: number,
    readonly lng: number,
  ) {
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      throw new RangeError(`Not a valid coordinate: ${lat}, ${lng}`);
    }
  }

  distanceKm(other: GeoPoint): number {
    const dLat = toRadians(other.lat - this.lat);
    const dLng = toRadians(other.lng - this.lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(this.lat)) *
        Math.cos(toRadians(other.lat)) *
        Math.sin(dLng / 2) ** 2;
    return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
  }

  estimatedRoadKm(other: GeoPoint): number {
    return this.distanceKm(other) * ROAD_TO_STRAIGHT_RATIO;
  }

  estimatedRoadMinutes(other: GeoPoint): number {
    return Math.ceil((this.estimatedRoadKm(other) / COURIER_SPEED_KMH) * 60);
  }
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
