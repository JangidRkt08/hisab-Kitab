import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Money } from "@/components/money";
import { Skeleton } from "@/components/ui/skeleton";
import { MonthlyChart } from "@/components/insights/monthly-chart";
import { CalloutCards, CategoryCompare, WeekdayBars } from "@/components/insights/parts";
import { MonthSwitcher } from "@/components/transactions/month-switcher";
import { TransactionList } from "@/components/transactions/transaction-list";
import { getInsights } from "@/lib/data/insights";
import { currentMonth, isMonth, monthLabel } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Insights" };

type SearchParams = PageProps<"/insights">["searchParams"];

export default function InsightsPage({ searchParams }: PageProps<"/insights">) {
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Insights</h1>
      <Suspense fallback={<InsightsSkeleton />}>
        <InsightsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function InsightsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading insights">
      <Skeleton className="h-9 w-56 rounded-full" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  );
}

function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card p-5 sm:p-6", className)}>
      <h2 className="mb-4 font-heading text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

async function InsightsContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  await connection();
  const now = currentMonth();
  const month = isMonth(sp.month) && sp.month <= now ? sp.month : now;
  const d = await getInsights(month);

  const prevName = monthLabel(d.prev).split(" ")[0];
  const beforeLabel = d.isCurrent ? `${prevName.slice(0, 3)} (to ${d.cutoff}th)` : prevName;
  const hasData = d.months.some((m) => m.spent > 0);

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} current={now} params={{ month }} basePath="/insights" />

      {!hasData ? (
        <p className="rounded-xl border border-dashed bg-card/60 px-6 py-12 text-center text-sm text-muted-foreground">
          Insights appear after a few weeks of entries. Keep adding expenses and check back.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-x-10 gap-y-3">
            <div>
              <p className="text-sm text-muted-foreground">{d.isCurrent ? `Spent so far in ${monthLabel(month).split(" ")[0]}` : `Spent in ${monthLabel(month)}`}</p>
              <p className="text-5xl"><Money amount={d.spent} /></p>
            </div>
            <dl className="flex gap-8 text-sm">
              <div>
                <dt className="text-muted-foreground">{d.isCurrent ? `${prevName} by day ${d.cutoff}` : prevName}</dt>
                <dd className="text-lg"><Money amount={d.prevSpent} tone="muted" /></dd>
              </div>
              {d.shared > 0 && (
                <div>
                  <dt className="text-muted-foreground">Shared with friends</dt>
                  <dd className="text-lg"><Money amount={d.shared} tone="pending" /></dd>
                </div>
              )}
            </dl>
          </div>

          <CalloutCards callouts={d.callouts} />

          <Card title="Last 6 months">
            <MonthlyChart months={d.months} selected={month} avg={d.avgSpent} />
          </Card>

          <Card title={`By category vs ${d.isCurrent ? `${prevName} (same days)` : prevName}`}>
            <CategoryCompare categories={d.categories} beforeLabel={beforeLabel} month={month} />
          </Card>

          <div className="grid items-start gap-4 md:grid-cols-2">
            <Card title="Which days cost most">
              <WeekdayBars days={d.weekdays} />
            </Card>
            <Card title="Biggest spends">
              {d.biggest.length ? (
                <TransactionList rows={d.biggest} today={d.today} filtered={false} bare />
              ) : (
                <p className="text-sm text-muted-foreground">No expenses this month.</p>
              )}
              {d.repeats.length > 0 && (
                <div className="mt-5 border-t pt-4">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Repeated this month</p>
                  <ul className="space-y-1.5 text-sm">
                    {d.repeats.map((r) => (
                      <li key={r.note} className="flex justify-between gap-3">
                        <span className="truncate">{r.note} <span className="text-muted-foreground">× {r.count}</span></span>
                        <span className="num font-semibold">{formatINR(r.total)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
