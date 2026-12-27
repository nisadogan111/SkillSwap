import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { BrandMark } from "@/components/brand/brand-mark";
import {
  MatchSuggestions,
  MatchSuggestionsSkeleton,
} from "@/components/matches/match-suggestions";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/profile/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { AnimatedNumber } from "@/components/y2k/animated-number";
import { CompatibilityRing } from "@/components/y2k/compatibility-ring";
import { InteractiveCard } from "@/components/y2k/interactive-card";
import { logoutUser } from "@/lib/actions/auth";
import { userIsAdmin } from "@/lib/admin";
import { getIncomingPendingCount, getMatchHistory, getMatchStatusCounts } from "@/lib/matches";
import { getUnreadMessageCount } from "@/lib/messages";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { getRecommendedSkills } from "@/lib/skills";

export const metadata: Metadata = {
  title: "Panel",
  description: "SkillSwap kullanıcı paneli.",
};

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  const isAdmin = await userIsAdmin(userId);
  if (isAdmin) redirect("/admin");

  const [
    unreadCount,
    incomingPending,
    unreadMessages,
    skillCount,
    matchCounts,
    recentMatches,
    recommendedSkills,
  ] = await Promise.all([
    getUnreadNotificationCount(userId),
    getIncomingPendingCount(userId),
    getUnreadMessageCount(userId),
    prisma.userSkill.count({ where: { userId } }),
    getMatchStatusCounts(userId),
    getMatchHistory(userId, { direction: "all", limit: 4 }),
    getRecommendedSkills(userId, 6),
  ]);

  return (
    <div className="page-shell">
      <header className="chrome-bar">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">
          <BrandMark />
        </Link>
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
          <ThemeToggle />
          <NotificationBell initialUnreadCount={unreadCount} />
          <Button asChild variant="ghost" size="sm">
            <Link href="/matches">
              Eşleşmelerim
              {incomingPending > 0 ? (
                <span
                  className="ml-1.5 rounded-full bg-amber-400 px-1.5 text-xs font-semibold text-amber-950"
                  aria-label={`${incomingPending} bekleyen istek`}
                >
                  {incomingPending}
                </span>
              ) : null}
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/messages">
              Mesajlar
              {unreadMessages > 0 ? (
                <span
                  className="ml-1.5 rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground"
                  aria-label={`${unreadMessages} okunmamış mesaj`}
                >
                  {unreadMessages > 99 ? "99+" : unreadMessages}
                </span>
              ) : null}
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills/browse">Beceri ara</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills">Becerilerim</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills/new">Beceri ekle</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/profile">Profilim</Link>
          </Button>
          <form action={logoutUser}>
            <Button type="submit" variant="outline" size="sm">
              Çıkış yap
            </Button>
          </form>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-8 py-10">
        <div className="space-y-1">
          <p className="text-sm font-medium uppercase tracking-wide text-primary">
            Hoş geldin
          </p>
          <h1 className="font-display break-words text-3xl font-semibold tracking-tight">
            {session.user.name ?? session.user.email}
          </h1>
        </div>

        <section aria-labelledby="stats-heading" className="space-y-4">
          <h2 id="stats-heading" className="sr-only">
            Özet istatistikler
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <InteractiveCard>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Becerilerim</CardDescription>
                  <CardTitle className="text-3xl">
                    <AnimatedNumber value={skillCount} />
                  </CardTitle>
                </CardHeader>
              </Card>
            </InteractiveCard>
            <InteractiveCard>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Eşleşmeler</CardDescription>
                  <CardTitle className="text-3xl">
                    <AnimatedNumber value={matchCounts.total} />
                  </CardTitle>
                </CardHeader>
              </Card>
            </InteractiveCard>
            <InteractiveCard>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Okunmamış mesajlar</CardDescription>
                  <CardTitle className="text-3xl">
                    <AnimatedNumber value={unreadMessages} />
                  </CardTitle>
                </CardHeader>
              </Card>
            </InteractiveCard>
          </div>
        </section>

        <section aria-labelledby="quick-actions-heading" className="space-y-4">
          <h2 id="quick-actions-heading" className="text-xl font-semibold tracking-tight">
            Hızlı aksiyonlar
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild>
              <Link href="/skills/new">Beceri ekle</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/skills/browse">Beceri ara</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/matches">Eşleşmelerime bak</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/messages">Mesajlara git</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/profile">Profilimi düzenle</Link>
            </Button>
          </div>
        </section>

        <section aria-labelledby="recent-matches-heading" className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <h2 id="recent-matches-heading" className="text-xl font-semibold tracking-tight">
                Son eşleşmeler
              </h2>
              <p className="text-sm text-muted-foreground">
                En son güncellenen takas isteklerin.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/matches">Tümünü gör</Link>
            </Button>
          </div>
          {recentMatches.items.length > 0 ? (
            <ul className="grid grid-cols-1 gap-3">
              {recentMatches.items.map((match) => (
                <li key={match.id}>
                  <InteractiveCard>
                    <Card>
                      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <UserAvatar
                            name={match.otherUser.name}
                            avatarUrl={match.otherUser.avatarUrl}
                            size={44}
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{match.otherUser.name}</p>
                            <p className="truncate text-sm text-muted-foreground">
                              {match.theyTeachYou[0]?.name ??
                                match.youTeachThem[0]?.name ??
                                "Takas isteği"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <CompatibilityRing score={match.score} size={48} />
                          <MatchStatusBadge status={match.status} />
                        </div>
                      </CardContent>
                    </Card>
                  </InteractiveCard>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Henüz eşleşmen yok"
              description="Aşağıdaki önerilerden birine takas isteği göndererek başlayabilirsin."
              actionHref="/skills/new"
              actionLabel="Beceri ekle"
            />
          )}
        </section>

        <section aria-labelledby="recommended-skills-heading" className="space-y-4">
          <div className="space-y-1">
            <h2
              id="recommended-skills-heading"
              className="text-xl font-semibold tracking-tight"
            >
              Önerilen beceriler
            </h2>
            <p className="text-sm text-muted-foreground">
              Öğrenmek istediğin alanlara yakın, toplulukta sık eklenen beceriler.
            </p>
          </div>
          {recommendedSkills.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recommendedSkills.map((skill) => (
                <InteractiveCard key={skill.id}>
                  <Card>
                    <CardHeader className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base">{skill.name}</CardTitle>
                        <Badge variant="secondary" className="badge-sparkle">
                          {skill.category}
                        </Badge>
                      </div>
                      <CardDescription className="line-clamp-2">
                        {skill.description ?? "Profiline ekleyebileceğin bir beceri."}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button asChild size="sm" variant="outline">
                        <Link href="/skills/new">Listeye ekle</Link>
                      </Button>
                    </CardContent>
                  </Card>
                </InteractiveCard>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Öneri için katalog bekleniyor"
              description="Yeni beceriler eklendikçe burada sana uygun öneriler görünecek."
            />
          )}
        </section>

        <section className="space-y-4" aria-labelledby="suggestions-heading">
          <div className="space-y-1">
            <h2
              id="suggestions-heading"
              className="text-xl font-semibold tracking-tight"
            >
              Sana önerilen eşleşmeler
            </h2>
            <p className="text-sm text-muted-foreground">
              Senin öğrenmek istediğini bilen ve senin bildiğini öğrenmek
              isteyen kişiler.
            </p>
          </div>
          <Suspense fallback={<MatchSuggestionsSkeleton />}>
            <MatchSuggestions userId={userId} />
          </Suspense>
        </section>
      </main>
    </div>
  );
}
