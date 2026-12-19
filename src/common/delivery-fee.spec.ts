import { standardDeliveryFee } from './delivery-fee.js';

describe('standardDeliveryFee', () => {
  it.each([
    [0, '29.00'],
    [1, '29.00'],
    [1.01, '39.00'],
    [2, '39.00'],
    [2.3, '49.00'],
  ])('charges %d km of road %s', (roadKm, fee) => {
    expect(standardDeliveryFee(roadKm).toString()).toBe(fee);
  });

  it('rejects a negative or unknown distance', () => {
    expect(() => standardDeliveryFee(-1)).toThrow(RangeError);
    expect(() => standardDeliveryFee(Number.NaN)).toThrow(RangeError);
  });
});
