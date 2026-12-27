"use client";

import * as React from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  SEARCH_QUERY_MAX_LENGTH,
  SKILL_CATEGORIES,
  SKILL_TYPE_LABELS,
  sanitizeSearchQuery,
  type SkillCategory,
  type SkillTypeValue,
} from "@/lib/skill-options";
import type { SkillsListParams } from "@/lib/skills-url";

const SEARCH_DEBOUNCE_MS = 350;

type Filters = Omit<SkillsListParams, "page">;

type SkillsFilterPanelProps = {
  filters: Filters;
  summary: {
    totalAll: number;
    teachCount: number;
    learnCount: number;
  };
  isPending: boolean;
  onChange: (next: Filters, options?: { replace?: boolean }) => void;
  basePath?: string;
  searchLabel?: string;
};

export function SkillsFilterPanel({
  filters,
  summary,
  isPending,
  onChange,
  basePath = "/skills",
  searchLabel = "Becerilerinde ara",
}: SkillsFilterPanelProps) {
  const [query, setQuery] = React.useState(filters.q ?? "");
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  // URL'ye en son yazılan (veya URL'den okunan) arama metni.
  const syncedQueryRef = React.useRef(filters.q ?? "");

  const filtersRef = React.useRef(filters);
  const onChangeRef = React.useRef(onChange);
  React.useEffect(() => {
    filtersRef.current = filters;
    onChangeRef.current = onChange;
  });

  const commitSearch = React.useCallback((raw: string) => {
    const next = sanitizeSearchQuery(raw);
    if (next === syncedQueryRef.current) return;
    syncedQueryRef.current = next;
    onChangeRef.current(
      { ...filtersRef.current, q: next || undefined },
      { replace: true }
    );
  }, []);

  React.useEffect(() => {
    commitSearch(debouncedQuery);
  }, [debouncedQuery, commitSearch]);

  // URL dışarıdan değiştiyse (geri tuşu, "Filtreleri temizle") input'u eşitle.
  // Navigasyon sürerken eşitlenmez; aksi halde yazılmakta olan harfler silinebilir.
  React.useEffect(() => {
    if (isPending) return;
    const urlQuery = filters.q ?? "";
    if (urlQuery !== syncedQueryRef.current) {
      syncedQueryRef.current = urlQuery;
      setQuery(urlQuery);
    }
  }, [filters.q, isPending]);

  const clearSearch = () => {
    setQuery("");
    commitSearch("");
  };

  const setType = (type?: SkillTypeValue) => onChange({ ...filters, type });
  const setCategory = (category?: SkillCategory) =>
    onChange({ ...filters, category });

  const hasActiveFilter = Boolean(filters.q || filters.type || filters.category);

  const typeOptions: { value?: SkillTypeValue; label: string; count: number }[] =
    [
      { value: undefined, label: "Tümü", count: summary.totalAll },
      {
        value: "TEACH",
        label: SKILL_TYPE_LABELS.TEACH,
        count: summary.teachCount,
      },
      {
        value: "LEARN",
        label: SKILL_TYPE_LABELS.LEARN,
        count: summary.learnCount,
      },
    ];

  return (
    <section
      aria-label="Arama ve filtreler"
      className="glass-panel chrome-edge flex flex-col gap-4 rounded-2xl p-4"
    >
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          commitSearch(query);
        }}
        className="relative"
      >
        <label htmlFor="skill-search" className="sr-only">
          {searchLabel}
        </label>
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <Input
          id="skill-search"
          type="search"
          inputMode="search"
          autoComplete="off"
          spellCheck={false}
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          placeholder="Beceri adı veya açıklamada ara…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) {
              event.preventDefault();
              clearSearch();
            }
          }}
          className="pl-9 pr-20 [&::-webkit-search-cancel-button]:appearance-none"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {isPending ? (
            <span
              role="status"
              aria-label="Sonuçlar yükleniyor"
              className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground"
            />
          ) : null}
          {query ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={clearSearch}
              aria-label="Aramayı temizle"
            >
              Temizle
            </Button>
          ) : null}
        </div>
      </form>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Beceri türü filtresi"
        >
          {typeOptions.map((option) => (
            <Button
              key={option.value ?? "ALL"}
              type="button"
              size="sm"
              variant={filters.type === option.value ? "default" : "outline"}
              aria-pressed={filters.type === option.value}
              onClick={() => setType(option.value)}
            >
              {option.label} ({option.count})
            </Button>
          ))}
        </div>

        <NativeSelect
          aria-label="Kategoriye göre filtrele"
          className="h-9 w-full sm:w-48"
          value={filters.category ?? ""}
          onChange={(event) => {
            const value = event.target.value as SkillCategory | "";
            setCategory(value || undefined);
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

      {hasActiveFilter ? (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-sm">
          <span className="text-muted-foreground">Aktif filtreler:</span>
          {filters.q ? (
            <Badge variant="secondary">&ldquo;{filters.q}&rdquo;</Badge>
          ) : null}
          {filters.type ? (
            <Badge variant="secondary">{SKILL_TYPE_LABELS[filters.type]}</Badge>
          ) : null}
          {filters.category ? (
            <Badge variant="secondary">{filters.category}</Badge>
          ) : null}
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-7 px-2 underline-offset-4 hover:underline"
          >
            <Link href={basePath} scroll={false}>
              Filtreleri temizle
            </Link>
          </Button>
        </div>
      ) : null}
    </section>
  );
}
