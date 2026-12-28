import { redirect } from "next/navigation";

import { requireAdminPage } from "@/lib/admin";

export default async function DashboardAdminPage() {
  await requireAdminPage("/dashboard/admin");
  redirect("/admin");
}
