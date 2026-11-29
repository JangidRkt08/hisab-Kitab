import { cn } from "@/lib/utils";
import { splitINR } from "@/lib/format";

type Tone = "default" | "income" | "spend" | "pending" | "muted";

const toneClass: Record<Tone, string> = {
  default: "text-foreground",
  income: "text-income",
  spend: "text-spend",
  pending: "text-pending",
  muted: "text-muted-foreground",
};

/**
 * Renders ₹ amounts with Indian grouping; the ₹ sign and paise sit
 * smaller and lighter so the rupee figure reads first.
 */
export function Money({
  amount,
  tone = "default",
  sign = false,
  className,
}: {
  amount: number;
  tone?: Tone;
  sign?: boolean;
  className?: string;
}) {
  const { negative, rupees, paise } = splitINR(amount);
  const prefix = negative ? "−" : sign && amount > 0 ? "+" : "";
  return (
    <span className={cn("num inline-flex items-baseline", toneClass[tone], className)}>
      {prefix && <span aria-hidden>{prefix}</span>}
      <span className="mr-[0.1em] font-sans text-[0.72em] font-normal opacity-70">₹</span>
      <span className="font-semibold">{rupees}</span>
      {paise && <span className="text-[0.55em] font-medium opacity-60">.{paise}</span>}
      <span className="sr-only">{negative ? "minus " : ""}rupees</span>
    </span>
  );
}
