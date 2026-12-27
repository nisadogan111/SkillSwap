import Link from "next/link";

import { SwapLogo } from "@/components/brand/swap-logo";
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
          <SwapLogo className="h-8 w-8" />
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
