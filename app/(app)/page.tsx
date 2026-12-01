import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { Money } from "@/components/money";
import { Skeleton } from "@/components/ui/skeleton";
import { BucketSplit } from "@/components/dashboard/bucket-split";
import { CategoryBars } from "@/components/dashboard/category-bars";
import { SpendTrendChart } from "@/components/dashboard/spend-trend-chart";
import { FriendAvatar } from "@/components/friends/friend-avatar";
import { TransactionList } from "@/components/transactions/transaction-list";
import { getDashboard } from "@/lib/data/dashboard";
import { getSessionUser } from "@/lib/supabase/server";
import { monthLabel } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DueCard } from "@/components/recurring/due-card";
import { AddFirstExpense } from "./add-first-expense";
import { Greeting } from "./greeting";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <h1 className="sr-only">Home</h1>
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-20 w-72" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-72 rounded-xl md:col-span-2" />
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}

function Card({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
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

function SeeAll({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-0.5 text-sm font-medium text-muted-foreground hover:text-foreground">
      {label} <ChevronRight className="size-4" />
    </Link>
  );
}

async function HomeContent() {
  await connection();
  const [user, d] = await Promise.all([getSessionUser(), getDashboard()]);
  const firstName = user?.name.split(" ")[0] ?? "";
  const diff = Math.round((d.spent - d.prevToDate) * 100) / 100;
  const hasData = d.count > 0;

  return (
    <div className="space-y-8">
      {/* Hero: the month in one glance */}
      <section className="space-y-6">
        <p className="text-muted-foreground">
          <Greeting name={firstName} />
        </p>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Spent in {monthLabel(d.month).split(" ")[0]}</p>
            <p className="text-6xl leading-none sm:text-7xl">
              <Money amount={d.spent} />
            </p>
            {d.prevToDate > 0 && diff !== 0 && (
              <p className={cn("inline-flex items-center gap-1 text-sm", diff < 0 ? "text-income" : "text-spend")}>
                {diff < 0 ? <ArrowDownRight className="size-4" /> : <ArrowUpRight className="size-4" />}
                <span className="num font-medium">{formatINR(Math.abs(diff))}</span>
                <span className="text-muted-foreground">
                  {diff < 0 ? "less" : "more"} than by day {d.day} last month
                </span>
              </p>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">{d.incomeIsExpected ? "Expected income" : "Income"}</dt>
              <dd className="text-xl"><Money amount={d.income} tone="income" /></dd>
            </div>
            {d.income === 0 ? (
              <div className="col-span-2">
                <dt className="text-muted-foreground">Left this month</dt>
                <dd>
                  <Link href="/budgets" className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
                    Set your take-home pay <ChevronRight className="size-4" />
                  </Link>
                  <span className="block text-xs text-muted-foreground">to see what&apos;s left and a safe daily limit</span>
                </dd>
              </div>
            ) : (
              <>
            <div>
              <dt className="text-muted-foreground">Left this month</dt>
              <dd className="text-xl"><Money amount={d.left} tone={d.left < 0 ? "spend" : "default"} /></dd>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <dt className="text-muted-foreground">Safe to spend</dt>
              <dd className="text-xl">
                <Money amount={d.perDayLeft} />
                <span className="text-sm text-muted-foreground"> /day · {d.daysLeft} {d.daysLeft === 1 ? "day" : "days"} left</span>
              </dd>
            </div>
              </>
            )}
          </dl>
        </div>
        {d.savingsRate !== null && hasData && (
          <p className="text-sm text-muted-foreground">
            {d.savingsRate >= 0 ? (
              <>
                You&apos;ve kept <strong className="num font-semibold text-income">{d.savingsRate}%</strong> of your income so far this month.
              </>
            ) : (
              <>You&apos;re spending more than you earn this month.</>
            )}
          </p>
        )}
      </section>

      {d.recap && <Recap recap={d.recap} />}

      <DueCard items={d.due} />

      {!hasData ? (
        <AddFirstExpense />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Spending this month vs last" className="md:col-span-2">
            <SpendTrendChart data={d.trend} month={d.month} prev={d.prev} day={d.day} />
          </Card>

          <Card title="Needs, wants, savings" action={<span className="text-xs text-muted-foreground">50 / 30 / 20 guide</span>}>
            <BucketSplit income={d.income} need={d.buckets.need} want={d.buckets.want} savings={d.buckets.savings} targets={d.buckets.targets} />
          </Card>

          <Card title="Where it went" action={<SeeAll href="/transactions" label="All" />}>
            <CategoryBars categories={d.categories} total={d.spent} />
          </Card>

          <Card title="With friends" action={<SeeAll href="/friends" label="Friends" />}>
            <dl className="mb-4 grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-muted-foreground">Friends owe you</dt>
                <dd className="text-2xl"><Money amount={d.friends.owedToMe} tone="pending" /></dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">You owe</dt>
                <dd className="text-2xl"><Money amount={d.friends.iOwe} tone={d.friends.iOwe ? "spend" : "muted"} /></dd>
              </div>
            </dl>
            {d.friends.top.length ? (
              <ul className="divide-y border-t">
                {d.friends.top.map((f) => (
                  <li key={f.id}>
                    <Link href={`/friends/${f.id}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                      <FriendAvatar name={f.name} className="size-8 text-xs" />
                      <span className="flex-1 truncate text-sm font-medium">{f.name}</span>
                      <span className={cn("num text-sm font-semibold", f.balance > 0 ? "text-pending" : "text-spend")}>
                        {f.balance > 0 ? `owes ${formatINR(f.balance)}` : `you owe ${formatINR(-f.balance)}`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">All settled up.</p>
            )}
          </Card>

          <Card title="Recent" action={<SeeAll href="/transactions" label="All" />}>
            <TransactionList rows={d.recent} today={d.today} filtered={false} bare />
          </Card>
        </div>
      )}
    </div>
  );
}

type RecapData = NonNullable<Awaited<ReturnType<typeof getDashboard>>["recap"]>;

/** Shown in the first week of a month: how last month went, in one card. */
function Recap({ recap }: { recap: RecapData }) {
  const name = monthLabel(recap.month).split(" ")[0];
  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-heading text-base font-semibold">{name} in review</h2>
        <SeeAll href={`/insights?month=${recap.month}`} label="Full insights" />
      </div>
      <dl className="grid grid-cols-3 gap-4">
        <div>
          <dt className="text-xs text-muted-foreground">Spent</dt>
          <dd className="text-xl"><Money amount={recap.spent} /></dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Income</dt>
          <dd className="text-xl"><Money amount={recap.income} tone="income" /></dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">You kept</dt>
          <dd className={cn("num text-xl font-semibold", recap.keptPct !== null && recap.keptPct < 0 ? "text-spend" : "text-income")}>
            {recap.keptPct === null ? "—" : `${recap.keptPct}%`}
          </dd>
        </div>
      </dl>
      {recap.top.length > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Most went to{" "}
          {recap.top.map((c, i) => (
            <span key={c.name}>
              {i > 0 && (i === recap.top.length - 1 ? " and " : ", ")}
              <span className="font-medium text-foreground">{c.name}</span> <span className="num">({formatINR(c.amount)})</span>
            </span>
          ))}
          .
        </p>
      )}
    </section>
  );
}
