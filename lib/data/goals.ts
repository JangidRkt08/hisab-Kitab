import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { demoGoals } from "@/lib/demo-data";
import { currentMonth, monthBounds, shiftMonth } from "@/lib/dates";
import { getTransactionsBetween } from "./transactions";
import { getMonthlyIncome } from "./budgets";
import type { Goal } from "@/lib/types";

export async function getGoals(): Promise<Goal[]> {
  if (!isSupabaseConfigured) return demoGoals();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goals")
    .select("id, name, target, saved, deadline, is_emergency_fund")
    .order("is_emergency_fund", { ascending: false })
    .order("created_at");
  if (error) throw new Error("Couldn't load goals. Try again.");
  return data.map((g) => ({
    id: g.id,
    name: g.name,
    target: Number(g.target),
    saved: Number(g.saved),
    deadline: g.deadline,
    isEmergencyFund: Boolean(g.is_emergency_fund),
  }));
}

/**
 * What one month of essentials costs: average "needs" spending (rent, groceries,
 * bills, travel, health…) over the last 3 complete months. Falls back to half of
 * take-home pay when there isn't enough history yet.
 */
export async function getMonthlyEssentials(): Promise<{ amount: number; basis: "history" | "income" | "none"; months: number }> {
  const month = currentMonth();
  const from = monthBounds(shiftMonth(month, -3)).start;
  const to = monthBounds(shiftMonth(month, -1)).end;
  const rows = await getTransactionsBetween(from, to);
  const perMonth = new Map<string, number>();
  for (const t of rows) {
    if (t.type !== "expense" || t.category?.bucket !== "need") continue;
    const m = t.occurredOn.slice(0, 7);
    perMonth.set(m, (perMonth.get(m) ?? 0) + t.myShare);
  }
  if (perMonth.size > 0) {
    const total = [...perMonth.values()].reduce((s, v) => s + v, 0);
    return { amount: Math.round(total / perMonth.size), basis: "history", months: perMonth.size };
  }
  const income = await getMonthlyIncome();
  if (income > 0) return { amount: Math.round(income * 0.5), basis: "income", months: 0 };
  return { amount: 0, basis: "none", months: 0 };
}
