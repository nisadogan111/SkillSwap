"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Button, type ButtonProps } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type OpenConversationButtonProps = {
  matchId: string;
  size?: ButtonProps["size"];
  variant?: ButtonProps["variant"];
};

// Konuşma sunucuda idempotent açılır (varsa mevcut olan döner), ardından sohbete gidilir.
export function OpenConversationButton({
  matchId,
  size = "sm",
  variant = "default",
}: OpenConversationButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isOpening, setIsOpening] = React.useState(false);

  async function open() {
    setIsOpening(true);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        conversation?: { id: string };
        error?: string;
      };
      if (!response.ok || !data.conversation) {
        toast({
          title: "Sohbet açılamadı",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        setIsOpening(false);
        return;
      }
      router.push(`/messages/${data.conversation.id}`);
    } catch {
      toast({
        title: "Bağlantı hatası",
        description: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.",
        variant: "destructive",
      });
      setIsOpening(false);
    }
  }

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      onClick={open}
      disabled={isOpening}
      aria-busy={isOpening}
    >
      {isOpening ? "Açılıyor..." : "Mesaj gönder"}
    </Button>
  );
}
