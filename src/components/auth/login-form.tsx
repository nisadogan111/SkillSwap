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
import { loginUser, type AuthActionState } from "@/lib/actions/auth";
import { loginSchema } from "@/lib/validations/auth";

type LoginFormProps = {
  callbackUrl?: string;
};

export function LoginForm({ callbackUrl }: LoginFormProps) {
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

    const parsed = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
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
      const result = await loginUser(undefined, formData);
      if (result) {
        setFormState(result);
        if (result.error) {
          toast({
            title: "Giriş başarısız",
            description: result.error,
            variant: "destructive",
          });
        }
      }
    });
  };

  const emailError = formState.fieldErrors?.email?.[0];
  const passwordError = formState.fieldErrors?.password?.[0];

  return (
    <Card className="relative w-full max-w-md overflow-hidden">
      <CardHeader className="space-y-1">
        <CardTitle className="font-display text-2xl">Giriş yap</CardTitle>
        <CardDescription>
          SkillSwap hesabınıza giriş yaparak beceri takasına devam edin.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {callbackUrl ? (
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
          ) : null}

          {formState.error ? (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
            >
              {formState.error}
            </div>
          ) : null}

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
              autoComplete="current-password"
              placeholder="••••••••"
              disabled={isPending}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? "password-error" : undefined}
              onChange={() => clearFieldError("password")}
              required
            />
            {passwordError ? (
              <p id="password-error" className="text-xs text-destructive">
                {passwordError}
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
                Giriş yapılıyor...
              </>
            ) : (
              "Giriş yap"
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t pt-4">
        <p className="text-sm text-muted-foreground">
          Hesabın yok mu?{" "}
          <Link
            href="/register"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Kayıt ol
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
