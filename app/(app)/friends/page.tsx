import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ChevronRight } from "lucide-react";
import { Money } from "@/components/money";
import { Skeleton } from "@/components/ui/skeleton";
import { AddFriendButton } from "@/components/friends/add-friend-button";
import { FriendAvatar } from "@/components/friends/friend-avatar";
import { getFriendSummaries } from "@/lib/data/friends";
import { dayLabel, todayISO } from "@/lib/dates";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Friends" };

export default function FriendsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Friends</h1>
        <AddFriendButton />
      </div>
      <Suspense fallback={<FriendsSkeleton />}>
        <FriendsContent />
      </Suspense>
    </div>
  );
}

function FriendsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading friends">
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

async function FriendsContent() {
  await connection();
  const [friends, today] = [await getFriendSummaries(), todayISO()];
  const owedToMe = friends.reduce((s, f) => s + Math.max(f.balance, 0), 0);
  const iOwe = friends.reduce((s, f) => s + Math.max(-f.balance, 0), 0);

  if (friends.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card/60 px-6 py-12 text-center">
        <p className="font-heading text-lg font-semibold">No friends added yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Add the people you split bills with. When one of you pays, Paisa keeps the running balance until you settle up.
        </p>
        <div className="mt-5 flex justify-center">
          <AddFriendButton label="Add your first friend" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border">
        <div className="bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">Friends owe you</dt>
          <dd className="text-2xl"><Money amount={Math.round(owedToMe * 100) / 100} tone="pending" /></dd>
        </div>
        <div className="bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">You owe friends</dt>
          <dd className="text-2xl"><Money amount={Math.round(iOwe * 100) / 100} tone={iOwe ? "spend" : "muted"} /></dd>
        </div>
      </dl>

      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {friends.map((f) => (
          <li key={f.id}>
            <Link href={`/friends/${f.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/60 sm:px-5">
              <FriendAvatar name={f.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{f.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {f.lastActivity ? `Last activity ${dayLabel(f.lastActivity, today)}` : "No shared expenses yet"}
                </span>
              </span>
              <span className="shrink-0 text-right">
                {f.balance > 0 ? (
                  <>
                    <span className="block text-xs text-muted-foreground">owes you</span>
                    <span className="num block font-semibold text-pending">{formatINR(f.balance)}</span>
                  </>
                ) : f.balance < 0 ? (
                  <>
                    <span className="block text-xs text-muted-foreground">you owe</span>
                    <span className="num block font-semibold text-spend">{formatINR(-f.balance)}</span>
                  </>
                ) : (
                  <span className="text-sm text-muted-foreground">Settled up</span>
                )}
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
