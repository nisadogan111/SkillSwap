import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AnimatedNumber } from "@/components/y2k/animated-number";
import { InteractiveCard } from "@/components/y2k/interactive-card";
import { getAdminOverview, userIsAdmin } from "@/lib/admin";

export const metadata: Metadata = {
  title: "Yönetim",
  description: "SkillSwap yönetim ve istatistik paneli.",
};

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/admin");
  if (!(await userIsAdmin(session.user.id))) notFound();

  const overview = await getAdminOverview();

  return (
    <div className="page-shell gap-8">
      <header className="chrome-bar">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">
          SkillSwap
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard">Panel</Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-8">
        <div className="space-y-1">
          <p className="text-sm font-medium uppercase tracking-wide text-primary">Yönetim</p>
          <h1 className="chrome-title font-display text-3xl font-semibold tracking-tight">
            İstatistik paneli
          </h1>
          <p className="text-sm text-muted-foreground">
            Kullanıcılar, beceriler ve eşleşmeler yalnızca yöneticilere görünür.
          </p>
        </div>

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Kullanıcı", overview.stats.users],
            ["Katalog", overview.stats.skills],
            ["Kullanıcı becerisi", overview.stats.userSkills],
            ["Eşleşme", overview.stats.matches],
            ["Konuşma", overview.stats.conversations],
          ].map(([label, value]) => (
            <InteractiveCard key={String(label)}>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>{label}</CardDescription>
                  <CardTitle className="text-3xl">
                    <AnimatedNumber value={Number(value)} />
                  </CardTitle>
                </CardHeader>
              </Card>
            </InteractiveCard>
          ))}
        </section>

        <section className="glass-panel chrome-edge overflow-x-auto rounded-2xl p-4">
          <h2 className="mb-3 font-display text-xl font-semibold">Kullanıcılar</h2>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ad</th>
                <th>E-posta</th>
                <th>Rol</th>
                <th>Beceri</th>
                <th>Kayıt</th>
              </tr>
            </thead>
            <tbody>
              {overview.users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{user._count.userSkills}</td>
                  <td>{dateFormatter.format(user.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="glass-panel chrome-edge overflow-x-auto rounded-2xl p-4">
          <h2 className="mb-3 font-display text-xl font-semibold">Beceriler</h2>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ad</th>
                <th>Kategori</th>
                <th>Kullanan</th>
              </tr>
            </thead>
            <tbody>
              {overview.skills.map((skill) => (
                <tr key={skill.id}>
                  <td>{skill.name}</td>
                  <td>{skill.category}</td>
                  <td>{skill._count.userSkills}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="glass-panel chrome-edge overflow-x-auto rounded-2xl p-4">
          <h2 className="mb-3 font-display text-xl font-semibold">Eşleşmeler</h2>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Gönderen</th>
                <th>Alıcı</th>
                <th>Durum</th>
                <th>Skor</th>
              </tr>
            </thead>
            <tbody>
              {overview.matches.map((match) => (
                <tr key={match.id}>
                  <td>{match.requester.name}</td>
                  <td>{match.receiver.name}</td>
                  <td>{match.status}</td>
                  <td>{match.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
