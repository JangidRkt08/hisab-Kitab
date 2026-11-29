"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/money";
import { useQuickAdd } from "@/components/shell/quick-add-context";
import { CategoryIcon } from "@/lib/category-icons";
import { dayLabel } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TransactionRow } from "@/lib/types";

function subtitle(t: TransactionRow) {
  const parts: string[] = [];
  if (t.note && t.category) parts.push(t.category.name);
  if (t.payer) parts.push(`${t.payer.name} paid`);
  else if (t.account) parts.push(t.account.name);
  const owed = t.splits.filter((s) => s.amount > 0).map((s) => s.name);
  if (owed.length) parts.push(`Split with ${owed.join(", ")}`);
  return parts.join(" · ");
}

function Row({ t, onOpen, bare }: { t: TransactionRow; onOpen: () => void; bare?: boolean }) {
  const color = t.category?.color ?? "var(--muted-foreground)";
  const isIncome = t.type === "income";
  const shared = t.type === "expense" && t.myShare !== t.amount;

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-secondary/60 focus-visible:bg-secondary/60 focus-visible:outline-none",
          bare ? "-mx-2 rounded-lg px-2" : "px-4 sm:px-5"
        )}
      >
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full"
          style={{ background: `color-mix(in oklab, ${color} 14%, transparent)`, color }}
        >
          <CategoryIcon name={t.category?.icon ?? "circle"} className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">{t.note || t.category?.name || "Uncategorised"}</span>
          <span className="block truncate text-xs text-muted-foreground">{subtitle(t)}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-base">
            <Money amount={t.amount} sign={isIncome} tone={isIncome ? "income" : "default"} />
          </span>
          {shared && (
            <span className="num block text-xs text-muted-foreground">
              {t.myShare === 0 ? "Lent" : `Your share ${formatINR(t.myShare)}`}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

export function TransactionList({
  rows,
  today,
  filtered,
  bare = false,
}: {
  rows: TransactionRow[];
  today: string;
  filtered: boolean;
  /** Plain rows without boxed groups — for use inside a card. */
  bare?: boolean;
}) {
  const { open, edit } = useQuickAdd();

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card/60 px-6 py-12 text-center">
        <p className="font-heading text-lg font-semibold">
          {filtered ? "Nothing matches these filters" : "No entries this month"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {filtered ? "Try another search or clear the filters." : "Add an expense and it shows up here, grouped by day."}
        </p>
        {!filtered && (
          <Button onClick={open} className="mt-5 gap-2">
            <Plus className="size-4" strokeWidth={2.6} /> Add expense
          </Button>
        )}
      </div>
    );
  }

  const days = new Map<string, TransactionRow[]>();
  for (const t of rows) days.set(t.occurredOn, [...(days.get(t.occurredOn) ?? []), t]);

  return (
    <div className={bare ? "space-y-4" : "space-y-6"}>
      {[...days].map(([day, items]) => {
        const spent = items.reduce((s, t) => s + (t.type === "expense" ? t.myShare : 0), 0);
        return (
          <section key={day} aria-label={dayLabel(day, today)}>
            <div className="mb-2 flex items-baseline justify-between px-1">
              <h2 className="text-sm font-semibold">{dayLabel(day, today)}</h2>
              {spent > 0 && <span className="num text-xs text-muted-foreground">Spent {formatINR(Math.round(spent * 100) / 100)}</span>}
            </div>
            <ul className={bare ? "divide-y" : "divide-y overflow-hidden rounded-xl border bg-card"}>
              {items.map((t) => (
                <Row key={t.id} t={t} bare={bare} onOpen={() => edit(t)} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
