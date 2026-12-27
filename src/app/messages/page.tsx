import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { BrandMark } from "@/components/brand/brand-mark";
import { ConversationList } from "@/components/messages/conversation-list";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { listConversations } from "@/lib/messages";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { CONVERSATIONS_DEFAULT_LIMIT } from "@/lib/validations/message";

export const metadata: Metadata = {
  title: "Mesajlar",
  description: "Eşleştiğin kişilerle yaptığın konuşmalar.",
};

export default async function MessagesPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/messages");
  }
  const userId = session.user.id;

  const [page, unreadNotificationCount] = await Promise.all([
    listConversations(userId, { limit: CONVERSATIONS_DEFAULT_LIMIT }),
    getUnreadNotificationCount(userId),
  ]);

  return (
    <div className="page-shell gap-8">
      <header className="chrome-bar">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">
          <BrandMark />
        </Link>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <NotificationBell initialUnreadCount={unreadNotificationCount} />
          <Button asChild variant="ghost" size="sm">
            <Link href="/matches">Eşleşmelerim</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">Panel</Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Mesajlar</h1>
          <p className="text-sm text-muted-foreground">
            {page.unreadCount > 0
              ? `${page.unreadCount} okunmamış mesajın var.`
              : "Eşleştiğin kişilerle tüm konuşmaların burada."}
          </p>
        </div>

        {page.items.length > 0 ? (
          <ConversationList initialPage={page} />
        ) : (
          <EmptyState
            title="Henüz bir konuşman yok"
            description="Bir takas isteği kabul edildiğinde o kişiyle burada mesajlaşabilirsin."
            actionHref="/matches?status=ACCEPTED"
            actionLabel="Eşleşmelerime git"
          />
        )}
      </main>
    </div>
  );
}
