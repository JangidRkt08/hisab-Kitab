"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { formatINR, formatINRCompact } from "@/lib/format";
import { monthLabel } from "@/lib/dates";

type Point = { day: number; thisMonth: number | null; lastMonth: number | null };

function ChartTooltip({ active, payload, label, month, prev }: TooltipContentProps<number, string> & { month: string; prev: string }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as Point;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium">By day {label}</p>
      {p.thisMonth !== null && (
        <p className="flex items-center gap-2">
          <span className="h-0.5 w-3 rounded bg-foreground" aria-hidden />
          <span className="text-muted-foreground">{monthLabel(month, { short: true })}</span>
          <span className="num ml-auto font-semibold">{formatINR(p.thisMonth)}</span>
        </p>
      )}
      {p.lastMonth !== null && (
        <p className="flex items-center gap-2">
          <span className="h-0.5 w-3 rounded border-t-2 border-dashed border-baseline" aria-hidden />
          <span className="text-muted-foreground">{monthLabel(prev, { short: true })}</span>
          <span className="num ml-auto font-semibold">{formatINR(p.lastMonth)}</span>
        </p>
      )}
    </div>
  );
}

/** Running total of spending through the month, against last month as a dashed baseline. */
export function SpendTrendChart({ data, month, prev, day }: { data: Point[]; month: string; prev: string; day: number }) {
  const ticks = [1, 8, 15, 22, 29].filter((t) => t <= data.length);
  const today = data[day - 1];

  return (
    <figure className="space-y-3">
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-foreground" aria-hidden /> {monthLabel(month)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-baseline" aria-hidden /> {monthLabel(prev)}
        </span>
      </figcaption>
      <div className="h-56 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="day"
              ticks={ticks}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickMargin={8}
            />
            <YAxis
              width={48}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickFormatter={(v: number) => (v === 0 ? "₹0" : formatINRCompact(v))}
            />
            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1, strokeDasharray: "3 3" }}
              content={(props) => <ChartTooltip {...(props as TooltipContentProps<number, string>)} month={month} prev={prev} />}
            />
            <Line
              dataKey="lastMonth"
              stroke="var(--baseline)"
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 4, fill: "var(--baseline)", stroke: "var(--card)", strokeWidth: 2 }}
              isAnimationActive={false}
              connectNulls={false}
            />
            <Line
              dataKey="thisMonth"
              stroke="var(--foreground)"
              strokeWidth={2}
              strokeLinecap="round"
              dot={(props: { cx?: number; cy?: number; index?: number }) =>
                props.index === day - 1 && props.cx != null && props.cy != null ? (
                  <circle key="today" cx={props.cx} cy={props.cy} r={4.5} fill="var(--foreground)" stroke="var(--card)" strokeWidth={2} />
                ) : (
                  <g key={`d-${props.index}`} />
                )
              }
              activeDot={{ r: 5, fill: "var(--foreground)", stroke: "var(--card)", strokeWidth: 2 }}
              isAnimationActive={false}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {/* Screen-reader summary in place of the plot */}
      <p className="sr-only">
        By day {day}, you spent {formatINR(today?.thisMonth ?? 0)} this month
        {today?.lastMonth != null ? ` compared with ${formatINR(today.lastMonth)} by the same day last month` : ""}.
      </p>
    </figure>
  );
}
