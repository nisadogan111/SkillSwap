"use client";

import * as React from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { registerUser, type AuthActionState } from "@/lib/actions/auth";
import { registerSchema } from "@/lib/validations/auth";

export function RegisterForm() {
  const { toast } = useToast();
  const [isPending, startTransition] = React.useTransition();
  const [showPassword, setShowPassword] = React.useState(false);
  const [formState, setFormState] = React.useState<AuthActionState>({});

  const clearFieldError = (field: string) => {
    setFormState((prev) => {
      if (!prev.fieldErrors?.[field] && !prev.error) return prev;
      const nextFieldErrors = { ...prev.fieldErrors };
      delete nextFieldErrors[field];
      return { error: undefined, fieldErrors: nextFieldErrors };
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    const parsed = registerSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setFormState({ fieldErrors });
      toast({
        title: "Formu kontrol edin",
        description: "Lütfen eksik veya hatalı alanları düzeltin.",
        variant: "destructive",
      });
      return;
    }

    setFormState({});
    startTransition(async () => {
      const result = await registerUser(undefined, formData);
      if (result) {
        setFormState(result);
        const firstFieldError = result.fieldErrors
          ? Object.values(result.fieldErrors).flat()[0]
          : undefined;
        const message = result.error ?? firstFieldError;
        if (message) {
          toast({
            title: "Kayıt tamamlanamadı",
            description: message,
            variant: "destructive",
          });
        }
      }
    });
  };

  const nameError = formState.fieldErrors?.name?.[0];
  const emailError = formState.fieldErrors?.email?.[0];
  const passwordError = formState.fieldErrors?.password?.[0];
  const confirmPasswordError = formState.fieldErrors?.confirmPassword?.[0];

  return (
    <Card className="relative w-full max-w-md overflow-hidden">
      <CardHeader className="space-y-1">
        <CardTitle className="font-display text-2xl">Hesap oluştur</CardTitle>
        <CardDescription>
          Ücretsiz kayıt olun, bildiğiniz becerileri paylaşmaya başlayın.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formState.error ? (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
            >
              {formState.error}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="name">Ad soyad</Label>
            <Input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Örn. Ayşe Yılmaz"
              disabled={isPending}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "name-error" : undefined}
              onChange={() => clearFieldError("name")}
              required
            />
            {nameError ? (
              <p id="name-error" className="text-xs text-destructive">
                {nameError}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-posta</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ornek@eposta.com"
              disabled={isPending}
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "email-error" : undefined}
              onChange={() => clearFieldError("email")}
              required
            />
            {emailError ? (
              <p id="email-error" className="text-xs text-destructive">
                {emailError}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Şifre</Label>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                disabled={isPending}
              >
                {showPassword ? "Gizle" : "Göster"}
              </button>
            </div>
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="En az 8 karakter, harf ve rakam"
              disabled={isPending}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={
                passwordError ? "password-error" : "password-hint"
              }
              onChange={() => clearFieldError("password")}
              required
            />
            {passwordError ? (
              <p id="password-error" className="text-xs text-destructive">
                {passwordError}
              </p>
            ) : (
              <p id="password-hint" className="text-xs text-muted-foreground">
                En az 8 karakter, en az bir harf ve bir rakam içermelidir.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Şifre tekrarı</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Şifrenizi tekrar girin"
              disabled={isPending}
              aria-invalid={Boolean(confirmPasswordError)}
              aria-describedby={
                confirmPasswordError ? "confirm-password-error" : undefined
              }
              onChange={() => clearFieldError("confirmPassword")}
              required
            />
            {confirmPasswordError ? (
              <p id="confirm-password-error" className="text-xs text-destructive">
                {confirmPasswordError}
              </p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
                Hesap oluşturuluyor...
              </>
            ) : (
              "Kayıt ol"
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t pt-4">
        <p className="text-sm text-muted-foreground">
          Zaten hesabın var mı?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Giriş yap
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
