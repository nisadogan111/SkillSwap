import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AppHeader } from "@/components/layout/app-header";
import {
  MatchHistoryFilters,
  buildMatchesHref,
} from "@/components/matches/match-history-filters";
import { MatchHistoryList } from "@/components/matches/match-history-list";
import { EmptyState } from "@/components/ui/empty-state";
import { getPanelHref } from "@/lib/admin";
import { userNavLinks } from "@/lib/nav-links";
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

  const [page, counts, unreadCount, unreadMessages, panelHref] = await Promise.all([
    getMatchHistory(userId, { status, direction, limit }),
    getMatchStatusCounts(userId),
    getUnreadNotificationCount(userId),
    getUnreadMessageCount(userId),
    getPanelHref(userId),
  ]);

  const filterQuery = new URLSearchParams({
    ...(status ? { status } : {}),
    ...(direction !== "all" ? { direction } : {}),
  }).toString();
  const isFiltered = Boolean(status) || direction !== "all";

  return (
    <div className="page-shell gap-8">
      <AppHeader
        links={userNavLinks({
          panelHref,
          isAdmin: panelHref === "/admin",
          unreadMessages,
        })}
        unreadNotifications={unreadCount}
        showNotifications
      />

      <main className="flex flex-1 flex-col gap-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Eşleşmelerim</h1>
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
          <EmptyState
            title={isFiltered ? "Bu filtrede kayıt yok" : "Henüz takas isteğin yok"}
            description={
              isFiltered
                ? "Farklı bir durum veya yön seçerek diğer isteklerine bakabilirsin."
                : "Panelindeki önerilerden birine takas isteği göndererek başlayabilirsin."
            }
            actionHref={isFiltered ? buildMatchesHref({ direction: "all" }) : "/dashboard"}
            actionLabel={isFiltered ? "Filtreleri temizle" : "Önerilere git"}
            actionVariant={isFiltered ? "outline" : "default"}
          />
        )}
      </main>
    </div>
  );
}
