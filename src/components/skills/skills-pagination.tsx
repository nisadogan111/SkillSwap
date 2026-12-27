import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  buildSkillsHref,
  getPageItems,
  type SkillsListParams,
} from "@/lib/skills-url";

type SkillsPaginationProps = {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  filters: Omit<SkillsListParams, "page">;
  basePath?: string;
};

export function SkillsPagination({
  page,
  totalPages,
  total,
  limit,
  filters,
  basePath = "/skills",
}: SkillsPaginationProps) {
  if (totalPages <= 1) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const hrefFor = (target: number) =>
    buildSkillsHref({ ...filters, page: target }, basePath);

  return (
    <nav
      aria-label="Beceri listesi sayfalama"
      className="flex flex-col items-center justify-between gap-3 border-t pt-4 sm:flex-row"
    >
      <p className="text-sm text-muted-foreground">
        {total} sonuçtan {from}–{to} arası gösteriliyor
      </p>

      <div className="flex items-center gap-1">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={hrefFor(page - 1)} rel="prev">
              Önceki
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Önceki
          </Button>
        )}

        <ul className="hidden items-center gap-1 sm:flex">
          {getPageItems(page, totalPages).map((item) =>
            typeof item === "number" ? (
              <li key={item}>
                <Button
                  asChild
                  size="sm"
                  variant={item === page ? "default" : "ghost"}
                  className="min-w-9 px-2"
                >
                  <Link
                    href={hrefFor(item)}
                    aria-label={`Sayfa ${item}`}
                    aria-current={item === page ? "page" : undefined}
                  >
                    {item}
                  </Link>
                </Button>
              </li>
            ) : (
              <li
                key={item}
                aria-hidden="true"
                className="px-1 text-sm text-muted-foreground"
              >
                …
              </li>
            )
          )}
        </ul>
        <span className="px-2 text-sm text-muted-foreground sm:hidden">
          {page} / {totalPages}
        </span>

        {page < totalPages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={hrefFor(page + 1)} rel="next">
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
  );
}
