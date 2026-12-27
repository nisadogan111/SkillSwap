import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type SkillsEmptyStateProps = {
  isFiltered?: boolean;
  query?: string;
  clearHref?: string;
};

export function SkillsEmptyState({
  isFiltered = false,
  query,
  clearHref = "/skills",
}: SkillsEmptyStateProps) {
  if (isFiltered) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center gap-4 px-6 py-12 text-center">
          <div
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground"
          >
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </div>
          <div className="max-w-md space-y-1">
            <h2 className="break-words text-lg font-semibold tracking-tight">
              {query
                ? `“${query}” için sonuç bulunamadı`
                : "Bu filtreye uygun beceri bulunamadı"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Farklı bir kelime deneyebilir, kategori veya beceri türünü
              değiştirebilir ya da filtreleri temizleyerek tüm kayıtları
              görüntüleyebilirsin.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={clearHref} scroll={false}>
              Filtreleri temizle
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-5 px-6 py-14 text-center">
        <div
          aria-hidden="true"
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"
        >
          <svg
            className="h-7 w-7"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3Z" />
          </svg>
        </div>
        <div className="max-w-md space-y-2">
          <h2 className="text-xl font-semibold tracking-tight">
            Henüz beceri eklemediniz
          </h2>
          <p className="text-sm text-muted-foreground">
            Profilini canlandırmak ve doğru eşleşmeleri bulmak için{" "}
            <span className="font-medium text-foreground">Biliyorum</span> ve{" "}
            <span className="font-medium text-foreground">
              Öğrenmek istiyorum
            </span>{" "}
            etiketleriyle ilk becerini ekle.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/skills/new">İlk becerini ekle</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
