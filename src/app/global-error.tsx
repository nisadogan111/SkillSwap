"use client";

import { useEffect } from "react";

import "./globals.css";

// Kök layout'un kendisi hata verdiğinde error.tsx devreye giremez; bu sayfa html/body'yi kendisi çizer.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="tr">
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
          <p className="text-sm font-medium text-primary">500</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Beklenmeyen bir hata oluştu
          </h1>
          <p className="text-muted-foreground">
            Sorunu kaydettik. Sayfayı yenilemeyi veya ana sayfaya dönmeyi deneyebilirsin.
          </p>
          {error.digest ? (
            <p className="font-mono text-xs text-muted-foreground">
              Hata kodu: {error.digest}
            </p>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Tekrar dene
            </button>
            {/* Kök layout çökmüş olabileceği için istemci yönlendirmesi yerine tam sayfa yüklemesi. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              Ana sayfaya dön
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
