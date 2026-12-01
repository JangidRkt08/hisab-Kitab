import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { currentMonth, monthBounds, shiftMonth, todayISO } from "@/lib/dates";
import { getTransactionsBetween, summarize } from "./transactions";
import { getFriendSummaries } from "./friends";
import { getDueRecurring } from "./recurring";
import type { Bucket, TransactionRow } from "@/lib/types";

const round = (n: number) => Math.round(n * 100) / 100;

function daysIn(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

async function getTargets() {
  const fallback = { monthlyIncome: 0, need: 50, want: 30, savings: 20 };
  if (!isSupabaseConfigured) return { ...fallback, monthlyIncome: 32000 };
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("monthly_income, need_pct, want_pct, savings_pct").maybeSingle();
  if (!data) return fallback;
  return {
    monthlyIncome: Number(data.monthly_income ?? 0),
    need: data.need_pct ?? 50,
    want: data.want_pct ?? 30,
    savings: data.savings_pct ?? 20,
  };
}

/** Everything the Home screen shows, computed in one pass over this + last month. */
export async function getDashboard() {
  const today = todayISO();
  const month = currentMonth();
  const prev = shiftMonth(month, -1);
  const day = Number(today.slice(8, 10));
  const days = daysIn(month);

  const [rows, friends, targets, due] = await Promise.all([
    getTransactionsBetween(monthBounds(prev).start, monthBounds(month).end),
    getFriendSummaries(),
    getTargets(),
    getDueRecurring(),
  ]);
  const thisRows = rows.filter((t) => t.occurredOn.startsWith(month));
  const prevRows = rows.filter((t) => t.occurredOn.startsWith(prev));
  const now = summarize(thisRows);
  const before = summarize(prevRows);

  // Income: what was actually recorded; fall back to the expected salary from the profile.
  const incomeIsExpected = now.income === 0 && targets.monthlyIncome > 0;
  const income = incomeIsExpected ? targets.monthlyIncome : now.income;

  // Month-to-date comparison against the same day last month.
  const prevToDate = round(
    prevRows.filter((t) => t.type === "expense" && Number(t.occurredOn.slice(8, 10)) <= day).reduce((s, t) => s + t.myShare, 0)
  );

  // Cumulative spend per day for the trend chart.
  const cumulative = (list: TransactionRow[], upto: number) => {
    const perDay = new Array(upto + 1).fill(0);
    for (const t of list) if (t.type === "expense") perDay[Number(t.occurredOn.slice(8, 10))] += t.myShare;
    let run = 0;
    return perDay.map((v) => round((run += v)));
  };
  const thisCum = cumulative(thisRows, days);
  const prevDays = daysIn(prev);
  const prevCum = cumulative(prevRows, prevDays);
  const trend = Array.from({ length: Math.max(days, prevDays) }, (_, i) => ({
    day: i + 1,
    thisMonth: i + 1 <= day ? thisCum[i + 1] : null,
    lastMonth: i + 1 <= prevDays ? prevCum[i + 1] : null,
  }));

  // Needs / wants / savings against income.
  const byBucket: Record<Bucket, number> = { need: 0, want: 0, savings: 0 };
  const byCategory = new Map<string, { id: string; name: string; icon: string; color: string; amount: number }>();
  for (const t of thisRows) {
    if (t.type !== "expense" || !t.myShare) continue;
    byBucket[t.category?.bucket ?? "want"] += t.myShare;
    const key = t.category?.id ?? "none";
    const c = byCategory.get(key) ?? {
      id: key,
      name: t.category?.name ?? "Uncategorised",
      icon: t.category?.icon ?? "circle",
      color: t.category?.color ?? "#7B8580",
      amount: 0,
    };
    c.amount += t.myShare;
    byCategory.set(key, c);
  }
  const need = round(byBucket.need);
  const want = round(byBucket.want);
  // Savings = everything not spent on needs/wants (includes SIP/investment entries).
  const savings = round(income - need - want);

  const categories = [...byCategory.values()].map((c) => ({ ...c, amount: round(c.amount) })).sort((a, b) => b.amount - a.amount);
  const TOP = 6;
  const topCategories =
    categories.length > TOP + 1
      ? [
          ...categories.slice(0, TOP),
          {
            id: "other",
            name: `${categories.length - TOP} more`,
            icon: "circle",
            color: "#7B8580",
            amount: round(categories.slice(TOP).reduce((s, c) => s + c.amount, 0)),
          },
        ]
      : categories;

  // First week of the month: a short recap of last month.
  let recap: null | {
    month: string;
    spent: number;
    income: number;
    keptPct: number | null;
    top: { name: string; amount: number; color: string }[];
  } = null;
  if (day <= 7 && prevRows.length) {
    const byCat = new Map<string, { name: string; amount: number; color: string }>();
    for (const t of prevRows) {
      if (t.type !== "expense" || !t.myShare) continue;
      const key = t.category?.id ?? "none";
      const c = byCat.get(key) ?? { name: t.category?.name ?? "Uncategorised", amount: 0, color: t.category?.color ?? "#7B8580" };
      c.amount += t.myShare;
      byCat.set(key, c);
    }
    recap = {
      month: prev,
      spent: before.spent,
      income: before.income,
      keptPct: before.income > 0 ? Math.round(((before.income - before.spent) / before.income) * 100) : null,
      top: [...byCat.values()].sort((a, b) => b.amount - a.amount).slice(0, 3).map((c) => ({ ...c, amount: round(c.amount) })),
    };
  }

  const left = round(income - now.spent);
  const daysLeft = days - day + 1; // including today

  return {
    month,
    prev,
    today,
    day,
    days,
    spent: now.spent,
    income,
    incomeIsExpected,
    count: now.count,
    prevToDate,
    prevTotal: before.spent,
    left,
    perDayLeft: left > 0 ? round(left / daysLeft) : 0,
    daysLeft,
    savingsRate: income > 0 ? Math.round(((income - now.spent) / income) * 100) : null,
    buckets: { need, want, savings, targets },
    categories: topCategories,
    trend,
    recent: thisRows.slice(0, 6),
    recap,
    due: due.items,
    friends: {
      owedToMe: round(friends.reduce((s, f) => s + Math.max(f.balance, 0), 0)),
      iOwe: round(friends.reduce((s, f) => s + Math.max(-f.balance, 0), 0)),
      top: friends.filter((f) => f.balance !== 0).slice(0, 3),
    },
  };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
