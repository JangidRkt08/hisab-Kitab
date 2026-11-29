"use client";

import { useState, useTransition } from "react";
import { ArrowDownLeft, ArrowUpRight, Receipt, X } from "lucide-react";
import { toast } from "sonner";
import { deleteSettlement } from "@/app/actions/friends";
import { dayLabel } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { FriendActivity } from "@/lib/types";

function describe(a: FriendActivity, name: string) {
  if (a.kind === "split") {
    return {
      title: a.title,
      detail: a.paidByFriend ? `${name} paid ${formatINR(a.bill)}` : `You paid ${formatINR(a.bill)}`,
      effect: a.amount > 0 ? `${name} owes ${formatINR(a.amount)}` : `You owe ${formatINR(-a.amount)}`,
      tone: "pending" as const,
    };
  }
  const via = a.accountName ? ` · ${a.accountName}` : "";
  return {
    title: a.amount > 0 ? `${name} paid you` : `You paid ${name}`,
    detail: (a.note ? a.note : "Settlement") + via,
    effect: formatINR(Math.abs(a.amount)),
    tone: "income" as const,
  };
}

export function ActivityList({ items, friendName, today }: { items: FriendActivity[]; friendName: string; today: string }) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [showAll, setShowAll] = useState(false);
  const LIMIT = 15;

  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed bg-card/60 px-6 py-10 text-center text-sm text-muted-foreground">
        No shared expenses yet. Add an expense, turn on “With friends” and pick {friendName}.
      </p>
    );
  }

  function remove(id: string) {
    if (confirmId !== id) return setConfirmId(id);
    start(async () => {
      const res = await deleteSettlement(id);
      toast(res.ok ? (res.preview ? "Deleted (preview mode: not stored)" : "Settlement deleted") : res.error);
      setConfirmId(null);
    });
  }

  const visible = showAll ? items : items.slice(0, LIMIT);

  return (
    <div className="space-y-3">
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {visible.map((a) => {
          const d = describe(a, friendName);
          const Icon = a.kind === "split" ? Receipt : a.amount > 0 ? ArrowDownLeft : ArrowUpRight;
          return (
            <li key={`${a.kind}-${a.id}`} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full",
                  a.kind === "split" ? "bg-pending-soft text-pending" : "bg-accent text-accent-foreground"
                )}
              >
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{d.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {dayLabel(a.date, today)} · {d.detail}
                </span>
              </span>
              <span className={cn("num shrink-0 text-right text-sm font-semibold", d.tone === "pending" ? "text-pending" : "text-income")}>
                {d.effect}
              </span>
              {a.kind === "settlement" && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(a.id)}
                  onBlur={() => setConfirmId(null)}
                  aria-label={confirmId === a.id ? "Confirm delete settlement" : "Delete settlement"}
                  className={cn(
                    "grid h-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-destructive",
                    confirmId === a.id ? "bg-destructive/10 px-2.5 text-xs font-medium text-destructive" : "w-8"
                  )}
                >
                  {confirmId === a.id ? "Delete?" : <X className="size-4" />}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {items.length > LIMIT && !showAll && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mx-auto block rounded-full border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Show all {items.length} entries
        </button>
      )}
    </div>
  );
}
