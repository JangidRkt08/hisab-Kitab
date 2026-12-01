"use client";

import { useEffect } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { recordNetWorth } from "@/app/actions/wealth";
import { formatINR, formatINRCompact } from "@/lib/format";
import { monthLabel } from "@/lib/dates";

type Point = { month: string; total: number };

function Tip({ active, payload }: TooltipContentProps<number, string>) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as Point;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{monthLabel(p.month)}</p>
      <p className="num font-semibold">{formatINR(p.total)}</p>
    </div>
  );
}

/** Saves this month's data point when the page opens, then charts the history. */
export function NetWorthChart({ points, record }: { points: Point[]; record: boolean }) {
  useEffect(() => {
    if (record) void recordNetWorth();
  }, [record]);

  if (points.length < 2) {
    return <p className="text-sm text-muted-foreground">Your net worth is saved each month. The trend line appears from next month.</p>;
  }
  const data = points.map((p) => ({ ...p, label: monthLabel(p.month, { short: true }).split(" ")[0] }));
  return (
    <figure>
      <div className="h-36 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
            <YAxis width={48} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v: number) => formatINRCompact(v)} domain={["auto", "auto"]} />
            <Tooltip cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} content={(p) => <Tip {...(p as TooltipContentProps<number, string>)} />} />
            <Area dataKey="total" type="monotone" stroke="var(--save)" strokeWidth={2} fill="var(--save)" fillOpacity={0.12} dot={{ r: 3, fill: "var(--save)", stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        Net worth by month: {points.map((p) => `${monthLabel(p.month)} ${formatINR(p.total)}`).join(", ")}
      </figcaption>
    </figure>
  );
}
