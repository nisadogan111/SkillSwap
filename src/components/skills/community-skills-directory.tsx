"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { UserAvatar } from "@/components/profile/user-avatar";
import { SkillTypeBadge } from "@/components/skills/skill-type-badge";
import { SkillsEmptyState } from "@/components/skills/skills-empty-state";
import { SkillsFilterPanel } from "@/components/skills/skills-filter-panel";
import { SkillsPagination } from "@/components/skills/skills-pagination";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { InteractiveCard } from "@/components/y2k/interactive-card";
import {
  SKILL_LEVEL_LABELS,
  type SkillCategory,
  type SkillLevelValue,
  type SkillTypeValue,
} from "@/lib/skill-options";
import { buildSkillsHref, type SkillsListParams } from "@/lib/skills-url";
import { cn } from "@/lib/utils";

const BROWSE_PATH = "/skills/browse";

export type CommunityListedSkill = {
  id: string;
  type: SkillTypeValue;
  level: SkillLevelValue;
  notes: string | null;
  skill: {
    id: string;
    name: string;
    category: string;
    description: string | null;
  };
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
    location: string | null;
  };
};

type CommunitySkillsDirectoryProps = {
  items: CommunityListedSkill[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    totalAll: number;
    teachCount: number;
    learnCount: number;
  };
  filters: {
    type?: SkillTypeValue;
    category?: SkillCategory;
    q?: string;
  };
};

export function CommunitySkillsDirectory({
  items,
  pagination,
  summary,
  filters,
}: CommunitySkillsDirectoryProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const navigate = React.useCallback(
    (next: Omit<SkillsListParams, "page">, options?: { replace?: boolean }) => {
      const href = buildSkillsHref({ ...next, page: 1 }, BROWSE_PATH);
      startTransition(() => {
        if (options?.replace) {
          router.replace(href, { scroll: false });
        } else {
          router.push(href, { scroll: false });
        }
      });
    },
    [router]
  );

  if (summary.totalAll === 0) {
    return (
      <EmptyState
        title="Toplulukta henüz beceri yok"
        description="Diğer üyeler beceri ekledikçe burada arayıp filtreleyebilirsin."
        actionHref="/skills/new"
        actionLabel="Kendi becerini ekle"
      />
    );
  }

  const hasActiveFilter = Boolean(filters.type || filters.category || filters.q);

  return (
    <div className="flex flex-col gap-6">
      <SkillsFilterPanel
        filters={filters}
        summary={summary}
        isPending={isPending}
        onChange={navigate}
        basePath={BROWSE_PATH}
        searchLabel="Topluluk becerilerinde ara"
      />

      <div
        aria-busy={isPending}
        className={cn(
          "flex flex-col gap-6 transition-opacity",
          isPending && "opacity-60"
        )}
      >
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {filters.q ? (
            <>
              <span className="font-medium text-foreground">
                &ldquo;{filters.q}&rdquo;
              </span>{" "}
              için {pagination.total} sonuç bulundu
            </>
          ) : hasActiveFilter ? (
            <>{pagination.total} sonuç bulundu</>
          ) : (
            <>Toplulukta {pagination.total} beceri listeleniyor</>
          )}
        </p>

        {items.length === 0 ? (
          <SkillsEmptyState
            isFiltered={hasActiveFilter}
            query={filters.q}
            clearHref={BROWSE_PATH}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <InteractiveCard key={item.id}>
                <Link
                  href={`/skills/${item.id}`}
                  className="group relative block h-full overflow-hidden rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Card className="flex h-full flex-col justify-between">
                    <CardHeader className="space-y-3 pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base leading-snug group-hover:underline">
                          {item.skill.name}
                        </CardTitle>
                        <Badge variant="outline" className="badge-sparkle">
                          {item.skill.category}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <SkillTypeBadge type={item.type} />
                        <Badge variant="secondary">
                          {SKILL_LEVEL_LABELS[item.level]}
                        </Badge>
                      </div>
                      <div className="flex min-w-0 items-center gap-2">
                        <UserAvatar
                          name={item.user.name}
                          avatarUrl={item.user.avatarUrl}
                          size={32}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {item.user.name}
                          </p>
                          {item.user.location ? (
                            <CardDescription className="truncate">
                              {item.user.location}
                            </CardDescription>
                          ) : null}
                        </div>
                      </div>
                    </CardHeader>
                    {(item.notes || item.skill.description) ? (
                      <CardContent className="pt-0">
                        <p className="line-clamp-3 text-sm text-muted-foreground">
                          {item.notes ?? item.skill.description}
                        </p>
                      </CardContent>
                    ) : null}
                  </Card>
                </Link>
              </InteractiveCard>
            ))}
          </div>
        )}

        <SkillsPagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          filters={filters}
          basePath={BROWSE_PATH}
        />
      </div>
    </div>
  );
}
