"use client";

import Link from "next/link";
import { RotateCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown inside the app shell when a page fails to load (usually a network blip). */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-pending-soft text-pending">
        <TriangleAlert className="size-6" aria-hidden />
      </span>
      <h1 className="font-heading text-xl font-semibold">This page didn&apos;t load</h1>
      <p className="text-sm text-muted-foreground">
        Usually it&apos;s a weak connection. Your saved entries are safe. Try again, or go back to Home.
      </p>
      <div className="flex justify-center gap-2">
        <Button onClick={() => retry()} className="gap-2">
          <RotateCw className="size-4" /> Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Go to Home</Link>
        </Button>
      </div>
      {digest && <p className="text-xs text-muted-foreground">Error code {digest}</p>}
    </div>
  );
}
