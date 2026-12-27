import type { SkillCategory, SkillTypeValue } from "@/lib/skill-options";

export type SkillsListParams = {
  page?: number;
  type?: SkillTypeValue;
  category?: SkillCategory;
  q?: string;
};

export function buildSkillsHref(
  params: SkillsListParams,
  pathname = "/skills"
) {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.type) query.set("type", params.type);
  if (params.category) query.set("category", params.category);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  const qs = query.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export type PageItem = number | "ellipsis-start" | "ellipsis-end";

// İlk/son sayfa ve aktif sayfanın komşuları her zaman görünür: 1 … 4 5 6 … 12
export function getPageItems(current: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  let start = Math.max(2, Math.min(current - 1, totalPages - 4));
  let end = Math.min(totalPages - 1, Math.max(current + 1, 5));
  // Tek sayfalık boşluk için "…" yerine sayfanın kendisi gösterilir.
  if (start === 3) start = 2;
  if (end === totalPages - 2) end = totalPages - 1;

  const items: PageItem[] = [1];
  if (start > 2) items.push("ellipsis-start");
  for (let page = start; page <= end; page++) items.push(page);
  if (end < totalPages - 1) items.push("ellipsis-end");
  items.push(totalPages);
  return items;
}
