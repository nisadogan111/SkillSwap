"use client";

import * as React from "react";
import type { MatchStatus } from "@prisma/client";

import { MatchHistoryCard } from "@/components/matches/match-history-card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { MatchHistoryPage, MatchListItem } from "@/lib/matches";

type MatchHistoryListProps = {
  initialPage: MatchHistoryPage;
  // Aktif filtrelerin query string hali (cursor hariç), örn. "status=PENDING&direction=received".
  filterQuery: string;
};

export function MatchHistoryList({ initialPage, filterQuery }: MatchHistoryListProps) {
  const { toast } = useToast();
  const [items, setItems] = React.useState<MatchListItem[]>(initialPage.items);
  const [nextCursor, setNextCursor] = React.useState(initialPage.nextCursor);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);

  const updateStatus = React.useCallback((id: string, status: MatchStatus) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  }, []);

  async function loadMore() {
    if (!nextCursor) return;
    setIsLoadingMore(true);
    try {
      const params = new URLSearchParams(filterQuery);
      params.set("cursor", nextCursor);
      const response = await fetch(`/api/matches?${params.toString()}`);
      const data = (await response.json().catch(() => ({}))) as Partial<MatchHistoryPage> & {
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
        description: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {items.map((match) => (
          <li key={match.id}>
            <MatchHistoryCard
              match={match}
              onStatusChange={(status) => updateStatus(match.id, status)}
            />
          </li>
        ))}
      </ul>

      {nextCursor ? (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            onClick={loadMore}
            disabled={isLoadingMore}
            aria-busy={isLoadingMore}
          >
            {isLoadingMore ? "Yükleniyor..." : "Daha fazla göster"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
