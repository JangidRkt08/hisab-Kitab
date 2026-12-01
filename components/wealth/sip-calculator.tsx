"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { formatINR, formatINRCompact } from "@/lib/format";
import { ASSUMPTIONS, inTodaysMoney, sipProjection, type ProjectionPoint } from "@/lib/wealth";
import { cn } from "@/lib/utils";

const RATES = [
  { label: `PPF ${ASSUMPTIONS.ppfRate}%`, value: ASSUMPTIONS.ppfRate },
  { label: `Index fund ${ASSUMPTIONS.indexFundRate}%`, value: ASSUMPTIONS.indexFundRate },
  { label: "Optimistic 13%", value: 13 },
];

function Slider({ id, label, value, min, max, step, onChange, display }: {
  id: string; label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; display: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm text-muted-foreground">{label}</label>
        <span className="num text-sm font-semibold">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-[var(--primary)]"
      />
    </div>
  );
}

function Tip({ active, payload }: TooltipContentProps<number, string>) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as ProjectionPoint;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium">After {p.year} {p.year === 1 ? "year" : "years"}</p>
      <p className="flex gap-3"><span className="text-muted-foreground">Value</span><span className="num ml-auto font-semibold">{formatINR(p.value)}</span></p>
      <p className="flex gap-3"><span className="text-muted-foreground">You put in</span><span className="num ml-auto font-semibold">{formatINR(p.invested)}</span></p>
    </div>
  );
}

/** What a monthly SIP could grow to — with yearly step-up and today's-money view. */
export function SipCalculator({ defaultMonthly }: { defaultMonthly: number }) {
  const [monthly, setMonthly] = useState(Math.max(500, Math.min(defaultMonthly || 2000, 50000)));
  const [years, setYears] = useState(15);
  const [rate, setRate] = useState(ASSUMPTIONS.indexFundRate);
  const [stepUp, setStepUp] = useState(10);

  const result = useMemo(() => sipProjection({ monthly, years, rate, stepUp }), [monthly, years, rate, stepUp]);
  const today = inTodaysMoney(result.value, years);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_1fr]">
      <div className="space-y-5">
        <Slider id="sip-m" label="Monthly SIP" value={monthly} min={500} max={50000} step={500} onChange={setMonthly} display={formatINR(monthly)} />
        <Slider id="sip-y" label="For" value={years} min={1} max={30} step={1} onChange={setYears} display={`${years} ${years === 1 ? "year" : "years"}`} />
        <div>
          <p className="mb-1.5 text-sm text-muted-foreground">Expected return a year</p>
          <div className="flex flex-wrap gap-1.5">
            {RATES.map((r) => (
              <button
                key={r.value}
                type="button"
                aria-pressed={rate === r.value}
                onClick={() => setRate(r.value)}
                className={cn("rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground", rate === r.value && "border-primary bg-accent text-accent-foreground")}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-sm text-muted-foreground">Raise the SIP every year by</p>
          <div className="flex gap-1.5">
            {[0, 5, 10].map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={stepUp === v}
                onClick={() => setStepUp(v)}
                className={cn("rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground", stepUp === v && "border-primary bg-accent text-accent-foreground")}
              >
                {v === 0 ? "No step-up" : `${v}%`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="min-w-0 space-y-4">
        <dl className="grid grid-cols-3 gap-3">
          <div>
            <dt className="text-xs text-muted-foreground">You put in</dt>
            <dd className="num text-lg font-semibold">{formatINR(result.invested)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Could grow to</dt>
            <dd className="num text-lg font-semibold text-income">{formatINR(result.value)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">In today&apos;s money</dt>
            <dd className="num text-lg font-semibold">{formatINR(today)}</dd>
          </div>
        </dl>
        <figure>
          <figcaption className="mb-2 flex gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-save" aria-hidden /> Value</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-baseline" aria-hidden /> You put in</span>
          </figcaption>
          <div className="h-52 w-full" aria-hidden>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={result.points} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="year" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v: number) => `${v}y`} interval="preserveStartEnd" />
                <YAxis width={52} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(v: number) => (v === 0 ? "₹0" : formatINRCompact(v))} />
                <Tooltip cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} content={(p) => <Tip {...(p as TooltipContentProps<number, string>)} />} />
                <Area dataKey="value" type="monotone" stroke="var(--save)" strokeWidth={2} fill="var(--save)" fillOpacity={0.15} isAnimationActive={false} />
                <Area dataKey="invested" type="monotone" stroke="var(--baseline)" strokeWidth={2} fill="var(--baseline)" fillOpacity={0.25} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </figure>
        <p className="text-xs text-muted-foreground">
          Estimates, not promises: markets go up and down, and returns aren&apos;t guaranteed. &quot;Today&apos;s money&quot; assumes {ASSUMPTIONS.inflation}% yearly inflation.
        </p>
      </div>
    </div>
  );
}
