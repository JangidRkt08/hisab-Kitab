import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Skeleton } from "@/components/ui/skeleton";
import { GoalsView } from "@/components/goals/goals-view";
import { getGoals, getMonthlyEssentials } from "@/lib/data/goals";
import { todayISO } from "@/lib/dates";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Goals</h1>
      <Suspense fallback={<GoalsSkeleton />}>
        <GoalsContent />
      </Suspense>
    </div>
  );
}

function GoalsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading goals">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-56 w-full rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-44 rounded-xl" />
        <Skeleton className="h-44 rounded-xl" />
      </div>
    </div>
  );
}

async function GoalsContent() {
  await connection();
  const [goals, essentials] = await Promise.all([getGoals(), getMonthlyEssentials()]);
  return <GoalsView goals={goals} essentials={essentials} today={todayISO()} />;
}
