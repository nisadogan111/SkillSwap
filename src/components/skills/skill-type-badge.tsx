import { Badge } from "@/components/ui/badge";
import { SKILL_TYPE_LABELS, type SkillTypeValue } from "@/lib/skill-options";

export function SkillTypeBadge({
  type,
  className,
}: {
  type: SkillTypeValue;
  className?: string;
}) {
  return (
    <Badge variant={type === "TEACH" ? "teach" : "learn"} className={className}>
      <span aria-hidden="true">{type === "TEACH" ? "✓" : "★"}</span>
      {SKILL_TYPE_LABELS[type]}
    </Badge>
  );
}
