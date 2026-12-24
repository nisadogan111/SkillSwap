"use client";

import * as React from "react";

import { dayKey, formatDayLabel } from "@/components/messages/chat-format";
import { MessageBubble, type BubbleStatus } from "@/components/messages/message-bubble";
import { MessageComposer } from "@/components/messages/message-composer";
import { requestNotificationsRefresh } from "@/components/notifications/notification-events";
import { UserAvatar } from "@/components/profile/user-avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import type { MessageItem, MessagesPage } from "@/lib/messages";
import { cn } from "@/lib/utils";

const POLL_INTERVAL_MS = 4_000;
const POLL_LIMIT = 100;
const NEAR_BOTTOM_PX = 96;
// Aynı göndericinin bu süre içindeki ardışık mesajları tek balon grubu olarak çizilir.
const GROUP_WINDOW_MS = 5 * 60 * 1000;

type ChatWindowProps = {
  conversationId: string;
  otherUser: { id: string; name: string; avatarUrl: string | null };
  canSend: boolean;
  initialPage: MessagesPage;
};

type PendingMessage = { clientId: string; content: string; createdAt: string };

type ScrollAction =
  | { type: "bottom"; smooth: boolean }
  // Yukarıya eski mesaj eklenince görünen içerik yerinde kalsın diye yükseklik farkı kadar kaydırılır.
  | { type: "preserve"; prevHeight: number; prevTop: number };

type DisplayItem = {
  key: string;
  content: string;
  createdAt: string;
  isMine: boolean;
  status?: BubbleStatus;
};

