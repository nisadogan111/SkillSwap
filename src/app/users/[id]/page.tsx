import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { ProfileHeader } from "@/components/profile/profile-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPublicProfile } from "@/lib/profile";

type PageProps = { params: { id: string } };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const profile = await getPublicProfile(params.id);
  if (!profile) return { title: "Kullanıcı bulunamadı" };
  return {
    title: profile.name,
    description: profile.bio?.slice(0, 160) ?? `${profile.name} SkillSwap profili.`,
  };
}

export default async function UserProfilePage({ params }: PageProps) {
  const [profile, session] = await Promise.all([
    getPublicProfile(params.id),
    auth(),
  ]);

  if (!profile) notFound();

  const isOwner = session?.user?.id === profile.id;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          SkillSwap
        </Link>
        {session?.user ? (
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">Panel</Link>
          </Button>
        ) : (
          <Button asChild size="sm">
            <Link href="/login">Giriş yap</Link>
          </Button>
        )}
      </header>

      <main>
        <Card>
          <CardContent className="p-6">
            <ProfileHeader
              profile={profile}
              actions={
                isOwner ? (
                  <Button asChild variant="outline" size="sm" className="shrink-0">
                    <Link href="/profile">Profili düzenle</Link>
                  </Button>
                ) : null
              }
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
