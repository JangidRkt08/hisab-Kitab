"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Pencil, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setMonthlyIncome, suggestBudgets } from "@/app/actions/budgets";
import { formatINR } from "@/lib/format";

/** Monthly take-home pay — drives the 50/30/20 caps here and on Home. */
export function IncomeSetting({ income }: { income: number }) {
  const [editing, setEditing] = useState(income === 0);
  const [text, setText] = useState(income ? String(income) : "");
  const [pending, start] = useTransition();

  function save() {
    const value = Number(text);
    start(async () => {
      const res = await setMonthlyIncome(value);
      if (!res.ok) return void toast.error(res.error);
      toast.success(`Take-home pay set to ${formatINR(value)}`, { description: res.preview ? "Preview mode: not stored" : undefined });
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <button type="button" onClick={() => setEditing(true)} className="group inline-flex items-baseline gap-2 text-left">
        <span className="num text-2xl font-semibold">{formatINR(income)}</span>
        <span className="text-sm text-muted-foreground">a month</span>
        <Pencil className="size-3.5 self-center text-muted-foreground opacity-60 group-hover:opacity-100" aria-label="Edit take-home pay" />
      </button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="flex items-center gap-2"
    >
      <div className="flex h-11 items-baseline gap-1 rounded-lg border bg-card px-3 pt-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
        <span className="text-muted-foreground">₹</span>
        <input
          aria-label="Monthly take-home pay"
          inputMode="numeric"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 9))}
          placeholder="25000"
          className="num w-28 bg-transparent text-lg font-semibold outline-none"
        />
      </div>
      <Button type="submit" size="icon-lg" className="size-11" disabled={pending || !text} aria-label="Save take-home pay">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
      </Button>
    </form>
  );
}

export function SuggestBudgetsButton() {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      className="gap-2"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await suggestBudgets();
          if (!res.ok) return void toast.error(res.error);
          toast.success(`Set ${res.count} budgets from your last 3 months`, {
            description: res.preview ? "Preview mode: not stored" : "Tap any budget to adjust it.",
          });
        })
      }
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
      Suggest from my last 3 months
    </Button>
  );
}
