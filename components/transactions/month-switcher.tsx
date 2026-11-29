import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthLabel, shiftMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** ‹ November 2026 › — keeps the current filters when changing month. */
export function MonthSwitcher({
  month,
  current,
  params,
  basePath,
}: {
  month: string;
  current: string;
  params: Record<string, string | undefined>;
  basePath: string;
}) {
  const href = (m: string) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "month") sp.set(k, v);
    if (m !== current) sp.set("month", m);
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const atLatest = month >= current;
  const btn = "grid size-9 place-items-center rounded-full border bg-card text-muted-foreground transition-colors hover:text-foreground";

  return (
    <div className="flex items-center gap-2">
      <Link href={href(prev)} className={btn} aria-label={`Previous month, ${monthLabel(prev)}`} scroll={false}>
        <ChevronLeft className="size-4.5" />
      </Link>
      <span className="min-w-36 text-center font-heading text-lg font-semibold tracking-tight">{monthLabel(month)}</span>
      {atLatest ? (
        <span className={cn(btn, "pointer-events-none opacity-40")} aria-hidden>
          <ChevronRight className="size-4.5" />
        </span>
      ) : (
        <Link href={href(next)} className={btn} aria-label={`Next month, ${monthLabel(next)}`} scroll={false}>
          <ChevronRight className="size-4.5" />
        </Link>
      )}
    </div>
  );
}
