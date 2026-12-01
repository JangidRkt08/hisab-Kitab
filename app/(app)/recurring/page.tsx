import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ChevronLeft, Repeat } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { RecurringList } from "@/components/recurring/recurring-list";
import { getRecurring } from "@/lib/data/recurring";
import { currentMonth } from "@/lib/dates";

export const metadata: Metadata = { title: "Repeating" };

export default function RecurringPage() {
  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" /> Home
      </Link>
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Repeating every month</h1>
        <p className="max-w-prose text-muted-foreground">Rent, SIP, recharge, salary. When one is due, Home shows it with a one-tap Add.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
        <RecurringContent />
      </Suspense>
    </div>
  );
}

async function RecurringContent() {
  await connection();
  const { ready, rules } = await getRecurring();
  if (!ready) {
    return (
      <p className="rounded-xl bg-pending-soft px-4 py-3 text-sm">
        To turn on repeating entries, run <code className="font-mono text-xs">supabase/migrations/0003_recurring.sql</code> once in the Supabase SQL Editor.
      </p>
    );
  }
  if (!rules.length) {
    return (
      <div className="rounded-xl border border-dashed bg-card/60 px-6 py-12 text-center">
        <Repeat className="mx-auto size-6 text-muted-foreground" aria-hidden />
        <p className="mt-3 font-medium">Nothing repeating yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          When you add rent, a SIP or a recharge, tick <strong>Repeat every month</strong> and it shows up here.
        </p>
      </div>
    );
  }
  return <RecurringList rules={rules} month={currentMonth()} />;
}
