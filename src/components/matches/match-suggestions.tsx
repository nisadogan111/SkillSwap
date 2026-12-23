import Link from "next/link";

import { MatchSuggestionCard } from "@/components/matches/match-suggestion-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getMatchSuggestions } from "@/lib/match-algorithm";

function SuggestionsEmptyState({
  title,
  description,
  showAddSkill,
}: {
  title: string;
  description: string;
  showAddSkill: boolean;
}) {
  return (
    <Card className="border-dashed">
      <CardHeader className="items-center text-center">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription className="max-w-md">{description}</CardDescription>
      </CardHeader>
      {showAddSkill ? (
        <CardContent className="flex justify-center">
          <Button asChild size="sm">
            <Link href="/skills/new">Beceri ekle</Link>
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}

export async function MatchSuggestions({ userId }: { userId: string }) {
  const { suggestions, hasTeach, hasLearn } = await getMatchSuggestions(userId);

  if (!hasTeach || !hasLearn) {
    const missing = !hasTeach ? "Biliyorum" : "Öğrenmek istiyorum";
    return (
      <SuggestionsEmptyState
        title="Eşleşme için bir adım kaldı"
        description={`Karşılıklı eşleşme için en az bir "Biliyorum" ve bir "Öğrenmek istiyorum" becerin olmalı. Profiline "${missing}" etiketli bir beceri ekle.`}
        showAddSkill
      />
    );
  }

  if (suggestions.length === 0) {
    return (
      <SuggestionsEmptyState
        title="Henüz karşılıklı eşleşme yok"
        description="Şu an senin öğrenmek istediğini bilen ve senin bildiğini öğrenmek isteyen biri yok. Daha fazla beceri eklemek şansını artırır."
        showAddSkill
      />
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {suggestions.map((suggestion) => (
        <li key={suggestion.user.id} className="flex">
          <MatchSuggestionCard suggestion={suggestion} />
        </li>
      ))}
    </ul>
  );
}

export function MatchSuggestionsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="space-y-4 rounded-xl border p-6">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
    </div>
  );
}
