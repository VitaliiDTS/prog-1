import { z } from 'zod';

export const buyPlusSchema = z.object({
  approved: z.boolean(),
});

export type BuyPlusBody = z.infer<typeof buyPlusSchema>;
