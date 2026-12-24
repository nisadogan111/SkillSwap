import Link from "next/link";

import { MatchRequestButton } from "@/components/matches/match-request-button";
import { UserAvatar } from "@/components/profile/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { CompatibilityRing } from "@/components/y2k/compatibility-ring";
import { InteractiveCard } from "@/components/y2k/interactive-card";
import type { MatchSuggestion, MatchedSkill } from "@/lib/match-algorithm";
import { SKILL_LEVEL_LABELS } from "@/lib/skill-options";

function joinSkillNames(skills: MatchedSkill[]) {
  const names = skills.map((skill) => skill.name);
  if (names.length <= 2) return names.join(" ve ");
  return `${names.slice(0, 2).join(", ")} ve ${names.length - 2} beceri daha`;
}

function ReasonGroup({
  title,
  skills,
  variant,
}: {
  title: string;
  skills: MatchedSkill[];
  variant: "teach" | "learn";
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <ul className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <li key={skill.id}>
            <Badge variant={variant}>
              {skill.name}
              <span className="opacity-70">· {SKILL_LEVEL_LABELS[skill.level]}</span>
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MatchSuggestionCard({ suggestion }: { suggestion: MatchSuggestion }) {
  const { user, theyTeachYou, youTeachThem, score } = suggestion;

  return (
    <InteractiveCard className="w-full">
    <Card className="flex w-full flex-col">
      <CardHeader className="flex-row items-center gap-3 space-y-0 pb-4">
        <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size={48} />
        <div className="min-w-0 flex-1">
          <Link
            href={`/users/${user.id}`}
            className="block truncate font-semibold hover:underline"
          >
            {user.name}
          </Link>
          {user.location ? (
            <p className="truncate text-xs text-muted-foreground">{user.location}</p>
          ) : null}
        </div>
        <div className="hidden items-center sm:flex">
          <div className="constellation-bridge" aria-hidden="true">
            <span />
            <i />
            <span />
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-center gap-1">
          <CompatibilityRing score={score} />
          <span className="text-[11px] text-muted-foreground">{score} ortak beceri</span>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        <div className="rounded-lg bg-muted/50 p-3 text-sm">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
            Neden eşleştiniz?
          </p>
          <p className="text-muted-foreground">
            Sen <span className="font-medium text-foreground">{joinSkillNames(theyTeachYou)}</span>{" "}
            öğrenmek istiyorsun, {user.name} biliyor. O da{" "}
            <span className="font-medium text-foreground">{joinSkillNames(youTeachThem)}</span>{" "}
            öğrenmek istiyor, sen biliyorsun.
          </p>
        </div>
        <ReasonGroup title="Sana öğretebilir" skills={theyTeachYou} variant="teach" />
        <ReasonGroup title="Sen ona öğretebilirsin" skills={youTeachThem} variant="learn" />
      </CardContent>

      <CardFooter className="gap-2">
        <MatchRequestButton receiverId={user.id} receiverName={user.name} />
        <Button asChild variant="outline" size="sm">
          <Link href={`/users/${user.id}`}>Profil</Link>
        </Button>
      </CardFooter>
    </Card>
    </InteractiveCard>
  );
}
