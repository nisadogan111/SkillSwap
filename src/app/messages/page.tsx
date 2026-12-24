import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { ConversationList } from "@/components/messages/conversation-list";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          SkillSwap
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
          <h1 className="text-3xl font-semibold tracking-tight">Mesajlar</h1>
          <p className="text-sm text-muted-foreground">
            {page.unreadCount > 0
              ? `${page.unreadCount} okunmamış mesajın var.`
              : "Eşleştiğin kişilerle tüm konuşmaların burada."}
          </p>
        </div>

        {page.items.length > 0 ? (
          <ConversationList initialPage={page} />
        ) : (
          <Card className="border-dashed">
            <CardHeader className="items-center text-center">
              <CardTitle className="text-base">Henüz bir konuşman yok</CardTitle>
              <CardDescription className="max-w-md">
                Bir takas isteği kabul edildiğinde o kişiyle burada mesajlaşabilirsin.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Button asChild size="sm">
                <Link href="/matches?status=ACCEPTED">Eşleşmelerime git</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
