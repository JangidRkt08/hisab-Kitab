import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES, PREVIEW_FRIENDS } from "./defaults";
import { computeSplit } from "./split";
import { shiftMonth, todayISO } from "./dates";
import type { TransactionRow } from "./types";

/**
 * Six months of believable sample entries for preview mode, so every screen
 * can be judged with data before Supabase is connected. Deterministic per day.
 */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cat = (name: string) => DEFAULT_CATEGORIES.find((c) => c.name === name)!;
const [upi, cash, card] = DEFAULT_ACCOUNTS;
const [rahul, priya] = PREVIEW_FRIENDS;

const DAILY: [string, number, number, string[], number][] = [
  // category, min, max, notes, weight
  ["Food", 40, 450, ["Chai & samosa", "Swiggy dinner", "Lunch at canteen", "Zomato biryani", "Momos"], 6],
  ["Travel", 30, 260, ["Auto to office", "Metro recharge", "Rapido bike", "Uber home"], 4],
  ["Groceries", 120, 900, ["Blinkit order", "Vegetables", "Zepto groceries", "Milk & bread"], 3],
  ["Shopping", 300, 2200, ["Myntra t-shirt", "Amazon earphones", "Shoes"], 1],
  ["Entertainment", 150, 650, ["Movie tickets", "Spotify", "Bowling"], 1],
  ["Lifestyle", 150, 800, ["Haircut", "Gym supplements"], 1],
  ["Health", 80, 700, ["Pharmacy", "Doctor visit"], 1],
];
const TOTAL_WEIGHT = DAILY.reduce((s, d) => s + d[4], 0);

let counter = 0;
function row(partial: Omit<TransactionRow, "id" | "payer" | "splits" | "myShare" | "account"> & Partial<TransactionRow>): TransactionRow {
  counter += 1;
  return {
    id: `demo-${counter}`,
    payer: null,
    splits: [],
    myShare: partial.amount,
    account: upi,
    ...partial,
  };
}

let cache: { key: string; rows: TransactionRow[] } | null = null;

export function demoTransactions(): TransactionRow[] {
  const today = todayISO();
  if (cache?.key === today) return cache.rows;
  counter = 0;
  const rows: TransactionRow[] = [];
  const thisMonth = today.slice(0, 7);

  for (let back = 5; back >= 0; back--) {
    const month = shiftMonth(thisMonth, -back);
    const [y, m] = month.split("-").map(Number);
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const lastDay = back === 0 ? Number(today.slice(8, 10)) : days;
    const r = rng(y * 100 + m);
    const d = (n: number) => `${month}-${String(n).padStart(2, "0")}`;

    rows.push(row({ type: "income", amount: 32000, occurredOn: d(1), note: "Salary", category: cat("Salary") }));
    if (lastDay >= 5) rows.push(row({ type: "expense", amount: 9000, occurredOn: d(5), note: "Room rent", category: cat("Rent") }));
    if (lastDay >= 7) rows.push(row({ type: "expense", amount: 2000, occurredOn: d(7), note: "Nifty 50 index fund SIP", category: cat("Investments") }));
    if (lastDay >= 10) rows.push(row({ type: "expense", amount: 299, occurredOn: d(10), note: "Jio recharge", category: cat("Bills"), account: card }));
    if (lastDay >= 12) rows.push(row({ type: "expense", amount: 640 + Math.round(r() * 300), occurredOn: d(12), note: "Electricity bill", category: cat("Bills") }));

    for (let day = 1; day <= lastDay; day++) {
      const count = r() < 0.25 ? 0 : r() < 0.6 ? 1 : 2;
      for (let i = 0; i < count; i++) {
        let pick = r() * TOTAL_WEIGHT;
        const entry = DAILY.find((e) => (pick -= e[4]) < 0) ?? DAILY[0];
        const [name, min, max, notes] = entry;
        const amount = Math.round((min + r() * (max - min)) / 5) * 5;
        const base = {
          type: "expense" as const,
          amount,
          occurredOn: d(day),
          note: notes[Math.floor(r() * notes.length)],
          category: cat(name),
          account: r() < 0.7 ? upi : cash,
        };
        const roll = r();
        if (name === "Food" && roll < 0.15) {
          // I paid, split with both friends
          const s = computeSplit({ amount: amount * 3, paidBy: "me", splitWith: [rahul.id, priya.id], includeMe: true });
          rows.push(row({ ...base, amount: amount * 3, note: "Dinner with Rahul & Priya", myShare: s.myShare, splits: s.splits.map((x) => ({ ...x, name: x.friendId === rahul.id ? "Rahul" : "Priya" })) }));
        } else if (name === "Travel" && roll < 0.2) {
          // Rahul paid for my cab
          rows.push(row({ ...base, account: null, payer: rahul, splits: [{ friendId: rahul.id, name: "Rahul", amount: -amount }] }));
        } else {
          rows.push(row(base));
        }
      }
    }
  }
  rows.sort((a, b) => (a.occurredOn < b.occurredOn ? 1 : a.occurredOn > b.occurredOn ? -1 : 0));
  cache = { key: today, rows };
  return rows;
}

