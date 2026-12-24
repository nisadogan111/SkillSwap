import Link from "next/link";
import type { MatchStatus } from "@prisma/client";

import { MATCH_STATUS_META } from "@/components/matches/match-status-badge";
import type { MatchStatusCounts } from "@/lib/matches";
import { cn } from "@/lib/utils";
import {
  MATCH_STATUS_VALUES,
  type MatchDirection,
} from "@/lib/validations/match";

const DIRECTION_LABELS: Record<MatchDirection, string> = {
  all: "Tümü",
  received: "Gelen",
  sent: "Gönderilen",
};

export function buildMatchesHref({
  status,
  direction,
}: {
  status?: MatchStatus;
  direction: MatchDirection;
}) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (direction !== "all") params.set("direction", direction);
  const query = params.toString();
  return query ? `/matches?${query}` : "/matches";
}

const chipBase =
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function MatchHistoryFilters({
  status,
  direction,
  counts,
}: {
  status?: MatchStatus;
  direction: MatchDirection;
  counts: MatchStatusCounts;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <nav aria-label="Duruma göre filtrele" className="-mx-1 overflow-x-auto px-1">
        <ul className="flex gap-2">
          <li>
            <Link
              href={buildMatchesHref({ direction })}
              aria-current={!status ? "page" : undefined}
              className={cn(
                chipBase,
                !status
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:bg-muted"
              )}
            >
              Tümü <span className="opacity-70">{counts.total}</span>
            </Link>
          </li>
          {MATCH_STATUS_VALUES.map((value) => {
            const meta = MATCH_STATUS_META[value];
            const active = status === value;
            return (
              <li key={value}>
                <Link
                  href={buildMatchesHref({ status: value, direction })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    chipBase,
                    "whitespace-nowrap",
                    active ? meta.chipActiveClass : "bg-background hover:bg-muted"
                  )}
                >
                  <span aria-hidden="true">{meta.icon}</span>
                  {meta.label}
                  <span className="opacity-70">{counts[value]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="Yöne göre filtrele">
        <ul className="inline-flex rounded-lg border bg-muted/40 p-1">
          {(Object.keys(DIRECTION_LABELS) as MatchDirection[]).map((value) => {
            const active = direction === value;
            return (
              <li key={value}>
                <Link
                  href={buildMatchesHref({ status, direction: value })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {DIRECTION_LABELS[value]}
                  {value === "received" && counts.incomingPending > 0 ? (
                    <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 text-xs font-semibold text-amber-950">
                      {counts.incomingPending}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
