import { z } from 'zod';
import { MAX_RATING, MAX_TEXT_LENGTH, MIN_RATING } from './domain/review.js';

export const idSchema = z.uuid();

export const leaveReviewSchema = z.object({
  rating: z.int().min(MIN_RATING).max(MAX_RATING),
  text: z.string().trim().max(MAX_TEXT_LENGTH).default(''),
});

export type LeaveReviewBody = z.infer<typeof leaveReviewSchema>;
