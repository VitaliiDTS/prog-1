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
