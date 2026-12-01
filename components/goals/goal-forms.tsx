import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { moveMoney, saveGoal } from "@/app/actions/goals";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Goal } from "@/lib/types";

const IDEAS = ["Trip", "New phone", "Laptop", "Bike", "Festival shopping", "Course", "Gift for parents"];

function AmountInput({ id, label, value, onChange, autoFocus }: { id: string; label: string; value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</label>
      <div className="flex items-baseline gap-1 rounded-xl border bg-card px-4 py-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
        <span className="text-xl text-muted-foreground">₹</span>
        <input
          id={id}
          inputMode="numeric"
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 10))}
          placeholder="0"
          className="num w-full bg-transparent text-2xl font-semibold outline-none"
        />
      </div>
    </div>
  );
}

/** Create or edit a goal. */
export function GoalForm({
  goal,
  preset,
  showIdeas,
  onDone,
}: {
  goal?: Goal;
  preset?: Partial<Goal>;
  showIdeas?: boolean;
  onDone: () => void;
}) {
  const base = goal ?? preset ?? {};
  const [name, setName] = useState(base.name ?? "");
  const [target, setTarget] = useState(base.target ? String(Math.round(base.target)) : "");
  const [saved, setSaved] = useState(base.saved ? String(Math.round(base.saved)) : "");
  const [deadline, setDeadline] = useState(base.deadline ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isEF = Boolean(base.isEmergencyFund);

  function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    start(async () => {
      const res = await saveGoal(goal?.id ?? null, {
        name,
        target: Number(target),
        saved: Number(saved || 0),
        deadline: deadline || null,
        isEmergencyFund: isEF,
      });
      if (!res.ok) return setError(res.error);
      toast.success(goal ? "Goal updated" : `Goal added: ${name.trim()}`, { description: res.preview ? "Preview mode: not stored" : undefined });
      onDone();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="g-name" className="mb-1.5 block text-xs font-medium text-muted-foreground">Goal</label>
        <input
          id="g-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          autoFocus={!isEF && !goal}
          placeholder="Goa trip, new phone…"
          className="h-11 w-full rounded-lg border bg-card px-3 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        />
        {showIdeas && !name && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {IDEAS.map((idea) => (
              <button key={idea} type="button" onClick={() => setName(idea)} className="rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground">
                {idea}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <AmountInput id="g-target" label="Target" value={target} onChange={setTarget} autoFocus={isEF && !goal} />
        <AmountInput id="g-saved" label="Already saved" value={saved} onChange={setSaved} />
      </div>
      {!isEF && (
        <div>
          <label htmlFor="g-deadline" className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Target date <span className="font-normal">(optional)</span>
          </label>
          <input
            id="g-deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="h-11 w-full rounded-lg border bg-card px-3 outline-none focus-visible:border-ring"
          />
          <p className="mt-1 text-xs text-muted-foreground">With a date, Paisa tells you how much to save each month.</p>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" size="lg" disabled={pending} className="h-11 w-full">
        {pending ? <Loader2 className="size-4 animate-spin" /> : goal ? "Save changes" : isEF ? "Start emergency fund" : "Add goal"}
      </Button>
    </form>
  );
}

/** Put money into a goal, or take some out. */
export function MoveMoneyForm({ goal, mode: initialMode, suggestion, onDone }: { goal: Goal; mode: "add" | "out"; suggestion?: number; onDone: () => void }) {
  const [mode, setMode] = useState(initialMode);
  const [amount, setAmount] = useState(initialMode === "add" && suggestion ? String(suggestion) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const value = Number(amount);

  function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!value) return setError("Enter an amount above ₹0");
    start(async () => {
      const res = await moveMoney(goal.id, mode === "add" ? value : -value);
      if (!res.ok) return setError(res.error);
      toast.success(mode === "add" ? `Added ${formatINR(value)} to ${goal.name}` : `Took ${formatINR(value)} out of ${goal.name}`, {
        description: res.preview ? "Preview mode: not stored" : undefined,
      });
      onDone();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div role="radiogroup" aria-label="Add or take out" className="grid grid-cols-2 rounded-full bg-secondary p-1 text-sm font-medium">
        {(
          [
            ["add", "Add money"],
            ["out", "Take out"],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={mode === v}
            onClick={() => setMode(v)}
            className={cn("rounded-full py-1.5 text-muted-foreground", mode === v && "bg-card text-foreground shadow-sm")}
          >
            {l}
          </button>
        ))}
      </div>
      <AmountInput id="m-amount" label="Amount" value={amount} onChange={setAmount} autoFocus />
      <p className="num text-sm text-muted-foreground">
        Saved now {formatINR(goal.saved)}
        {value > 0 && <> → {formatINR(Math.max(goal.saved + (mode === "add" ? value : -value), 0))}</>}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" size="lg" disabled={pending} className="h-11 w-full">
        {pending ? <Loader2 className="size-4 animate-spin" /> : mode === "add" ? "Add to goal" : "Take out"}
      </Button>
    </form>
  );
}
