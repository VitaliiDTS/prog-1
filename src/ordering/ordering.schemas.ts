import { z } from 'zod';
import { DELIVERY_TYPES } from './domain/delivery-type.js';
import { PAYMENT_METHODS } from './domain/payment-method.js';

const STAFF_STATUSES = [
  'ACCEPTED',
  'PREPARING',
  'READY',
  'DELIVERING',
  'DELIVERED',
  'REJECTED',
] as const;

const cartItem = z.object({
  componentId: z.uuid(),
  quantity: z.int().min(1).max(20),
  note: z.string().trim().max(200).optional(),
});

const items = z.array(cartItem).min(1).max(30);

const address = z.object({
  text: z.string().trim().min(1, 'Enter a delivery address').max(200),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const usePoints = z.int().min(0).max(100000).optional();

export const quoteSchema = z.object({
  restaurantId: z.uuid(),
  items,
  address: address.optional(),
  usePoints,
});

export const placeOrderSchema = z
  .object({
    restaurantId: z.uuid(),
    items,
    deliveryType: z.enum(DELIVERY_TYPES),
    paymentMethod: z.enum(PAYMENT_METHODS),
    address: address.optional(),
    comment: z.string().trim().max(300).optional(),
    usePoints,
  })
  .refine(
    (body) => (body.deliveryType === 'PICKUP') === (body.address === undefined),
    {
      error: 'Delivery needs an address and pickup takes none',
      path: ['address'],
    },
  );

export const confirmPaymentSchema = z.object({
  approved: z.boolean(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().max(200).optional(),
});

export const orderIdSchema = z.uuid();

export type QuoteBody = z.infer<typeof quoteSchema>;
export type PlaceOrderBody = z.infer<typeof placeOrderSchema>;
export type ConfirmPaymentBody = z.infer<typeof confirmPaymentSchema>;
export type CancelOrderBody = z.infer<typeof cancelOrderSchema>;

export const moveOrderSchema = z.object({
  status: z.enum(STAFF_STATUSES),
  reason: z.string().trim().max(200).optional(),
});

export type MoveOrderBody = z.infer<typeof moveOrderSchema>;
