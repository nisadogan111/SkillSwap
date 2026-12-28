import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AppHeader } from "@/components/layout/app-header";
import { AddSkillForm } from "@/components/skills/add-skill-form";
import { UserSkillList } from "@/components/skills/user-skill-list";
import { getPanelHref } from "@/lib/admin";
import { userNavLinks } from "@/lib/nav-links";
import { getUserSkills } from "@/lib/skills";

export const metadata: Metadata = {
  title: "Beceri ekle",
  description: "Bildiğin ve öğrenmek istediğin becerileri SkillSwap profiline ekle.",
};

export default async function NewSkillPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/skills/new");

  const [userSkills, panelHref] = await Promise.all([
    getUserSkills(session.user.id),
    getPanelHref(session.user.id),
  ]);

  return (
    <div className="page-shell max-w-3xl gap-8">
      <AppHeader links={userNavLinks({ panelHref, isAdmin: panelHref === "/admin" })} />

      <main className="flex flex-col gap-6">
        <AddSkillForm />
        <UserSkillList
          items={userSkills.map(({ id, type, level, notes, skill }) => ({
            id,
            type,
            level,
            notes,
            skill: { name: skill.name, category: skill.category },
          }))}
        />
      </main>
    </div>
  );
}
