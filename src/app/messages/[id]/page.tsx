import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { ChatWindow } from "@/components/messages/chat-window";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { UserAvatar } from "@/components/profile/user-avatar";
import { Button } from "@/components/ui/button";
import { getConversationForParticipant, listMessages } from "@/lib/messages";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { isValidId } from "@/lib/skills";
import { MESSAGES_DEFAULT_LIMIT } from "@/lib/validations/message";

export const metadata: Metadata = {
  title: "Sohbet",
  description: "Eşleştiğin kişiyle mesajlaş.",
};

type PageProps = { params: { id: string } };

export default async function ConversationPage({ params }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/messages/${params.id}`)}`);
  }
  const userId = session.user.id;

  if (!isValidId(params.id)) notFound();

  // Katılımcı koşulu sorguların içinde: üçüncü kişiler konuşmanın varlığını öğrenemez (404).
  const [conversation, page, unreadCount] = await Promise.all([
    getConversationForParticipant(params.id, userId),
    listMessages(params.id, userId, { limit: MESSAGES_DEFAULT_LIMIT }),
    getUnreadNotificationCount(userId),
  ]);
  if (!conversation || !page) notFound();

  const { otherUser } = conversation;

  return (
    <div className="glass-panel chrome-edge relative mx-auto mb-16 flex h-[calc(100dvh-4rem)] w-full max-w-3xl flex-col sm:border-x">
      <div className="bead-divider pointer-events-none" />
      <header className="flex items-center gap-3 border-b border-white/10 px-3 py-2.5 sm:px-5">
        <Button asChild variant="ghost" size="sm" className="h-9 w-9 shrink-0 p-0">
          <Link href="/messages" aria-label="Mesajlara dön">
            <span aria-hidden="true" className="text-lg">←</span>
          </Link>
        </Button>
        <Link
          href={`/users/${otherUser.id}`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <UserAvatar name={otherUser.name} avatarUrl={otherUser.avatarUrl} size={40} />
          <div className="min-w-0">
            <p className="truncate font-semibold leading-tight">{otherUser.name}</p>
            <p className="text-xs text-muted-foreground">Profili görüntüle</p>
          </div>
        </Link>
        {conversation.matchStatus && conversation.matchStatus !== "ACCEPTED" ? (
          <MatchStatusBadge status={conversation.matchStatus} className="hidden sm:inline-flex" />
        ) : null}
        <NotificationBell initialUnreadCount={unreadCount} />
      </header>

      <ChatWindow
        key={conversation.id}
        conversationId={conversation.id}
        otherUser={otherUser}
        canSend={conversation.canSend}
        initialPage={page}
      />
    </div>
  );
}
