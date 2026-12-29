import { describe, expect, it } from "vitest";

import { adminNavLinks, userNavLinks } from "@/lib/nav-links";

describe("userNavLinks", () => {
  it("normal kullanıcıya Yönetim bağlantısı göstermez", () => {
    const labels = userNavLinks({ panelHref: "/dashboard" }).map((link) => link.label);
    expect(labels).toContain("Panel");
    expect(labels).toContain("Oturumlar");
    expect(labels).not.toContain("Yönetim");
  });

  it("admin için panel bağlantısını Yönetim yapar", () => {
    const links = userNavLinks({ panelHref: "/admin", isAdmin: true });
    expect(links[0]).toMatchObject({ href: "/admin", label: "Yönetim" });
  });
});

describe("adminNavLinks", () => {
  it("yönetim menüsünde Yönetim bağlantısı vardır", () => {
    expect(adminNavLinks()[0]).toMatchObject({ href: "/admin", label: "Yönetim" });
  });
});
