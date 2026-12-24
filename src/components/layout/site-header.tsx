import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

type SiteHeaderProps = {
  isAuthenticated?: boolean;
};

export function SiteHeader({ isAuthenticated = false }: SiteHeaderProps) {
  return (
    <header className="glass-panel chrome-edge flex items-center justify-between gap-3 rounded-full px-4 py-2">
      <Link
        href="/"
        className="font-display text-lg font-semibold tracking-tight transition-opacity hover:opacity-80"
      >
        SkillSwap
      </Link>
      <nav className="flex min-w-0 flex-wrap items-center justify-end gap-2">
        <ThemeToggle />
        {isAuthenticated ? (
          <Button asChild>
            <Link href="/dashboard">Panele git</Link>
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
