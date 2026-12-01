const inrWhole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inrPaise = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Whole rupees stay whole (₹450); anything with paise shows both digits (₹942.50). */
function fmt(n: number) {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? inrWhole.format(rounded) : inrPaise.format(rounded);
}

const inrCompact = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** ₹1,25,000 or ₹1,250.50 — Indian digit grouping. */
export function formatINR(amount: number, opts: { sign?: boolean } = {}) {
  const abs = fmt(Math.abs(amount));
  const sign = amount < 0 ? "−" : opts.sign && amount > 0 ? "+" : "";
  return `${sign}₹${abs}`;
}

/** ₹1.2L, ₹3.4Cr style for chart axes and tight spaces. */
export function formatINRCompact(amount: number) {
  return `₹${inrCompact.format(amount)}`;
}

/** Split into rupees and paise so the UI can render paise quieter. */
export function splitINR(amount: number) {
  const abs = Math.abs(amount);
  const rupees = Math.trunc(abs);
  const paise = Math.round((abs - rupees) * 100);
  return {
    negative: amount < 0,
    rupees: new Intl.NumberFormat("en-IN").format(rupees),
    paise: paise ? String(paise).padStart(2, "0") : null,
  };
}

/** 1st, 2nd, 3rd, 11th, 22nd… */
export function ordinal(n: number) {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suffix}`;
}
