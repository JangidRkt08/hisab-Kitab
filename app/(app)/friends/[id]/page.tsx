import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ChevronLeft } from "lucide-react";
import { Money } from "@/components/money";
import { Skeleton } from "@/components/ui/skeleton";
import { ActivityList } from "@/components/friends/activity-list";
import { FriendActions } from "@/components/friends/friend-actions";
import { FriendAvatar } from "@/components/friends/friend-avatar";
import { getQuickAddData } from "@/app/actions/transactions";
import { getFriendDetail } from "@/lib/data/friends";
import { todayISO } from "@/lib/dates";

export const metadata: Metadata = { title: "Friend" };

export default function FriendPage({ params }: PageProps<"/friends/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/friends" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" /> Friends
      </Link>
      <Suspense fallback={<FriendSkeleton />}>
        <FriendContent params={params} />
      </Suspense>
    </div>
  );
}

function FriendSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-12 w-48" />
      <Skeleton className="h-16 w-64" />
      <Skeleton className="h-11 w-40 rounded-lg" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

async function FriendContent({ params }: { params: PageProps<"/friends/[id]">["params"] }) {
  const { id } = await params;
  await connection();
  const [detail, options] = await Promise.all([getFriendDetail(id), getQuickAddData()]);
  if (!detail) notFound();
  const { friend, balance, activity } = detail;
  const recentTitles = activity.filter((a) => a.kind === "split" && a.amount > 0).map((a) => (a.kind === "split" ? a.title : ""));

  return (
    <div className="space-y-8">
      <section className="space-y-5">
        <div className="flex items-center gap-3">
          <FriendAvatar name={friend.name} className="size-12 text-base" />
          <div className="min-w-0">
            <h1 className="truncate font-heading text-2xl font-semibold tracking-tight">{friend.name}</h1>
          </div>
        </div>

        <div>
          {balance > 0 ? (
            <>
              <p className="text-sm text-muted-foreground">{friend.name} owes you</p>
              <p className="text-5xl"><Money amount={balance} tone="pending" /></p>
            </>
          ) : balance < 0 ? (
            <>
              <p className="text-sm text-muted-foreground">You owe {friend.name}</p>
              <p className="text-5xl"><Money amount={-balance} tone="spend" /></p>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Balance</p>
              <p className="font-heading text-3xl font-semibold">All settled up</p>
            </>
          )}
        </div>

        <FriendActions friend={friend} balance={balance} accounts={options.accounts} recentTitles={recentTitles} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">History</h2>
        <ActivityList items={activity} friendName={friend.name} today={todayISO()} />
      </section>
    </div>
  );
}
