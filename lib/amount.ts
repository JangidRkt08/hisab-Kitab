/**
 * Evaluates what was typed on the keypad: "250", "120+80", "500-45.5".
 * Only + and − are allowed; a trailing operator is ignored so the total stays
 * visible while typing ("12+" → 12). Returns null for empty or invalid input.
 */
export function evaluateAmount(expr: string): number | null {
  const cleaned = expr.replace(/\s/g, "").replace(/−/g, "-");
  if (!cleaned || !/^[\d.+-]+$/.test(cleaned)) return null;
  const tokens = cleaned.match(/[+-]?[^+-]+/g);
  if (!tokens) return null;
  let total = 0;
  for (const t of tokens) {
    if (!/^[+-]?\d*\.?\d+$/.test(t) && !/^[+-]?\d+\.$/.test(t)) return null;
    total += Number(t);
  }
  if (!Number.isFinite(total)) return null;
  return Math.round(total * 100) / 100;
}

export function hasOperator(expr: string) {
  return /\d[+−-]/.test(expr);
}

/** Applies a keypad press, keeping the expression well-formed. */
export function pressKey(expr: string, key: string): string {
  if (key === "back") return expr.slice(0, -1);
  if (key === "clear") return "";

  const last = expr.at(-1) ?? "";
  const isOp = (c: string) => c === "+" || c === "−";

  if (isOp(key)) {
    if (!expr) return expr;
    return isOp(last) ? expr.slice(0, -1) + key : expr + key;
  }

  const currentNumber = expr.split(/[+−]/).at(-1) ?? "";
  if (key === ".") {
    if (currentNumber.includes(".")) return expr;
    return expr + (currentNumber === "" ? "0." : ".");
  }
  // digits (and "00")
  const decimals = currentNumber.split(".")[1];
  if (decimals !== undefined && decimals.length >= 2) return expr;
  if (currentNumber.replace(".", "").length >= 8) return expr;
  if (currentNumber === "0" && key !== ".") return expr.slice(0, -1) + key.replace(/^0+/, "0");
  if (currentNumber === "" && key === "00") return expr + "0";
  return expr + key;
}
