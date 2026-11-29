const inr = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

const inrCompact = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** ₹1,25,000 or ₹1,250.50 — Indian digit grouping. */
export function formatINR(amount: number, opts: { sign?: boolean } = {}) {
  const abs = inr.format(Math.abs(amount));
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
