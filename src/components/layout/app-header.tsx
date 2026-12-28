"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandMark } from "@/components/brand/brand-mark";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { logoutUser } from "@/lib/actions/auth";
import type { AppNavLink } from "@/lib/nav-links";
import { cn } from "@/lib/utils";

export type { AppNavLink };

type AppHeaderProps = {
  links: AppNavLink[];
  unreadNotifications?: number;
  showNotifications?: boolean;
};

function NavBadge({
  count,
  label,
}: {
  count: number;
  label?: string;
}) {
  if (count <= 0) return null;
  return (
    <span
      className="ml-1.5 rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground"
      aria-label={label ?? `${count} bildirim`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function isActivePath(pathname: string, href: string) {
  if (href === "/dashboard" || href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppHeader({
  links,
  unreadNotifications = 0,
  showNotifications = false,
}: AppHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const menuId = React.useId();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <header className="chrome-bar !flex-row items-center justify-between gap-3">
      <Link
        href="/"
        className="font-display text-lg font-semibold tracking-tight"
      >
        <BrandMark />
      </Link>

      <div className="flex items-center gap-1.5 lg:hidden">
        <ThemeToggle />
        {showNotifications ? (
          <NotificationBell initialUnreadCount={unreadNotifications} />
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 w-9 px-0"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{open ? "Menüyü kapat" : "Menüyü aç"}</span>
          <span aria-hidden="true" className="flex flex-col gap-1">
            <span className="block h-0.5 w-4 rounded-full bg-current" />
            <span className="block h-0.5 w-4 rounded-full bg-current" />
            <span className="block h-0.5 w-4 rounded-full bg-current" />
          </span>
        </Button>
      </div>

      <nav
        className="hidden min-w-0 flex-wrap items-center justify-end gap-2 lg:flex"
        aria-label="Uygulama menüsü"
      >
        <ThemeToggle />
        {showNotifications ? (
          <NotificationBell initialUnreadCount={unreadNotifications} />
        ) : null}
        {links.map((link) => (
          <Button
            key={link.href}
            asChild
            variant={isActivePath(pathname, link.href) ? "secondary" : "ghost"}
            size="sm"
          >
            <Link href={link.href}>
              {link.label}
              <NavBadge count={link.badge ?? 0} label={link.badgeLabel} />
            </Link>
          </Button>
        ))}
        <form action={logoutUser}>
          <Button type="submit" variant="outline" size="sm">
            Çıkış yap
          </Button>
        </form>
      </nav>

      {mounted && open
        ? createPortal(
            <div className="fixed inset-0 z-[80] lg:hidden">
              <button
                type="button"
                className="absolute inset-0 bg-[#120c12]/70 backdrop-blur-sm"
                aria-label="Menüyü kapat"
                onClick={() => setOpen(false)}
              />
              <div
                id={menuId}
                role="dialog"
                aria-modal="true"
                aria-label="Mobil menü"
                className="glass-panel chrome-edge absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col gap-3 overflow-y-auto rounded-l-[1.6rem] p-4 shadow-glow"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-semibold">Menü</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setOpen(false)}
                  >
                    Kapat
                  </Button>
                </div>
                <nav className="flex flex-col gap-1" aria-label="Mobil uygulama menüsü">
                  {links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        "flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-secondary/80",
                        isActivePath(pathname, link.href) && "bg-secondary/90"
                      )}
                      onClick={() => setOpen(false)}
                    >
                      <span>{link.label}</span>
                      <NavBadge count={link.badge ?? 0} label={link.badgeLabel} />
                    </Link>
                  ))}
                </nav>
                <form action={logoutUser} className="mt-auto pt-2">
                  <Button type="submit" variant="outline" className="w-full">
                    Çıkış yap
                  </Button>
                </form>
              </div>
            </div>,
            document.body
          )
        : null}
    </header>
  );
}
