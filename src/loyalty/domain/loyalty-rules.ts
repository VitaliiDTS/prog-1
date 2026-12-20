import { Money } from '../../common/money.js';

export const HRYVNIAS_PER_POINT = 10;
export const POINT_VALUE = Money.parse('1');
export const MAX_POINTS_SHARE = 0.3;
export const REGULAR_AFTER_ORDERS = 5;
export const REGULAR_DISCOUNT_PERCENT = 5;
export const PLUS_PRICE = Money.parse('199');
export const PLUS_DAYS = 30;

export function pointsEarnedFor(foodSubtotal: Money): number {
  return Math.floor(foodSubtotal.kop / (HRYVNIAS_PER_POINT * 100));
}

export function pointsWorth(points: number): Money {
  return POINT_VALUE.times(points);
}

export function maxPointsFor(gross: Money, balance: number): number {
  const cap = Math.floor((gross.kop * MAX_POINTS_SHARE) / POINT_VALUE.kop);
  return Math.max(0, Math.min(balance, cap));
}
