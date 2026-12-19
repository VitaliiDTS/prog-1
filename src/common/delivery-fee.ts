import { Money } from './money.js';

const BASE_FEE = Money.parse('29');
const FEE_PER_EXTRA_KM = Money.parse('10');
const INCLUDED_KM = 1;

export function standardDeliveryFee(roadKm: number): Money {
  if (!Number.isFinite(roadKm) || roadKm < 0) {
    throw new RangeError(`Road distance must be non-negative: ${roadKm}`);
  }
  const extraKm = Math.max(0, Math.ceil(roadKm - INCLUDED_KM));
  return BASE_FEE.plus(FEE_PER_EXTRA_KM.times(extraKm));
}
