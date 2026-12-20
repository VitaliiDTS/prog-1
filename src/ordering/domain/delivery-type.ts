export const DELIVERY_TYPES = ['STANDARD', 'EXPRESS', 'PICKUP'] as const;

export type DeliveryType = (typeof DELIVERY_TYPES)[number];

export function needsCourier(type: DeliveryType): boolean {
  return type !== 'PICKUP';
}
