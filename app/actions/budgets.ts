"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getBudgetOverview } from "@/lib/data/budgets";
import { currentMonth } from "@/lib/dates";

type Result = { ok: true; preview?: boolean; count?: number } | { ok: false; error: string };

const Limit = z.number().positive("Enter a limit above ₹0").max(1e8);

/** Set (or with `null`, remove) a category's monthly limit. */
export async function setBudget(categoryId: string, limit: number | null): Promise<Result> {
  if (limit !== null) {
    const parsed = Limit.safeParse(limit);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  }
  if (!isSupabaseConfigured) return { ok: true, preview: true };

  const supabase = await createClient();
  const { error } =
    limit === null
      ? await supabase.from("budgets").delete().eq("category_id", categoryId)
      : await supabase
          .from("budgets")
          .upsert({ category_id: categoryId, monthly_limit: Math.round(limit) }, { onConflict: "user_id,category_id" });
  if (error) return { ok: false, error: "Couldn't save the budget. Try again." };
  refresh();
  return { ok: true };
}

/** Fill limits for un-budgeted categories from the last 3 months' average, rounded up to ₹100. */
export async function suggestBudgets(): Promise<Result> {
  const { rows } = await getBudgetOverview(currentMonth());
  const picks = rows
    .filter((r) => r.limit === null && r.avg3 >= 100 && r.category.bucket !== "savings")
    .map((r) => ({ category_id: r.category.id, monthly_limit: Math.ceil(r.avg3 / 100) * 100 }));
  if (!picks.length) return { ok: false, error: "Not enough past spending to suggest budgets yet." };
  if (!isSupabaseConfigured) return { ok: true, preview: true, count: picks.length };

  const supabase = await createClient();
  const { error } = await supabase.from("budgets").upsert(picks, { onConflict: "user_id,category_id" });
  if (error) return { ok: false, error: "Couldn't save suggestions. Try again." };
  refresh();
  return { ok: true, count: picks.length };
}

export async function setMonthlyIncome(amount: number): Promise<Result> {
  const parsed = z.number().min(0).max(1e9).safeParse(amount);
  if (!parsed.success) return { ok: false, error: "Enter your monthly take-home pay" };
  if (!isSupabaseConfigured) return { ok: true, preview: true };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "Sign in again to save." };
  const { error } = await supabase.from("profiles").update({ monthly_income: Math.round(amount) }).eq("id", auth.user.id);
  if (error) return { ok: false, error: "Couldn't save. Try again." };
  refresh();
  return { ok: true };
}
