import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";
import { BrandMark } from "@/components/brand/brand-mark";
import { UserAvatar } from "@/components/profile/user-avatar";
import { SkillTypeBadge } from "@/components/skills/skill-type-badge";
import { SwapRequestButton } from "@/components/skills/swap-request-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getMatchBetweenUsers } from "@/lib/matches";
import { SKILL_LEVEL_LABELS } from "@/lib/skill-options";
import { getUserSkillDetail } from "@/lib/skills";

type PageProps = { params: { id: string } };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const detail = await getUserSkillDetail(params.id);
  if (!detail) return { title: "Beceri bulunamadı" };
  return {
    title: `${detail.skill.name} — ${detail.user.name}`,
    description:
      detail.notes?.slice(0, 160) ??
      detail.skill.description?.slice(0, 160) ??
      `${detail.user.name} kullanıcısının ${detail.skill.name} becerisi.`,
  };
}

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default async function SkillDetailPage({ params }: PageProps) {
  const [session, detail] = await Promise.all([
    auth(),
    getUserSkillDetail(params.id),
  ]);

  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/skills/${encodeURIComponent(params.id)}`);
  }

  if (!detail) notFound();

  const isOwner = session.user.id === detail.user.id;
  const existingMatch = isOwner
    ? null
    : await getMatchBetweenUsers(session.user.id, detail.user.id);

  return (
    <div className="page-shell max-w-4xl gap-8">
      <header className="chrome-bar">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">
          <BrandMark />
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills/browse">Beceri ara</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills">Becerilerim</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">Panel</Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-3">
            <Link href={isOwner ? "/skills" : "/skills/browse"}>
              &larr; {isOwner ? "Becerilerime dön" : "Aramaya dön"}
            </Link>
          </Button>
        </div>

        {/* Beceri detay kartı */}
        <Card>
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <SkillTypeBadge type={detail.type} />
              <Badge variant="outline" className="badge-sparkle">
                {detail.skill.category}
              </Badge>
              <Badge variant="secondary">
                {SKILL_LEVEL_LABELS[detail.level]}
              </Badge>
            </div>
            <div className="space-y-1">
              <CardTitle className="text-2xl tracking-tight sm:text-3xl">
                {detail.skill.name}
              </CardTitle>
              <CardDescription>
                Eklenme tarihi: {dateFormatter.format(detail.createdAt)}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {detail.skill.description ? (
              <section className="space-y-1.5">
                <h2 className="text-sm font-medium text-foreground">
                  Beceri hakkında
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {detail.skill.description}
                </p>
              </section>
            ) : null}

            {detail.notes ? (
              <section className="space-y-1.5 rounded-lg border bg-muted/40 p-4">
                <h2 className="text-sm font-medium text-foreground">
                  Sahibinin notu
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {detail.notes}
                </p>
              </section>
            ) : null}

            {/* Net CTA: Takas isteği gönder */}
            <div className="border-t pt-5">
              <SwapRequestButton
                receiverId={detail.user.id}
                receiverName={detail.user.name}
                skillName={detail.skill.name}
                isOwner={isOwner}
                existingMatch={existingMatch}
              />
            </div>
          </CardContent>
        </Card>

        {/* Beceri sahibi kartı + profil linki */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Beceri sahibi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <Link
                  href={`/users/${detail.user.id}`}
                  className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <UserAvatar
                    name={detail.user.name}
                    avatarUrl={detail.user.avatarUrl}
                    size={56}
                  />
                </Link>
                <div className="min-w-0 space-y-0.5">
                  <Link
                    href={`/users/${detail.user.id}`}
                    className="block truncate font-semibold hover:underline"
                  >
                    {detail.user.name}
                  </Link>
                  {detail.user.location ? (
                    <p className="truncate text-xs text-muted-foreground">
                      {detail.user.location}
                    </p>
                  ) : null}
                  {detail.user.bio ? (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {detail.user.bio}
                    </p>
                  ) : null}
                </div>
              </div>

              <Button asChild variant="outline" size="sm" className="shrink-0">
                <Link href={`/users/${detail.user.id}`}>
                  Profili görüntüle
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
