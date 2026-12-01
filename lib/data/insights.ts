import "server-only";
import { currentMonth, monthBounds, monthLabel, shiftMonth, todayISO } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { getTransactionsBetween } from "./transactions";
import type { TransactionRow } from "@/lib/types";

const round = (n: number) => Math.round(n * 100) / 100;
const daysIn = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
const dayOf = (iso: string) => Number(iso.slice(8, 10));
const isExpense = (t: TransactionRow) => t.type === "expense" && t.myShare > 0;
const pctChange = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);

export type Callout = { tone: "up" | "down" | "info"; title: string; detail: string };

/** Everything on the Insights page for one month, compared with the month before and the last six. */
export async function getInsights(month: string) {
  const today = todayISO();
  const isCurrent = month === currentMonth();
  const prev = shiftMonth(month, -1);
  // For a month in progress, compare against last month up to the same day.
  const cutoff = isCurrent ? dayOf(today) : daysIn(month);
  const prevCutoff = isCurrent ? Math.min(cutoff, daysIn(prev)) : daysIn(prev);

  const first = shiftMonth(month, -5);
  const rows = await getTransactionsBetween(monthBounds(first).start, monthBounds(month).end);
  const inMonth = (m: string, upto = 31) => rows.filter((t) => t.occurredOn.startsWith(m) && dayOf(t.occurredOn) <= upto);

  const thisRows = inMonth(month);
  const prevRows = inMonth(prev, prevCutoff);
  const spentOf = (list: TransactionRow[]) => round(list.filter(isExpense).reduce((s, t) => s + t.myShare, 0));
  const spent = spentOf(thisRows);
  const prevSpent = spentOf(prevRows);

  // 6-month series
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(first, i)).map((m) => {
    const list = inMonth(m);
    return {
      month: m,
      label: monthLabel(m, { short: true }).split(" ")[0],
      spent: spentOf(list),
      income: round(list.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0)),
      partial: m === currentMonth(),
    };
  });
  const fullMonths = months.filter((m) => !m.partial && m.spent > 0);
  const avgSpent = fullMonths.length ? Math.round(fullMonths.reduce((s, m) => s + m.spent, 0) / fullMonths.length) : 0;

  // Categories: this month vs last (same period), plus a 6-month series each
  type Cat = { id: string; name: string; icon: string; color: string; now: number; before: number; series: number[] };
  const cats = new Map<string, Cat>();
  const touch = (t: TransactionRow) => {
    const id = t.category?.id ?? "none";
    if (!cats.has(id)) {
      cats.set(id, {
        id,
        name: t.category?.name ?? "Uncategorised",
        icon: t.category?.icon ?? "circle",
        color: t.category?.color ?? "#7B8580",
        now: 0,
        before: 0,
        series: new Array(6).fill(0),
      });
    }
    return cats.get(id)!;
  };
  for (const t of rows.filter(isExpense)) {
    const c = touch(t);
    const idx = months.findIndex((m) => t.occurredOn.startsWith(m.month));
    if (idx >= 0) c.series[idx] += t.myShare;
  }
  for (const t of thisRows.filter(isExpense)) touch(t).now += t.myShare;
  for (const t of prevRows.filter(isExpense)) touch(t).before += t.myShare;
  const categories = [...cats.values()]
    .map((c) => ({ ...c, now: round(c.now), before: round(c.before), series: c.series.map(round), change: pctChange(c.now, c.before) }))
    .filter((c) => c.now > 0 || c.before > 0)
    .sort((a, b) => b.now - a.now || b.before - a.before);

  // Day-of-week pattern over the last 3 months (average spend per calendar day)
  const since = monthBounds(shiftMonth(month, -2)).start;
  const last = isCurrent ? today : `${month}-${String(daysIn(month)).padStart(2, "0")}`; // inclusive
  const totals = new Array(7).fill(0);
  const counts = new Array(7).fill(0);
  for (const d = new Date(`${since}T00:00:00Z`); d.toISOString().slice(0, 10) <= last; d.setUTCDate(d.getUTCDate() + 1)) {
    counts[d.getUTCDay()] += 1;
  }
  for (const t of rows.filter(isExpense)) {
    if (t.occurredOn < since || t.occurredOn > last) continue;
    // Fixed monthly bills would skew the weekday picture.
    if (t.category?.name === "Rent" || t.category?.bucket === "savings") continue;
    totals[new Date(`${t.occurredOn}T00:00:00Z`).getUTCDay()] += t.myShare;
  }
  const order = [1, 2, 3, 4, 5, 6, 0]; // Mon..Sun
  const weekdays = order.map((d) => ({
    label: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d],
    avg: counts[d] ? Math.round(totals[d] / counts[d]) : 0,
  }));

  const biggest = thisRows.filter(isExpense).sort((a, b) => b.myShare - a.myShare).slice(0, 5);

  // Repeated habits: same note 3+ times this month
  const habits = new Map<string, { note: string; count: number; total: number }>();
  for (const t of thisRows.filter(isExpense)) {
    const key = t.note?.trim().toLowerCase();
    if (!key) continue;
    const h = habits.get(key) ?? { note: t.note!.trim(), count: 0, total: 0 };
    h.count += 1;
    h.total += t.myShare;
    habits.set(key, h);
  }
  const repeats = [...habits.values()].filter((h) => h.count >= 3).sort((a, b) => b.total - a.total).slice(0, 3).map((h) => ({ ...h, total: round(h.total) }));

  const shared = round(thisRows.filter((t) => isExpense(t) && (t.payer || t.splits.length)).reduce((s, t) => s + t.myShare, 0));

  // Plain-language callouts, most useful first
  const callouts: Callout[] = [];
  const period = isCurrent ? `by day ${cutoff} last month` : `in ${monthLabel(prev).split(" ")[0]}`;
  const total = pctChange(spent, prevSpent);
  if (total !== null && Math.abs(total) >= 5) {
    callouts.push({
      tone: total > 0 ? "up" : "down",
      title: `${Math.abs(total)}% ${total > 0 ? "more" : "less"} spending overall`,
      detail: `${formatINR(spent)} vs ${formatINR(prevSpent)} ${period}.`,
    });
  }
  const movers = categories.filter((c) => c.before >= 200 && c.change !== null && Math.abs(c.now - c.before) >= 200);
  const up = [...movers].sort((a, b) => b.now - b.before - (a.now - a.before))[0];
  const down = [...movers].sort((a, b) => a.now - a.before - (b.now - b.before))[0];
  if (up && up.now > up.before) {
    callouts.push({ tone: "up", title: `${up.change}% more on ${up.name}`, detail: `${formatINR(up.now)} vs ${formatINR(up.before)} ${period}.` });
  }
  if (down && down.now < down.before) {
    callouts.push({ tone: "down", title: `${Math.abs(down.change!)}% less on ${down.name}`, detail: `${formatINR(down.now)} vs ${formatINR(down.before)} ${period}. Nice.` });
  }
  const weekend = (weekdays[5].avg + weekdays[6].avg) / 2;
  const weekday = weekdays.slice(0, 5).reduce((s, d) => s + d.avg, 0) / 5;
  if (weekday > 0 && weekend > weekday * 1.3) {
    callouts.push({
      tone: "info",
      title: `Weekends cost ${Math.round((weekend / weekday - 1) * 100)}% more`,
      detail: `About ${formatINR(Math.round(weekend))} a day on Sat–Sun vs ${formatINR(Math.round(weekday))} on weekdays.`,
    });
  }
  if (repeats[0]) {
    callouts.push({
      tone: "info",
      title: `${repeats[0].note}: ${repeats[0].count} times`,
      detail: `${formatINR(repeats[0].total)} this month. Small repeats add up.`,
    });
  }

  return {
    month,
    prev,
    isCurrent,
    cutoff,
    spent,
    prevSpent,
    avgSpent,
    months,
    categories,
    weekdays,
    biggest,
    repeats,
    shared,
    callouts: callouts.slice(0, 4),
    today,
  };
}

export type Insights = Awaited<ReturnType<typeof getInsights>>;
