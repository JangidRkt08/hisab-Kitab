"use server";

import { refresh } from "next/cache";
import { subDays, format } from "date-fns";
import * as z from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES, PREVIEW_FRIENDS } from "@/lib/defaults";
import { computeSplit } from "@/lib/split";
import { getBudgetAlert } from "@/lib/data/budgets";
import type { QuickAddData } from "@/lib/types";

type Result<T = object> = ({ ok: true; preview?: boolean } & T) | { ok: false; error: string };

/** Categories (most-used first), accounts and friends for the quick-add sheet. */
export async function getQuickAddData(): Promise<QuickAddData> {
  if (!isSupabaseConfigured) {
    return { categories: DEFAULT_CATEGORIES, accounts: DEFAULT_ACCOUNTS, friends: PREVIEW_FRIENDS, preview: true };
  }
  const supabase = await createClient();
  const since = format(subDays(new Date(), 90), "yyyy-MM-dd");
  const [cats, accts, friends, recent] = await Promise.all([
    supabase.from("categories").select("id,name,icon,color,bucket,kind,sort").eq("archived", false).order("sort"),
    supabase.from("accounts").select("id,name,kind").eq("archived", false).order("created_at"),
    supabase.from("friends").select("id,name,upi_id").order("name"),
    supabase.from("transactions").select("category_id").gte("occurred_on", since).limit(500),
  ]);

  const usage = new Map<string, number>();
  for (const r of recent.data ?? []) {
    if (r.category_id) usage.set(r.category_id, (usage.get(r.category_id) ?? 0) + 1);
  }
  const categories = (cats.data ?? [])
    .map((c, i) => ({ ...c, i }))
    .sort((a, b) => (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0) || a.i - b.i)
    .map(({ id, name, icon, color, bucket, kind }) => ({ id, name, icon, color, bucket, kind }));

  return { categories, accounts: accts.data ?? [], friends: friends.data ?? [], preview: false };
}

const NewTransaction = z
  .object({
    type: z.enum(["expense", "income"]),
    amount: z.number().positive("Enter an amount above ₹0").max(1e9),
    categoryId: z.string().min(1, "Pick a category"),
    accountId: z.string().nullable(),
    occurredOn: z.iso.date(),
    note: z.string().trim().max(200).optional(),
    paidBy: z.string().min(1), // "me" or friend id
    splitWith: z.array(z.string()).max(20),
    includeMe: z.boolean(),
  })
  .refine((t) => t.paidBy !== "me" || t.accountId, {
    message: "Choose how you paid",
    path: ["accountId"],
  });

export type NewTransactionInput = z.input<typeof NewTransaction>;

type Parsed = z.output<typeof NewTransaction>;

/** Row values + friend splits for a validated form submission. */
function toRecord(t: Parsed) {
  const isExpense = t.type === "expense";
  const friendPaid = isExpense && t.paidBy !== "me";
  const { myShare, splits } = isExpense
    ? computeSplit({ amount: t.amount, paidBy: t.paidBy, splitWith: t.splitWith, includeMe: t.includeMe })
    : { myShare: t.amount, splits: [] };
  return {
    row: {
      type: t.type,
      amount: t.amount,
      my_share: myShare,
      occurred_on: t.occurredOn,
      category_id: t.categoryId,
      account_id: friendPaid ? null : t.accountId,
      paid_by_friend_id: friendPaid ? t.paidBy : null,
      note: t.note || null,
    },
    splits,
  };
}

export type BudgetAlert = { name: string; spent: number; limit: number; over: boolean } | null;

/** After a save: did this expense push its category to 80%+ of the monthly limit? */
async function alertFor(t: Parsed): Promise<BudgetAlert> {
  if (t.type !== "expense") return null;
  try {
    return await getBudgetAlert(t.categoryId, t.occurredOn.slice(0, 7));
  } catch {
    return null; // never block a save on the budget check
  }
}

export async function createTransaction(input: NewTransactionInput): Promise<Result<{ id: string; alert?: BudgetAlert }>> {
  const parsed = NewTransaction.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { row, splits } = toRecord(parsed.data);

  if (!isSupabaseConfigured) return { ok: true, preview: true, id: "preview", alert: await alertFor(parsed.data) };

  const supabase = await createClient();
  const { data, error } = await supabase.from("transactions").insert(row).select("id").single();
  if (error || !data) return { ok: false, error: "Couldn't save. Check your connection and try again." };

  if (splits.length) {
    const { error: splitError } = await supabase
      .from("splits")
      .insert(splits.map((s) => ({ transaction_id: data.id, friend_id: s.friendId, amount: s.amount })));
    if (splitError) {
      await supabase.from("transactions").delete().eq("id", data.id);
      return { ok: false, error: "Couldn't save the split with friends. Try again." };
    }
  }

  refresh();
  return { ok: true, id: data.id, alert: await alertFor(parsed.data) };
}

export async function updateTransaction(id: string, input: NewTransactionInput): Promise<Result<{ id: string }>> {
  const parsed = NewTransaction.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { row, splits } = toRecord(parsed.data);

  if (!isSupabaseConfigured) return { ok: true, preview: true, id };

  const supabase = await createClient();
  const { error } = await supabase.from("transactions").update(row).eq("id", id);
  if (error) return { ok: false, error: "Couldn't save changes. Try again." };

  // Replace the friend splits wholesale; settlements are separate and stay untouched.
  const { error: delError } = await supabase.from("splits").delete().eq("transaction_id", id);
  if (delError) return { ok: false, error: "Couldn't update the split with friends. Try again." };
  if (splits.length) {
    const { error: splitError } = await supabase
      .from("splits")
      .insert(splits.map((s) => ({ transaction_id: id, friend_id: s.friendId, amount: s.amount })));
    if (splitError) return { ok: false, error: "Couldn't update the split with friends. Try again." };
  }

  refresh();
  return { ok: true, id };
}

export async function deleteTransaction(id: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const supabase = await createClient();
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) return { ok: false, error: "Couldn't delete. Try again." };
  refresh();
  return { ok: true };
}

export async function createFriend(name: string): Promise<Result<{ friend: { id: string; name: string; upi_id: null } }>> {
  const clean = name.trim().slice(0, 60);
  if (!clean) return { ok: false, error: "Enter a name" };
  if (!isSupabaseConfigured) {
    return { ok: true, preview: true, friend: { id: `preview-${crypto.randomUUID()}`, name: clean, upi_id: null } };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("friends").insert({ name: clean }).select("id,name").single();
  if (error || !data) return { ok: false, error: "Couldn't add friend. Try again." };
  return { ok: true, friend: { ...data, upi_id: null } };
}
