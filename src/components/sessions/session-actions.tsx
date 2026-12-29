"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { SessionStatus } from "@prisma/client";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { SessionAction } from "@/lib/validations/session";

type ApiResponse = {
  error?: string;
  session?: { status: SessionStatus };
  pointsAwarded?: boolean;
  pairLimitReached?: boolean;
};

export function SessionActions({
  sessionId,
  status,
  otherUserName,
  pointsEnabled,
}: {
  sessionId: string;
  status: SessionStatus;
  otherUserName: string;
  pointsEnabled: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = React.useState<SessionAction | null>(null);

  async function run(action: SessionAction) {
    setBusy(action);
    try {
      const response = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json().catch(() => ({}))) as ApiResponse;
      if (!response.ok) {
        toast({
          title: "İşlem yapılamadı",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        return;
      }

      if (action === "COMPLETE") {
        toast({
          title: "Oturum tamamlandı",
          description: data.pairLimitReached
            ? "Bu çift için dönem puan sınırı dolduğu için yeni puan yazılmadı."
            : data.pointsAwarded
              ? "Puanlar hesabına işlendi."
              : "Kayıt güncellendi.",
          variant: "success",
        });
      } else if (action === "CANCEL") {
        toast({ title: "Oturum iptal edildi", variant: "success" });
      } else {
        toast({
          title: "Gelinmedi kaydı alındı",
          description: `${otherUserName} için no-show işlendi.`,
          variant: "success",
        });
      }
      router.refresh();
    } catch {
      toast({
        title: "Bağlantı hatası",
        description: "Sunucuya ulaşılamadı.",
        variant: "destructive",
      });
    } finally {
      setBusy(null);
    }
  }

  if (status === "PLANNED") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => run("COMPLETE")} disabled={busy !== null}>
          {busy === "COMPLETE" ? "Kaydediliyor..." : "Tamamlandı"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => run("CANCEL")}
          disabled={busy !== null}
        >
          {busy === "CANCEL" ? "İptal ediliyor..." : "İptal et"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => run("NO_SHOW")}
          disabled={busy !== null}
        >
          {busy === "NO_SHOW" ? "Kaydediliyor..." : "Karşı taraf gelmedi"}
        </Button>
      </div>
    );
  }

  if (status === "COMPLETED" && pointsEnabled) {
    return (
      <Button
        type="button"
        variant="outline"
        onClick={() => run("CANCEL")}
        disabled={busy !== null}
      >
        {busy === "CANCEL" ? "İade işleniyor..." : "İptal et ve puanı iade et"}
      </Button>
    );
  }

  return null;
}
