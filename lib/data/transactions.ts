import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { monthBounds } from "@/lib/dates";
import { demoTransactions } from "@/lib/demo-data";
import type { TransactionFilters, TransactionRow } from "@/lib/types";

const SELECT = `
  id, type, amount, my_share, occurred_on, note,
  category:categories(id, name, icon, color, bucket, kind),
  account:accounts!account_id(id, name, kind),
  payer:friends!paid_by_friend_id(id, name, upi_id),
  splits(friend_id, amount, friend:friends(name))
`;

type DbRow = {
  id: string;
  type: TransactionRow["type"];
  amount: number | string;
  my_share: number | string;
  occurred_on: string;
  note: string | null;
  category: TransactionRow["category"];
  account: TransactionRow["account"];
  payer: TransactionRow["payer"];
  splits: { friend_id: string; amount: number | string; friend: { name: string } | null }[];
};

function toRow(r: DbRow): TransactionRow {
  return {
    id: r.id,
    type: r.type,
    amount: Number(r.amount),
    myShare: Number(r.my_share),
    occurredOn: r.occurred_on,
    note: r.note,
    category: r.category,
    account: r.account,
    payer: r.payer,
    splits: r.splits.map((s) => ({ friendId: s.friend_id, name: s.friend?.name ?? "Friend", amount: Number(s.amount) })),
  };
}

/** All transactions dated within [start, end), newest first. */
export async function getTransactionsBetween(start: string, end: string): Promise<TransactionRow[]> {
  if (!isSupabaseConfigured) {
    return demoTransactions().filter((t) => t.occurredOn >= start && t.occurredOn < end);
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(SELECT)
    .gte("occurred_on", start)
    .lt("occurred_on", end)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error) throw new Error(`Couldn't load transactions: ${error.message}`);
  return (data as unknown as DbRow[]).map(toRow);
}

export function getMonthTransactions(month: string) {
  const { start, end } = monthBounds(month);
  return getTransactionsBetween(start, end);
}

export function filterTransactions(rows: TransactionRow[], f: TransactionFilters) {
  const q = f.q?.trim().toLowerCase();
  return rows.filter((t) => {
    if (f.type && t.type !== f.type) return false;
    if (f.cat && t.category?.id !== f.cat) return false;
    if (f.acct && t.account?.id !== f.acct) return false;
    if (f.friend && t.payer?.id !== f.friend && !t.splits.some((s) => s.friendId === f.friend)) return false;
    if (q) {
      const hay = [t.note, t.category?.name, t.account?.name, t.payer?.name, ...t.splits.map((s) => s.name), String(t.amount)]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): TransactionFilters {
  const one = (k: string) => (typeof sp[k] === "string" && sp[k] ? (sp[k] as string) : undefined);
  const type = one("type");
  return {
    q: one("q")?.slice(0, 80),
    type: type === "expense" || type === "income" ? type : undefined,
    cat: one("cat"),
    acct: one("acct"),
    friend: one("friend"),
  };
}

/** Spending counts only my share; money lent to friends isn't my spending. */
export function summarize(rows: TransactionRow[]) {
  let spent = 0;
  let income = 0;
  for (const t of rows) {
    if (t.type === "expense") spent += t.myShare;
    else if (t.type === "income") income += t.amount;
  }
  return { spent: round(spent), income: round(income), count: rows.length };
}

const round = (n: number) => Math.round(n * 100) / 100;
