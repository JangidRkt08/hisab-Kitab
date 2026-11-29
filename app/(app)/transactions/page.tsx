import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Download } from "lucide-react";
import { Money } from "@/components/money";
import { Skeleton } from "@/components/ui/skeleton";
import { MonthSwitcher } from "@/components/transactions/month-switcher";
import { TransactionFilters } from "@/components/transactions/filters";
import { TransactionList } from "@/components/transactions/transaction-list";
import { getQuickAddData } from "@/app/actions/transactions";
import { filterTransactions, getMonthTransactions, parseFilters, summarize } from "@/lib/data/transactions";
import { currentMonth, isMonth, monthLabel, todayISO } from "@/lib/dates";

export const metadata: Metadata = { title: "Transactions" };

type SearchParams = PageProps<"/transactions">["searchParams"];

/** Title renders instantly; everything that needs the date or data streams in. */
export default function TransactionsPage({ searchParams }: PageProps<"/transactions">) {
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Transactions</h1>
      <Suspense fallback={<TransactionsSkeleton />}>
        <TransactionsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function TransactionsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading transactions">
      <Skeleton className="h-9 w-56 rounded-full" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-11 w-full rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    </div>
  );
}

async function TransactionsContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  // "This month" depends on today's date, so render per request (not at build time).
  await connection();
  const now = currentMonth();
  const month = isMonth(sp.month) && sp.month <= now ? sp.month : now;
  const filters = parseFilters(sp);
  const isFiltered = Object.values(filters).some(Boolean);

  const [all, options] = await Promise.all([getMonthTransactions(month), getQuickAddData()]);
  const rows = filterTransactions(all, filters);
  const { spent, income, count } = summarize(rows);

  const params = { month, ...filters };
  const exportQs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} current={now} params={params} basePath="/transactions" />

      <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
        <div className="bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">{isFiltered ? "Spent (filtered)" : "You spent"}</dt>
          <dd className="text-xl sm:text-2xl"><Money amount={spent} /></dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">Income</dt>
          <dd className="text-xl sm:text-2xl"><Money amount={income} tone="income" /></dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">Entries</dt>
          <dd className="num text-xl font-semibold sm:text-2xl">{count}</dd>
        </div>
      </dl>

      <TransactionFilters
        categories={options.categories.map((c) => ({ value: c.id, label: c.kind === "income" ? `${c.name} (income)` : c.name }))}
        accounts={options.accounts.map((a) => ({ value: a.id, label: a.name }))}
        friends={options.friends.map((f) => ({ value: f.id, label: f.name }))}
      />

      <TransactionList rows={rows} today={todayISO()} filtered={isFiltered} />

      {rows.length > 0 && (
        <div className="flex justify-center pt-2">
          <a
            href={`/transactions/export?${exportQs}`}
            download
            className="inline-flex h-10 items-center gap-2 rounded-full border bg-card px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Download className="size-4" />
            Download {monthLabel(month, { short: true })} as CSV
          </a>
        </div>
      )}
    </div>
  );
}
