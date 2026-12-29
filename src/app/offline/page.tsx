import type { Metadata } from "next";
import Link from "next/link";

import { SwapLogo } from "@/components/brand/swap-logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Çevrimdışı",
};

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <SwapLogo className="h-14 w-14" />
      <p className="text-sm font-medium text-primary">Çevrimdışı</p>
      <h1 className="chrome-title font-display text-2xl font-semibold tracking-tight">
        Bağlantı yok
      </h1>
      <p className="text-muted-foreground">
        SkillSwap şu anda ağa ulaşamıyor. İnternet gelince kaldığın yerden devam
        edebilirsin.
      </p>
      <Button asChild>
        <Link href="/">Yeniden dene</Link>
      </Button>
    </div>
  );
}
