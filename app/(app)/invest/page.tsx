import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Ban } from "lucide-react";
import { Money } from "@/components/money";
import { Skeleton } from "@/components/ui/skeleton";
import { Investments } from "@/components/wealth/investments";
import { Ladder, type LadderStep } from "@/components/wealth/ladder";
import { NetWorthChart } from "@/components/wealth/net-worth";
import { SipCalculator } from "@/components/wealth/sip-calculator";
import { getGoals, getMonthlyEssentials } from "@/lib/data/goals";
import { computeNetWorth, getInvestments, getMonthlySurplus, getNetWorthHistory } from "@/lib/data/wealth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { formatINR } from "@/lib/format";
import { ASSUMPTIONS } from "@/lib/wealth";
import { cn } from "@/lib/utils";
import { FEATURES } from "@/lib/features";
import { Lock } from "lucide-react";

export const metadata: Metadata = { title: "Grow wealth" };

export default function InvestPage() {
  if (!FEATURES.growWealth) return <Locked />;
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Grow wealth</h1>
        <p className="max-w-prose text-muted-foreground">A simple order that works on an Indian salary, even a small one.</p>
      </div>
      <Suspense fallback={<WealthSkeleton />}>
        <WealthContent />
      </Suspense>
    </div>
  );
}

function Locked() {
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Grow wealth</h1>
      <section className="flex items-start gap-4 rounded-xl border border-dashed bg-card/60 p-6 sm:p-8">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
          <Lock className="size-5" />
        </span>
        <div className="space-y-1">
          <p className="font-medium">Being reworked</p>
          <p className="max-w-prose text-sm text-muted-foreground">
            This section is locked for now while it&apos;s being redesigned. Your goals and emergency fund are in Goals.
          </p>
        </div>
      </section>
    </div>
  );
}

function WealthSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  );
}

