import { SwapLogo } from "@/components/brand/swap-logo";

export function AuthSatinPanel() {
  return (
    <>
      <div className="flex items-center gap-3 lg:hidden">
        <SwapLogo className="h-12 w-12 shrink-0" title="SkillSwap takas simgesi" />
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary">
            Karşılıklı takas
          </p>
          <p className="truncate text-sm text-muted-foreground">
            Bildiğini paylaş, öğrenmek istediğini al.
          </p>
        </div>
      </div>
      <aside className="auth-satin-panel relative hidden overflow-hidden rounded-[1.85rem] px-7 py-8 lg:block">
        <div className="satin-ribbon" aria-hidden="true" />
        <div className="pearl-row mb-6" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <SwapLogo className="h-16 w-16" title="SkillSwap takas simgesi" />
        <p className="mt-5 text-sm font-medium uppercase tracking-[0.18em] text-primary">
          Karşılıklı takas
        </p>
        <h2 className="chrome-title mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Bildiğini ver,
          <br />
          öğrenmek istediğini al
        </h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
          SkillSwap, iki kişinin becerilerini saten bir kurdele gibi birbirine
          bağlar. Para yok; paylaşım, pratik ve karşılıklı öğrenme var.
        </p>
        <div className="mt-8 grid gap-3">
          <div className="rounded-2xl border border-white/15 bg-background/40 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Sen öğretirsin</p>
            <p className="mt-1 font-medium">Bir beceri paylaş</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-background/40 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Karşılığında</p>
            <p className="mt-1 font-medium">Yeni bir beceri öğren</p>
          </div>
        </div>
      </aside>
    </>
  );
}
