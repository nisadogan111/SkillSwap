import { CompatibilityRing } from "@/components/y2k/compatibility-ring";
import { Badge } from "@/components/ui/badge";

export function HeroPreviewCard() {
  return (
    <div className="hero-preview glass-panel chrome-edge">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-primary">
            Canlı önizleme
          </p>
          <p className="font-display text-lg font-semibold tracking-tight">
            Karşılıklı takas
          </p>
        </div>
        <CompatibilityRing score={4} size={58} />
      </div>
      <div className="mt-4 grid gap-3">
        <div className="rounded-2xl bg-background/55 p-3">
          <p className="text-sm font-medium">Ayşe öğretir</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant="teach" className="badge-sparkle">
              Python
            </Badge>
            <Badge variant="teach" className="badge-sparkle">
              Veri analizi
            </Badge>
          </div>
        </div>
        <div className="rounded-2xl bg-background/55 p-3">
          <p className="text-sm font-medium">Mert öğretir</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant="learn" className="badge-sparkle">
              İngilizce
            </Badge>
            <Badge variant="learn" className="badge-sparkle">
              Konuşma pratiği
            </Badge>
          </div>
        </div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        İki taraf da aradığını bulunca eşleşme hazır olur.
      </p>
    </div>
  );
}
