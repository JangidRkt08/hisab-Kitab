"use client";

import { useRouter } from "next/navigation";
import { Bar, CartesianGrid, ComposedChart, Line, Rectangle, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type BarShapeProps, type TooltipContentProps } from "recharts";
import { formatINR, formatINRCompact } from "@/lib/format";

type M = { month: string; label: string; spent: number; income: number; partial: boolean };

function Tip({ active, payload }: TooltipContentProps<number, string>) {
  if (!active || !payload?.length) return null;
  const m = payload[0].payload as M;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium">
        {m.label}
        {m.partial && <span className="font-normal text-muted-foreground"> (so far)</span>}
      </p>
      <p className="flex gap-3"><span className="text-muted-foreground">Spent</span><span className="num ml-auto font-semibold">{formatINR(m.spent)}</span></p>
      <p className="flex gap-3"><span className="text-muted-foreground">Income</span><span className="num ml-auto font-semibold">{formatINR(m.income)}</span></p>
    </div>
  );
}

/** Six months of spending (bars) against income (line) on one ₹ axis. Tap a bar to open that month. */
export function MonthlyChart({ months, selected, avg }: { months: M[]; selected: string; avg: number }) {
  const router = useRouter();
  return (
    <figure className="space-y-3">
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-foreground" aria-hidden /> Spent</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-save" aria-hidden /> Income</span>
        {avg > 0 && (
          <span className="inline-flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-baseline" aria-hidden /> 6-month average {formatINR(avg)}</span>
        )}
      </figcaption>
      <div className="h-60 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={months} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickMargin={8} />
            <YAxis
              width={48}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickFormatter={(v: number) => (v === 0 ? "₹0" : formatINRCompact(v))}
            />
            <Tooltip cursor={{ fill: "var(--secondary)", opacity: 0.6 }} content={(p) => <Tip {...(p as TooltipContentProps<number, string>)} />} />
            {avg > 0 && <ReferenceLine y={avg} stroke="var(--baseline)" strokeDasharray="5 4" strokeWidth={1.5} />}
            <Bar
              dataKey="spent"
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
              isAnimationActive={false}
              cursor="pointer"
              onClick={(d: { payload?: M }) => d.payload && router.push(`/insights?month=${d.payload.month}`, { scroll: false })}
              shape={(props: BarShapeProps) => {
                const m = props.payload as M;
                return (
                  <Rectangle
                    {...props}
                    fill={m.month === selected ? "var(--foreground)" : "var(--baseline)"}
                    fillOpacity={m.partial && m.month !== selected ? 0.6 : 1}
                  />
                );
              }}
            />
            <Line
              dataKey="income"
              stroke="var(--save)"
              strokeWidth={2}
              dot={{ r: 3.5, fill: "var(--save)", stroke: "var(--card)", strokeWidth: 2 }}
              activeDot={{ r: 5, fill: "var(--save)", stroke: "var(--card)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Spending and income by month</caption>
        <thead><tr><th>Month</th><th>Spent</th><th>Income</th></tr></thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}><td>{m.label}{m.partial ? " (so far)" : ""}</td><td>{formatINR(m.spent)}</td><td>{formatINR(m.income)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
