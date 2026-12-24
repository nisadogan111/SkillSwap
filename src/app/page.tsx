import Link from "next/link";

import { auth } from "@/auth";
import { HowItWorks } from "@/components/how-it-works";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Sparkles } from "@/components/y2k/sparkles";
import { SKILL_CATEGORIES } from "@/lib/skill-options";
import { getFeaturedSkills, getSkillCategoryStats } from "@/lib/skills";

const CATEGORY_HINTS: Record<string, string> = {
  Yazılım: "Kod, veri ve ürün geliştirme",
  Tasarım: "Arayüz, görsel dil ve prototip",
  "Yabancı Dil": "Konuşma pratiği ve dil becerisi",
  Müzik: "Enstrüman, ritim ve şan",
  Spor: "Hareket, denge ve kondisyon",
  Sanat: "Fotoğraf, çizim ve üretim",
  Akademik: "Ders, yazım ve araştırma",
  "Kişisel Gelişim": "İletişim ve alışkanlıklar",
  Diğer: "Günlük yaşam becerileri",
};

export default async function HomePage() {
  const session = await auth();

  let featuredSkills: Awaited<ReturnType<typeof getFeaturedSkills>> = [];
  let categoryStats: Awaited<ReturnType<typeof getSkillCategoryStats>> = [];

  try {
    [featuredSkills, categoryStats] = await Promise.all([
      getFeaturedSkills(6),
      getSkillCategoryStats(),
    ]);
  } catch {
    featuredSkills = [];
    categoryStats = [];
  }

  const categoryCount = new Map(
    categoryStats.map((item) => [item.category, item.skillCount])
  );

  return (
    <div className="flex min-h-screen flex-col">
      <div className="page-shell pb-0">
        <SiteHeader isAuthenticated={Boolean(session?.user)} />

        <main className="flex flex-1 flex-col gap-16 py-10 sm:py-16">
          <section className="hero-panel chrome-edge px-5 py-10 sm:px-10 sm:py-14">
            <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" />
            <Sparkles />
            <div className="relative max-w-2xl space-y-5">
              <Badge variant="secondary">Beceri takas platformu</Badge>
              <h1 className="font-display text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
                Bildiğin beceriyi paylaş, öğrenmek istediğini takas et.
              </h1>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                SkillSwap, insanların birbirine para ödemeden beceri öğrettiği bir
                platformdur. Profilini oluştur, becerilerini ekle ve sana uygun
                kişilerle eşleş.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                {session?.user ? (
                  <Button size="lg" asChild>
                    <Link href="/dashboard">Panele git</Link>
                  </Button>
                ) : (
                  <Button size="lg" asChild>
                    <Link href="/register">Hemen başla</Link>
                  </Button>
                )}
                <Button size="lg" variant="outline" asChild>
                  <Link href={session?.user ? "/skills/new" : "/login"}>
                    {session?.user ? "Beceri ekle" : "Giriş yap"}
                  </Link>
                </Button>
              </div>
            </div>
          </section>

          <HowItWorks />

          <section aria-labelledby="kategoriler" className="space-y-5">
            <div className="space-y-1">
              <p className="text-sm font-medium uppercase tracking-wide text-primary">
                Keşfet
              </p>
              <h2 id="kategoriler" className="font-display text-2xl font-semibold tracking-tight">
                Popüler beceri kategorileri
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SKILL_CATEGORIES.map((category) => (
                <Card
                  key={category}
                  className="hover:-translate-y-0.5 hover:border-primary/30"
                >
                  <CardHeader className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">{category}</CardTitle>
                      <Badge variant="outline">
                        {categoryCount.get(category) ?? 0} beceri
                      </Badge>
                    </div>
                    <CardDescription>
                      {CATEGORY_HINTS[category] ?? "Topluluktan yeni beceriler"}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </section>

          <section aria-labelledby="one-cikan" className="space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium uppercase tracking-wide text-primary">
                  Topluluktan
                </p>
                <h2 id="one-cikan" className="font-display text-2xl font-semibold tracking-tight">
                  Öne çıkan beceriler
                </h2>
              </div>
              <Button variant="outline" asChild>
                <Link href={session?.user ? "/skills" : "/register"}>
                  {session?.user ? "Becerilerime git" : "Sen de katıl"}
                </Link>
              </Button>
            </div>

            {featuredSkills.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featuredSkills.map((skill) => (
                  <Card
                    key={skill.id}
                    className="flex h-full flex-col hover:-translate-y-0.5 hover:border-primary/30"
                  >
                    <CardHeader className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base leading-snug">
                          {skill.name}
                        </CardTitle>
                        <Badge variant="secondary">{skill.category}</Badge>
                      </div>
                      <CardDescription className="line-clamp-3">
                        {skill.description ?? "Toplulukta paylaşılan bir beceri."}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="mt-auto">
                      <p className="text-sm text-muted-foreground">
                        {skill._count.userSkills} kişi bu beceriyi listesine ekledi
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <EmptyState
                title="Henüz öne çıkan beceri yok"
                description="Katalog doldukça burada topluluğun en çok eklediği beceriler görünecek."
                actionHref="/register"
                actionLabel="İlk sen katıl"
              />
            )}
          </section>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
