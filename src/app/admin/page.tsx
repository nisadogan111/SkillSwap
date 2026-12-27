import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";
import { BrandMark } from "@/components/brand/brand-mark";
import { AdminConsole } from "@/components/admin/admin-console";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AnimatedNumber } from "@/components/y2k/animated-number";
import { InteractiveCard } from "@/components/y2k/interactive-card";
import { logoutUser } from "@/lib/actions/auth";
import { getAdminOverview, userIsAdmin } from "@/lib/admin";

export async function generateMetadata(): Promise<Metadata> {
  const session = await auth();
  if (session?.user?.id && !(await userIsAdmin(session.user.id))) {
    // Sayfa gövdesindeki notFound() akış başladıktan sonra 200 bırakabiliyor;
    // metadata aşamasında kesmek gerçek 404 durum kodunu korur.
    notFound();
  }
  if (!session?.user?.id) {
    return { title: "Sayfa bulunamadı" };
  }
  return {
    title: "Yönetici Kontrol Paneli",
    description: "SkillSwap sistem geneli yönetim paneli.",
  };
}

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/admin");
  if (!(await userIsAdmin(session.user.id))) notFound();

  const overview = await getAdminOverview();

  const stats = [
    ["Toplam Kullanıcı", overview.stats.users],
    ["Toplam Beceri", overview.stats.skills],
    ["Toplam Eşleşme", overview.stats.matches],
    ["Toplam Mesaj", overview.stats.messages],
    ["Admin sayısı", overview.stats.admins],
  ] as const;

  return (
    <div className="page-shell admin-shell gap-8">
      <header className="chrome-bar">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">
          <BrandMark />
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <ThemeToggle />
          <Button asChild variant="outline" size="sm">
            <Link href="/skills/browse">Katalog</Link>
          </Button>
          <form action={logoutUser}>
            <Button type="submit" variant="outline" size="sm">
              Çıkış yap
            </Button>
          </form>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-8">
        <div className="admin-hero chrome-edge rhinestone-edge rounded-[1.6rem] px-5 py-6 sm:px-7">
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-primary">
            Yönetim
          </p>
          <h1 className="chrome-title mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Yönetici Kontrol Paneli
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Sistem genelindeki kullanıcı, beceri, eşleşme ve mesaj kayıtlarını
            buradan izleyin. Bu ekran kişisel panel istatistiklerini göstermez.
          </p>
        </div>

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map(([label, value]) => (
            <InteractiveCard key={label}>
              <Card className="admin-stat-card">
                <CardHeader className="pb-2">
                  <CardDescription>{label}</CardDescription>
                  <CardTitle className="text-3xl tabular-nums">
                    <AnimatedNumber value={value} />
                  </CardTitle>
                </CardHeader>
              </Card>
            </InteractiveCard>
          ))}
        </section>

        <AdminConsole
          currentUserId={session.user.id}
          users={overview.users}
          skills={overview.skills}
          matches={overview.matches}
          messages={overview.messages}
        />
      </main>
    </div>
  );
}
