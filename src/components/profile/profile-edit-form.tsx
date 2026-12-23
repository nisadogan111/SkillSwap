"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { UserAvatar } from "@/components/profile/user-avatar";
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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import {
  BIO_MAX_LENGTH,
  LOCATION_MAX_LENGTH,
  isAllowedAvatarUrl,
  updateProfileSchema,
} from "@/lib/validations/profile";

type ProfileEditFormProps = {
  userId: string;
  initialValues: {
    name: string;
    bio: string | null;
    location: string | null;
    avatarUrl: string | null;
  };
};

type FieldErrors = Partial<Record<string, string[]>>;

export function ProfileEditForm({ userId, initialValues }: ProfileEditFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = React.useTransition();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [values, setValues] = React.useState({
    name: initialValues.name,
    bio: initialValues.bio ?? "",
    location: initialValues.location ?? "",
    avatarUrl: initialValues.avatarUrl ?? "",
  });

  const isBusy = isSubmitting || isPending;
  const isDirty =
    values.name !== initialValues.name ||
    values.bio !== (initialValues.bio ?? "") ||
    values.location !== (initialValues.location ?? "") ||
    values.avatarUrl !== (initialValues.avatarUrl ?? "");

  const handleChange =
    (field: keyof typeof values) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setValues((prev) => ({ ...prev, [field]: value }));
      setFieldErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
    };

  const showError = (title: string, description?: string) =>
    toast({ title, description, variant: "destructive" });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = updateProfileSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      showError("Formu kontrol edin", "Lütfen hatalı alanları düzeltin.");
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: FieldErrors;
      };

      if (!response.ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        showError("Profil güncellenemedi", data.error);
        return;
      }

      toast({ title: "Profil güncellendi", variant: "success" });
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

  const previewUrl =
    values.avatarUrl && isAllowedAvatarUrl(values.avatarUrl.trim())
      ? values.avatarUrl.trim()
      : null;

  const nameError = fieldErrors.name?.[0];
  const bioError = fieldErrors.bio?.[0];
  const locationError = fieldErrors.location?.[0];
  const avatarError = fieldErrors.avatarUrl?.[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profili düzenle</CardTitle>
        <CardDescription>
          Diğer kullanıcılar profilinde bu bilgileri görecek.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <UserAvatar
              name={values.name || initialValues.name}
              avatarUrl={previewUrl}
              size={72}
              className="self-center sm:self-start"
            />
            <div className="w-full space-y-2">
              <Label htmlFor="avatarUrl">Avatar adresi (URL)</Label>
              <Input
                id="avatarUrl"
                name="avatarUrl"
                type="url"
                inputMode="url"
                placeholder="https://avatars.githubusercontent.com/u/..."
                value={values.avatarUrl}
                onChange={handleChange("avatarUrl")}
                disabled={isBusy}
                aria-invalid={Boolean(avatarError)}
                aria-describedby={avatarError ? "avatarUrl-error" : "avatarUrl-hint"}
              />
              {avatarError ? (
                <p id="avatarUrl-error" className="text-xs text-destructive">
                  {avatarError}
                </p>
              ) : (
                <p id="avatarUrl-hint" className="text-xs text-muted-foreground">
                  GitHub, Gravatar, Imgur, Unsplash, Cloudinary veya Google
                  adresleri desteklenir. Boş bırakırsan baş harflerin gösterilir.
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Ad soyad</Label>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                value={values.name}
                onChange={handleChange("name")}
                disabled={isBusy}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "name-error" : undefined}
                required
              />
              {nameError ? (
                <p id="name-error" className="text-xs text-destructive">
                  {nameError}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Konum</Label>
              <Input
                id="location"
                name="location"
                autoComplete="address-level2"
                placeholder="Örn. İstanbul"
                maxLength={LOCATION_MAX_LENGTH}
                value={values.location}
                onChange={handleChange("location")}
                disabled={isBusy}
                aria-invalid={Boolean(locationError)}
                aria-describedby={locationError ? "location-error" : undefined}
              />
              {locationError ? (
                <p id="location-error" className="text-xs text-destructive">
                  {locationError}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="bio">Biyografi</Label>
              <span
                className={
                  values.bio.length > BIO_MAX_LENGTH
                    ? "text-xs text-destructive"
                    : "text-xs text-muted-foreground"
                }
                aria-live="polite"
              >
                {values.bio.length}/{BIO_MAX_LENGTH}
              </span>
            </div>
            <Textarea
              id="bio"
              name="bio"
              rows={5}
              placeholder="Kendinden, öğretebileceklerinden ve öğrenmek istediklerinden bahset."
              value={values.bio}
              onChange={handleChange("bio")}
              disabled={isBusy}
              aria-invalid={Boolean(bioError)}
              aria-describedby={bioError ? "bio-error" : undefined}
            />
            {bioError ? (
              <p id="bio-error" className="text-xs text-destructive">
                {bioError}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={isBusy || !isDirty}
            >
              {isBusy ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                  />
                  Kaydediliyor...
                </>
              ) : (
                "Değişiklikleri kaydet"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
