"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck, OctagonAlert, Plus } from "lucide-react";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { CategoryIcon } from "@/lib/category-icons";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category } from "@/lib/types";
import { BudgetForm } from "./budget-form";

export type BudgetRowData = {
  category: Category;
  limit: number | null;
  spent: number;
  lastMonth: number;
  avg3: number;
};

type Status = "ok" | "warn" | "over";
/** Over only when spending passes the limit; exactly at the limit is a warning. */
const statusOf = (pct: number): Status => (pct > 100 ? "over" : pct >= 80 ? "warn" : "ok");

const STATUS = {
  ok: { fill: "bg-save", text: "text-income", Icon: CircleCheck },
  warn: { fill: "bg-want", text: "text-pending", Icon: CircleAlert },
  over: { fill: "bg-spend", text: "text-spend", Icon: OctagonAlert },
} as const;

function CatIcon({ c }: { c: Category }) {
  return (
    <span
      className="grid size-9 shrink-0 place-items-center rounded-full"
      style={{ background: `color-mix(in oklab, ${c.color} 14%, transparent)`, color: c.color }}
    >
      <CategoryIcon name={c.icon} className="size-4" />
    </span>
  );
}

function BudgetedRow({ row, pace, daysLeft, onEdit }: { row: BudgetRowData; pace: number | null; daysLeft: number | null; onEdit: () => void }) {
  const limit = row.limit!;
  const pct = (row.spent / limit) * 100;
  const status = statusOf(pct);
  const s = STATUS[status];
  const left = limit - row.spent;
  const ahead = pace !== null && status === "ok" && pct > pace + 10;

  let note: string;
  if (status === "over") note = `Over by ${formatINR(-left)}`;
  else if (left === 0) note = "Limit reached";
  else if (status === "warn") note = `${Math.round(pct)}% used · ${formatINR(left)} left`;
  else note = `${formatINR(left)} left`;
  if (status !== "over" && left > 0 && daysLeft && daysLeft > 0) note += ` · ${formatINR(Math.floor(left / daysLeft))}/day`;

  return (
    <li>
      <button type="button" onClick={onEdit} className="w-full px-4 py-3.5 text-left transition-colors hover:bg-secondary/60 sm:px-5">
        <div className="flex items-center gap-3">
          <CatIcon c={row.category} />
          <span className="min-w-0 flex-1 truncate font-medium">{row.category.name}</span>
          <span className="num shrink-0 text-sm">
            <span className="font-semibold">{formatINR(row.spent)}</span>
            <span className="text-muted-foreground"> / {formatINR(limit)}</span>
          </span>
        </div>
        <div className="mt-2.5 ml-12">
          <div className="relative h-2 rounded-full bg-secondary">
            <div className={cn("h-full rounded-full", s.fill)} style={{ width: `${Math.min(pct, 100)}%` }} />
            {pace !== null && (
              <span
                className="absolute -top-1 h-4 w-0.5 rounded-full bg-foreground/60"
                style={{ left: `${Math.min(pace, 100)}%` }}
                title="Where you'd be if spending evenly through the month"
                aria-hidden
              />
            )}
          </div>
          <p className={cn("mt-1.5 flex items-center gap-1 text-xs", status === "ok" ? "text-muted-foreground" : s.text)}>
            <s.Icon className={cn("size-3.5 shrink-0", s.text)} aria-hidden />
            <span className="sr-only">{status === "over" ? "Over budget:" : status === "warn" ? "Warning:" : "On track:"}</span>
            {note}
            {ahead && <span className="text-pending"> · spending faster than the month</span>}
          </p>
        </div>
      </button>
    </li>
  );
}

export function BudgetList({ rows, pace, daysLeft }: { rows: BudgetRowData[]; pace: number | null; daysLeft: number | null }) {
  const [editing, setEditing] = useState<BudgetRowData | null>(null);
  const budgeted = rows
    .filter((r) => r.limit !== null)
    .sort((a, b) => b.spent / b.limit! - a.spent / a.limit!);
  const others = rows.filter((r) => r.limit === null).sort((a, b) => b.spent - a.spent);

  return (
    <div className="space-y-8">
      {budgeted.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Your budgets</h2>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {budgeted.map((r) => (
              <BudgetedRow key={r.category.id} row={r} pace={pace} daysLeft={daysLeft} onEdit={() => setEditing(r)} />
            ))}
          </ul>
          {pace !== null && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-3 w-0.5 rounded-full bg-foreground/60" aria-hidden />
              Marks where you&apos;d be if spending evenly through the month
            </p>
          )}
        </section>
      )}

      {others.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold">{budgeted.length ? "No budget yet" : "Categories"}</h2>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {others.map((r) => (
              <li key={r.category.id}>
                <button type="button" onClick={() => setEditing(r)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/60 sm:px-5">
                  <CatIcon c={r.category} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.category.name}</span>
                    <span className="num block text-xs text-muted-foreground">
                      {r.spent > 0 ? `${formatINR(r.spent)} this month` : r.avg3 > 0 ? `Usually ${formatINR(Math.round(r.avg3))} a month` : "No spending yet"}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-medium text-muted-foreground">
                    <Plus className="size-3.5" /> Set
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ResponsiveSheet
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing ? `${editing.category.name} budget` : "Budget"}
      >
        {editing && <BudgetForm key={editing.category.id} row={editing} onDone={() => setEditing(null)} />}
      </ResponsiveSheet>
    </div>
  );
}
