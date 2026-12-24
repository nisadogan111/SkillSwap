import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AddSkillForm } from "@/components/skills/add-skill-form";
import { UserSkillList } from "@/components/skills/user-skill-list";
import { Button } from "@/components/ui/button";
import { getUserSkills } from "@/lib/skills";

export const metadata: Metadata = {
  title: "Beceri ekle",
  description: "Bildiğin ve öğrenmek istediğin becerileri SkillSwap profiline ekle.",
};

export default async function NewSkillPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/skills/new");

  const userSkills = await getUserSkills(session.user.id);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          SkillSwap
        </Link>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills">Becerilerim</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/profile">Profilim</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">Panel</Link>
          </Button>
        </div>
      </header>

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
