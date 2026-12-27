import Link from "next/link";

import { SkillTypeBadge } from "@/components/skills/skill-type-badge";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SKILL_LEVEL_LABELS, type SkillLevelValue, type SkillTypeValue } from "@/lib/skill-options";

type ProfileSkill = {
  id: string;
  type: SkillTypeValue;
  level: SkillLevelValue;
  notes: string | null;
  skill: { name: string; category: string; description: string | null };
};

export function ProfileSkillList({
  skills,
  isOwner,
}: {
  skills: ProfileSkill[];
  isOwner: boolean;
}) {
  if (skills.length === 0) {
    return (
      <EmptyState
        title="Henüz beceri eklenmemiş"
        description={
          isOwner
            ? "Profilini tamamlamak için bildiğin ve öğrenmek istediğin becerileri ekle."
            : "Bu kullanıcı henüz profiline beceri eklememiş."
        }
        actionHref={isOwner ? "/skills/new" : undefined}
        actionLabel={isOwner ? "Beceri ekle" : undefined}
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Beceriler</CardTitle>
        <CardDescription>
          {isOwner
            ? "Profilinde görünen beceri kayıtların."
            : "Bu kullanıcının paylaştığı beceriler."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {skills.map((item) => (
            <li key={item.id}>
              <Link
                href={`/skills/${item.id}`}
                className="block h-full rounded-2xl border bg-card/70 p-4 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium leading-snug">{item.skill.name}</p>
                  <Badge variant="outline" className="badge-sparkle shrink-0">
                    {item.skill.category}
                  </Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <SkillTypeBadge type={item.type} />
                  <Badge variant="secondary">{SKILL_LEVEL_LABELS[item.level]}</Badge>
                </div>
                {(item.notes || item.skill.description) ? (
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                    {item.notes ?? item.skill.description}
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
