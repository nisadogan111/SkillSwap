import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { BrandMark } from "@/components/brand/brand-mark";
import { CommunitySkillsDirectory } from "@/components/skills/community-skills-directory";
import { Button } from "@/components/ui/button";
import { getCommunitySkillsPage } from "@/lib/skills";
import {
  USER_SKILLS_DEFAULT_LIMIT,
  userSkillQuerySchema,
} from "@/lib/validations/skill";

export const metadata: Metadata = {
  title: "Beceri ara",
  description:
    "Topluluktaki Biliyorum ve Öğrenmek istiyorum becerilerini ara ve filtrele.",
};

type BrowsePageProps = {
  searchParams?: Record<string, string | string[] | undefined>;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SkillBrowsePage({ searchParams }: BrowsePageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/skills/browse");

  const parsed = userSkillQuerySchema.safeParse({
    page: firstParam(searchParams?.page),
    limit: firstParam(searchParams?.limit),
    type: firstParam(searchParams?.type),
    category: firstParam(searchParams?.category),
    q: firstParam(searchParams?.q),
  });

  const query = parsed.success
    ? parsed.data
    : {
        page: 1,
        limit: USER_SKILLS_DEFAULT_LIMIT,
        type: undefined,
        category: undefined,
        q: undefined,
      };

  const { items, pagination, summary } = await getCommunitySkillsPage(
    session.user.id,
    query
  );

  return (
    <div className="page-shell gap-8">
      <header className="chrome-bar">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">
          <BrandMark />
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills">Becerilerim</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">Panel</Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight">
              Beceri ara
            </h1>
            <p className="text-sm text-muted-foreground">
              Topluluktaki &ldquo;Biliyorum&rdquo; ve &ldquo;Öğrenmek istiyorum&rdquo;
              kayıtlarını ara, kategoriye göre süz ve detaya git.
            </p>
          </div>
          <Button asChild>
            <Link href="/skills/new">Beceri ekle</Link>
          </Button>
        </div>

        <CommunitySkillsDirectory
          items={items.map(({ id, type, level, notes, skill, user }) => ({
            id,
            type,
            level,
            notes,
            skill: {
              id: skill.id,
              name: skill.name,
              category: skill.category,
              description: skill.description,
            },
            user: {
              id: user.id,
              name: user.name,
              avatarUrl: user.avatarUrl,
              location: user.location,
            },
          }))}
          pagination={pagination}
          summary={summary}
          filters={{ type: query.type, category: query.category, q: query.q }}
        />
      </main>
    </div>
  );
}
