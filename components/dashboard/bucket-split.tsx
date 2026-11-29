import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  income: number;
  need: number;
  want: number;
  savings: number;
  targets: { need: number; want: number; savings: number };
};

const ROWS = [
  { key: "need", label: "Needs", hint: "rent, groceries, bills, travel", color: "var(--need)" },
  { key: "want", label: "Wants", hint: "eating out, shopping, fun", color: "var(--want)" },
  { key: "savings", label: "Savings", hint: "SIP + whatever is left", color: "var(--save)" },
] as const;

/**
 * Where this month's income went, against the 50/30/20 guide.
 * One stacked bar (as % of income) with target ticks, plus labelled rows —
 * identity is never carried by colour alone.
 */
export function BucketSplit({ income, need, want, savings, targets }: Props) {
  if (income <= 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Add this month&apos;s salary as income to see how it splits into needs, wants and savings.
      </p>
    );
  }
  const values = { need, want, savings: Math.max(savings, 0) };
  const pct = (v: number) => Math.round((v / income) * 100);
  const overspent = savings < 0 ? -savings : 0;
  const scale = Math.max(income, need + want); // if overspent, the bar shows the overflow
  const width = (v: number) => `${(Math.max(v, 0) / scale) * 100}%`;

  return (
    <div className="space-y-5">
      <div>
        <div className="relative flex h-3 gap-0.5 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`Needs ${pct(need)}%, wants ${pct(want)}%, savings ${pct(values.savings)}% of income`}>
          {ROWS.map((r) => (
            <span
              key={r.key}
              className="h-full first:rounded-l-full last:rounded-r-full"
              style={{ width: width(values[r.key]), background: r.color }}
              title={`${r.label}: ${formatINR(values[r.key])} (${pct(values[r.key])}%)`}
            />
          ))}
        </div>
        {/* Target ticks at 50% and 80% of income */}
        <div className="relative mt-1 h-4 text-[10px] text-muted-foreground" aria-hidden>
          {[targets.need, targets.need + targets.want].map((t) => (
            <span key={t} className="absolute -translate-x-1/2" style={{ left: `${(t / 100) * (income / scale) * 100}%` }}>
              <span className="mx-auto block h-1.5 w-px bg-muted-foreground" />
              {t}%
            </span>
          ))}
        </div>
      </div>

      <ul className="space-y-3">
        {ROWS.map((r) => {
          const actual = pct(values[r.key]);
          const target = targets[r.key];
          const isSave = r.key === "savings";
          const diff = actual - target;
          const good = isSave ? diff >= 0 : diff <= 0;
          return (
            <li key={r.key} className="flex items-center gap-3">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">
                  {r.label} <span className="num font-normal text-muted-foreground">· {formatINR(values[r.key])}</span>
                </span>
                <span className="block truncate text-xs text-muted-foreground">{r.hint}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="num block text-sm font-semibold">
                  {actual}% <span className="font-normal text-muted-foreground">/ {target}%</span>
                </span>
                <span className={cn("block text-xs", good ? "text-income" : "text-spend")}>
                  {diff === 0 ? "on target" : good ? (isSave ? `${diff}% ahead` : `${-diff}% under`) : isSave ? `${-diff}% short` : `${diff}% over`}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <Tip income={income} need={need} want={want} savings={savings} targets={targets} />
      {overspent > 0 && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          You&apos;ve spent {formatINR(overspent)} more than your income this month.
        </p>
      )}
    </div>
  );
}

/** One practical next step based on where the month stands. */
function Tip({ income, need, want, savings, targets }: Props) {
  const wantCap = (income * targets.want) / 100;
  const needCap = (income * targets.need) / 100;
  const saveGoal = (income * targets.savings) / 100;
  let text: string;
  if (savings < saveGoal && want > wantCap) {
    text = `Wants are ${formatINR(Math.round(want - wantCap))} over 30%. Trimming that would bring savings back to ${targets.savings}%.`;
  } else if (savings < saveGoal && need > needCap) {
    text = `Needs are above 50% of income. Look for one fixed cost to cut, like a plan, subscription or rent share.`;
  } else if (savings < saveGoal) {
    text = `You're ${formatINR(Math.round(saveGoal - savings))} short of saving ${targets.savings}%. Skipping one or two treats this week would close it.`;
  } else {
    const extra = Math.round(savings - saveGoal);
    text = extra >= 500
      ? `You're ${formatINR(extra)} ahead of the 20% goal. Move it into your emergency fund or SIP before it gets spent.`
      : `Right on track. Keep the savings moving into your emergency fund or SIP each month.`;
  }
  return <p className="rounded-lg bg-secondary px-3 py-2.5 text-sm text-muted-foreground">{text}</p>;
}
