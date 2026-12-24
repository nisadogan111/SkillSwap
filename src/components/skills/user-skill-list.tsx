"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { SkillTypeBadge } from "@/components/skills/skill-type-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { useToast } from "@/components/ui/toast";
import {
  SKILL_LEVELS,
  SKILL_LEVEL_LABELS,
  SKILL_TYPE_LABELS,
  type SkillLevelValue,
  type SkillTypeValue,
} from "@/lib/skill-options";

export type UserSkillItem = {
  id: string;
  type: SkillTypeValue;
  level: SkillLevelValue;
  notes: string | null;
  skill: { name: string; category: string };
};

type ApiError = { error?: string };

export function UserSkillList({ items }: { items: UserSkillItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Eklediğin beceriler</CardTitle>
        <CardDescription>
          Seviyeyi veya etiketi güncelleyebilir, artık geçerli olmayanları
          silebilirsin.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Henüz beceri eklemedin.
          </p>
        ) : (
          <ul className="divide-y">
            {items.map((item) => (
              <UserSkillRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function UserSkillRow({ item }: { item: UserSkillItem }) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = React.useTransition();
  const [isMutating, setIsMutating] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const isBusy = isMutating || isPending;
  const otherType: SkillTypeValue = item.type === "TEACH" ? "LEARN" : "TEACH";

  const mutate = async (
    init: RequestInit,
    successTitle: string,
    errorTitle: string
  ) => {
    setIsMutating(true);
    try {
      const response = await fetch(
        `/api/user-skills/${encodeURIComponent(item.id)}`,
        init
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as ApiError;
        toast({ title: errorTitle, description: data.error, variant: "destructive" });
        return;
      }
      toast({ title: successTitle, variant: "success" });
      startTransition(() => router.refresh());
    } catch {
      toast({
        title: "Bağlantı hatası",
        description: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.",
        variant: "destructive",
      });
    } finally {
      setIsMutating(false);
      setConfirmDelete(false);
    }
  };

  const patch = (data: { level?: SkillLevelValue; type?: SkillTypeValue }, title: string) =>
    mutate(
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      },
      title,
      "Beceri güncellenemedi"
    );

  return (
    <li
      className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
      aria-busy={isBusy}
    >
      <div className="min-w-0 space-y-1.5">
        <p className="truncate font-medium">{item.skill.name}</p>
        <div className="flex flex-wrap gap-1.5">
          <SkillTypeBadge type={item.type} />
          <Badge variant="outline" className="badge-sparkle">
            {item.skill.category}
          </Badge>
          <Badge variant="secondary">{SKILL_LEVEL_LABELS[item.level]}</Badge>
        </div>
        {item.notes ? (
          <p className="text-xs text-muted-foreground">{item.notes}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <NativeSelect
          aria-label={`${item.skill.name} seviyesi`}
          className="h-9 w-auto"
          value={item.level}
          disabled={isBusy}
          onChange={(event) => {
            const level = event.target.value as SkillLevelValue;
            void patch({ level }, `Seviye "${SKILL_LEVEL_LABELS[level]}" olarak güncellendi`);
          }}
        >
          {SKILL_LEVELS.map((value) => (
            <option key={value} value={value}>
              {SKILL_LEVEL_LABELS[value]}
            </option>
          ))}
        </NativeSelect>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={() =>
            patch(
              { type: otherType },
              `Etiket "${SKILL_TYPE_LABELS[otherType]}" olarak değiştirildi`
            )
          }
        >
          {SKILL_TYPE_LABELS[otherType]} yap
        </Button>
        {confirmDelete ? (
          <>
            <Button
              type="button"
              size="sm"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isBusy}
              onClick={() =>
                mutate(
                  { method: "DELETE" },
                  `"${item.skill.name}" silindi`,
                  "Beceri silinemedi"
                )
              }
            >
              Evet, sil
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isBusy}
              onClick={() => setConfirmDelete(false)}
            >
              Vazgeç
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={isBusy}
            onClick={() => setConfirmDelete(true)}
          >
            Sil
          </Button>
        )}
      </div>
    </li>
  );
}
