import Link from "next/link";

import { auth } from "@/auth";
import { HowItWorks } from "@/components/how-it-works";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const session = await auth();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-6 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          SkillSwap
        </Link>
        <nav className="flex items-center gap-2">
          {session?.user ? (
            <Button asChild>
              <Link href="/dashboard">Panele git</Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/login">Giriş yap</Link>
              </Button>
              <Button asChild>
                <Link href="/register">Kayıt ol</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      <main className="flex flex-1 flex-col justify-center gap-10 py-12 sm:py-20">
        <section className="max-w-2xl space-y-5">
          <p className="text-sm font-medium uppercase tracking-wide text-primary">
            Beceri takas platformu
          </p>
          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
            Bildiğin beceriyi paylaş, öğrenmek istediğini takas et.
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            SkillSwap, insanların birbirine para ödemeden beceri öğrettiği bir
            platformdur. Profiller, arama ve eşleşme sonraki fazlarda
            eklenecek.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" disabled>
              Beceri ekleme yakında
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a
                href="https://github.com/nisadogan111/SkillSwap"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub deposu
              </a>
            </Button>
          </div>
        </section>

        <HowItWorks />
      </main>
    </div>
  );
}
