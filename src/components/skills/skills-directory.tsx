"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { SkillTypeBadge } from "@/components/skills/skill-type-badge";
import { SkillsEmptyState } from "@/components/skills/skills-empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import {
  SKILL_CATEGORIES,
  SKILL_LEVEL_LABELS,
  SKILL_TYPE_LABELS,
  type SkillCategory,
  type SkillLevelValue,
  type SkillTypeValue,
} from "@/lib/skill-options";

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
  };
};

function buildSkillsHref(params: {
  page?: number;
  type?: SkillTypeValue;
  category?: SkillCategory;
}) {
  const query = new URLSearchParams();
  if (params.type) query.set("type", params.type);
  if (params.category) query.set("category", params.category);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  const qs = query.toString();
  return qs ? `/skills?${qs}` : "/skills";
}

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

  if (summary.totalAll === 0) {
    return <SkillsEmptyState />;
  }

  const grouped = groupByCategory(items);
  const hasActiveFilter = Boolean(filters.type || filters.category);

  const navigate = (next: {
    page?: number;
    type?: SkillTypeValue;
    category?: SkillCategory;
  }) => {
    startTransition(() => {
      router.push(buildSkillsHref(next));
    });
  };

  return (
    <div className="flex flex-col gap-6" aria-busy={isPending}>
      {/* Özet kartları */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Toplam beceri</CardDescription>
            <CardTitle className="text-2xl">{summary.totalAll}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{SKILL_TYPE_LABELS.TEACH}</CardDescription>
            <CardTitle className="text-2xl">{summary.teachCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>{SKILL_TYPE_LABELS.LEARN}</CardDescription>
            <CardTitle className="text-2xl">{summary.learnCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filtre çubuğu */}
      <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Beceri türü filtresi"
        >
          <Button
            type="button"
            size="sm"
            variant={!filters.type ? "default" : "outline"}
            disabled={isPending}
            onClick={() =>
              navigate({ category: filters.category, type: undefined, page: 1 })
            }
          >
            Tümü ({summary.totalAll})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filters.type === "TEACH" ? "default" : "outline"}
            disabled={isPending}
            onClick={() =>
              navigate({ category: filters.category, type: "TEACH", page: 1 })
            }
          >
            {SKILL_TYPE_LABELS.TEACH} ({summary.teachCount})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={filters.type === "LEARN" ? "default" : "outline"}
            disabled={isPending}
            onClick={() =>
              navigate({ category: filters.category, type: "LEARN", page: 1 })
            }
          >
            {SKILL_TYPE_LABELS.LEARN} ({summary.learnCount})
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <NativeSelect
            aria-label="Kategoriye göre filtrele"
            className="h-9 w-full sm:w-48"
            value={filters.category ?? ""}
            disabled={isPending}
            onChange={(event) => {
              const value = event.target.value as SkillCategory | "";
              navigate({
                type: filters.type,
                category: value || undefined,
                page: 1,
              });
            }}
          >
            <option value="">Tüm kategoriler</option>
            {SKILL_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {/* Kategoriye göre gruplanmış beceri grid'i */}
      {grouped.length === 0 ? (
        <SkillsEmptyState isFiltered={hasActiveFilter} />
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
                <Badge variant="outline">{categoryItems.length} beceri</Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categoryItems.map((item) => (
                  <Card
                    key={item.id}
                    className="flex flex-col justify-between transition-shadow hover:shadow-md"
                  >
                    <CardHeader className="space-y-2 pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base leading-snug">
                          {item.skill.name}
                        </CardTitle>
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
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Sayfalama */}
      {pagination.totalPages > 1 ? (
        <nav
          aria-label="Beceri listesi sayfalama"
          className="flex flex-col items-center justify-between gap-3 border-t pt-4 sm:flex-row"
        >
          <p className="text-sm text-muted-foreground">
            Toplam {pagination.total} sonuç · Sayfa {pagination.page} /{" "}
            {pagination.totalPages}
          </p>
          <div className="flex items-center gap-2">
            {pagination.page > 1 ? (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={buildSkillsHref({
                    type: filters.type,
                    category: filters.category,
                    page: pagination.page - 1,
                  })}
                >
                  Önceki
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Önceki
              </Button>
            )}
            {pagination.page < pagination.totalPages ? (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={buildSkillsHref({
                    type: filters.type,
                    category: filters.category,
                    page: pagination.page + 1,
                  })}
                >
                  Sonraki
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Sonraki
              </Button>
            )}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
