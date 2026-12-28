import type { ReactNode } from "react";

import { requireAdminPage } from "@/lib/admin";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Middleware CVE-2025-29927 ile atlatılsa bile yönetim ağacı burada kilitlenir.
  await requireAdminPage("/admin");
  return children;
}
