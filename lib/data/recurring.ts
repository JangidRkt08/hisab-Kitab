import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { demoRecurring } from "@/lib/demo-data";
import { currentMonth, todayISO } from "@/lib/dates";
import type { RecurringRule } from "@/lib/types";

type Db = {
  id: string;
  type: "expense" | "income";
  amount: number | string;
  note: string | null;
  day_of_month: number;
  last_done_month: string | null;
  category: RecurringRule["category"];
  account: RecurringRule["account"];
};

/** `ready: false` means 0003_recurring.sql hasn't been run yet. */
export async function getRecurring(): Promise<{ ready: boolean; rules: RecurringRule[] }> {
  if (!isSupabaseConfigured) return { ready: true, rules: demoRecurring() };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recurring")
    .select("id, type, amount, note, day_of_month, last_done_month, category:categories(id, name, icon, color, bucket, kind), account:accounts(id, name, kind)")
    .order("day_of_month");
  if (error) return { ready: false, rules: [] };
  return {
    ready: true,
    rules: (data as unknown as Db[]).map((r) => ({
      id: r.id,
      type: r.type,
      amount: Number(r.amount),
      note: r.note,
      dayOfMonth: r.day_of_month,
      lastDoneMonth: r.last_done_month,
      category: r.category,
      account: r.account,
    })),
  };
}

function daysIn(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** The date this rule falls on in `month` (31st becomes 30th/28th in shorter months). */
export function dueDate(rule: Pick<RecurringRule, "dayOfMonth">, month: string) {
  const day = Math.min(rule.dayOfMonth, daysIn(month));
  return `${month}-${String(day).padStart(2, "0")}`;
}

/** Rules not yet added this month that are due now, or within the next 3 days. */
export async function getDueRecurring() {
  const { ready, rules } = await getRecurring();
  const month = currentMonth();
  const today = todayISO();
  const day = Number(today.slice(8, 10));
  const pending = rules
    .filter((r) => r.lastDoneMonth !== month)
    .map((r) => {
      const date = dueDate(r, month);
      const d = Number(date.slice(8, 10));
      return { rule: r, date, overdue: d <= day, inDays: d - day };
    })
    .filter((x) => x.overdue || x.inDays <= 3);
  return { ready, items: pending };
}
