"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MatchStatus } from "@prisma/client";

import { MatchResponseActions } from "@/components/matches/match-response-actions";
import { MatchStatusBadge } from "@/components/matches/match-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

type ExistingMatch = {
  id: string;
  status: MatchStatus;
  direction: "SENT" | "RECEIVED";
} | null;

type SwapRequestButtonProps = {
  receiverId: string;
  receiverName: string;
  skillName: string;
  isOwner: boolean;
  existingMatch: ExistingMatch;
};

type ApiError = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export function SwapRequestButton({
  receiverId,
  receiverName,
  skillName,
  isOwner,
  existingMatch,
}: SwapRequestButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [note, setNote] = React.useState("");
  const [showNote, setShowNote] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [sentLocally, setSentLocally] = React.useState(false);
  const [fieldError, setFieldError] = React.useState<string | null>(null);

  if (isOwner) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Bu beceri senin profiline kayıtlı.
        </p>
        <Button asChild variant="outline">
          <Link href="/skills/new">Beceriyi düzenle</Link>
        </Button>
      </div>
    );
  }

  if (existingMatch?.status === "ACCEPTED") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MatchStatusBadge status="ACCEPTED" />
          <span className="text-sm text-muted-foreground">
            {receiverName} ile aktif bir takas eşleşmen var.
          </span>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/matches?status=ACCEPTED">Eşleşmelerim</Link>
        </Button>
      </div>
    );
  }

  if (
    sentLocally ||
    (existingMatch?.status === "PENDING" && existingMatch.direction === "SENT")
  ) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MatchStatusBadge status="PENDING" />
          <span className="text-sm text-muted-foreground">
            {receiverName} yanıtladığında bildirim alacaksın.
          </span>
        </div>
        {existingMatch?.status === "PENDING" ? (
          <MatchResponseActions
            matchId={existingMatch.id}
            viewerRole="REQUESTER"
            otherUserName={receiverName}
          />
        ) : (
          <Button type="button" disabled variant="outline">
            Takas isteği beklemede
          </Button>
        )}
      </div>
    );
  }

  if (
    existingMatch?.status === "PENDING" &&
    existingMatch.direction === "RECEIVED"
  ) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="pending">Gelen istek</Badge>
          <span className="text-sm text-muted-foreground">
            {receiverName} sana bir takas isteği gönderdi.
          </span>
        </div>
        <MatchResponseActions
          matchId={existingMatch.id}
          viewerRole="RECEIVER"
          otherUserName={receiverName}
        />
      </div>
    );
  }

  const isBusy = isSubmitting || isPending;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverId,
          note: note.trim() || undefined,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as ApiError;

      if (!response.ok) {
        const noteErr = data.fieldErrors?.note?.[0] ?? null;
        if (noteErr) setFieldError(noteErr);
        toast({
          title: "Takas isteği gönderilemedi",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        return;
      }

      setSentLocally(true);
      setNote("");
      setShowNote(false);
      toast({
        title: "Takas isteği gönderildi",
        description: `${receiverName} adlı kullanıcıya "${skillName}" için takas isteğin iletildi.`,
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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {showNote ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="swap-note">Kısa mesaj (opsiyonel)</Label>
            <span className="text-xs text-muted-foreground">
              {note.length}/300
            </span>
          </div>
          <Textarea
            id="swap-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={300}
            rows={3}
            disabled={isBusy}
            placeholder={`Merhaba ${receiverName}, "${skillName}" konusunda takas yapmak isterim...`}
            aria-invalid={Boolean(fieldError)}
          />
          {fieldError ? (
            <p className="text-xs text-destructive" role="alert">
              {fieldError}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={isBusy}>
          {isBusy ? "Gönderiliyor..." : "Takas isteği gönder"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isBusy}
          onClick={() => setShowNote((prev) => !prev)}
        >
          {showNote ? "Not alanını gizle" : "Kısa not ekle"}
        </Button>
      </div>
    </form>
  );
}
