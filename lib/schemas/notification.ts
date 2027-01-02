// Input of PUT /api/notifications (spec 022).
import { z } from "zod";

export const updateNotificationsSchema = z
  .object({
    /** Marks every notice as read. */
    read: z.literal(true).optional(),
    orders: z.boolean().optional(),
    favorites: z.boolean().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Nothing to change");

export type UpdateNotificationsInput = z.infer<typeof updateNotificationsSchema>;
