"use client";

import { useEffect } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Error({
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
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-sm font-medium text-primary">500</p>
      <h1 className="chrome-title font-display text-2xl font-semibold tracking-tight">
        Bir şeyler ters gitti
      </h1>
      <p className="text-muted-foreground">
        Sayfa yüklenirken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.
      </p>
      {error.digest ? (
        <p className="font-mono text-xs text-muted-foreground">
          Hata kodu: {error.digest}
        </p>
      ) : null}
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <Button onClick={reset}>Tekrar dene</Button>
        <Button variant="outline" asChild>
          <Link href="/">Ana sayfaya dön</Link>
        </Button>
      </div>
    </div>
  );
}
