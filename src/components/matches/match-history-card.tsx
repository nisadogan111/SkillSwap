"use client";

import Link from "next/link";
import type { MatchStatus } from "@prisma/client";

import { MatchResponseActions } from "@/components/matches/match-response-actions";
import {
  MATCH_STATUS_META,
  MatchStatusBadge,
} from "@/components/matches/match-status-badge";
import { OpenConversationButton } from "@/components/messages/open-conversation-button";
import { UserAvatar } from "@/components/profile/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CompatibilityRing } from "@/components/y2k/compatibility-ring";
import { InteractiveCard } from "@/components/y2k/interactive-card";
import type { MatchListItem } from "@/lib/matches";
import { cn } from "@/lib/utils";

// Sabit saat dilimi: sunucu ve tarayıcı aynı metni üretir (hydration uyumsuzluğu olmaz).
const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Istanbul",
});

function SkillList({
  title,
  skills,
  variant,
}: {
  title: string;
  skills: MatchListItem["theyTeachYou"];
  variant: "teach" | "learn";
}) {
  if (skills.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <ul className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <li key={skill.id}>
            <Badge variant={variant}>{skill.name}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

function describeTimeline(match: MatchListItem) {
  const sentAt = `Gönderildi: ${dateFormatter.format(new Date(match.createdAt))}`;
  if (!match.respondedAt || match.status === "PENDING") return sentAt;
  const verb: Record<Exclude<MatchStatus, "PENDING">, string> = {
    ACCEPTED: "Kabul edildi",
    REJECTED: "Reddedildi",
    CANCELLED: "Geri çekildi",
  };
  return `${sentAt} · ${verb[match.status]}: ${dateFormatter.format(new Date(match.respondedAt))}`;
}

export function MatchHistoryCard({
  match,
  onStatusChange,
}: {
  match: MatchListItem;
  onStatusChange: (status: MatchStatus) => void;
}) {
  const { otherUser, viewerRole, status } = match;
  const isIncoming = viewerRole === "RECEIVER";

  return (
    <InteractiveCard>
    <article
      className={cn(
        "glass-panel chrome-edge relative flex flex-col gap-4 overflow-hidden rounded-2xl border-l-4 p-4 text-card-foreground sm:p-5",
        MATCH_STATUS_META[status].accentClass
      )}
      aria-label={`${otherUser.name} ile takas isteği, durum: ${MATCH_STATUS_META[status].label}`}
    >
      <div className="flex items-start gap-3">
        <Link
          href={`/users/${otherUser.id}`}
          className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <UserAvatar name={otherUser.name} avatarUrl={otherUser.avatarUrl} size={44} />
        </Link>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link
              href={`/users/${otherUser.id}`}
              className="truncate font-semibold hover:underline"
            >
              {otherUser.name}
            </Link>
            {otherUser.points !== undefined ? (
              <Badge variant="secondary" className="whitespace-nowrap" title="Toplam puan">
                {otherUser.points} puan
              </Badge>
            ) : null}
            <span className="text-xs text-muted-foreground">
              {isIncoming ? "← sana gönderdi" : "→ sen gönderdin"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{describeTimeline(match)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="constellation-bridge hidden sm:flex" aria-hidden="true">
            <span />
            <i />
            <span />
          </div>
          <CompatibilityRing score={match.score} size={48} />
          <MatchStatusBadge status={status} />
        </div>
      </div>

      {match.note ? (
        <blockquote className="whitespace-pre-line rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
          {match.note}
        </blockquote>
      ) : null}

      {match.theyTeachYou.length > 0 || match.youTeachThem.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <SkillList title="Sana öğretebilir" skills={match.theyTeachYou} variant="teach" />
          <SkillList title="Sen ona öğretebilirsin" skills={match.youTeachThem} variant="learn" />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        {status === "PENDING" ? (
          <MatchResponseActions
            matchId={match.id}
            viewerRole={viewerRole}
            otherUserName={otherUser.name}
            onStatusChange={onStatusChange}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {status === "ACCEPTED"
              ? `${otherUser.name} ile eşleştiniz.`
              : status === "REJECTED"
                ? isIncoming
                  ? "Bu isteği reddettin."
                  : `${otherUser.name} bu isteği reddetti.`
                : isIncoming
                  ? `${otherUser.name} bu isteği geri çekti.`
                  : "Bu isteği geri çektin."}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {status === "ACCEPTED" ? <OpenConversationButton matchId={match.id} /> : null}
          {status === "ACCEPTED" ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/sessions/new?matchId=${encodeURIComponent(match.id)}`}>
                Oturum planla
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="ghost" size="sm">
            <Link href={`/users/${otherUser.id}`}>Profili gör</Link>
          </Button>
        </div>
      </div>
    </article>
    </InteractiveCard>
  );
}