/** Sample settle-ups so preview balances look lived-in. + friend paid me, − I paid friend. */
export function demoSettlements() {
  const month = todayISO().slice(0, 7);
  return [
    { id: "demo-s1", friendId: PREVIEW_FRIENDS[1].id, amount: 500, date: `${shiftMonth(month, -1)}-28`, accountName: "UPI", note: "For dinners" },
    { id: "demo-s2", friendId: PREVIEW_FRIENDS[0].id, amount: -300, date: `${shiftMonth(month, -2)}-15`, accountName: "Cash", note: null },
  ];
}

/** Sample monthly limits (by category name) for preview mode. */
export const DEMO_BUDGETS: Record<string, number> = {
  Food: 2500,
  Groceries: 4500,
  Travel: 1500,
  Shopping: 2000,
  Entertainment: 1500,
  Rent: 9000,
};

/** Sample goals for preview mode (deadlines relative to today). */
export function demoGoals() {
  const month = todayISO().slice(0, 7);
  return [
    { id: "demo-ef", name: "Emergency fund", target: 90000, saved: 42000, deadline: null, isEmergencyFund: true },
    { id: "demo-goa", name: "Goa trip", target: 15000, saved: 6000, deadline: `${shiftMonth(month, 4)}-15`, isEmergencyFund: false },
    { id: "demo-phone", name: "New phone", target: 25000, saved: 3000, deadline: `${shiftMonth(month, 8)}-01`, isEmergencyFund: false },
  ];
}

/** Sample investments for preview mode. */
export function demoInvestments() {
  const month = todayISO().slice(0, 7);
  return [
    { id: "demo-sip", name: "Nifty 50 index fund", kind: "sip" as const, monthly: 2000, invested: 24000, currentValue: 26150, startedOn: `${shiftMonth(month, -12)}-07` },
    { id: "demo-ppf", name: "PPF (SBI)", kind: "ppf" as const, monthly: 500, invested: 6000, currentValue: 6230, startedOn: `${shiftMonth(month, -12)}-10` },
  ];
}

/** Sample net-worth history for preview mode (oldest first). */
export function demoNetWorthHistory() {
  const month = todayISO().slice(0, 7);
  const totals = [52000, 58500, 63800, 70200, 76900, 85600];
  return totals.map((total, i) => ({ month: shiftMonth(month, i - 5), total }));
}

/** Sample repeating entries for preview mode. */
export function demoRecurring() {
  const prev = shiftMonth(todayISO().slice(0, 7), -1);
  const cat = (n: string) => DEFAULT_CATEGORIES.find((c) => c.name === n)!;
  const [upi, , card] = DEFAULT_ACCOUNTS;
  return [
    { id: "demo-r1", type: "income" as const, amount: 32000, note: "Salary", dayOfMonth: 1, lastDoneMonth: prev, category: cat("Salary"), account: upi },
    { id: "demo-r2", type: "expense" as const, amount: 9000, note: "Room rent", dayOfMonth: 5, lastDoneMonth: prev, category: cat("Rent"), account: upi },
    { id: "demo-r3", type: "expense" as const, amount: 2000, note: "Nifty 50 index fund SIP", dayOfMonth: 7, lastDoneMonth: prev, category: cat("Investments"), account: upi },
    { id: "demo-r4", type: "expense" as const, amount: 299, note: "Jio recharge", dayOfMonth: 28, lastDoneMonth: prev, category: cat("Bills"), account: card },
  ];
}
