import type { Goal } from "./types";

/** Whole months from `from` (yyyy-MM-dd) until `to`, counting the current month; at least 1. */
export function monthsUntil(from: string, to: string) {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  let months = (ty - fy) * 12 + (tm - fm);
  if (td >= fd) months += 1; // the deadline month itself still gives time to save
  return Math.max(months, 0);
}

export type GoalStatus =
  | { kind: "done" }
  | { kind: "no-deadline"; remaining: number }
  | { kind: "overdue"; remaining: number }
  | { kind: "on-the-way"; remaining: number; months: number; perMonth: number };

export function goalStatus(g: Goal, today: string): GoalStatus {
  const remaining = Math.max(Math.round((g.target - g.saved) * 100) / 100, 0);
  if (remaining === 0) return { kind: "done" };
  if (!g.deadline) return { kind: "no-deadline", remaining };
  if (g.deadline < today) return { kind: "overdue", remaining };
  const months = Math.max(monthsUntil(today, g.deadline), 1);
  return { kind: "on-the-way", remaining, months, perMonth: Math.ceil(remaining / months / 10) * 10 };
}

export function deadlineLabel(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
