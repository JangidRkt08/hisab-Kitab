"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { deleteRecurring, updateRecurring } from "@/app/actions/recurring";
import { CategoryIcon } from "@/lib/category-icons";
import { formatINR, ordinal } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { RecurringRule } from "@/lib/types";

function EditForm({ rule, onDone }: { rule: RecurringRule; onDone: () => void }) {
  const [amount, setAmount] = useState(String(rule.amount));
  const [day, setDay] = useState(String(rule.dayOfMonth));
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const name = rule.note || rule.category?.name || "this entry";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateRecurring(rule.id, Number(amount), Number(day));
          if (!r.ok) return setError(r.error);
          toast.success("Saved", { description: r.preview ? "Preview mode: not stored" : undefined });
          onDone();
        });
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div>
          <label htmlFor="r-amount" className="mb-1.5 block text-xs font-medium text-muted-foreground">Amount</label>
          <div className="flex h-11 items-center gap-1 rounded-lg border bg-card px-3 focus-within:border-ring">
            <span className="text-muted-foreground">₹</span>
            <input id="r-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} className="num w-full bg-transparent font-semibold outline-none" />
          </div>
        </div>
        <div>
          <label htmlFor="r-day" className="mb-1.5 block text-xs font-medium text-muted-foreground">Day of month</label>
          <input id="r-day" type="number" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} className="num h-11 w-24 rounded-lg border bg-card px-3 font-semibold outline-none focus-visible:border-ring" />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">On shorter months, the 31st moves to the last day.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button
          type="button"
          size="lg"
          variant="outline"
          disabled={pending}
          onBlur={() => setConfirm(false)}
          onClick={() => {
            if (!confirm) return setConfirm(true);
            start(async () => {
              const r = await deleteRecurring(rule.id);
              toast(r.ok ? (r.preview ? "Stopped (preview mode: not stored)" : `Stopped repeating ${name}`) : r.error);
              if (r.ok) onDone();
            });
          }}
          className={cn("h-11 text-destructive hover:text-destructive", confirm ? "px-3" : "w-11 px-0")}
          aria-label={confirm ? "Confirm stop repeating" : "Stop repeating"}
        >
          <Trash2 className="size-4" /> {confirm && "Tap again to stop"}
        </Button>
        <Button type="submit" size="lg" disabled={pending} className="h-11 flex-1">
          {pending ? <Loader2 className="size-4 animate-spin" /> : "Save"}
        </Button>
      </div>
    </form>
  );
}

export function RecurringList({ rules, month }: { rules: RecurringRule[]; month: string }) {
  const [editing, setEditing] = useState<RecurringRule | null>(null);
  const monthly = rules.reduce((s, r) => s + (r.type === "expense" ? r.amount : 0), 0);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Fixed costs every month: <span className="num font-semibold text-foreground">{formatINR(monthly)}</span>
      </p>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {rules.map((r) => {
          const color = r.category?.color ?? "var(--muted-foreground)";
          const done = r.lastDoneMonth === month;
          return (
            <li key={r.id}>
              <button type="button" onClick={() => setEditing(r)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-secondary/60 sm:px-5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${color} 14%, transparent)`, color }}>
                  <CategoryIcon name={r.category?.icon ?? "circle"} className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.note || r.category?.name || "Repeating entry"}</span>
                  <span className="block text-xs text-muted-foreground">
                    Every month on the {ordinal(r.dayOfMonth)}
                    {r.account ? ` · ${r.account.name}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className={cn("num block font-semibold", r.type === "income" && "text-income")}>
                    {r.type === "income" ? "+" : ""}{formatINR(r.amount)}
                  </span>
                  <span className={cn("block text-xs", done ? "text-income" : "text-muted-foreground")}>{done ? "Done this month" : "Pending"}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <ResponsiveSheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} title={editing ? editing.note || editing.category?.name || "Repeating entry" : "Repeating entry"}>
        {editing && <EditForm key={editing.id} rule={editing} onDone={() => setEditing(null)} />}
      </ResponsiveSheet>
    </div>
  );
}
