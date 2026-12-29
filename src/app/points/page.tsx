import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";
import { AppHeader } from "@/components/layout/app-header";
import { PointsHistory } from "@/components/points/points-history";
import { PointsLeaderboard } from "@/components/points/points-leaderboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { AnimatedNumber } from "@/components/y2k/animated-number";
import { getPanelHref } from "@/lib/admin";
import { isPointsEnabled } from "@/lib/feature-flags";
import { userNavLinks } from "@/lib/nav-links";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { getPointsHistory, getPointsLeaderboard } from "@/lib/points";
import { LEADERBOARD_DEFAULT_LIMIT, POINTS_DEFAULT_LIMIT } from "@/lib/validations/points";

export const metadata: Metadata = {
  title: "Puanlar",
  description: "SkillSwap puan bakiyen ve puan geçmişin.",
};

export default async function PointsPage() {
  if (!isPointsEnabled()) notFound();

  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/points");
  const userId = session.user.id;

  const [page, unreadCount, panelHref, leaderboard] = await Promise.all([
    getPointsHistory(userId, { limit: POINTS_DEFAULT_LIMIT }),
    getUnreadNotificationCount(userId),
    getPanelHref(userId),
    getPointsLeaderboard(LEADERBOARD_DEFAULT_LIMIT),
  ]);

  return (
    <div className="page-shell max-w-3xl gap-8">
      <AppHeader
        links={userNavLinks({ panelHref, isAdmin: panelHref === "/admin" })}
        unreadNotifications={unreadCount}
        showNotifications
      />

      <main className="flex flex-col gap-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Puanlar</h1>
          <p className="text-sm text-muted-foreground">
            Bakiye kullanıcı kaydında tutulmaz; tüm hareketler puan defterinden hesaplanır.
          </p>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Güncel bakiye</CardDescription>
            <CardTitle className="text-4xl">
              <AnimatedNumber value={page.balance} />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Tamamlanan oturum +10 puan. Gelinmeyen oturumda gelmeyen taraftan 5 puan düşülür;
              tamamlanmış oturum iptal edilirse yazılan puan geri alınır. Aynı iki kişi 7 günde en
              fazla 2 kez puan alabilir.
            </p>
          </CardContent>
        </Card>

        <PointsLeaderboard entries={leaderboard} currentUserId={userId} />

        {page.items.length > 0 ? (
          <PointsHistory initialPage={page} />
        ) : (
          <EmptyState
            title="Henüz puan hareketin yok"
            description="Bir oturumu tamamladığında puanların burada görünür."
            actionHref="/sessions"
            actionLabel="Oturumlara git"
          />
        )}
      </main>
    </div>
  );
}
