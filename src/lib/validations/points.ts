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

export const LEADERBOARD_DEFAULT_LIMIT = 10;
export const LEADERBOARD_MAX_LIMIT = 50;

export const leaderboardQuerySchema = z.object({
  limit: z.coerce
    .number({ invalid_type_error: "limit bir sayı olmalıdır." })
    .int("limit tam sayı olmalıdır.")
    .min(1, "limit en az 1 olmalıdır.")
    .max(LEADERBOARD_MAX_LIMIT, `limit en fazla ${LEADERBOARD_MAX_LIMIT} olabilir.`)
    .default(LEADERBOARD_DEFAULT_LIMIT),
});
