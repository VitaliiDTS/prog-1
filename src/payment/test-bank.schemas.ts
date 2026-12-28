import { z } from 'zod';

export const paymentRefSchema = z.string().regex(/^TXN-[0-9a-f-]{36}$/);

export const decisionSchema = z.object({
  approved: z.boolean(),
});

export type DecisionBody = z.infer<typeof decisionSchema>;
