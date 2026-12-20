import type { GeoPoint } from '../../common/geo-point.js';

export class DeliveryAddress {
  constructor(
    readonly text: string,
    readonly point: GeoPoint,
  ) {
    if (text.trim() === '') {
      throw new RangeError('Delivery address must not be empty');
    }
  }
}