function compareMessages(a: MessageItem, b: MessageItem) {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function mergeMessages(prev: MessageItem[], incoming: MessageItem[]) {
  if (incoming.length === 0) return prev;
  const byId = new Map(prev.map((message) => [message.id, message]));
  let changed = false;
  for (const message of incoming) {
    const existing = byId.get(message.id);
    if (!existing || existing.readAt !== message.readAt) {
      byId.set(message.id, message);
      changed = true;
    }
  }
  return changed ? Array.from(byId.values()).sort(compareMessages) : prev;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ChatWindow({ conversationId, otherUser, canSend, initialPage }: ChatWindowProps) {
  const { toast } = useToast();
  const [messages, setMessages] = React.useState<MessageItem[]>(initialPage.items);
  const [pending, setPending] = React.useState<PendingMessage[]>([]);
  const [olderCursor, setOlderCursor] = React.useState(initialPage.nextCursor);
  const [isLoadingOlder, setIsLoadingOlder] = React.useState(false);
  const [peerReadUntil, setPeerReadUntil] = React.useState(initialPage.peerReadUntil);
  const [isAtBottom, setIsAtBottom] = React.useState(true);
  const [isVisible, setIsVisible] = React.useState(true);
  const [unseenCount, setUnseenCount] = React.useState(0);
  const [isClosed, setIsClosed] = React.useState(!canSend);
  // Okundu isteği sürerken gelen mesajlar için, istek başarıyla bitince efekt yeniden çalışır.
  const [readRound, setReadRound] = React.useState(0);

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const topSentinelRef = React.useRef<HTMLDivElement>(null);
  const messagesRef = React.useRef(messages);
  messagesRef.current = messages;
  const newestCursorRef = React.useRef(initialPage.newestCursor);
  const isAtBottomRef = React.useRef(true);
  const scrollActionRef = React.useRef<ScrollAction | null>({ type: "bottom", smooth: false });
  const isPollingRef = React.useRef(false);
  const isMarkingReadRef = React.useRef(false);
  const isLoadingOlderRef = React.useRef(false);
  const stoppedRef = React.useRef(false);

  const apiBase = `/api/conversations/${encodeURIComponent(conversationId)}`;

  const scrollToBottom = React.useCallback((smooth: boolean) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto",
    });
    setUnseenCount(0);
  }, []);

  // Her render sonrası (boyama öncesi) bekleyen kaydırma isteği uygulanır; titreme olmaz.
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    const action = scrollActionRef.current;
    if (!el || !action) return;
    scrollActionRef.current = null;
    if (action.type === "preserve") {
      el.scrollTop = el.scrollHeight - action.prevHeight + action.prevTop;
    } else {
      scrollToBottom(action.smooth);
    }
  });

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR_BOTTOM_PX;
    isAtBottomRef.current = near;
    setIsAtBottom(near);
    if (near) setUnseenCount(0);
  }

  // Kullanıcı aşağıdaysa veya mesaj kendisininse alta kaydırılır; geçmişi okurken
  // zorla aşağı çekilmez, bunun yerine "yeni mesaj" düğmesi gösterilir.
  const receive = React.useCallback((items: MessageItem[]) => {
    const known = new Set(messagesRef.current.map((message) => message.id));
    const fresh = items.filter((message) => !known.has(message.id));
    if (fresh.length === 0) return;
    if (isAtBottomRef.current || fresh.some((message) => message.isMine)) {
      scrollActionRef.current ??= { type: "bottom", smooth: true };
    } else {
      setUnseenCount((count) => count + fresh.filter((message) => !message.isMine).length);
    }
    setMessages((prev) => mergeMessages(prev, fresh));
  }, []);

  const poll = React.useCallback(async () => {
    if (isPollingRef.current || stoppedRef.current) return;
    isPollingRef.current = true;
    try {
      const params = new URLSearchParams({ limit: String(POLL_LIMIT) });
      if (newestCursorRef.current) params.set("after", newestCursorRef.current);
      const response = await fetch(`${apiBase}/messages?${params.toString()}`, {
        cache: "no-store",
      });
      if (response.status === 401 || response.status === 404) {
        stoppedRef.current = true;
        setIsClosed(true);
        toast({
          title: "Konuşmaya erişilemiyor",
          description:
            response.status === 401
              ? "Oturumun sona ermiş olabilir. Lütfen tekrar giriş yap."
              : "Bu konuşma artık mevcut değil.",
          variant: "destructive",
        });
        return;
      }
      if (!response.ok) return;
      const data = (await response.json()) as MessagesPage;
      if (data.newestCursor) newestCursorRef.current = data.newestCursor;
      setPeerReadUntil(data.peerReadUntil);
      receive(data.items);
    } catch {
      // Arka plan sorgusu; geçici ağ hataları kullanıcıya gösterilmez.
    } finally {
      isPollingRef.current = false;
    }
  }, [apiBase, receive, toast]);

  React.useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void poll();
    }, POLL_INTERVAL_MS);
    const onVisibility = () => {
      const visible = document.visibilityState === "visible";
      setIsVisible(visible);
      if (visible) void poll();
    };
    setIsVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [poll]);

  // Okundu bilgisi: gelen mesajlar ancak sekme görünür ve kullanıcı en alttayken (yani
  // mesajları gerçekten görüyorken) okundu işaretlenir.
  const latestUnreadIncomingAt = React.useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (!message.isMine && !message.readAt) return message.createdAt;
    }
    return null;
  }, [messages]);

  React.useEffect(() => {
    if (!latestUnreadIncomingAt || !isAtBottom || !isVisible) return;
    if (isMarkingReadRef.current) return;
    isMarkingReadRef.current = true;
    const until = latestUnreadIncomingAt;
    const readAt = new Date().toISOString();

    void (async () => {
      try {
        const response = await fetch(`${apiBase}/read`, { method: "POST" });
        if (!response.ok) return;
        // İstek sırasında gelmiş olabilecek mesajlar sunucuda işaretlenmemiş olabilir; dokunulmaz.
        setMessages((prev) =>
          prev.map((message) =>
            !message.isMine && !message.readAt && message.createdAt <= until
              ? { ...message, readAt }
              : message
          )
        );
        requestNotificationsRefresh();
        isMarkingReadRef.current = false;
        setReadRound((round) => round + 1);
      } catch {
        // Bir sonraki gelen mesajda tekrar denenir.
      } finally {
        isMarkingReadRef.current = false;
      }
    })();
  }, [apiBase, latestUnreadIncomingAt, isAtBottom, isVisible, readRound]);

  // Lazy load: üstteki gözcü görünür alana yaklaşınca bir önceki sayfa getirilir.
  const loadOlder = React.useCallback(async () => {
    if (!olderCursor || isLoadingOlderRef.current) return;
    isLoadingOlderRef.current = true;
    setIsLoadingOlder(true);
    try {
      const params = new URLSearchParams({ cursor: olderCursor });
      const response = await fetch(`${apiBase}/messages?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await response.json().catch(() => ({}))) as Partial<MessagesPage> & {
        error?: string;
      };
      if (!response.ok || !data.items) {
        toast({
          title: "Eski mesajlar yüklenemedi",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        return;
      }
      const older = data.items;
      const el = scrollRef.current;
      if (el && !scrollActionRef.current) {
        scrollActionRef.current = {
          type: "preserve",
          prevHeight: el.scrollHeight,
          prevTop: el.scrollTop,
        };
      }
      setMessages((prev) => mergeMessages(prev, older));
      setOlderCursor(data.nextCursor ?? null);
    } catch {
      toast({
        title: "Bağlantı hatası",
        description: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.",
        variant: "destructive",
      });
    } finally {
      isLoadingOlderRef.current = false;
      setIsLoadingOlder(false);
    }
  }, [apiBase, olderCursor, toast]);

  // Gözlemci her sayfadan sonra yeniden kurulur; gözcü hâlâ görünürse sıradaki sayfa da yüklenir.
  React.useEffect(() => {
    const root = scrollRef.current;
    const target = topSentinelRef.current;
    if (!root || !target || !olderCursor) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadOlder();
      },
      { root, rootMargin: "240px 0px 0px 0px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [olderCursor, loadOlder]);

  const handleSend = React.useCallback(
    async (content: string) => {
      const clientId = `pending-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      scrollActionRef.current = { type: "bottom", smooth: true };
      setPending((prev) => [...prev, { clientId, content, createdAt: new Date().toISOString() }]);
      try {
        const response = await fetch(`${apiBase}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        });
        const data = (await response.json().catch(() => ({}))) as {
          message?: MessageItem;
          error?: string;
        };
        if (!response.ok || !data.message) {
          if (response.status === 403 || response.status === 404) setIsClosed(true);
          toast({
            title: "Mesaj gönderilemedi",
            description: data.error ?? "Lütfen tekrar deneyin.",
            variant: "destructive",
          });
          return false;
        }
        const message = data.message;
        scrollActionRef.current = { type: "bottom", smooth: true };
        setMessages((prev) => mergeMessages(prev, [message]));
        return true;
      } catch {
        toast({
          title: "Bağlantı hatası",
          description: "Mesajın gönderilemedi. İnternet bağlantını kontrol edip tekrar dene.",
          variant: "destructive",
        });
        return false;
      } finally {
        setPending((prev) => prev.filter((item) => item.clientId !== clientId));
      }
    },
    [apiBase, toast]
  );

  const items: DisplayItem[] = React.useMemo(() => {
    const isReadByPeer = (message: MessageItem) =>
      Boolean(message.readAt) ||
      (peerReadUntil !== null && message.createdAt <= peerReadUntil);
    return [
      ...messages.map((message) => ({
        key: message.id,
        content: message.content,
        createdAt: message.createdAt,
        isMine: message.isMine,
        status: message.isMine
          ? isReadByPeer(message)
            ? ("read" as const)
            : ("sent" as const)
          : undefined,
      })),
      ...pending.map((item) => ({
        key: item.clientId,
        content: item.content,
        createdAt: item.createdAt,
        isMine: true,
        status: "sending" as const,
      })),
    ];
  }, [messages, pending, peerReadUntil]);

  let lastSeenIndex = -1;
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (items[index].status === "read") {
      lastSeenIndex = index;
      break;
    }
  }

  const now = new Date();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label={`${otherUser.name} ile mesajlar`}
          className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5"
        >
          {olderCursor ? (
            <div ref={topSentinelRef} className="flex justify-center pb-4">
              {isLoadingOlder ? (
                <div className="w-full space-y-3" aria-busy="true" aria-label="Eski mesajlar yükleniyor">
                  <Skeleton className="h-10 w-2/5 rounded-2xl" />
                  <Skeleton className="ml-auto h-10 w-1/3 rounded-2xl" />
                </div>
              ) : (
                <Button type="button" variant="ghost" size="sm" onClick={() => void loadOlder()}>
                  Daha eski mesajları yükle
                </Button>
              )}
            </div>
          ) : messages.length > 0 ? (
            <p className="pb-4 text-center text-xs text-muted-foreground">
              Konuşmanın başlangıcı
            </p>
          ) : null}

          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
              <UserAvatar name={otherUser.name} avatarUrl={otherUser.avatarUrl} size={64} />
              <p className="font-medium">{otherUser.name} ile henüz mesajlaşmadın</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                {isClosed
                  ? "Bu konuşma salt okunur."
                  : "Kendini tanıtarak ve takas için uygun zamanları sorarak başlayabilirsin."}
              </p>
            </div>
          ) : (
            <ol className="flex flex-col">
              {items.map((item, index) => {
                const prev = items[index - 1];
                const next = items[index + 1];
                const startsDay = !prev || dayKey(prev.createdAt) !== dayKey(item.createdAt);
                const isFirstInGroup =
                  startsDay ||
                  prev.isMine !== item.isMine ||
                  Date.parse(item.createdAt) - Date.parse(prev.createdAt) > GROUP_WINDOW_MS;
                const isLastInGroup =
                  !next ||
                  next.isMine !== item.isMine ||
                  dayKey(next.createdAt) !== dayKey(item.createdAt) ||
                  Date.parse(next.createdAt) - Date.parse(item.createdAt) > GROUP_WINDOW_MS;

                return (
                  <li key={item.key} className="flex flex-col">
                    {startsDay ? (
                      <div className="my-4 flex justify-center" role="separator">
                        <span
                          className="rounded-full bg-muted px-3 py-1 text-[11px] font-medium text-muted-foreground"
                          suppressHydrationWarning
                        >
                          {formatDayLabel(item.createdAt, now)}
                        </span>
                      </div>
                    ) : null}
                    <div
                      className={cn(
                        "flex items-end gap-2",
                        item.isMine ? "justify-end" : "justify-start",
                        isFirstInGroup ? "mt-3" : "mt-0.5"
                      )}
                    >
                      {!item.isMine ? (
                        isLastInGroup ? (
                          <UserAvatar
                            name={otherUser.name}
                            avatarUrl={otherUser.avatarUrl}
                            size={28}
                            className="mb-0.5"
                          />
                        ) : (
                          <span className="w-7 shrink-0" aria-hidden="true" />
                        )
                      ) : null}
                      <MessageBubble
                        content={item.content}
                        createdAt={item.createdAt}
                        isMine={item.isMine}
                        status={item.status}
                        isFirstInGroup={isFirstInGroup}
                        isLastInGroup={isLastInGroup}
                      />
                    </div>
                    {index === lastSeenIndex ? (
                      <p className="mt-1 pr-1 text-right text-[11px] text-muted-foreground">
                        Görüldü
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {!isAtBottom ? (
          <Button
            type="button"
            size="sm"
            variant={unseenCount > 0 ? "default" : "outline"}
            onClick={() => scrollToBottom(true)}
            className="absolute bottom-3 left-1/2 h-9 -translate-x-1/2 rounded-full px-4 shadow-md"
            aria-label={unseenCount > 0 ? `${unseenCount} yeni mesaj, en alta git` : "En alta git"}
          >
            <span aria-hidden="true">↓</span>
            {unseenCount > 0 ? (
              <span className="ml-1.5">{unseenCount} yeni mesaj</span>
            ) : null}
          </Button>
        ) : null}
      </div>

      <div className="border-t bg-background px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
        {isClosed ? (
          <p className="rounded-xl bg-muted px-4 py-3 text-center text-sm text-muted-foreground">
            Bu takas artık aktif olmadığı için konuşma salt okunur. Mesaj geçmişini görmeye devam
            edebilirsin.
          </p>
        ) : (
          <MessageComposer onSend={handleSend} />
        )}
      </div>
    </div>
  );
}
