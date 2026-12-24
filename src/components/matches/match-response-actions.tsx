"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { MatchSide, MatchStatus } from "@prisma/client";

import { requestNotificationsRefresh } from "@/components/notifications/notification-events";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { celebrateSuccess } from "@/lib/celebrate";
import type { MatchAction } from "@/lib/validations/match";

type MatchResponseActionsProps = {
  matchId: string;
  viewerRole: MatchSide;
  otherUserName: string;
  // İyimser güncelleme, hata durumunda geri alma ve 409'da sunucudaki gerçek durum için çağrılır.
  onStatusChange?: (status: MatchStatus) => void;
  className?: string;
};

const NEXT_STATUS: Record<MatchAction, MatchStatus> = {
  ACCEPT: "ACCEPTED",
  REJECT: "REJECTED",
  CANCEL: "CANCELLED",
};

type ApiResponse = { error?: string; status?: MatchStatus };

export function MatchResponseActions({
  matchId,
  viewerRole,
  otherUserName,
  onStatusChange,
  className,
}: MatchResponseActionsProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyAction, setBusyAction] = React.useState<MatchAction | null>(null);
  const [confirming, setConfirming] = React.useState<MatchAction | null>(null);
  const [, startTransition] = React.useTransition();

  async function run(action: MatchAction) {
    setConfirming(null);
    setBusyAction(action);
    onStatusChange?.(NEXT_STATUS[action]);

    try {
      const response = await fetch(`/api/matches/${encodeURIComponent(matchId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json().catch(() => ({}))) as ApiResponse;

      if (!response.ok) {
        onStatusChange?.(response.status === 409 && data.status ? data.status : "PENDING");
        toast({
          title: "İşlem tamamlanamadı",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        if (response.status === 409) startTransition(() => router.refresh());
        return;
      }

      if (action === "ACCEPT") {
        celebrateSuccess();
        toast({
          title: "Takas isteği kabul edildi",
          description: `${otherUserName} ile artık eşleştiniz. Kendisine bildirim gönderildi.`,
          variant: "success",
        });
      } else {
        toast({
          title: action === "REJECT" ? "İstek reddedildi" : "İstek geri çekildi",
          description: `${otherUserName} bilgilendirildi.`,
        });
      }
      requestNotificationsRefresh();
      startTransition(() => router.refresh());
    } catch {
      onStatusChange?.("PENDING");
      toast({
        title: "Bağlantı hatası",
        description: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.",
        variant: "destructive",
      });
    } finally {
      setBusyAction(null);
    }
  }

  const isBusy = busyAction !== null;

  if (confirming) {
    const isReject = confirming === "REJECT";
    return (
      <div
        className={className ?? "flex flex-wrap items-center gap-2"}
        role="group"
        aria-label="İşlemi onayla"
      >
        <span className="text-sm text-muted-foreground">
          {isReject
            ? `${otherUserName} kullanıcısının isteğini reddetmek istediğine emin misin?`
            : "İsteğini geri çekmek istediğine emin misin?"}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={() => run(confirming)}
          >
            {isReject ? "Evet, reddet" : "Evet, geri çek"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setConfirming(null)}
          >
            Vazgeç
          </Button>
        </div>
      </div>
    );
  }

  if (viewerRole === "REQUESTER") {
    return (
      <div className={className ?? "flex flex-wrap items-center gap-2"}>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isBusy}
          onClick={() => setConfirming("CANCEL")}
        >
          {busyAction === "CANCEL" ? "Geri çekiliyor..." : "İsteği geri çek"}
        </Button>
      </div>
    );
  }

  return (
    <div className={className ?? "flex flex-wrap items-center gap-2"}>
      <Button
        type="button"
        size="sm"
        disabled={isBusy}
        onClick={() => run("ACCEPT")}
        className="bg-emerald-600 text-white hover:bg-emerald-600/90 dark:bg-emerald-500 dark:hover:bg-emerald-500/90"
      >
        {busyAction === "ACCEPT" ? "Kabul ediliyor..." : "Kabul et"}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={isBusy}
        onClick={() => setConfirming("REJECT")}
        className="border-rose-300 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-400/40 dark:text-rose-300 dark:hover:bg-rose-400/10"
      >
        {busyAction === "REJECT" ? "Reddediliyor..." : "Reddet"}
      </Button>
    </div>
  );
}
