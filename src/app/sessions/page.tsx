import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AppHeader } from "@/components/layout/app-header";
import { UserAvatar } from "@/components/profile/user-avatar";
import {
  SESSION_TYPE_LABELS,
  SessionStatusBadge,
} from "@/components/sessions/session-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getPanelHref } from "@/lib/admin";
import { isOnlineSessionsEnabled } from "@/lib/feature-flags";
import { userNavLinks } from "@/lib/nav-links";
import { getUnreadMessageCount } from "@/lib/messages";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { listSessions } from "@/lib/sessions";
import { sessionListQuerySchema } from "@/lib/validations/session";

export const metadata: Metadata = {
  title: "Oturumlar",
  description: "Planlanan, tamamlanan ve iptal edilen beceri oturumların.",
};

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Istanbul",
});

type PageProps = {
  searchParams: Record<string, string | string[] | undefined>;
};

export default async function SessionsPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/sessions");
  const userId = session.user.id;
  const query = sessionListQuerySchema.parse({ cursor: searchParams.cursor });

  const [page, unreadCount, unreadMessages, panelHref] = await Promise.all([
    listSessions(userId, query),
    getUnreadNotificationCount(userId),
    getUnreadMessageCount(userId),
    getPanelHref(userId),
  ]);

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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight">Oturumlar</h1>
            <p className="text-sm text-muted-foreground">
              {isOnlineSessionsEnabled() ? "Yüz yüze veya online takas" : "Takas"} oturumlarını
              planla, tamamla veya iptal et.
            </p>
          </div>
          <Button asChild>
            <Link href="/sessions/new">Oturum planla</Link>
          </Button>
        </div>

        {page.items.length > 0 ? (
          <ul className="space-y-3">
            {page.items.map((item) => (
              <li key={item.id}>
                <Card>
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar
                        name={item.otherUser.name}
                        avatarUrl={item.otherUser.avatarUrl}
                        size={44}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{item.otherUser.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {SESSION_TYPE_LABELS[item.type]} ·{" "}
                          {dateFormatter.format(new Date(item.scheduledAt))}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <SessionStatusBadge status={item.status} />
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/sessions/${item.id}`}>Detay</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Henüz oturumun yok"
            description="Kabul edilmiş bir eşleşmeyle ilk oturumunu planlayabilirsin."
            actionHref="/sessions/new"
            actionLabel="Oturum planla"
          />
        )}

        {query.cursor || page.nextCursor ? (
          <nav aria-label="Oturum sayfaları" className="flex justify-center gap-2">
            {query.cursor ? (
              <Button asChild variant="ghost">
                <Link href="/sessions">İlk sayfa</Link>
              </Button>
            ) : null}
            {page.nextCursor ? (
              <Button asChild variant="outline">
                <Link href={`/sessions?cursor=${encodeURIComponent(page.nextCursor)}`}>
                  Daha eski oturumlar
                </Link>
              </Button>
            ) : null}
          </nav>
        ) : null}
      </main>
    </div>
  );
}
