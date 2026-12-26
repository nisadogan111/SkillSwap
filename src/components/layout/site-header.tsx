import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { StarLogo } from "@/components/y2k/celestial-motifs";

type SiteHeaderProps = {
  isAuthenticated?: boolean;
  panelHref?: string;
};

export function SiteHeader({
  isAuthenticated = false,
  panelHref = "/dashboard",
}: SiteHeaderProps) {
  return (
    <header className="glass-panel chrome-edge rhinestone-edge flex items-center justify-between gap-3 rounded-full px-4 py-2">
      <Link
        href="/"
        className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight transition-opacity hover:opacity-80"
      >
        <StarLogo className="h-7 w-7 puffy-star" />
        SkillSwap
      </Link>
      <nav className="flex min-w-0 flex-wrap items-center justify-end gap-2">
        <ThemeToggle />
        {isAuthenticated ? (
          <Button asChild>
            <Link href={panelHref}>Panele git</Link>
          </Button>
        ) : (
          <>
            <Button variant="ghost" asChild>
              <Link href="/login">Giriş yap</Link>
            </Button>
            <Button asChild>
              <Link href="/register">Kayıt ol</Link>
            </Button>
          </>
        )}
      </nav>
    </header>
  );
}
