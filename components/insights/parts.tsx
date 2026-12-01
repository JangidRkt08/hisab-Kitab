import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Lightbulb } from "lucide-react";
import { CategoryIcon } from "@/lib/category-icons";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Callout } from "@/lib/data/insights";

export function CalloutCards({ callouts }: { callouts: Callout[] }) {
  if (!callouts.length) return null;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {callouts.map((c) => {
        const Icon = c.tone === "up" ? ArrowUpRight : c.tone === "down" ? ArrowDownRight : Lightbulb;
        return (
          <li key={c.title} className="flex gap-3 rounded-xl border bg-card p-4">
            <span
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-full",
                c.tone === "up" && "bg-spend/10 text-spend",
                c.tone === "down" && "bg-accent text-income",
                c.tone === "info" && "bg-pending-soft text-pending"
              )}
            >
              <Icon className="size-4.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-medium">{c.title}</p>
              <p className="num text-sm text-muted-foreground">{c.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

type Cat = { id: string; name: string; icon: string; color: string; now: number; before: number; series: number[]; change: number | null };

/** Six tiny bars — the last one is the selected month. */
function Spark({ series }: { series: number[] }) {
  const max = Math.max(...series, 1);
  return (
    <span className="flex h-6 items-end gap-0.5" aria-hidden>
      {series.map((v, i) => (
        <span
          key={i}
          className={cn("w-1.5 rounded-t-sm", i === series.length - 1 ? "bg-foreground" : "bg-baseline")}
          style={{ height: `${Math.max((v / max) * 100, v > 0 ? 8 : 3)}%` }}
        />
      ))}
    </span>
  );
}

function Change({ now, before, change }: { now: number; before: number; change: number | null }) {
  if (before === 0 && now > 0) return <span className="text-xs font-medium text-muted-foreground">New</span>;
  if (change === null || change === 0 || Math.abs(now - before) < 1) return <span className="text-xs text-muted-foreground">Same</span>;
  const up = change > 0;
  return (
    <span className={cn("num inline-flex items-center text-xs font-semibold", up ? "text-spend" : "text-income")}>
      {up ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
      <span className="sr-only">{up ? "up" : "down"}</span>
      {Math.abs(change)}%
    </span>
  );
}

export function CategoryCompare({ categories, beforeLabel, month }: { categories: Cat[]; beforeLabel: string; month: string }) {
  if (!categories.length) return <p className="text-sm text-muted-foreground">No spending to compare yet.</p>;
  return (
    <div>
      <div className="mb-2 grid grid-cols-[1fr_auto_auto] items-center gap-3 px-1 text-xs text-muted-foreground sm:grid-cols-[1fr_auto_auto_auto_auto]">
        <span>Category</span>
        <span className="hidden w-16 sm:block">6 months</span>
        <span className="hidden w-20 text-right sm:block">{beforeLabel}</span>
        <span className="w-20 text-right">This month</span>
        <span className="w-12 text-right">Change</span>
      </div>
      <ul className="divide-y">
        {categories.map((c) => (
          <li key={c.id}>
            <Link
              href={c.id === "none" ? `/transactions?month=${month}` : `/transactions?month=${month}&cat=${c.id}`}
              className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-lg px-1 py-2.5 transition-colors hover:bg-secondary/60 sm:grid-cols-[1fr_auto_auto_auto_auto]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${c.color} 14%, transparent)`, color: c.color }}>
                  <CategoryIcon name={c.icon} className="size-3.5" />
                </span>
                <span className="truncate text-sm font-medium">{c.name}</span>
              </span>
              <span className="hidden w-16 sm:block"><Spark series={c.series} /></span>
              <span className="num hidden w-20 text-right text-sm text-muted-foreground sm:block">{formatINR(Math.round(c.before))}</span>
              <span className="num w-20 text-right text-sm font-semibold">{formatINR(Math.round(c.now))}</span>
              <span className="w-12 text-right"><Change now={c.now} before={c.before} change={c.change} /></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function WeekdayBars({ days }: { days: { label: string; avg: number }[] }) {
  const max = Math.max(...days.map((d) => d.avg), 1);
  const top = days.reduce((a, b) => (b.avg > a.avg ? b : a), days[0]);
  return (
    <figure>
      <div className="flex items-end gap-2" role="img" aria-label={`Average daily spend by weekday; highest on ${top.label} at ${formatINR(top.avg)}`}>
        {days.map((d) => (
          <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5" title={`${d.label}: ${formatINR(d.avg)} a day on average`}>
            <span className="num text-[11px] text-muted-foreground">{d.avg >= 1000 ? `${(d.avg / 1000).toFixed(1)}k` : d.avg}</span>
            {/* fixed-height track so the bar's % height has something to resolve against */}
            <div className="flex h-28 w-full items-end justify-center">
              <div
                className={cn("w-full max-w-10 rounded-t-[4px]", d === top ? "bg-foreground" : "bg-baseline")}
                style={{ height: `${Math.max((d.avg / max) * 100, 2)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        {days.map((d) => (
          <span key={d.label} className={cn("flex-1 text-center text-xs", d === top ? "font-semibold" : "text-muted-foreground")}>{d.label}</span>
        ))}
      </div>
      <figcaption className="mt-3 text-xs text-muted-foreground">Average spend per day over the last 3 months, leaving out rent and SIPs.</figcaption>
    </figure>
  );
}
