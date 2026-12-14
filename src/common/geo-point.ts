const EARTH_RADIUS_KM = 6371;

export class GeoPoint {
  constructor(
    readonly lat: number,
    readonly lng: number,
  ) {
    if (!(lat >= -90 && lat <= 90) || !(lng >= -180 && lng <= 180)) {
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
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
