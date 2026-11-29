import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { demoSettlements, demoTransactions } from "@/lib/demo-data";
import { PREVIEW_FRIENDS } from "@/lib/defaults";
import type { FriendActivity, FriendSummary } from "@/lib/types";

type Raw = {
  friends: { id: string; name: string; upi_id: string | null; phone: string | null }[];
  splits: { id: string; friendId: string; amount: number; date: string; title: string; bill: number; paidByFriend: boolean }[];
  settlements: { id: string; friendId: string; amount: number; date: string; accountName: string | null; note: string | null }[];
};

async function loadRaw(friendId?: string): Promise<Raw> {
  if (!isSupabaseConfigured) {
    const splits = demoTransactions().flatMap((t) =>
      t.splits.map((s, i) => ({
        id: `${t.id}-${i}`,
        friendId: s.friendId,
        amount: s.amount,
        date: t.occurredOn,
        title: t.note || t.category?.name || "Expense",
        bill: t.amount,
        paidByFriend: Boolean(t.payer),
      }))
    );
    const pick = <T extends { friendId: string }>(rows: T[]) => (friendId ? rows.filter((r) => r.friendId === friendId) : rows);
    return {
      friends: PREVIEW_FRIENDS.filter((f) => !friendId || f.id === friendId).map((f) => ({ ...f, phone: null })),
      splits: pick(splits),
      settlements: pick(demoSettlements()),
    };
  }

  const supabase = await createClient();
  let fq = supabase.from("friends").select("id, name, upi_id, phone").order("name");
  let sq = supabase
    .from("splits")
    .select("id, friend_id, amount, transaction:transactions(occurred_on, note, amount, paid_by_friend_id, category:categories(name))");
  let tq = supabase.from("settlements").select("id, friend_id, amount, settled_on, note, account:accounts(name)");
  if (friendId) {
    fq = fq.eq("id", friendId);
    sq = sq.eq("friend_id", friendId);
    tq = tq.eq("friend_id", friendId);
  }
  const [f, s, t] = await Promise.all([fq, sq, tq]);
  if (f.error || s.error || t.error) throw new Error("Couldn't load friends. Try again.");

  type SplitDb = {
    id: string;
    friend_id: string;
    amount: number | string;
    transaction: { occurred_on: string; note: string | null; amount: number | string; paid_by_friend_id: string | null; category: { name: string } | null } | null;
  };
  type SettleDb = { id: string; friend_id: string; amount: number | string; settled_on: string; note: string | null; account: { name: string } | null };

  return {
    friends: f.data,
    splits: (s.data as unknown as SplitDb[]).map((r) => ({
      id: r.id,
      friendId: r.friend_id,
      amount: Number(r.amount),
      date: r.transaction?.occurred_on ?? "",
      title: r.transaction?.note || r.transaction?.category?.name || "Expense",
      bill: Number(r.transaction?.amount ?? 0),
      paidByFriend: Boolean(r.transaction?.paid_by_friend_id),
    })),
    settlements: (t.data as unknown as SettleDb[]).map((r) => ({
      id: r.id,
      friendId: r.friend_id,
      amount: Number(r.amount),
      date: r.settled_on,
      accountName: r.account?.name ?? null,
      note: r.note,
    })),
  };
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Every friend with their running balance — biggest amounts first, settled friends last. */
export async function getFriendSummaries(): Promise<FriendSummary[]> {
  const raw = await loadRaw();
  return raw.friends
    .map((f) => {
      const splits = raw.splits.filter((s) => s.friendId === f.id);
      const settles = raw.settlements.filter((s) => s.friendId === f.id);
      const balance = round(splits.reduce((a, s) => a + s.amount, 0) - settles.reduce((a, s) => a + s.amount, 0));
      const dates = [...splits.map((s) => s.date), ...settles.map((s) => s.date)].sort();
      return { ...f, balance, lastActivity: dates.at(-1) ?? null };
    })
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance) || a.name.localeCompare(b.name));
}

export async function getFriendDetail(id: string) {
  const raw = await loadRaw(id);
  const friend = raw.friends[0];
  if (!friend) return null;
  const activity: FriendActivity[] = [
    ...raw.splits.map((s) => ({ kind: "split" as const, id: s.id, date: s.date, title: s.title, bill: s.bill, paidByFriend: s.paidByFriend, amount: s.amount })),
    ...raw.settlements.map((s) => ({ kind: "settlement" as const, id: s.id, date: s.date, amount: s.amount, accountName: s.accountName, note: s.note })),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const balance = round(raw.splits.reduce((a, s) => a + s.amount, 0) - raw.settlements.reduce((a, s) => a + s.amount, 0));
  return { friend, balance, activity };
}
