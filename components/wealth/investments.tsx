"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { deleteInvestment, saveInvestment } from "@/app/actions/wealth";
import { formatINR } from "@/lib/format";
import { INVESTMENT_KINDS, type InvestmentKind } from "@/lib/wealth";
import { cn } from "@/lib/utils";
import type { Investment } from "@/lib/types";

function NumberField({ id, label, value, onChange, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</label>
      <div className="flex h-11 items-center gap-1 rounded-lg border bg-card px-3 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
        <span className="text-muted-foreground">₹</span>
        <input id={id} inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 11))} placeholder="0" className="num w-full bg-transparent font-semibold outline-none" />
      </div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function InvestmentForm({ inv, onDone }: { inv?: Investment; onDone: () => void }) {
  const [name, setName] = useState(inv?.name ?? "");
  const [kind, setKind] = useState<InvestmentKind>(inv?.kind ?? "sip");
  const [monthly, setMonthly] = useState(inv?.monthly ? String(inv.monthly) : "");
  const [invested, setInvested] = useState(inv?.invested ? String(Math.round(inv.invested)) : "");
  const [current, setCurrent] = useState(inv?.currentValue ? String(Math.round(inv.currentValue)) : "");
  const [startedOn, setStartedOn] = useState(inv?.startedOn ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);

  function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    start(async () => {
      const res = await saveInvestment(inv?.id ?? null, {
        name,
        kind,
        monthly: Number(monthly || 0),
        invested: Number(invested || 0),
        currentValue: Number(current || invested || 0),
        startedOn: startedOn || null,
      });
      if (!res.ok) return setError(res.error);
      toast.success(inv ? "Investment updated" : `Added ${name.trim()}`, { description: res.preview ? "Preview mode: not stored" : undefined });
      onDone();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="i-name" className="mb-1.5 block text-xs font-medium text-muted-foreground">Name</label>
        <input id="i-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="UTI Nifty 50 index fund" className="h-11 w-full rounded-lg border bg-card px-3 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30" />
      </div>
      <div>
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">Type</p>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(INVESTMENT_KINDS) as InvestmentKind[]).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn("rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground", kind === k && "border-primary bg-accent text-accent-foreground")}>
              {INVESTMENT_KINDS[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <NumberField id="i-monthly" label="Monthly amount" value={monthly} onChange={setMonthly} hint="0 if it's one-time" />
        <div>
          <label htmlFor="i-start" className="mb-1.5 block text-xs font-medium text-muted-foreground">Started on</label>
          <input id="i-start" type="date" value={startedOn} onChange={(e) => setStartedOn(e.target.value)} className="h-11 w-full rounded-lg border bg-card px-3 outline-none focus-visible:border-ring" />
        </div>
        <NumberField id="i-invested" label="Total put in so far" value={invested} onChange={setInvested} />
        <NumberField id="i-current" label="Current value" value={current} onChange={setCurrent} hint="From your app or statement" />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        {inv && (
          <Button
            type="button"
            size="lg"
            variant="outline"
            disabled={pending}
            onBlur={() => setConfirm(false)}
            onClick={() => {
              if (!confirm) return setConfirm(true);
              start(async () => {
                const res = await deleteInvestment(inv.id);
                toast(res.ok ? (res.preview ? "Deleted (preview mode: not stored)" : `Deleted ${inv.name}`) : res.error);
                if (res.ok) onDone();
              });
            }}
            className={cn("h-11 text-destructive hover:text-destructive", confirm ? "px-3" : "w-11 px-0")}
            aria-label={confirm ? "Confirm delete" : "Delete investment"}
          >
            <Trash2 className="size-4" /> {confirm && "Tap again"}
          </Button>
        )}
        <Button type="submit" size="lg" disabled={pending} className="h-11 flex-1">
          {pending ? <Loader2 className="size-4 animate-spin" /> : inv ? "Save changes" : "Add investment"}
        </Button>
      </div>
    </form>
  );
}

export function Investments({ items }: { items: Investment[] }) {
  const [sheet, setSheet] = useState<{ inv?: Investment } | null>(null);
  const invested = items.reduce((s, i) => s + i.invested, 0);
  const current = items.reduce((s, i) => s + i.currentValue, 0);
  const monthly = items.reduce((s, i) => s + i.monthly, 0);
  const gain = current - invested;
  const gainPct = invested > 0 ? (gain / invested) * 100 : 0;

  return (
    <div className="space-y-4">
      {items.length > 0 ? (
        <>
          <dl className="grid grid-cols-3 gap-3">
            <div><dt className="text-xs text-muted-foreground">Current value</dt><dd className="num text-lg font-semibold">{formatINR(Math.round(current))}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Gain</dt><dd className={cn("num text-lg font-semibold", gain >= 0 ? "text-income" : "text-spend")}>{gain >= 0 ? "+" : "−"}{formatINR(Math.abs(Math.round(gain)))} <span className="text-xs font-normal">({gainPct.toFixed(1)}%)</span></dd></div>
            <div><dt className="text-xs text-muted-foreground">Every month</dt><dd className="num text-lg font-semibold">{formatINR(monthly)}</dd></div>
          </dl>
          <ul className="divide-y rounded-xl border">
            {items.map((i) => {
              const g = i.currentValue - i.invested;
              return (
                <li key={i.id}>
                  <button type="button" onClick={() => setSheet({ inv: i })} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-secondary/60">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{i.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {INVESTMENT_KINDS[i.kind]}{i.monthly > 0 && ` · ${formatINR(i.monthly)}/month`}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="num block font-semibold">{formatINR(Math.round(i.currentValue))}</span>
                      <span className={cn("num block text-xs", g >= 0 ? "text-income" : "text-spend")}>
                        {g >= 0 ? "+" : "−"}{formatINR(Math.abs(Math.round(g)))}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted-foreground">Tap an investment to update its current value from your app or statement.</p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Track your SIPs, PPF, FDs and more here. Update the current value now and then from your investment app.
        </p>
      )}
      <Button variant="outline" className="gap-2" onClick={() => setSheet({})}>
        <Plus className="size-4" /> Add investment
      </Button>
      <ResponsiveSheet open={sheet !== null} onOpenChange={(o) => !o && setSheet(null)} title={sheet?.inv ? sheet.inv.name : "Add investment"}>
        {sheet && <InvestmentForm key={sheet.inv?.id ?? "new"} inv={sheet.inv} onDone={() => setSheet(null)} />}
      </ResponsiveSheet>
    </div>
  );
}
