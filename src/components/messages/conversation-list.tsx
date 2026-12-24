"use client";

import * as React from "react";
import Link from "next/link";

import { formatFull, formatListTime } from "@/components/messages/chat-format";
import { UserAvatar } from "@/components/profile/user-avatar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { ConversationItem, ConversationsPage } from "@/lib/messages";
import { cn } from "@/lib/utils";

export function ConversationList({ initialPage }: { initialPage: ConversationsPage }) {
  const { toast } = useToast();
  const [items, setItems] = React.useState<ConversationItem[]>(initialPage.items);
  const [nextCursor, setNextCursor] = React.useState(initialPage.nextCursor);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);

  // router.refresh() (ör. bildirim zili yeni mesaj görünce) sunucudan yeni ilk sayfa getirir.
  React.useEffect(() => {
    setItems(initialPage.items);
    setNextCursor(initialPage.nextCursor);
  }, [initialPage]);

  async function loadMore() {
    if (!nextCursor) return;
    setIsLoadingMore(true);
    try {
      const params = new URLSearchParams({ cursor: nextCursor });
      const response = await fetch(`/api/conversations?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await response.json().catch(() => ({}))) as Partial<ConversationsPage> & {
        error?: string;
      };
      if (!response.ok || !data.items) {
        toast({
          title: "Daha fazla konuşma yüklenemedi",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        return;
      }
      const newItems = data.items;
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...newItems.filter((item) => !seen.has(item.id))];
      });
      setNextCursor(data.nextCursor ?? null);
    } catch {
      toast({
        title: "Bağlantı hatası",
        description: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingMore(false);
    }
  }

  const now = new Date();

  return (
    <div className="space-y-4">
      <ul className="glass-panel chrome-edge rhinestone-edge divide-y overflow-hidden rounded-2xl text-card-foreground">
        {items.map((conversation) => {
          const { otherUser, lastMessage, unreadCount } = conversation;
          const hasUnread = unreadCount > 0;
          return (
            <li key={conversation.id}>
              <Link
                href={`/messages/${conversation.id}`}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none",
                  hasUnread && "bg-primary/5"
                )}
                aria-label={
                  hasUnread
                    ? `${otherUser.name}, ${unreadCount} okunmamış mesaj`
                    : otherUser.name
                }
              >
                <UserAvatar name={otherUser.name} avatarUrl={otherUser.avatarUrl} size={48} />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className={cn("truncate", hasUnread ? "font-semibold" : "font-medium")}>
                      {otherUser.name}
                    </p>
                    <time
                      dateTime={conversation.lastMessageAt}
                      title={formatFull(conversation.lastMessageAt)}
                      className={cn(
                        "shrink-0 text-xs",
                        hasUnread ? "font-medium text-primary" : "text-muted-foreground"
                      )}
                      suppressHydrationWarning
                    >
                      {formatListTime(conversation.lastMessageAt, now)}
                    </time>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={cn(
                        "truncate text-sm",
                        hasUnread ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {lastMessage
                        ? `${lastMessage.isMine ? "Sen: " : ""}${lastMessage.preview}`
                        : "Henüz mesaj yok — ilk mesajı gönder."}
                    </p>
                    {hasUnread ? (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    ) : !conversation.canSend ? (
                      <span className="shrink-0 text-[11px] text-muted-foreground">Salt okunur</span>
                    ) : null}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {nextCursor ? (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            onClick={loadMore}
            disabled={isLoadingMore}
            aria-busy={isLoadingMore}
          >
            {isLoadingMore ? "Yükleniyor..." : "Daha fazla göster"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
