"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { formatINR } from "@/lib/format";
import { recordNetWorth } from "./wealth";

type Result = { ok: true; preview?: boolean; saved?: number } | { ok: false; error: string };

const GoalInput = z.object({
  name: z.string().trim().min(1, "Give the goal a name").max(60),
  target: z.number().positive("Enter a target above ₹0").max(1e10),
  saved: z.number().min(0, "Saved can't be negative").max(1e10),
  deadline: z.iso.date().nullable(),
  isEmergencyFund: z.boolean(),
});
export type GoalInputType = z.input<typeof GoalInput>;

export async function saveGoal(id: string | null, input: GoalInputType): Promise<Result> {
  const parsed = GoalInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const g = parsed.data;
  if (!isSupabaseConfigured) return { ok: true, preview: true };

  const row = {
    name: g.name,
    target: Math.round(g.target),
    saved: Math.round(g.saved * 100) / 100,
    deadline: g.deadline,
    is_emergency_fund: g.isEmergencyFund,
  };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("goals").update(row).eq("id", id) : await supabase.from("goals").insert(row);
  if (error) return { ok: false, error: "Couldn't save the goal. Try again." };
  await recordNetWorth();
  refresh();
  return { ok: true };
}

export async function deleteGoal(id: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const supabase = await createClient();
  const { error } = await supabase.from("goals").delete().eq("id", id);
  if (error) return { ok: false, error: "Couldn't delete. Try again." };
  await recordNetWorth();
  refresh();
  return { ok: true };
}

/** Add money to a goal (positive) or take some out (negative). */
export async function moveMoney(id: string, delta: number): Promise<Result> {
  const parsed = z.number().refine((n) => n !== 0 && Math.abs(n) <= 1e10).safeParse(delta);
  if (!parsed.success) return { ok: false, error: "Enter an amount above ₹0" };
  if (!isSupabaseConfigured) return { ok: true, preview: true };

  const supabase = await createClient();
  const { data, error } = await supabase.from("goals").select("saved").eq("id", id).single();
  if (error || !data) return { ok: false, error: "Couldn't find that goal." };
  const next = Math.round((Number(data.saved) + delta) * 100) / 100;
  if (next < 0) return { ok: false, error: `Only ${formatINR(Number(data.saved))} is saved in this goal.` };
  const { error: upErr } = await supabase.from("goals").update({ saved: next }).eq("id", id);
  if (upErr) return { ok: false, error: "Couldn't update. Try again." };
  await recordNetWorth();
  refresh();
  return { ok: true, saved: next };
}
