import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import {
  MatchSuggestions,
  MatchSuggestionsSkeleton,
} from "@/components/matches/match-suggestions";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";
import { logoutUser } from "@/lib/actions/auth";
import { getIncomingPendingCount } from "@/lib/matches";
import { getUnreadMessageCount } from "@/lib/messages";
import { getUnreadNotificationCount } from "@/lib/notifications";

export const metadata: Metadata = {
  title: "Panel",
  description: "SkillSwap kullanıcı paneli.",
};

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const [unreadCount, incomingPending, unreadMessages] = await Promise.all([
    getUnreadNotificationCount(session.user.id),
    getIncomingPendingCount(session.user.id),
    getUnreadMessageCount(session.user.id),
  ]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          SkillSwap
        </Link>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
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

      <main className="flex flex-1 flex-col gap-6 py-10">
        <div className="space-y-1">
          <p className="text-sm font-medium uppercase tracking-wide text-primary">
            Hoş geldin
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {session.user.name ?? session.user.email}
          </h1>
        </div>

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
            <MatchSuggestions userId={session.user.id} />
          </Suspense>
        </section>
      </main>
    </div>
  );
}
