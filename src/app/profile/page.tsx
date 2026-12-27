import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { BrandMark } from "@/components/brand/brand-mark";
import { ProfileEditForm } from "@/components/profile/profile-edit-form";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileSkillList } from "@/components/profile/profile-skill-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPublicProfile } from "@/lib/profile";
import { getUserSkills } from "@/lib/skills";

export const metadata: Metadata = {
  title: "Profilim",
  description: "SkillSwap profilini görüntüle ve düzenle.",
};

export default async function MyProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/profile");

  const profile = await getPublicProfile(session.user.id);
  // JWT geçerli ama kullanıcı silinmişse oturum anlamsızdır.
  if (!profile) redirect("/login");
  const skills = await getUserSkills(profile.id);

  return (
    <div className="page-shell max-w-3xl gap-8">
      <header className="chrome-bar">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">
          <BrandMark />
        </Link>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills">Becerilerim</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">Panel</Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-col gap-6">
        <Card>
          <CardContent className="p-6">
            <ProfileHeader
              profile={profile}
              actions={
                <Button asChild variant="ghost" size="sm" className="shrink-0">
                  <Link href={`/users/${profile.id}`}>Herkese açık görünüm</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>

        <ProfileEditForm
          userId={profile.id}
          initialValues={{
            name: profile.name,
            bio: profile.bio,
            location: profile.location,
            avatarUrl: profile.avatarUrl,
          }}
        />

        <ProfileSkillList
          isOwner
          skills={skills.map(({ id, type, level, notes, skill }) => ({
            id,
            type,
            level,
            notes,
            skill: {
              name: skill.name,
              category: skill.category,
              description: skill.description,
            },
          }))}
        />
      </main>
    </div>
  );
}
