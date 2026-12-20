import { z } from 'zod';
import { MAX_PRICE_LEVEL, MIN_PRICE_LEVEL } from './domain/restaurant.js';

const decimal = z
  .string()
  .trim()
  .regex(/^-?\d+(\.\d+)?$/, 'Expected a number')
  .transform(Number);

const wholeNumber = z
  .string()
  .trim()
  .regex(/^\d+$/, 'Expected a whole number')
  .transform(Number);

const coordinates = {
  lat: decimal.pipe(z.number().min(-90).max(90)).optional(),
  lng: decimal.pipe(z.number().min(-180).max(180)).optional(),
};

function hasBothOrNeither(query: { lat?: number; lng?: number }): boolean {
  return (query.lat === undefined) === (query.lng === undefined);
}

const bothCoordinates = {
  message: 'Pass both lat and lng',
  path: ['lng'],
};

export const locationQuerySchema = z
  .object(coordinates)
  .refine(hasBothOrNeither, bothCoordinates);

export const listRestaurantsQuerySchema = z
  .object({
    ...coordinates,
    cuisine: z.string().trim().min(1).optional(),
    priceLevel: wholeNumber
      .pipe(z.number().min(MIN_PRICE_LEVEL).max(MAX_PRICE_LEVEL))
      .optional(),
    q: z.string().trim().min(1).max(100).optional(),
    maxEta: wholeNumber.pipe(z.number().positive()).optional(),
    sort: z.enum(['name', 'eta']).default('name'),
  })
  .refine(hasBothOrNeither, bothCoordinates)
  .refine(
    (query) =>
      query.lat !== undefined ||
      (query.maxEta === undefined && query.sort === 'name'),
    { message: 'maxEta and sort=eta need lat and lng', path: ['lat'] },
  );

export const restaurantIdSchema = z.uuid();

export type LocationQuery = z.infer<typeof locationQuerySchema>;
export type ListRestaurantsQuery = z.infer<typeof listRestaurantsQuerySchema>;

const time = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Expected HH:MM');

export const editRestaurantSchema = z
  .object({
    isOpen: z.boolean().optional(),
    opensAt: time.optional(),
    closesAt: time.optional(),
  })
  .refine(
    (body) => Object.values(body).some((value) => value !== undefined),
    'Change at least one thing',
  )
  .refine(
    (body) => (body.opensAt === undefined) === (body.closesAt === undefined),
    { message: 'Pass both opensAt and closesAt', path: ['closesAt'] },
  );

export const editDishSchema = z.object({ available: z.boolean() });

export type EditRestaurantBody = z.infer<typeof editRestaurantSchema>;
export type EditDishBody = z.infer<typeof editDishSchema>;
