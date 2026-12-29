import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { LeaderboardEntry } from "@/lib/points";

export function PointsLeaderboard({
  entries,
  currentUserId,
}: {
  entries: LeaderboardEntry[];
  currentUserId: string;
}) {
  return (
    <section aria-labelledby="leaderboard-heading">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle id="leaderboard-heading" className="leading-snug">
            En güvenilir / en yüksek puanlı kullanıcılar
          </CardTitle>
          <CardDescription>Toplam puana göre yüksekten düşüğe sıralanır.</CardDescription>
        </CardHeader>
        <CardContent>
          {entries.length > 0 ? (
            <ol className="divide-y">
              {entries.map((entry) => (
                <li key={entry.userId} className="flex items-center gap-3 py-2.5">
                  <span className="w-7 shrink-0 text-sm font-semibold text-muted-foreground">
                    {entry.rank}.
                  </span>
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Link
                      href={`/users/${entry.userId}`}
                      className="truncate font-medium hover:underline"
                    >
                      {entry.name}
                    </Link>
                    {entry.userId === currentUserId ? (
                      <Badge variant="secondary" className="shrink-0">
                        Sen
                      </Badge>
                    ) : null}
                  </div>
                  <span className="shrink-0 font-semibold">{entry.totalPoints} puan</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">
              Henüz sıralamaya giren kullanıcı yok.
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
