import { z } from "zod";

export const POINTS_DEFAULT_LIMIT = 20;
export const POINTS_MAX_LIMIT = 50;

export const pointsHistoryQuerySchema = z.object({
  cursor: z.string().trim().min(1).max(64).optional().catch(undefined),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(POINTS_MAX_LIMIT)
    .default(POINTS_DEFAULT_LIMIT)
    .catch(POINTS_DEFAULT_LIMIT),
});

export type PointsHistoryQuery = z.infer<typeof pointsHistoryQuerySchema>;
