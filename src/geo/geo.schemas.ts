import { z } from 'zod';

export const placeSearchSchema = z.object({
  q: z.string().trim().min(1, 'Type a street or a place').max(120),
});

export type PlaceSearchQuery = z.infer<typeof placeSearchSchema>;
