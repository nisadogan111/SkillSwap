"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { celebrateSuccess } from "@/lib/celebrate";
import {
  SESSION_NOTES_MAX_LENGTH,
  createSessionSchema,
  type SessionTypeValue,
} from "@/lib/validations/session";

type MatchOption = {
  id: string;
  otherUser: { id: string; name: string };
};

type FieldErrors = Partial<Record<string, string[]>>;
type ApiError = { error?: string; fieldErrors?: FieldErrors };

function toDatetimeLocalValue(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function SessionPlanForm({
  matches,
  onlineEnabled,
  defaultMatchId,
}: {
  matches: MatchOption[];
  onlineEnabled: boolean;
  defaultMatchId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [matchId, setMatchId] = React.useState(
    defaultMatchId && matches.some((match) => match.id === defaultMatchId)
      ? defaultMatchId
      : (matches[0]?.id ?? "")
  );
  const [type, setType] = React.useState<SessionTypeValue>("IN_PERSON");
  const [meetingLink, setMeetingLink] = React.useState("");
  const [scheduledAt, setScheduledAt] = React.useState("");

  // Varsayılan saat tarayıcının saat dilimine göre hesaplanır (hydration uyumsuzluğu olmaz).
  React.useEffect(() => {
    const next = new Date(Date.now() + 24 * 60 * 60 * 1000);
    next.setMinutes(0, 0, 0);
    setScheduledAt((current) => current || toDatetimeLocalValue(next));
  }, []);
  const [notes, setNotes] = React.useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const scheduledDate = new Date(scheduledAt);
    const payload = {
      matchId,
      type: onlineEnabled ? type : "IN_PERSON",
      meetingLink: onlineEnabled && type === "ONLINE" ? meetingLink : null,
      scheduledAt: Number.isNaN(scheduledDate.getTime()) ? "" : scheduledDate.toISOString(),
      notes,
    };

    const parsed = createSessionSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      toast({
        title: "Formu kontrol et",
        description: parsed.error.issues[0]?.message ?? "Eksik alanlar var.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => ({}))) as ApiError & {
        session?: { id: string };
      };
      if (!response.ok || !data.session) {
        setFieldErrors(data.fieldErrors ?? {});
        toast({
          title: "Oturum planlanamadı",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        return;
      }

      celebrateSuccess();
      toast({ title: "Oturum planlandı", variant: "success" });
      router.push(`/sessions/${data.session.id}`);
      router.refresh();
    } catch {
      toast({
        title: "Bağlantı hatası",
        description: "Sunucuya ulaşılamadı.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (matches.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Önce bir eşleşme gerekli</CardTitle>
          <CardDescription>
            Oturum planlamak için kabul edilmiş bir takas eşleşmen olmalı.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Oturum planla</CardTitle>
        <CardDescription>
          {onlineEnabled
            ? "Türü seç, saati belirle. Online oturumda Zoom, Meet veya Jitsi linki yeterlidir."
            : "Yüz yüze oturum için saati belirle."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="session-match">Eşleşme</Label>
            <NativeSelect
              id="session-match"
              value={matchId}
              onChange={(event) => setMatchId(event.target.value)}
              aria-invalid={Boolean(fieldErrors.matchId)}
            >
              {matches.map((match) => (
                <option key={match.id} value={match.id}>
                  {match.otherUser.name}
                </option>
              ))}
            </NativeSelect>
            {fieldErrors.matchId?.[0] ? (
              <p className="text-sm text-destructive">{fieldErrors.matchId[0]}</p>
            ) : null}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Oturum türü</legend>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="flex items-center gap-2 rounded-xl border border-input px-3 py-2 text-sm">
                <input
                  type="radio"
                  name="session-type"
                  value="IN_PERSON"
                  checked={type === "IN_PERSON"}
                  onChange={() => setType("IN_PERSON")}
                />
                Yüz yüze
              </label>
              {onlineEnabled ? (
                <label className="flex items-center gap-2 rounded-xl border border-input px-3 py-2 text-sm">
                  <input
                    type="radio"
                    name="session-type"
                    value="ONLINE"
                    checked={type === "ONLINE"}
                    onChange={() => setType("ONLINE")}
                  />
                  Online
                </label>
              ) : null}
            </div>
          </fieldset>

          {onlineEnabled && type === "ONLINE" ? (
            <div className="space-y-2">
              <Label htmlFor="meeting-link">Toplantı linki</Label>
              <Input
                id="meeting-link"
                type="url"
                inputMode="url"
                placeholder="https://meet.google.com/..."
                value={meetingLink}
                onChange={(event) => setMeetingLink(event.target.value)}
                aria-invalid={Boolean(fieldErrors.meetingLink)}
                required
              />
              <p className="text-xs text-muted-foreground">
                Görüşme SkillSwap içinde açılmaz; harici link yeni sekmede açılır.
              </p>
              {fieldErrors.meetingLink?.[0] ? (
                <p className="text-sm text-destructive">{fieldErrors.meetingLink[0]}</p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="scheduled-at">Tarih ve saat</Label>
            <Input
              id="scheduled-at"
              type="datetime-local"
              value={scheduledAt}
              onChange={(event) => setScheduledAt(event.target.value)}
              aria-invalid={Boolean(fieldErrors.scheduledAt)}
              required
            />
            {fieldErrors.scheduledAt?.[0] ? (
              <p className="text-sm text-destructive">{fieldErrors.scheduledAt[0]}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="session-notes">Not (isteğe bağlı)</Label>
            <Textarea
              id="session-notes"
              maxLength={SESSION_NOTES_MAX_LENGTH}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Konu, yer veya hazırlık notu"
              aria-invalid={Boolean(fieldErrors.notes)}
            />
            {fieldErrors.notes?.[0] ? (
              <p className="text-sm text-destructive">{fieldErrors.notes[0]}</p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? "Planlanıyor..." : "Oturumu kaydet"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
