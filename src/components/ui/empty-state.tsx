import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type EmptyStateProps = {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  actionVariant?: "default" | "outline";
};

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
  actionVariant = "default",
}: EmptyStateProps) {
  return (
    <Card className="relative overflow-hidden border-dashed">
      <CardHeader className="items-center px-6 pt-10 text-center">
        <div
          aria-hidden="true"
          className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-glow"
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
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription className="max-w-md">{description}</CardDescription>
      </CardHeader>
      {actionHref && actionLabel ? (
        <CardContent className="flex justify-center pb-10">
          <Button asChild size="sm" variant={actionVariant}>
            <Link href={actionHref}>{actionLabel}</Link>
          </Button>
        </CardContent>
      ) : (
        <CardContent className="pb-8" />
      )}
    </Card>
  );
}
