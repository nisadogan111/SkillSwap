import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { ProfileEditForm } from "@/components/profile/profile-edit-form";
import { ProfileHeader } from "@/components/profile/profile-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPublicProfile } from "@/lib/profile";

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
      </main>
    </div>
  );
}
