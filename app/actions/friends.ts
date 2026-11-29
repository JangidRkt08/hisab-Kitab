"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type Result = { ok: true; preview?: boolean; id?: string } | { ok: false; error: string };

const FriendInput = z.object({
  name: z.string().trim().min(1, "Enter a name").max(60),
  phone: z
    .string()
    .trim()
    .refine((v) => !v || /^\+?\d[\d\s-]{7,15}$/.test(v), "Enter a valid phone number")
    .optional(),
});
export type FriendInputType = z.input<typeof FriendInput>;

export async function saveFriend(id: string | null, input: FriendInputType): Promise<Result> {
  const parsed = FriendInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const row = { name: parsed.data.name, phone: parsed.data.phone?.replace(/[\s-]/g, "") || null };
  if (!isSupabaseConfigured) return { ok: true, preview: true, id: id ?? "preview" };

  const supabase = await createClient();
  const res = id
    ? await supabase.from("friends").update(row).eq("id", id).select("id").single()
    : await supabase.from("friends").insert(row).select("id").single();
  if (res.error) return { ok: false, error: "Couldn't save friend. Try again." };
  refresh();
  return { ok: true, id: res.data.id };
}

/** Removes the friend and their splits/settlements. Expenses themselves stay. */
export async function deleteFriend(id: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const supabase = await createClient();
  const { error } = await supabase.from("friends").delete().eq("id", id);
  if (error) return { ok: false, error: "Couldn't delete friend. Try again." };
  refresh();
  return { ok: true };
}

const Settlement = z.object({
  friendId: z.string().min(1),
  // + friend paid me, − I paid friend
  amount: z.number().refine((n) => n !== 0 && Math.abs(n) <= 1e9, "Enter an amount above ₹0"),
  accountId: z.string().nullable(),
  settledOn: z.iso.date(),
  note: z.string().trim().max(200).optional(),
});
export type SettlementInput = z.input<typeof Settlement>;

export async function recordSettlement(input: SettlementInput): Promise<Result> {
  const parsed = Settlement.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const s = parsed.data;
  if (!isSupabaseConfigured) return { ok: true, preview: true };

  const supabase = await createClient();
  const { error } = await supabase.from("settlements").insert({
    friend_id: s.friendId,
    amount: Math.round(s.amount * 100) / 100,
    account_id: s.accountId,
    settled_on: s.settledOn,
    note: s.note || null,
  });
  if (error) return { ok: false, error: "Couldn't record the settlement. Try again." };
  refresh();
  return { ok: true };
}

export async function deleteSettlement(id: string): Promise<Result> {
  if (!isSupabaseConfigured) return { ok: true, preview: true };
  const supabase = await createClient();
  const { error } = await supabase.from("settlements").delete().eq("id", id);
  if (error) return { ok: false, error: "Couldn't delete. Try again." };
  refresh();
  return { ok: true };
}
