import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import {
  MatchHistoryFilters,
  buildMatchesHref,
} from "@/components/matches/match-history-filters";
import { MatchHistoryList } from "@/components/matches/match-history-list";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getMatchHistory, getMatchStatusCounts } from "@/lib/matches";
import { getUnreadMessageCount } from "@/lib/messages";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { matchHistoryQuerySchema } from "@/lib/validations/match";

export const metadata: Metadata = {
  title: "Eşleşmelerim",
  description: "Gelen ve gönderilen takas istekleri, eşleşme geçmişi.",
};

type PageProps = {
  searchParams: Record<string, string | string[] | undefined>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function MatchesPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/matches");
  }
  const userId = session.user.id;

  // İlk sayfa sunucuda render edilir; cursor yalnızca "Daha fazla göster" ile API'den gelir.
  const { status, direction, limit } = matchHistoryQuerySchema.parse({
    status: firstValue(searchParams.status),
    direction: firstValue(searchParams.direction),
  });

  const [page, counts, unreadCount, unreadMessages] = await Promise.all([
    getMatchHistory(userId, { status, direction, limit }),
    getMatchStatusCounts(userId),
    getUnreadNotificationCount(userId),
    getUnreadMessageCount(userId),
  ]);

  const filterQuery = new URLSearchParams({
    ...(status ? { status } : {}),
    ...(direction !== "all" ? { direction } : {}),
  }).toString();
  const isFiltered = Boolean(status) || direction !== "all";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-8 px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          SkillSwap
        </Link>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <NotificationBell initialUnreadCount={unreadCount} />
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
            <Link href="/skills">Becerilerim</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">Panel</Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Eşleşmelerim</h1>
          <p className="text-sm text-muted-foreground">
            {counts.incomingPending > 0
              ? `Yanıt bekleyen ${counts.incomingPending} takas isteğin var.`
              : "Gelen ve gönderdiğin tüm takas istekleri burada."}
          </p>
        </div>

        <MatchHistoryFilters status={status} direction={direction} counts={counts} />

        {page.items.length > 0 ? (
          <MatchHistoryList
            key={filterQuery}
            initialPage={page}
            filterQuery={filterQuery}
          />
        ) : (
          <Card className="border-dashed">
            <CardHeader className="items-center text-center">
              <CardTitle className="text-base">
                {isFiltered ? "Bu filtrede kayıt yok" : "Henüz takas isteğin yok"}
              </CardTitle>
              <CardDescription className="max-w-md">
                {isFiltered
                  ? "Farklı bir durum veya yön seçerek diğer isteklerine bakabilirsin."
                  : "Panelindeki önerilerden birine takas isteği göndererek başlayabilirsin."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Button asChild size="sm" variant={isFiltered ? "outline" : "default"}>
                <Link href={isFiltered ? buildMatchesHref({ direction: "all" }) : "/dashboard"}>
                  {isFiltered ? "Filtreleri temizle" : "Önerilere git"}
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
