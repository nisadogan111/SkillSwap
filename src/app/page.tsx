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
import { AnimatedNumber } from "@/components/y2k/animated-number";
import {
  JellyfishMotif,
  MoonMotif,
  PuffyStar,
  SaturnMotif,
  ShellMotif,
  SunMotif,
} from "@/components/y2k/celestial-motifs";
import { FloatingPills } from "@/components/y2k/floating-pills";
import { HeroPreviewCard } from "@/components/y2k/hero-preview-card";
import { InteractiveCard } from "@/components/y2k/interactive-card";
import { SkillMarquee } from "@/components/y2k/skill-marquee";
import { Sparkles } from "@/components/y2k/sparkles";
import { userIsAdmin } from "@/lib/admin";
import { SKILL_CATEGORIES } from "@/lib/skill-options";
import {
  getCommunityStats,
  getFeaturedSkills,
  getSkillCategoryStats,
} from "@/lib/skills";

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

const HERO_PILLS = ["Python", "İngilizce", "Gitar", "Tasarım", "Fotoğrafçılık"];

export default async function HomePage() {
  const session = await auth();
  const isAdmin = session?.user?.id ? await userIsAdmin(session.user.id) : false;

  let featuredSkills: Awaited<ReturnType<typeof getFeaturedSkills>> = [];
  let categoryStats: Awaited<ReturnType<typeof getSkillCategoryStats>> = [];
  let communityStats = { users: 0, skills: 0, matches: 0 };

  try {
    [featuredSkills, categoryStats, communityStats] = await Promise.all([
      getFeaturedSkills(6),
      getSkillCategoryStats(),
      getCommunityStats(),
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
        <SiteHeader
          isAuthenticated={Boolean(session?.user)}
          panelHref={isAdmin ? "/admin" : "/dashboard"}
        />

        <main className="flex flex-1 flex-col gap-16 py-10 sm:py-16">
          <section className="hero-panel chrome-edge rhinestone-edge px-5 py-12 sm:px-10 sm:py-16">
            <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" />
            <Sparkles />
            <FloatingPills />
            <PuffyStar className="pointer-events-none absolute left-4 top-6 h-10 w-10 opacity-90 sm:h-14 sm:w-14" />
            <SaturnMotif className="pointer-events-none absolute right-4 top-8 hidden h-16 w-24 opacity-90 lg:block" />
            <SunMotif className="pointer-events-none absolute bottom-4 left-6 hidden h-12 w-12 opacity-80 md:block" />
            <MoonMotif className="pointer-events-none absolute bottom-8 right-10 hidden h-12 w-12 opacity-90 md:block" />
            <div className="relative grid items-center gap-8 pt-4 lg:grid-cols-[1.15fr_0.85fr] lg:pt-8">
              <div className="max-w-2xl space-y-5">
                <Badge variant="secondary" className="badge-sparkle">
                  Cosmic beceri takası
                </Badge>
                <h1 className="chrome-title font-display text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
                  Becerilerini Takas Et
                </h1>
                <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Bildiğin beceriyi paylaş, öğrenmek istediğini takas et. SkillSwap,
                  insanların birbirine para ödemeden beceri öğrettiği bir platformdur.
                </p>
                <div className="flex flex-wrap gap-2 lg:hidden">
                  {HERO_PILLS.map((pill) => (
                    <span
                      key={pill}
                      className="rounded-full border border-white/30 bg-card/70 px-3 py-1 text-xs font-semibold shadow-glow backdrop-blur-md"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  {session?.user ? (
                    <Button size="lg" asChild>
                      <Link href={isAdmin ? "/admin" : "/dashboard"}>Panele git</Link>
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
              <HeroPreviewCard />
            </div>
          </section>

          <SkillMarquee />

          <section aria-labelledby="topluluk-ozeti" className="space-y-3">
            <h2 id="topluluk-ozeti" className="sr-only">
              Topluluk özeti
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <InteractiveCard>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Üye</CardDescription>
                    <CardTitle className="text-3xl">
                      <AnimatedNumber value={communityStats.users} />
                    </CardTitle>
                  </CardHeader>
                </Card>
              </InteractiveCard>
              <InteractiveCard>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Beceri</CardDescription>
                    <CardTitle className="text-3xl">
                      <AnimatedNumber value={communityStats.skills} />
                    </CardTitle>
                  </CardHeader>
                </Card>
              </InteractiveCard>
              <InteractiveCard>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Tamamlanan takas</CardDescription>
                    <CardTitle className="text-3xl">
                      <AnimatedNumber value={communityStats.matches} />
                    </CardTitle>
                  </CardHeader>
                </Card>
              </InteractiveCard>
            </div>
          </section>

          <div className="relative">
            <JellyfishMotif className="pointer-events-none absolute -left-3 top-10 hidden h-16 w-12 opacity-70 lg:block" />
            <ShellMotif className="pointer-events-none absolute -right-2 top-12 hidden h-12 w-16 opacity-70 lg:block" />
            <HowItWorks />
          </div>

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
                <InteractiveCard key={category}>
                  <Card>
                    <CardHeader className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-base">{category}</CardTitle>
                        <Badge variant="outline" className="badge-sparkle">
                          {categoryCount.get(category) ?? 0} beceri
                        </Badge>
                      </div>
                      <CardDescription>
                        {CATEGORY_HINTS[category] ?? "Topluluktan yeni beceriler"}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </InteractiveCard>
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
                <Link href={session?.user ? "/skills/browse" : "/register"}>
                  {session?.user ? "Becerileri ara" : "Sen de katıl"}
                </Link>
              </Button>
            </div>

            {featuredSkills.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featuredSkills.map((skill) => (
                  <InteractiveCard key={skill.id}>
                    <Card className="flex h-full flex-col">
                      <CardHeader className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-base leading-snug">
                            {skill.name}
                          </CardTitle>
                          <Badge variant="secondary" className="badge-sparkle">
                            {skill.category}
                          </Badge>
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
                  </InteractiveCard>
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
