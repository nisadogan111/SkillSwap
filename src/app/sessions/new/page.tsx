import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AppHeader } from "@/components/layout/app-header";
import { SessionPlanForm } from "@/components/sessions/session-plan-form";
import { EmptyState } from "@/components/ui/empty-state";
import { getPanelHref } from "@/lib/admin";
import { isOnlineSessionsEnabled } from "@/lib/feature-flags";
import { userNavLinks } from "@/lib/nav-links";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { listAcceptedMatchesForSessions } from "@/lib/sessions";

export const metadata: Metadata = {
  title: "Oturum planla",
  description: "Eşleştiğin kişiyle yüz yüze veya online oturum planla.",
};

type PageProps = {
  searchParams: Record<string, string | string[] | undefined>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewSessionPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/sessions/new");
  const userId = session.user.id;
  const onlineEnabled = isOnlineSessionsEnabled();

  const [matches, unreadCount, panelHref] = await Promise.all([
    listAcceptedMatchesForSessions(userId),
    getUnreadNotificationCount(userId),
    getPanelHref(userId),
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
          <h1 className="font-display text-3xl font-semibold tracking-tight">Oturum planla</h1>
          <p className="text-sm text-muted-foreground">
            {onlineEnabled
              ? "Tür seçimi ve online oturumlarda harici toplantı linki bu ekrandan girilir."
              : "Eşleştiğin kişiyle yüz yüze oturumunun zamanını belirle."}
          </p>
        </div>

        {matches.length > 0 ? (
          <SessionPlanForm
            matches={matches}
            onlineEnabled={onlineEnabled}
            defaultMatchId={firstValue(searchParams.matchId)}
          />
        ) : (
          <EmptyState
            title="Kabul edilmiş eşleşmen yok"
            description="Oturum planlamak için önce bir takas isteğinin kabul edilmesi gerekir."
            actionHref="/matches"
            actionLabel="Eşleşmelere git"
          />
        )}
      </main>
    </div>
  );
}
