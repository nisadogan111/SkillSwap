import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-white/30 bg-card/50 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-display text-sm font-semibold tracking-tight">SkillSwap</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Bildiğin beceriyi paylaş, öğrenmek istediğini takas et.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-foreground">
            Ana sayfa
          </Link>
          <Link href="/login" className="transition-colors hover:text-foreground">
            Oturum aç
          </Link>
          <Link href="/register" className="transition-colors hover:text-foreground">
            Üye ol
          </Link>
        </nav>
      </div>
    </footer>
  );
}
