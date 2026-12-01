"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, ChevronRight, Loader2, Repeat } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addRecurringNow, skipRecurring } from "@/app/actions/recurring";
import { CategoryIcon } from "@/lib/category-icons";
import { formatINR } from "@/lib/format";
import type { RecurringRule } from "@/lib/types";

type Item = { rule: RecurringRule; date: string; overdue: boolean; inDays: number };

function Row({ item }: { item: Item }) {
  const { rule } = item;
  const [pending, start] = useTransition();
  const [gone, setGone] = useState(false);
  const label = rule.note || rule.category?.name || "Repeating entry";
  const color = rule.category?.color ?? "var(--muted-foreground)";
  if (gone) return null;

  const when = item.overdue ? (item.inDays === 0 ? "Due today" : "Due") : item.inDays === 1 ? "Tomorrow" : `In ${item.inDays} days`;

  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${color} 14%, transparent)`, color }}>
        <CategoryIcon name={rule.category?.icon ?? "circle"} className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{label}</span>
        <span className="num block text-xs text-muted-foreground">
          {when} · {rule.type === "income" ? "+" : ""}{formatINR(rule.amount)}
          {rule.account ? ` · ${rule.account.name}` : ""}
        </span>
      </span>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        className="text-muted-foreground"
        onClick={() =>
          start(async () => {
            const r = await skipRecurring(rule.id);
            if (!r.ok) return void toast.error(r.error);
            setGone(true);
            toast(`Skipped ${label} this month`);
          })
        }
      >
        Skip
      </Button>
      <Button
        size="sm"
        disabled={pending}
        className="gap-1"
        onClick={() =>
          start(async () => {
            const r = await addRecurringNow(rule.id);
            if (!r.ok) return void toast.error(r.error);
            setGone(true);
            toast.success(`Added ${label} · ${formatINR(rule.amount)}`, { description: r.preview ? "Preview mode: not stored" : undefined });
          })
        }
      >
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Add
      </Button>
    </li>
  );
}

/** Repeating entries that are due (or coming up in 3 days) and not yet added this month. */
export function DueCard({ items }: { items: Item[] }) {
  if (!items.length) return null;
  return (
    <section className="rounded-xl border border-primary/30 bg-card p-5 sm:p-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
          <Repeat className="size-4 text-primary" aria-hidden /> Due this month
        </h2>
        <Link href="/recurring" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground">
          Manage <ChevronRight className="size-4" />
        </Link>
      </div>
      <ul className="divide-y">
        {items.map((i) => (
          <Row key={i.rule.id} item={i} />
        ))}
      </ul>
    </section>
  );
}
