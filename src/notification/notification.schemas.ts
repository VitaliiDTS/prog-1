import { z } from 'zod';

export const notificationIdSchema = z.uuid('Use the id of a notification');
