import type { Account, Category, Friend } from "./types";

/** Mirrors the rows the database creates for a new user — used in preview mode. */
export const DEFAULT_CATEGORIES: Category[] = [
  ["Food", "utensils", "#E07A3F", "want"],
  ["Groceries", "shopping-basket", "#5E9E4A", "need"],
  ["Rent", "home", "#4F6BD8", "need"],
  ["Travel", "bus", "#2B9EB3", "need"],
  ["Bills", "receipt", "#7A6FD0", "need"],
  ["Shopping", "shopping-bag", "#D2558C", "want"],
  ["Lifestyle", "sparkles", "#B9578F", "want"],
  ["Health", "heart-pulse", "#D1423A", "need"],
  ["Emergency", "siren", "#B5452F", "need"],
  ["Education", "graduation-cap", "#3F7FBF", "need"],
  ["Entertainment", "clapperboard", "#9A5CC6", "want"],
  ["Gifts", "gift", "#C9853A", "want"],
  ["Investments", "trending-up", "#0E8A5F", "savings"],
  ["Other", "circle", "#7B8580", "want"],
]
  .map(([name, icon, color, bucket]): Category => ({
    id: `preview-${name.toLowerCase()}`,
    name,
    icon,
    color,
    bucket: bucket as Category["bucket"],
    kind: "expense",
  }))
  .concat([
    { id: "preview-salary", name: "Salary", icon: "wallet", color: "#0E8A5F", bucket: "savings", kind: "income" },
    { id: "preview-other-income", name: "Other income", icon: "plus-circle", color: "#3E9C7A", bucket: "savings", kind: "income" },
  ]);

export const DEFAULT_ACCOUNTS: Account[] = [
  { id: "preview-upi", name: "UPI", kind: "upi" },
  { id: "preview-cash", name: "Cash", kind: "cash" },
  { id: "preview-card", name: "Card", kind: "card" },
];

export const PREVIEW_FRIENDS: Friend[] = [
  { id: "preview-rahul", name: "Rahul", upi_id: null },
  { id: "preview-priya", name: "Priya", upi_id: null },
];