function Card({ title, children, className, action }: { title: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("rounded-xl border bg-card p-5 sm:p-6", className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-heading text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const round100 = (n: number) => Math.round(n / 100) * 100;

async function WealthContent() {
  await connection();
  const [goals, essentials, investments, surplus, worth, history] = await Promise.all([
    getGoals(),
    getMonthlyEssentials(),
    getInvestments(),
    getMonthlySurplus(),
    computeNetWorth(),
    getNetWorthHistory(),
  ]);

  const ef = goals.find((g) => g.isEmergencyFund);
  const efTarget3 = essentials.amount * 3;
  const efDone = Boolean(ef && efTarget3 > 0 && ef.saved >= efTarget3);
  const hasSip = investments.some((i) => i.kind === "sip" && i.monthly > 0);
  const hasSafeLongTerm = investments.some((i) => i.kind === "ppf" || i.kind === "nps");
  const sipMonthly = investments.filter((i) => i.kind === "sip").reduce((s, i) => s + i.monthly, 0);

  // Where this month's spare money should go
  const spare = surplus.surplus;
  const split = efDone
    ? [
        { label: "Index fund SIP", amount: round100(spare * 0.7) },
        { label: "PPF / NPS", amount: round100(spare * 0.3) },
      ]
    : [
        { label: "Emergency fund", amount: round100(spare * 0.6) },
        { label: "Index fund SIP", amount: round100(spare * 0.4) },
      ];

  const steps: LadderStep[] = [
    {
      key: "ef",
      title: "Emergency fund: 3 months of essentials",
      why: "Comes before any investing, so a job loss or hospital bill never forces you to borrow or sell at a loss.",
      mode: "auto",
      done: efDone,
      progress: ef && efTarget3 > 0 ? `${formatINR(ef.saved)} of ${formatINR(efTarget3)}` : undefined,
      href: "/goals",
      cta: ef ? "Add to it" : "Start it",
    },
    {
      key: "health",
      title: "Health insurance of your own",
      why: "One hospital stay can wipe out years of savings. A personal ₹5–10 lakh cover stays with you even if you change jobs.",
      mode: "manual",
    },
    {
      key: "term",
      title: "Term life insurance",
      why: "Only if someone depends on your income. A pure term plan for 10–15× your yearly income. Skip ULIPs and endowment plans.",
      mode: "manual",
      optional: true,
    },
    {
      key: "sip",
      title: "Start a Nifty 50 index fund SIP",
      why: "Low cost (about 0.1–0.2% a year), no fund-picking, and it grows with India's top 50 companies. Even ₹500 a month is a start.",
      mode: "auto",
      done: hasSip,
      progress: hasSip ? `${formatINR(sipMonthly)} a month` : spare > 0 ? `Suggested: ${formatINR(Math.max(500, round100(spare * (efDone ? 0.7 : 0.4))))} a month` : undefined,
    },
    {
      key: "ppf",
      title: "Add a safe long-term bucket: PPF or NPS",
      why: `PPF pays ${ASSUMPTIONS.ppfRate}% (government-backed, tax-free returns, 15-year lock-in). If your employer offers NPS, use it: their contribution cuts tax even under the new regime.`,
      mode: "auto",
      done: hasSafeLongTerm,
    },
    {
      key: "stepup",
      title: "Raise your SIP by 10% with every hike",
      why: "Small yearly increases make a big difference. Use the calculator below to see how much.",
      mode: "manual",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Net worth */}
      <section className="grid gap-6 rounded-xl border bg-card p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-3">
          <div>
            <p className="text-sm text-muted-foreground">What you&apos;ve built</p>
            <p className="text-4xl"><Money amount={worth.total} tone={worth.total < 0 ? "spend" : "income"} /></p>
          </div>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Goals & emergency fund</dt><dd className="num font-medium">{formatINR(worth.parts.goals)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Investments</dt><dd className="num font-medium">{formatINR(worth.parts.investments)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Friends (owed to you − you owe)</dt><dd className="num font-medium">{formatINR(worth.parts.friends)}</dd></div>
          </dl>
          <p className="text-xs text-muted-foreground">Counts what you track in Paisa. Bank balance and cash in hand aren&apos;t included.</p>
        </div>
        <div className="min-w-0">
          {history.ready ? (
            <NetWorthChart points={history.points} record={isSupabaseConfigured} />
          ) : (
            <p className="rounded-lg bg-pending-soft px-3 py-2.5 text-sm">
              To track net worth over time, run <code className="font-mono text-xs">supabase/migrations/0002_net_worth.sql</code> once in the Supabase SQL Editor.
            </p>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card title="The order to grow money">
          <Ladder steps={steps} />
        </Card>

        <div className="space-y-6">
          <Card title="Your spare money each month">
            {spare > 0 ? (
              <>
                <p className="text-4xl"><Money amount={spare} /></p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {surplus.basis === "history"
                    ? "Average left over after spending, last 3 months."
                    : "20% of your take-home pay, until there's spending history."}
                </p>
                <ul className="mt-4 space-y-2">
                  {split.map((s) => (
                    <li key={s.label} className="flex items-center justify-between gap-3 rounded-lg bg-secondary/60 px-3 py-2 text-sm">
                      <span>{s.label}</span>
                      <span className="num font-semibold">{formatINR(s.amount)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted-foreground">
                  {efDone ? "Emergency fund is covered, so most of it can go to long-term growth." : "Until the emergency fund covers 3 months, more goes there first."}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Nothing left over yet. Record your income and a month of expenses, or set your take-home pay in Budgets, to see what you can put aside.
              </p>
            )}
          </Card>

          <Card title="Skip these">
            <ul className="space-y-2 text-sm">
              {[
                "Insurance plans sold as investments (ULIPs, endowment, money-back)",
                "Stock tips, F&O trading and \"guaranteed return\" schemes",
                "Borrowing or using a credit card EMI to invest",
                "Stopping your SIP when markets fall. That's when units are cheapest.",
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <Ban className="mt-0.5 size-4 shrink-0 text-spend" aria-hidden />
                  <span className="text-muted-foreground">{t}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card title="Your investments">
        <Investments items={investments} />
      </Card>

      <Card title="SIP calculator">
        <SipCalculator defaultMonthly={sipMonthly || round100(spare * 0.4) || 2000} />
      </Card>

      <p className="text-xs text-muted-foreground">
        For learning, not financial advice. Rates as of {ASSUMPTIONS.asOf}: PPF {ASSUMPTIONS.ppfRate}% (reviewed every quarter). Under the
        new tax regime, PPF and ELSS don&apos;t reduce your tax (80C is only in the old regime). Compare both regimes for your salary before
        choosing.
      </p>
    </div>
  );
}
