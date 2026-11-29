import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setBudget } from "@/app/actions/budgets";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BudgetRowData } from "./budget-list";

const roundUp = (n: number) => Math.ceil(n / 100) * 100;

export function BudgetForm({ row, onDone }: { row: BudgetRowData; onDone: () => void }) {
  const [text, setText] = useState(row.limit ? String(row.limit) : row.avg3 ? String(roundUp(row.avg3)) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const value = Number(text);
  const valid = Number.isFinite(value) && value > 0;

  const chips = [
    row.lastMonth > 0 && { label: "Last month", amount: roundUp(row.lastMonth) },
    row.avg3 > 0 && { label: "3-month average", amount: roundUp(row.avg3) },
  ].filter(Boolean) as { label: string; amount: number }[];

  function save(limit: number | null) {
    start(async () => {
      const res = await setBudget(row.category.id, limit);
      if (!res.ok) return setError(res.error);
      toast.success(limit === null ? `Removed ${row.category.name} budget` : `${row.category.name}: ${formatINR(limit)} a month`, {
        description: res.preview ? "Preview mode: not stored" : undefined,
      });
      onDone();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return setError("Enter a limit above ₹0");
        save(value);
      }}
      className="space-y-5"
    >
      <div>
        <label htmlFor="b-limit" className="mb-1.5 block text-xs font-medium text-muted-foreground">Monthly limit</label>
        <div className="flex items-baseline gap-1 rounded-xl border bg-card px-4 py-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
          <span className="text-2xl text-muted-foreground">₹</span>
          <input
            id="b-limit"
            inputMode="numeric"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 8))}
            placeholder="0"
            className="num w-full bg-transparent text-3xl font-semibold outline-none"
          />
        </div>
        {chips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {chips.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => setText(String(c.amount))}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-sm text-muted-foreground hover:text-foreground",
                  value === c.amount && "border-primary bg-accent text-accent-foreground"
                )}
              >
                {c.label} <span className="num font-semibold">{formatINR(c.amount)}</span>
              </button>
            ))}
          </div>
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          Spent so far this month: <span className="num font-medium text-foreground">{formatINR(row.spent)}</span>
          {valid && <> · about <span className="num font-medium text-foreground">{formatINR(Math.round(value / 30))}</span> a day</>}
        </p>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2">
        {row.limit !== null && (
          <Button type="button" size="lg" variant="outline" disabled={pending} onClick={() => save(null)} className="h-11 gap-2 text-destructive hover:text-destructive">
            <Trash2 className="size-4" /> Remove
          </Button>
        )}
        <Button type="submit" size="lg" disabled={pending || !valid} className="h-11 flex-1">
          {pending ? <Loader2 className="size-4 animate-spin" /> : row.limit !== null ? "Save limit" : "Set budget"}
        </Button>
      </div>
    </form>
  );
}
