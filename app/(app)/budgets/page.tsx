import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { OctagonAlert } from "lucide-react";
import { Money } from "@/components/money";
import { Skeleton } from "@/components/ui/skeleton";
import { BudgetList } from "@/components/budgets/budget-list";
import { IncomeSetting, SuggestBudgetsButton } from "@/components/budgets/plan-controls";
import { MonthSwitcher } from "@/components/transactions/month-switcher";
import { getBudgetOverview, getMonthlyIncome } from "@/lib/data/budgets";
import { currentMonth, isMonth, todayISO } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Budgets" };

type SearchParams = PageProps<"/budgets">["searchParams"];

export default function BudgetsPage({ searchParams }: PageProps<"/budgets">) {
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Budgets</h1>
      <Suspense fallback={<BudgetsSkeleton />}>
        <BudgetsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function BudgetsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading budgets">
      <Skeleton className="h-9 w-56 rounded-full" />
      <Skeleton className="h-36 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

function daysIn(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

async function BudgetsContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  await connection();
  const now = currentMonth();
  const month = isMonth(sp.month) && sp.month <= now ? sp.month : now;
  const [overview, income] = await Promise.all([getBudgetOverview(month), getMonthlyIncome()]);
  const { rows, totalLimit, totalSpentInBudgets, unbudgetedSpent } = overview;

  // Pace marker only makes sense for the month in progress.
  const isCurrent = month === now;
  const day = Number(todayISO().slice(8, 10));
  const days = daysIn(month);
  const pace = isCurrent ? (day / days) * 100 : null;
  const daysLeft = isCurrent ? days - day + 1 : null;

  const capFor = (bucket: "need" | "want") =>
    rows.filter((r) => r.limit !== null && r.category.bucket === bucket).reduce((s, r) => s + (r.limit ?? 0), 0);
  const plan = [
    { label: "Needs", target: 50, budgeted: capFor("need") },
    { label: "Wants", target: 30, budgeted: capFor("want") },
  ];

  const attention = rows.filter((r) => r.limit && r.spent / r.limit >= 0.8);
  const canSuggest = rows.some((r) => r.limit === null && r.avg3 >= 100 && r.category.bucket !== "savings");
  const left = totalLimit - totalSpentInBudgets;
  const usedPct = totalLimit ? Math.min((totalSpentInBudgets / totalLimit) * 100, 100) : 0;

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} current={now} params={{ month }} basePath="/budgets" />

      <div className="grid gap-4 md:grid-cols-2">
        {/* Overall */}
        <section className="rounded-xl border bg-card p-5 sm:p-6">
          <p className="text-sm text-muted-foreground">{isCurrent ? "Left in your budgets" : "Budgets that month"}</p>
          {totalLimit > 0 ? (
            <>
              <p className="mt-1 text-4xl"><Money amount={left} tone={left < 0 ? "spend" : "default"} /></p>
              <div className="mt-4 h-2 rounded-full bg-secondary">
                <div className={cn("h-full rounded-full", left < 0 ? "bg-spend" : usedPct >= 80 ? "bg-want" : "bg-save")} style={{ width: `${usedPct}%` }} />
              </div>
              <p className="num mt-2 text-sm text-muted-foreground">
                {formatINR(totalSpentInBudgets)} spent of {formatINR(totalLimit)}
                {unbudgetedSpent > 0 && <> · {formatINR(unbudgetedSpent)} in categories without a budget</>}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              No budgets yet. Set a monthly limit on the categories where money slips away, like food delivery or shopping.
            </p>
          )}
          {canSuggest && isCurrent && (
            <div className="mt-4">
              <SuggestBudgetsButton />
            </div>
          )}
        </section>

        {/* Plan */}
        <section className="rounded-xl border bg-card p-5 sm:p-6">
          <p className="text-sm text-muted-foreground">Monthly take-home pay</p>
          <div className="mt-1">
            <IncomeSetting income={income} />
          </div>
          {income > 0 && (
            <ul className="mt-4 space-y-2 text-sm">
              {plan.map((p) => {
                const cap = (income * p.target) / 100;
                const over = p.budgeted > cap;
                return (
                  <li key={p.label} className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      {p.label} budgets <span className="text-xs">(guide: {p.target}% = {formatINR(cap)})</span>
                    </span>
                    <span className={cn("num font-semibold", over && "text-spend")}>{formatINR(p.budgeted)}</span>
                  </li>
                );
              })}
              <li className="flex items-center justify-between gap-3 border-t pt-2">
                <span className="text-muted-foreground">Leaves for savings</span>
                <span className="num font-semibold text-income">
                  {formatINR(Math.max(income - plan[0].budgeted - plan[1].budgeted, 0))}
                </span>
              </li>
            </ul>
          )}
        </section>
      </div>

      {attention.length > 0 && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-spend/30 bg-spend/5 px-4 py-3 text-sm">
          <OctagonAlert className="mt-0.5 size-4 shrink-0 text-spend" aria-hidden />
          <p>
            <span className="font-medium">
              {attention.length === 1 ? "1 budget needs" : `${attention.length} budgets need`} attention:{" "}
            </span>
            {attention
              .map((r) => `${r.category.name} (${r.spent > r.limit! ? "over" : `${Math.round((r.spent / r.limit!) * 100)}%`})`)
              .join(", ")}
          </p>
        </div>
      )}

      <BudgetList rows={rows} pace={pace} daysLeft={daysLeft} />
    </div>
  );
}
