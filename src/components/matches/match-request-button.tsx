"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type MatchRequestButtonProps = {
  receiverId: string;
  receiverName: string;
};

export function MatchRequestButton({
  receiverId,
  receiverName,
}: MatchRequestButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [sent, setSent] = React.useState(false);

  const isBusy = isSubmitting || isPending;

  async function handleClick() {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        toast({
          title: "Takas isteği gönderilemedi",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        return;
      }

      setSent(true);
      toast({
        title: "Takas isteği gönderildi",
        description: `${receiverName} yanıtladığında haberin olacak.`,
        variant: "success",
      });
      startTransition(() => router.refresh());
    } catch {
      toast({
        title: "Bağlantı hatası",
        description: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (sent) {
    return (
      <Button type="button" size="sm" variant="secondary" disabled className="flex-1">
        İstek gönderildi
      </Button>
    );
  }

  return (
    <Button
      type="button"
      size="sm"
      onClick={handleClick}
      disabled={isBusy}
      className="flex-1"
    >
      {isBusy ? "Gönderiliyor..." : "Takas isteği gönder"}
    </Button>
  );
}
