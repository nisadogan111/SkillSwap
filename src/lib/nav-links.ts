import { isPointsEnabled } from "@/lib/feature-flags";

export type AppNavLink = {
  href: string;
  label: string;
  badge?: number;
  badgeLabel?: string;
};

export function userNavLinks(options?: {
  panelHref?: string;
  incomingPending?: number;
  unreadMessages?: number;
  isAdmin?: boolean;
}): AppNavLink[] {
  const panelHref = options?.panelHref ?? "/dashboard";
  const links: AppNavLink[] = [
    { href: panelHref, label: panelHref === "/admin" ? "Yönetim" : "Panel" },
    { href: "/skills", label: "Beceriler" },
    { href: "/skills/browse", label: "Beceri ara" },
    {
      href: "/matches",
      label: "Eşleşmeler",
      badge: options?.incomingPending,
      badgeLabel:
        options?.incomingPending && options.incomingPending > 0
          ? `${options.incomingPending} bekleyen istek`
          : undefined,
    },
    {
      href: "/messages",
      label: "Mesajlar",
      badge: options?.unreadMessages,
      badgeLabel:
        options?.unreadMessages && options.unreadMessages > 0
          ? `${options.unreadMessages} okunmamış mesaj`
          : undefined,
    },
    { href: "/sessions", label: "Oturumlar" },
  ];

  if (isPointsEnabled()) {
    links.push({ href: "/points", label: "Puanlar" });
  }

  links.push({ href: "/profile", label: "Profil" });

  if (options?.isAdmin && panelHref !== "/admin") {
    links.unshift({ href: "/admin", label: "Yönetim" });
  }

  return links;
}

export function adminNavLinks(): AppNavLink[] {
  return [
    { href: "/admin", label: "Yönetim" },
    { href: "/skills/browse", label: "Katalog" },
  ];
}
