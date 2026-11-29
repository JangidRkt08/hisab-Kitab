import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { DEFAULT_CATEGORIES } from "@/lib/defaults";
import { DEMO_BUDGETS } from "@/lib/demo-data";
import { monthBounds, shiftMonth } from "@/lib/dates";
import { getTransactionsBetween } from "./transactions";
import type { Category } from "@/lib/types";

const round = (n: number) => Math.round(n * 100) / 100;

export type BudgetRow = {
  category: Category;
  limit: number | null;
  spent: number;
  lastMonth: number;
  avg3: number; // average of the 3 months before this one
};

async function loadBudgetsAndCategories(): Promise<{ categories: Category[]; limits: Map<string, number> }> {
  if (!isSupabaseConfigured) {
    const categories = DEFAULT_CATEGORIES.filter((c) => c.kind === "expense");
    return {
      categories,
      limits: new Map(categories.filter((c) => DEMO_BUDGETS[c.name]).map((c) => [c.id, DEMO_BUDGETS[c.name]])),
    };
  }
  const supabase = await createClient();
  const [cats, budgets] = await Promise.all([
    supabase.from("categories").select("id, name, icon, color, bucket, kind").eq("kind", "expense").eq("archived", false).order("sort"),
    supabase.from("budgets").select("category_id, monthly_limit"),
  ]);
  if (cats.error || budgets.error) throw new Error("Couldn't load budgets. Try again.");
  return {
    categories: cats.data as Category[],
    limits: new Map(budgets.data.map((b) => [b.category_id as string, Number(b.monthly_limit)])),
  };
}

/** Each expense category with its limit, this month's spend and recent history. */
export async function getBudgetOverview(month: string) {
  const from = monthBounds(shiftMonth(month, -3)).start;
  const to = monthBounds(month).end;
  const [{ categories, limits }, rows] = await Promise.all([loadBudgetsAndCategories(), getTransactionsBetween(from, to)]);

  const spendBy = (m: string) => {
    const map = new Map<string, number>();
    for (const t of rows) {
      if (t.type !== "expense" || !t.category || !t.occurredOn.startsWith(m)) continue;
      map.set(t.category.id, (map.get(t.category.id) ?? 0) + t.myShare);
    }
    return map;
  };
  const now = spendBy(month);
  const prev = [1, 2, 3].map((k) => spendBy(shiftMonth(month, -k)));

  // Savings categories (SIP, investments) are goals, not spending to cap — skip unless already budgeted.
  const budgetRows: BudgetRow[] = categories.filter((c) => c.bucket !== "savings" || limits.has(c.id)).map((c) => ({
    category: c,
    limit: limits.get(c.id) ?? null,
    spent: round(now.get(c.id) ?? 0),
    lastMonth: round(prev[0].get(c.id) ?? 0),
    avg3: round(prev.reduce((s, m) => s + (m.get(c.id) ?? 0), 0) / 3),
  }));

  const budgeted = budgetRows.filter((r) => r.limit !== null);
  const totalLimit = round(budgeted.reduce((s, r) => s + (r.limit ?? 0), 0));
  const totalSpentInBudgets = round(budgeted.reduce((s, r) => s + r.spent, 0));
  const unbudgetedSpent = round(budgetRows.filter((r) => r.limit === null).reduce((s, r) => s + r.spent, 0));

  return { rows: budgetRows, totalLimit, totalSpentInBudgets, unbudgetedSpent };
}

export async function getMonthlyIncome() {
  if (!isSupabaseConfigured) return 32000;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("monthly_income").maybeSingle();
  return Number(data?.monthly_income ?? 0);
}

/** Used right after saving an expense: is this category now near or over its limit? */
export async function getBudgetAlert(categoryId: string, month: string) {
  const { rows } = await getBudgetOverview(month);
  const row = rows.find((r) => r.category.id === categoryId);
  if (!row?.limit) return null;
  const pct = (row.spent / row.limit) * 100;
  if (pct < 80) return null;
  return { name: row.category.name, spent: row.spent, limit: row.limit, over: pct > 100 };
}
