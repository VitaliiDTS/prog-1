import { z } from 'zod';

const coordinates = {
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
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
    priceLevel: z.coerce.number().int().min(1).max(3).optional(),
    q: z.string().trim().min(1).max(100).optional(),
    maxEta: z.coerce.number().int().positive().optional(),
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
