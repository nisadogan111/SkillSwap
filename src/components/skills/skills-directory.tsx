"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
import {
  SKILL_CATEGORIES,
  SKILL_LEVEL_LABELS,
  SKILL_TYPE_LABELS,
  type SkillCategory,
  type SkillLevelValue,
  type SkillTypeValue,
} from "@/lib/skill-options";
import { AnimatedNumber } from "@/components/y2k/animated-number";
import { InteractiveCard } from "@/components/y2k/interactive-card";
import { buildSkillsHref, type SkillsListParams } from "@/lib/skills-url";
import { cn } from "@/lib/utils";

export type ListedUserSkill = {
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
};

type SkillsDirectoryProps = {
  items: ListedUserSkill[];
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

function groupByCategory(items: ListedUserSkill[]) {
  const map = new Map<string, ListedUserSkill[]>();
  for (const item of items) {
    const list = map.get(item.skill.category);
    if (list) {
      list.push(item);
    } else {
      map.set(item.skill.category, [item]);
    }
  }

  const orderIndex = new Map<string, number>(
    SKILL_CATEGORIES.map((cat, index) => [cat, index])
  );

  return Array.from(map.entries()).sort(([catA], [catB]) => {
    const idxA = orderIndex.get(catA) ?? Number.MAX_SAFE_INTEGER;
    const idxB = orderIndex.get(catB) ?? Number.MAX_SAFE_INTEGER;
    if (idxA !== idxB) return idxA - idxB;
    return catA.localeCompare(catB, "tr-TR");
  });
}

export function SkillsDirectory({
  items,
  pagination,
  summary,
  filters,
}: SkillsDirectoryProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  // Filtre değişince sayfa 1'e dönülür; aramada geçmiş şişmesin diye replace kullanılır.
  const navigate = React.useCallback(
    (next: Omit<SkillsListParams, "page">, options?: { replace?: boolean }) => {
      const href = buildSkillsHref({ ...next, page: 1 });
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
    return <SkillsEmptyState />;
  }

  const grouped = groupByCategory(items);
  const hasActiveFilter = Boolean(
    filters.type || filters.category || filters.q
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Özet kartları */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <InteractiveCard>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Toplam beceri</CardDescription>
              <CardTitle className="text-2xl">
                <AnimatedNumber value={summary.totalAll} />
              </CardTitle>
            </CardHeader>
          </Card>
        </InteractiveCard>
        <InteractiveCard>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>{SKILL_TYPE_LABELS.TEACH}</CardDescription>
              <CardTitle className="text-2xl">
                <AnimatedNumber value={summary.teachCount} />
              </CardTitle>
            </CardHeader>
          </Card>
        </InteractiveCard>
        <InteractiveCard>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>{SKILL_TYPE_LABELS.LEARN}</CardDescription>
              <CardTitle className="text-2xl">
                <AnimatedNumber value={summary.learnCount} />
              </CardTitle>
            </CardHeader>
          </Card>
        </InteractiveCard>
      </div>

      <SkillsFilterPanel
        filters={filters}
        summary={summary}
        isPending={isPending}
        onChange={navigate}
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
          ) : null}
        </p>

        {/* Kategoriye göre gruplanmış beceri grid'i */}
        {grouped.length === 0 ? (
          <SkillsEmptyState isFiltered={hasActiveFilter} query={filters.q} />
        ) : (
          <div className="flex flex-col gap-8">
            {grouped.map(([category, categoryItems]) => (
              <section
                key={category}
                aria-labelledby={`category-${category}`}
                className="space-y-3"
              >
                <div className="flex items-center justify-between border-b pb-2">
                  <h2
                    id={`category-${category}`}
                    className="text-lg font-semibold tracking-tight"
                  >
                    {category}
                  </h2>
                  <Badge variant="outline" className="badge-sparkle">
                    {categoryItems.length} beceri
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categoryItems.map((item) => (
                    <InteractiveCard key={item.id}>
                      <Link
                        href={`/skills/${item.id}`}
                        className="group relative block h-full overflow-hidden rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Card className="flex h-full flex-col justify-between">
                          <CardHeader className="space-y-2 pb-3">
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
              </section>
            ))}
          </div>
        )}

        <SkillsPagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          filters={filters}
        />
      </div>
    </div>
  );
}
