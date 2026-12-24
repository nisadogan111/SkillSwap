"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { NotificationType } from "@prisma/client";

import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { NOTIFICATIONS_REFRESH_EVENT } from "@/components/notifications/notification-events";
import { UserAvatar } from "@/components/profile/user-avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import type { NotificationItem, NotificationsPage } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const POLL_INTERVAL_MS = 30_000;
const DROPDOWN_LIMIT = 8;

const MESSAGES: Record<NotificationType, (actor: string) => string> = {
  MATCH_REQUEST: (actor) => `${actor} sana bir takas isteği gönderdi.`,
  MATCH_ACCEPTED: (actor) => `${actor} takas isteğini kabul etti.`,
  MATCH_REJECTED: (actor) => `${actor} takas isteğini reddetti.`,
  MATCH_CANCELLED: (actor) => `${actor} takas isteğini geri çekti.`,
  NEW_MESSAGE: (actor) => `${actor} sana yeni mesaj gönderdi.`,
};

const TARGETS: Record<NotificationType, (item: NotificationItem) => string> = {
  MATCH_REQUEST: () => "/matches?direction=received",
  MATCH_ACCEPTED: () => "/matches?direction=sent",
  MATCH_REJECTED: () => "/matches?direction=sent",
  MATCH_CANCELLED: () => "/matches?direction=received",
  NEW_MESSAGE: (item) =>
    item.conversationId ? `/messages/${item.conversationId}` : "/messages",
};

const relativeFormatter = new Intl.RelativeTimeFormat("tr-TR", { numeric: "auto" });

function formatRelative(iso: string) {
  const diffSeconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSeconds);
  if (abs < 60) return "az önce";
  if (abs < 3600) return relativeFormatter.format(Math.round(diffSeconds / 60), "minute");
  if (abs < 86400) return relativeFormatter.format(Math.round(diffSeconds / 3600), "hour");
  return relativeFormatter.format(Math.round(diffSeconds / 86400), "day");
}

function BellIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

export function NotificationBell({ initialUnreadCount }: { initialUnreadCount: number }) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [unreadCount, setUnreadCount] = React.useState(initialUnreadCount);
  const [items, setItems] = React.useState<NotificationItem[] | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isMarkingAll, setIsMarkingAll] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const lastCountRef = React.useRef(initialUnreadCount);

  const refreshCount = React.useCallback(async () => {
    try {
      const response = await fetch("/api/notifications/unread-count", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { unreadCount: number };
      if (data.unreadCount > lastCountRef.current) {
        // Yeni bildirim geldi: açık liste bayatladı, sunucu bileşenleri de tazelenir.
        setItems(null);
        router.refresh();
      }
      lastCountRef.current = data.unreadCount;
      setUnreadCount(data.unreadCount);
    } catch {
      // Arka plan sorgusu; geçici ağ hataları kullanıcıya gösterilmez.
    }
  }, [router]);

  const loadItems = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/notifications?limit=${DROPDOWN_LIMIT}`, {
        cache: "no-store",
      });
      const data = (await response.json().catch(() => ({}))) as Partial<NotificationsPage> & {
        error?: string;
      };
      if (!response.ok || !data.items) {
        toast({
          title: "Bildirimler yüklenemedi",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        return;
      }
      setItems(data.items);
      if (typeof data.unreadCount === "number") {
        lastCountRef.current = data.unreadCount;
        setUnreadCount(data.unreadCount);
      }
    } catch {
      toast({
        title: "Bağlantı hatası",
        description: "Bildirimler alınamadı.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  // Sekme görünürken periyodik sorgu; sekmeye dönülünce ve eşleşme işlemlerinden sonra anında.
  React.useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshCount();
    }, POLL_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshCount();
    };
    const onRefreshRequest = () => {
      void refreshCount();
      setItems(null);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(NOTIFICATIONS_REFRESH_EVENT, onRefreshRequest);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(NOTIFICATIONS_REFRESH_EVENT, onRefreshRequest);
    };
  }, [refreshCount]);

  React.useEffect(() => {
    if (open && items === null) void loadItems();
  }, [open, items, loadItems]);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function markRead(body: { ids: string[] } | { all: true }) {
    const response = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => ({}))) as {
      unreadCount?: number;
      error?: string;
    };
    if (!response.ok) throw new Error(data.error ?? "Bildirimler güncellenemedi.");
    if (typeof data.unreadCount === "number") {
      lastCountRef.current = data.unreadCount;
      setUnreadCount(data.unreadCount);
    }
  }

  async function handleMarkAll() {
    const previous = items;
    setIsMarkingAll(true);
    setItems((prev) => prev?.map((item) => ({ ...item, isRead: true })) ?? prev);
    setUnreadCount(0);
    try {
      await markRead({ all: true });
    } catch (error) {
      setItems(previous);
      void refreshCount();
      toast({
        title: "İşlem tamamlanamadı",
        description: error instanceof Error ? error.message : "Lütfen tekrar deneyin.",
        variant: "destructive",
      });
    } finally {
      setIsMarkingAll(false);
    }
  }

  function handleItemClick(item: NotificationItem) {
    setOpen(false);
    if (item.isRead) return;
    setItems((prev) =>
      prev?.map((entry) => (entry.id === item.id ? { ...entry, isRead: true } : entry)) ?? prev
    );
    setUnreadCount((count) => Math.max(0, count - 1));
    markRead({ ids: [item.id] }).catch(() => void refreshCount());
  }

  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="relative h-9 w-9 p-0"
        aria-label={
          unreadCount > 0 ? `Bildirimler, ${unreadCount} okunmamış` : "Bildirimler"
        }
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <BellIcon />
        {unreadCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-background">
            {badgeLabel}
          </span>
        ) : null}
      </Button>

      {open ? (
        <div
          role="dialog"
          aria-label="Bildirimler"
          className="absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
            <p className="text-sm font-semibold">Bildirimler</p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              disabled={unreadCount === 0 || isMarkingAll}
              onClick={handleMarkAll}
            >
              Tümünü okundu işaretle
            </Button>
          </div>

          <div className="max-h-[22rem] overflow-y-auto">
            {isLoading && items === null ? (
              <ul className="space-y-3 p-4" aria-busy="true">
                {Array.from({ length: 3 }).map((_, index) => (
                  <li key={index} className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-full" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : items && items.length > 0 ? (
              <ul className="divide-y">
                {items.map((item) => {
                  const actorName = item.actor?.name ?? "Silinmiş kullanıcı";
                  return (
                    <li key={item.id}>
                      <Link
                        href={TARGETS[item.type](item)}
                        onClick={() => handleItemClick(item)}
                        className={cn(
                          "flex items-start gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none",
                          !item.isRead && "bg-primary/5"
                        )}
                      >
                        <UserAvatar name={actorName} avatarUrl={item.actor?.avatarUrl} size={36} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className={cn("leading-snug", !item.isRead && "font-medium")}>
                            {MESSAGES[item.type](actorName)}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {formatRelative(item.createdAt)}
                            </span>
                            {item.type === "MATCH_REQUEST" && item.matchStatus ? (
                              <MatchStatusBadge status={item.matchStatus} className="px-2 py-0 text-[10px]" />
                            ) : null}
                          </div>
                        </div>
                        {!item.isRead ? (
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"
                            aria-label="Okunmadı"
                          />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                Henüz bildirimin yok.
              </p>
            )}
          </div>

          <div className="border-t px-4 py-2.5 text-center">
            <Link
              href="/matches"
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-primary hover:underline"
            >
              Tüm eşleşmeleri gör
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
