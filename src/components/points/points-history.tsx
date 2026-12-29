"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { describePointsReason } from "@/lib/points-labels";
import type { PointsHistoryPage, PointsLedgerItem } from "@/lib/points";

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Istanbul",
});

export function PointsHistory({ initialPage }: { initialPage: PointsHistoryPage }) {
  const { toast } = useToast();
  const [items, setItems] = React.useState<PointsLedgerItem[]>(initialPage.items);
  const [nextCursor, setNextCursor] = React.useState(initialPage.nextCursor);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);

  async function loadMore() {
    if (!nextCursor) return;
    setIsLoadingMore(true);
    try {
      const params = new URLSearchParams({ cursor: nextCursor });
      const response = await fetch(`/api/points?${params.toString()}`);
      const data = (await response.json().catch(() => ({}))) as Partial<PointsHistoryPage> & {
        error?: string;
      };
      if (!response.ok || !data.items) {
        toast({
          title: "Daha fazla kayıt yüklenemedi",
          description: data.error ?? "Lütfen tekrar deneyin.",
          variant: "destructive",
        });
        return;
      }
      const newItems = data.items;
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...newItems.filter((item) => !seen.has(item.id))];
      });
      setNextCursor(data.nextCursor ?? null);
    } catch {
      toast({
        title: "Bağlantı hatası",
        description: "Sunucuya ulaşılamadı.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id}>
            <Card>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium">{describePointsReason(item.reason)}</p>
                  <p className="text-xs text-muted-foreground">
                    {dateFormatter.format(new Date(item.createdAt))}
                  </p>
                </div>
                <p
                  className={
                    item.amount >= 0
                      ? "text-lg font-semibold text-emerald-600 dark:text-emerald-300"
                      : "text-lg font-semibold text-rose-600 dark:text-rose-300"
                  }
                >
                  {item.amount > 0 ? `+${item.amount}` : item.amount}
                </p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      {nextCursor ? (
        <div className="flex justify-center">
          <Button type="button" variant="outline" onClick={loadMore} disabled={isLoadingMore}>
            {isLoadingMore ? "Yükleniyor..." : "Daha fazla göster"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
