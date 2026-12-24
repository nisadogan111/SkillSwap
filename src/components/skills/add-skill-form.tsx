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
import { useToast } from "@/components/ui/toast";
import {
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  SKILL_LEVEL_LABELS,
  SKILL_NAME_MAX_LENGTH,
  SKILL_TYPES,
  SKILL_TYPE_LABELS,
  USER_SKILL_NOTES_MAX_LENGTH,
  type SkillCategory,
  type SkillLevelValue,
  type SkillTypeValue,
} from "@/lib/skill-options";
import { cn } from "@/lib/utils";
import { celebrateSuccess } from "@/lib/celebrate";
import {
  createSkillSchema,
  createUserSkillSchema,
} from "@/lib/validations/skill";

type CatalogSkill = { id: string; name: string; category: string };
type FieldErrors = Partial<Record<string, string[]>>;
type ApiError = { error?: string; fieldErrors?: FieldErrors };

const NEW_SKILL_VALUE = "__new__";

const TYPE_HINTS: Record<SkillTypeValue, string> = {
  TEACH: "Bu beceriyi başkalarına öğretebilirim.",
  LEARN: "Bu beceriyi birinden öğrenmek istiyorum.",
};

export function AddSkillForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = React.useTransition();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});

  const [type, setType] = React.useState<SkillTypeValue>("TEACH");
  const [category, setCategory] = React.useState<SkillCategory | "">("");
  const [skillId, setSkillId] = React.useState("");
  const [newSkillName, setNewSkillName] = React.useState("");
  const [level, setLevel] = React.useState<SkillLevelValue>("INTERMEDIATE");
  const [notes, setNotes] = React.useState("");

  const [catalog, setCatalog] = React.useState<CatalogSkill[]>([]);
  const [isCatalogLoading, setIsCatalogLoading] = React.useState(false);

  const isBusy = isSubmitting || isPending;
  const isNewSkill = skillId === NEW_SKILL_VALUE;

  const showError = React.useCallback(
    (title: string, description?: string) =>
      toast({ title, description, variant: "destructive" }),
    [toast]
  );

  React.useEffect(() => {
    if (!category) return;
    const controller = new AbortController();
    setIsCatalogLoading(true);
    setCatalog([]);

    fetch(`/api/skills?category=${encodeURIComponent(category)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as ApiError & {
          skills?: CatalogSkill[];
        };
        if (!response.ok) {
          showError("Beceriler yüklenemedi", data.error);
          return;
        }
        setCatalog(data.skills ?? []);
        // Kategoride hiç beceri yoksa doğrudan yeni beceri alanını aç.
        if (!data.skills?.length) setSkillId(NEW_SKILL_VALUE);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        showError("Bağlantı hatası", "Beceri listesi alınamadı.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsCatalogLoading(false);
      });

    return () => controller.abort();
  }, [category, showError]);

  const clearError = (field: string) =>
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const handleCategoryChange = (next: SkillCategory) => {
    if (next === category) return;
    setCategory(next);
    setSkillId("");
    setNewSkillName("");
    clearError("category");
    clearError("skillId");
  };

  const postJson = async <T,>(url: string, body: unknown) => {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => ({}))) as ApiError & T;
    return { ok: response.ok, data };
  };

  const resolveSkill = async (): Promise<CatalogSkill | null> => {
    if (!isNewSkill) {
      return catalog.find((skill) => skill.id === skillId) ?? null;
    }

    const { ok, data } = await postJson<{ skill?: CatalogSkill }>(
      "/api/skills",
      { name: newSkillName, category }
    );
    if (!ok || !data.skill) {
      if (data.fieldErrors) setFieldErrors(data.fieldErrors);
      showError("Beceri oluşturulamadı", data.error);
      return null;
    }
    return data.skill;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const errors: FieldErrors = {};
    if (!category) errors.category = ["Lütfen bir kategori seçin."];
    if (!skillId) errors.skillId = ["Lütfen bir beceri seçin."];
    if (isNewSkill && category) {
      const parsed = createSkillSchema.safeParse({ name: newSkillName, category });
      if (!parsed.success) Object.assign(errors, parsed.error.flatten().fieldErrors);
    }
    const notesCheck = createUserSkillSchema.shape.notes.safeParse(notes);
    if (!notesCheck.success) errors.notes = [notesCheck.error.issues[0].message];

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      showError("Formu kontrol edin", "Lütfen hatalı alanları düzeltin.");
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const skill = await resolveSkill();
      if (!skill) return;

      const { ok, data } = await postJson("/api/user-skills", {
        skillId: skill.id,
        type,
        level,
        notes,
      });
      if (!ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        showError("Beceri eklenemedi", data.error);
        return;
      }

      celebrateSuccess();
      toast({
        title: `"${skill.name}" eklendi`,
        description: `Etiket: ${SKILL_TYPE_LABELS[type]} · Seviye: ${SKILL_LEVEL_LABELS[level]}`,
        variant: "success",
      });
      if (isNewSkill) {
        setCatalog((prev) =>
          prev.some((item) => item.id === skill.id)
            ? prev
            : [...prev, skill].sort((a, b) => a.name.localeCompare(b.name, "tr"))
        );
      }
      setSkillId("");
      setNewSkillName("");
      setNotes("");
      startTransition(() => router.refresh());
    } catch {
      showError(
        "Bağlantı hatası",
        "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const categoryError = fieldErrors.category?.[0];
  const skillError = fieldErrors.skillId?.[0];
  const nameError = fieldErrors.name?.[0];
  const notesError = fieldErrors.notes?.[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Beceri ekle</CardTitle>
        <CardDescription>
          Bildiğin becerileri ekle ki öğrenmek isteyenler seni bulsun; öğrenmek
          istediklerini ekle ki öğretebilenlerle eşleş.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <fieldset className="space-y-2" disabled={isBusy}>
            <legend className="text-sm font-medium">Etiket</legend>
            <div
              role="radiogroup"
              aria-label="Etiket"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {SKILL_TYPES.map((value) => {
                const selected = type === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setType(value)}
                    className={cn(
                      "rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50",
                      selected && value === "TEACH" &&
                        "border-primary bg-primary/10 ring-1 ring-primary",
                      selected && value === "LEARN" &&
                        "border-accent bg-accent/15 ring-1 ring-accent",
                      !selected && "hover:bg-muted"
                    )}
                  >
                    <span className="block text-sm font-semibold">
                      {value === "TEACH" ? "✓ " : "★ "}
                      {SKILL_TYPE_LABELS[value]}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {TYPE_HINTS[value]}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-2" disabled={isBusy}>
            <legend className="text-sm font-medium">Kategori</legend>
            <div
              role="radiogroup"
              aria-label="Kategori"
              aria-invalid={Boolean(categoryError)}
              aria-describedby={categoryError ? "category-error" : undefined}
              className="flex flex-wrap gap-2"
            >
              {SKILL_CATEGORIES.map((value) => {
                const selected = category === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleCategoryChange(value)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background hover:bg-muted"
                    )}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
            {categoryError ? (
              <p id="category-error" className="text-xs text-destructive">
                {categoryError}
              </p>
            ) : null}
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="skillId">Beceri</Label>
              <NativeSelect
                id="skillId"
                value={skillId}
                onChange={(event) => {
                  setSkillId(event.target.value);
                  clearError("skillId");
                }}
                disabled={isBusy || !category || isCatalogLoading}
                aria-invalid={Boolean(skillError)}
                aria-describedby={skillError ? "skillId-error" : undefined}
              >
                <option value="" disabled>
                  {!category
                    ? "Önce kategori seçin"
                    : isCatalogLoading
                      ? "Yükleniyor…"
                      : "Beceri seçin"}
                </option>
                {catalog.map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.name}
                  </option>
                ))}
                {category && !isCatalogLoading ? (
                  <option value={NEW_SKILL_VALUE}>+ Listede yok, yeni ekle</option>
                ) : null}
              </NativeSelect>
              {skillError ? (
                <p id="skillId-error" className="text-xs text-destructive">
                  {skillError}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="level">Seviye</Label>
              <NativeSelect
                id="level"
                value={level}
                onChange={(event) => setLevel(event.target.value as SkillLevelValue)}
                disabled={isBusy}
              >
                {SKILL_LEVELS.map((value) => (
                  <option key={value} value={value}>
                    {SKILL_LEVEL_LABELS[value]}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          {isNewSkill ? (
            <div className="space-y-2">
              <Label htmlFor="newSkillName">Yeni beceri adı</Label>
              <Input
                id="newSkillName"
                placeholder="Örn. Satranç"
                maxLength={SKILL_NAME_MAX_LENGTH}
                value={newSkillName}
                onChange={(event) => {
                  setNewSkillName(event.target.value);
                  clearError("name");
                }}
                disabled={isBusy}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "newSkillName-error" : "newSkillName-hint"}
              />
              {nameError ? (
                <p id="newSkillName-error" className="text-xs text-destructive">
                  {nameError}
                </p>
              ) : (
                <p id="newSkillName-hint" className="text-xs text-muted-foreground">
                  &quot;{category}&quot; kategorisine eklenecek. Aynı isimde bir
                  beceri varsa mevcut olan kullanılır.
                </p>
              )}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="notes">Not (isteğe bağlı)</Label>
            <Input
              id="notes"
              placeholder={
                type === "TEACH"
                  ? "Örn. Haftada 2 saat online ders verebilirim."
                  : "Örn. Konuşma pratiğine odaklanmak istiyorum."
              }
              maxLength={USER_SKILL_NOTES_MAX_LENGTH}
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                clearError("notes");
              }}
              disabled={isBusy}
              aria-invalid={Boolean(notesError)}
              aria-describedby={notesError ? "notes-error" : undefined}
            />
            {notesError ? (
              <p id="notes-error" className="text-xs text-destructive">
                {notesError}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end">
            <Button type="submit" className="w-full sm:w-auto" disabled={isBusy}>
              {isBusy ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  />
                  Ekleniyor...
                </>
              ) : (
                "Beceriyi ekle"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
