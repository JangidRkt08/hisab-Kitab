import type { TransactionRow } from "./types";

const HEADERS = ["Date", "Type", "Category", "Note", "Amount", "My share", "Paid with", "Paid by", "Split with", "Friends owe me", "I owe friends"];

function cell(v: string | number | null | undefined) {
  const s = v == null ? "" : String(v);
  // Quote when needed; neutralise leading = + - @ so spreadsheets don't run formulas.
  const safe = /^[=+\-@]/.test(s) && typeof v === "string" ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV with a UTF-8 BOM so Excel shows ₹ and Hindi text correctly. */
export function transactionsToCsv(rows: TransactionRow[]) {
  const lines = rows.map((t) => {
    const owedToMe = t.splits.filter((s) => s.amount > 0).reduce((a, s) => a + s.amount, 0);
    const iOwe = t.splits.filter((s) => s.amount < 0).reduce((a, s) => a - s.amount, 0);
    return [
      t.occurredOn,
      t.type,
      t.category?.name,
      t.note,
      t.amount.toFixed(2),
      t.myShare.toFixed(2),
      t.payer ? "" : t.account?.name,
      t.payer ? t.payer.name : "Me",
      t.splits.map((s) => s.name).join("; "),
      owedToMe ? owedToMe.toFixed(2) : "",
      iOwe ? iOwe.toFixed(2) : "",
    ]
      .map(cell)
      .join(",");
  });
  return "﻿" + [HEADERS.join(","), ...lines].join("\r\n") + "\r\n";
}
