import Link from "next/link";

import { BeadWave } from "@/components/y2k/bead-wave";
import { StarLogo } from "@/components/y2k/celestial-motifs";

export function SiteFooter() {
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-white/15 bg-card/40 backdrop-blur-xl">
      <BeadWave className="pointer-events-none absolute inset-x-0 top-0 h-10 opacity-70" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="flex items-center gap-2 font-display text-sm font-semibold tracking-tight">
            <StarLogo className="h-5 w-5" />
            SkillSwap
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            Bildiğin beceriyi paylaş, öğrenmek istediğini takas et.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-foreground">
            Ana sayfa
          </Link>
          <Link href="/login" className="transition-colors hover:text-foreground">
            Oturum aç
          </Link>
          <Link href="/register" className="transition-colors hover:text-foreground">
            Üye ol
          </Link>
        </nav>
      </div>
    </footer>
  );
}
