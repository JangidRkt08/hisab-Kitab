"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { computeNetWorth } from "@/lib/data/wealth";
import { currentMonth } from "@/lib/dates";

type Result = { ok: true; preview?: boolean } | { ok: false; error: string };

const InvestmentInput = z.object({
  name: z.string().trim().min(1, "Give it a name").max(80),
  kind: z.enum(["sip", "ppf", "nps", "fd", "rd", "stocks", "gold", "other"]),
  monthly: z.number().min(0).max(1e9),
  invested: z.number().min(0).max(1e11),
  currentValue: z.number().min(0).max(1e11),
  startedOn: z.iso.date().nullable(),
});
export type InvestmentInputType = z.input<typeof InvestmentInput>;

/** Upsert this month's net-worth snapshot. Silently skipped if the snapshot table isn't set up yet. */
async function snapshot() {
  try {
    const { total, parts } = await computeNetWorth();
    const supabase = await createClient();
    await supabase.from("net_worth_snapshots").upsert(
      { month: currentMonth(), total, parts, updated_at: new Date().toISOString() },
      { onConflict: "user_id,month" }
    );
  } catch {
    // history is a nice-to-have; never fail the user's action over it
  }
}

export async function saveInvestment(id: string | null, input: InvestmentInputType): Promise<Result> {
  const parsed = InvestmentInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  if (!isSupabaseConfigured) return { ok: true, preview: true };

  const row = {
    name: v.name,
    kind: v.kind,
    monthly_amount: Math.round(v.monthly),
    invested: Math.round(v.invested * 100) / 100,
    current_value: Math.round(v.currentValue * 100) / 100,
    started_on: v.startedOn,
  };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("investments").update(row).eq("id", id) : await supabase.from("investments").insert(row);
  if (error) return { ok: false, error: "Couldn't save. Try again." };
  await snapshot();
  refresh();
  return { ok: true };
}

export async function deleteInvestment(id: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const supabase = await createClient();
  const { error } = await supabase.from("investments").delete().eq("id", id);
  if (error) return { ok: false, error: "Couldn't delete. Try again." };
  await snapshot();
  refresh();
  return { ok: true };
}

/** Called when the Grow wealth page opens, so each month gets a data point. */
export async function recordNetWorth(): Promise<void> {
  if (!isSupabaseConfigured) return;
  await snapshot();
}
