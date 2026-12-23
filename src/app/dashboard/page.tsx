import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { logoutUser } from "@/lib/actions/auth";

export const metadata: Metadata = {
  title: "Panel",
  description: "SkillSwap kullanıcı paneli.",
};

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-6 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          SkillSwap
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills">Becerilerim</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills/new">Beceri ekle</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/profile">Profilim</Link>
          </Button>
          <form action={logoutUser}>
            <Button type="submit" variant="outline" size="sm">
              Çıkış yap
            </Button>
          </form>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6 py-10">
        <div className="space-y-1">
          <p className="text-sm font-medium uppercase tracking-wide text-primary">
            Hoş geldin
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {session.user.name ?? session.user.email}
          </h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Oturum açık</CardTitle>
            <CardDescription>
              Başarıyla giriş yaptın. Profil, beceri ekleme ve eşleşme
              özellikleri sonraki fazlarda buraya eklenecek.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              <span className="font-medium text-foreground">E-posta:</span>{" "}
              {session.user.email}
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
