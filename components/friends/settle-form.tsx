import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { recordSettlement } from "@/app/actions/friends";
import { ACCOUNT_ICONS } from "@/lib/category-icons";
import { todayISO } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Account } from "@/lib/types";

type Direction = "they-paid" | "i-paid";

/** Amount as typed text: "1885" or "942.50". */
const asText = (n: number) => (n ? (Number.isInteger(n) ? String(n) : n.toFixed(2)) : "");

function Pill({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
        selected && "border-primary bg-accent text-accent-foreground hover:text-accent-foreground"
      )}
    >
      {children}
    </button>
  );
}

/**
 * Record money that changed hands with a friend — in full, half or any amount.
 * Just bookkeeping: pay however you like; whatever isn't settled carries forward.
 * Settlements don't count as spending (your share was counted when the expense was added).
 */
export function SettleForm({
  friend,
  balance,
  accounts,
  onDone,
}: {
  friend: { id: string; name: string };
  balance: number;
  accounts: Account[];
  onDone: () => void;
}) {
  const [direction, setDirection] = useState<Direction>(balance < 0 ? "i-paid" : "they-paid");
  const outstanding = direction === "they-paid" ? Math.max(balance, 0) : Math.max(-balance, 0);
  const [amountText, setAmountText] = useState(asText(outstanding));
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? null);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const amount = Number(amountText);
  const valid = Number.isFinite(amount) && amount > 0;
  const remaining = Math.round((outstanding - (valid ? amount : 0)) * 100) / 100;

  function changeDirection(d: Direction) {
    setDirection(d);
    const out = d === "they-paid" ? Math.max(balance, 0) : Math.max(-balance, 0);
    setAmountText(asText(out));
  }

  function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valid) return setError("Enter an amount above ₹0");
    start(async () => {
      const res = await recordSettlement({
        friendId: friend.id,
        amount: direction === "they-paid" ? amount : -amount,
        accountId,
        settledOn: date,
        note,
      });
      if (!res.ok) return setError(res.error);
      toast.success(
        direction === "they-paid" ? `${friend.name} paid you ${formatINR(amount)}` : `You paid ${friend.name} ${formatINR(amount)}`,
        { description: res.preview ? "Preview mode: not stored" : undefined }
      );
      onDone();
    });
  }


  return (
    <form onSubmit={submit} className="space-y-5">
      <div role="radiogroup" aria-label="Who paid" className="grid grid-cols-2 rounded-full bg-secondary p-1 text-sm font-medium">
        {(
          [
            ["they-paid", `${friend.name} paid me`],
            ["i-paid", `I paid ${friend.name}`],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={direction === value}
            onClick={() => changeDirection(value)}
            className={cn(
              "truncate rounded-full px-3 py-1.5 text-muted-foreground transition-colors",
              direction === value && "bg-card text-foreground shadow-sm"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="s-amount" className="mb-1.5 block text-xs font-medium text-muted-foreground">Amount</label>
        <div className="flex items-baseline gap-1 rounded-xl border bg-card px-4 py-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
          <span className="text-2xl text-muted-foreground">₹</span>
          <input
            id="s-amount"
            inputMode="decimal"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1"))}
            placeholder="0"
            className="num w-full bg-transparent text-3xl font-semibold outline-none"
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {outstanding > 0 && (
            <>
              <Pill selected={amount === outstanding} onClick={() => setAmountText(asText(outstanding))}>Full {formatINR(outstanding)}</Pill>
              {outstanding >= 2 && (
                <Pill selected={amount === Math.round(outstanding * 50) / 100} onClick={() => setAmountText(asText(Math.round(outstanding * 50) / 100))}>
                  Half
                </Pill>
              )}
            </>
          )}
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {outstanding > 0 && valid
              ? remaining > 0
                ? `${formatINR(remaining)} stays pending and carries forward`
                : remaining < 0
                  ? `${formatINR(-remaining)} more than pending`
                  : "Clears the balance"
              : null}
          </span>
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">{direction === "they-paid" ? "Received in" : "Paid with"}</p>
        <div className="flex flex-wrap gap-2">
          {accounts.map((a) => {
            const Icon = ACCOUNT_ICONS[a.kind];
            return (
              <Pill key={a.id} selected={a.id === accountId} onClick={() => setAccountId(a.id)}>
                <Icon className="size-4" /> {a.name}
              </Pill>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-3">
        <div>
          <label htmlFor="s-date" className="mb-1.5 block text-xs font-medium text-muted-foreground">Date</label>
          <input
            id="s-date"
            type="date"
            value={date}
            max={todayISO()}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-10 rounded-lg border bg-card px-3 text-sm outline-none focus-visible:border-ring"
          />
        </div>
        <div>
          <label htmlFor="s-note" className="mb-1.5 block text-xs font-medium text-muted-foreground">Note</label>
          <input
            id="s-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder="Optional"
            className="h-10 w-full rounded-lg border bg-card px-3 text-sm outline-none focus-visible:border-ring"
          />
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="space-y-2">
        <Button type="submit" size="lg" disabled={pending || !valid} className="h-11 w-full">
          {pending ? <Loader2 className="size-4 animate-spin" /> : `Record ${valid ? formatINR(amount) : ""} settlement`}
        </Button>
      </div>
    </form>
  );
}
