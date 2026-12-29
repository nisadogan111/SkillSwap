import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";
import { AppHeader } from "@/components/layout/app-header";
import { UserAvatar } from "@/components/profile/user-avatar";
import { SessionActions } from "@/components/sessions/session-actions";
import {
  SESSION_TYPE_LABELS,
  SessionStatusBadge,
} from "@/components/sessions/session-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPanelHref } from "@/lib/admin";
import { isPointsEnabled } from "@/lib/feature-flags";
import { userNavLinks } from "@/lib/nav-links";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { getSessionForParticipant, toSessionListItem } from "@/lib/sessions";
import { isValidId } from "@/lib/skills";
import { isAllowedMeetingLink } from "@/lib/validations/session";

export const metadata: Metadata = {
  title: "Oturum detayı",
  description: "Beceri oturumunun türü, durumu ve toplantı linki.",
};

type PageProps = { params: { id: string } };

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Istanbul",
});

export default async function SessionDetailPage({ params }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/sessions/${params.id}`)}`);
  }
  if (!isValidId(params.id)) notFound();

  const userId = session.user.id;
  const [record, unreadCount, panelHref] = await Promise.all([
    getSessionForParticipant(params.id, userId),
    getUnreadNotificationCount(userId),
    getPanelHref(userId),
  ]);
  if (!record) notFound();

  const item = toSessionListItem(record, userId);

  return (
    <div className="page-shell max-w-3xl gap-8">
      <AppHeader
        links={userNavLinks({ panelHref, isAdmin: panelHref === "/admin" })}
        unreadNotifications={unreadCount}
        showNotifications
      />

      <main className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight">Oturum detayı</h1>
            <p className="text-sm text-muted-foreground">
              {SESSION_TYPE_LABELS[item.type]} oturum · {item.otherUser.name}
            </p>
          </div>
          <SessionStatusBadge status={item.status} />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <UserAvatar
                name={item.otherUser.name}
                avatarUrl={item.otherUser.avatarUrl}
                size={40}
              />
              {item.otherUser.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              <span className="text-muted-foreground">Zaman: </span>
              {dateFormatter.format(new Date(item.scheduledAt))}
            </p>
            <p>
              <span className="text-muted-foreground">Tür: </span>
              {SESSION_TYPE_LABELS[item.type]}
            </p>
            {item.type === "ONLINE" && item.meetingLink && isAllowedMeetingLink(item.meetingLink) ? (
              <p>
                <span className="text-muted-foreground">Toplantı linki: </span>
                <a
                  href={item.meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-primary underline-offset-4 hover:underline"
                >
                  {item.meetingLink}
                </a>
              </p>
            ) : null}
            {item.notes ? (
              <p className="whitespace-pre-line rounded-lg bg-muted/50 px-3 py-2">{item.notes}</p>
            ) : null}
            {item.status === "NO_SHOW" && item.noShowUserId ? (
              <p className="text-muted-foreground">
                Gelinmedi kaydı:{" "}
                {item.noShowUserId === userId ? "sen" : item.otherUser.name}
              </p>
            ) : null}
            <SessionActions
              sessionId={item.id}
              status={item.status}
              otherUserName={item.otherUser.name}
              pointsEnabled={isPointsEnabled()}
            />
          </CardContent>
        </Card>

        <Button asChild variant="ghost">
          <Link href="/sessions">Tüm oturumlara dön</Link>
        </Button>
      </main>
    </div>
  );
}
