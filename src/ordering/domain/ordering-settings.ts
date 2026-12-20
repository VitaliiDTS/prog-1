import { Money } from '../../common/money.js';

export const SERVICE_FEE_PERCENT = 5;
export const MIN_SERVICE_FEE = Money.parse('9');
export const EXPRESS_SURCHARGE = Money.parse('30');
export const CASH_LIMIT = Money.parse('3000');

export function serviceFee(foodSubtotal: Money): Money {
  const percentage = foodSubtotal.percent(SERVICE_FEE_PERCENT);
  return percentage.kop < MIN_SERVICE_FEE.kop ? MIN_SERVICE_FEE : percentage;
}
