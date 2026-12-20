export const PAYMENT_METHODS = ['CARD_ONLINE', 'CASH'] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
