import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { demoInvestments, demoNetWorthHistory } from "@/lib/demo-data";
import { currentMonth, monthBounds, shiftMonth } from "@/lib/dates";
import { getTransactionsBetween } from "./transactions";
import { getMonthlyIncome } from "./budgets";
import { getGoals } from "./goals";
import { getFriendSummaries } from "./friends";
import type { Investment } from "@/lib/types";

const round = (n: number) => Math.round(n * 100) / 100;

export async function getInvestments(): Promise<Investment[]> {
  if (!isSupabaseConfigured) return demoInvestments();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("investments")
    .select("id, name, kind, monthly_amount, invested, current_value, started_on")
    .order("created_at");
  if (error) throw new Error("Couldn't load investments. Try again.");
  return data.map((r) => ({
    id: r.id,
    name: r.name,
    kind: r.kind,
    monthly: Number(r.monthly_amount ?? 0),
    invested: Number(r.invested ?? 0),
    currentValue: Number(r.current_value ?? 0),
    startedOn: r.started_on,
  }));
}

/**
 * Money left over in a typical month: average (income − spending) over the last
 * 3 complete months. Uses take-home pay when income wasn't recorded.
 */
export async function getMonthlySurplus() {
  const month = currentMonth();
  const rows = await getTransactionsBetween(monthBounds(shiftMonth(month, -3)).start, monthBounds(shiftMonth(month, -1)).end);
  const pay = await getMonthlyIncome();
  const byMonth = new Map<string, { income: number; spent: number }>();
  for (const t of rows) {
    const m = t.occurredOn.slice(0, 7);
    const e = byMonth.get(m) ?? { income: 0, spent: 0 };
    if (t.type === "income") e.income += t.amount;
    else if (t.type === "expense" && t.category?.bucket !== "savings") e.spent += t.myShare; // SIP entries aren't "spending" here
    byMonth.set(m, e);
  }
  const months = [...byMonth.values()].filter((m) => m.spent > 0);
  if (!months.length) return { surplus: pay > 0 ? Math.round(pay * 0.2) : 0, basis: pay > 0 ? ("guide" as const) : ("none" as const), avgSpent: 0 };
  const avgSpent = months.reduce((s, m) => s + m.spent, 0) / months.length;
  const avgIncome = months.some((m) => m.income > 0) ? months.reduce((s, m) => s + m.income, 0) / months.length : pay;
  return { surplus: Math.max(Math.round(avgIncome - avgSpent), 0), basis: "history" as const, avgSpent: Math.round(avgSpent) };
}

export type NetWorthParts = { goals: number; investments: number; friends: number };

export async function computeNetWorth(): Promise<{ total: number; parts: NetWorthParts }> {
  const [goals, investments, friends] = await Promise.all([getGoals(), getInvestments(), getFriendSummaries()]);
  const parts = {
    goals: round(goals.reduce((s, g) => s + g.saved, 0)),
    investments: round(investments.reduce((s, i) => s + i.currentValue, 0)),
    friends: round(friends.reduce((s, f) => s + f.balance, 0)), // what friends owe me minus what I owe
  };
  return { total: round(parts.goals + parts.investments + parts.friends), parts };
}

/** Monthly snapshots, oldest first. `ready: false` means the 0002 SQL hasn't been run yet. */
export async function getNetWorthHistory(): Promise<{ ready: boolean; points: { month: string; total: number }[] }> {
  if (!isSupabaseConfigured) return { ready: true, points: demoNetWorthHistory() };
  const supabase = await createClient();
  const { data, error } = await supabase.from("net_worth_snapshots").select("month, total").order("month").limit(36);
  if (error) return { ready: false, points: [] };
  return { ready: true, points: data.map((r) => ({ month: r.month, total: Number(r.total) })) };
}
