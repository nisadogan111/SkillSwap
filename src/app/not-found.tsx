import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PuffyStar } from "@/components/y2k/celestial-motifs";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
};

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <PuffyStar className="h-14 w-14" />
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="chrome-title font-display text-2xl font-semibold tracking-tight">
        Sayfa bulunamadı
      </h1>
      <p className="text-muted-foreground">
        Aradığın sayfa taşınmış ya da hiç var olmamış olabilir.
      </p>
      <Button asChild>
        <Link href="/">Ana sayfaya dön</Link>
      </Button>
    </div>
  );
}
