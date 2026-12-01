"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { dueDate, getRecurring } from "@/lib/data/recurring";
import { currentMonth } from "@/lib/dates";
import { createTransaction } from "./transactions";

type Result = { ok: true; preview?: boolean } | { ok: false; error: string };

const Rule = z.object({
  type: z.enum(["expense", "income"]),
  amount: z.number().positive("Enter an amount above ₹0").max(1e9),
  categoryId: z.string().min(1),
  accountId: z.string().nullable(),
  note: z.string().trim().max(200).optional(),
  dayOfMonth: z.number().int().min(1).max(31),
  lastDoneMonth: z.string().regex(/^\d{4}-\d{2}$/).nullable(),
});
export type RuleInput = z.input<typeof Rule>;

const MISSING = "Run 0003_recurring.sql in Supabase to turn on repeating entries.";

export async function createRecurring(input: RuleInput): Promise<Result> {
  const parsed = Rule.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const r = parsed.data;
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const supabase = await createClient();
  const { error } = await supabase.from("recurring").insert({
    type: r.type,
    amount: r.amount,
    category_id: r.categoryId,
    account_id: r.accountId,
    note: r.note || null,
    day_of_month: r.dayOfMonth,
    last_done_month: r.lastDoneMonth,
  });
  if (error) return { ok: false, error: error.code === "42P01" || error.code === "PGRST205" ? MISSING : "Couldn't save the repeat. Try again." };
  refresh();
  return { ok: true };
}

export async function updateRecurring(id: string, amount: number, dayOfMonth: number): Promise<Result> {
  const parsed = z.object({ amount: z.number().positive().max(1e9), day: z.number().int().min(1).max(31) }).safeParse({ amount, day: dayOfMonth });
  if (!parsed.success) return { ok: false, error: "Check the amount and day" };
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const supabase = await createClient();
  const { error } = await supabase.from("recurring").update({ amount, day_of_month: dayOfMonth }).eq("id", id);
  if (error) return { ok: false, error: "Couldn't save. Try again." };
  refresh();
  return { ok: true };
}

export async function deleteRecurring(id: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const supabase = await createClient();
  const { error } = await supabase.from("recurring").delete().eq("id", id);
  if (error) return { ok: false, error: "Couldn't delete. Try again." };
  refresh();
  return { ok: true };
}

async function markDone(id: string) {
  const supabase = await createClient();
  return supabase.from("recurring").update({ last_done_month: currentMonth() }).eq("id", id);
}

/** Add this month's entry for a repeating rule, dated on its day. */
export async function addRecurringNow(id: string, amount?: number): Promise<Result> {
  const { rules } = await getRecurring();
  const rule = rules.find((r) => r.id === id);
  if (!rule) return { ok: false, error: "Couldn't find that repeating entry." };
  if (!rule.category) return { ok: false, error: "Its category was deleted. Edit or remove this repeat." };

  const res = await createTransaction({
    type: rule.type,
    amount: amount ?? rule.amount,
    categoryId: rule.category.id,
    accountId: rule.account?.id ?? null,
    occurredOn: dueDate(rule, currentMonth()),
    note: rule.note ?? undefined,
    paidBy: "me",
    splitWith: [],
    includeMe: true,
  });
  if (!res.ok) return res;
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const { error } = await markDone(id);
  if (error) return { ok: false, error: "Added, but couldn't mark it done. Refresh to check." };
  refresh();
  return { ok: true };
}

/** Skip this month (e.g. rent paid in cash already logged). */
export async function skipRecurring(id: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const { error } = await markDone(id);
  if (error) return { ok: false, error: "Couldn't skip. Try again." };
  refresh();
  return { ok: true };
}
