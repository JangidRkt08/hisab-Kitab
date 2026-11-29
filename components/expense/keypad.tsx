import { Delete } from "lucide-react";
import { cn } from "@/lib/utils";

const KEYS = [
  ["1", "2", "3", "back"],
  ["4", "5", "6", "+"],
  ["7", "8", "9", "−"],
  [".", "0", "00", "clear"],
] as const;

const LABEL: Record<string, string> = { back: "Delete", clear: "Clear", "+": "Plus", "−": "Minus" };

/** Phone-style keypad; + and − let you add up a bill ("120+80"). */
export function Keypad({ onKey }: { onKey: (key: string) => void }) {
  return (
    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Amount keypad">
      {KEYS.flat().map((k) => {
        const side = k === "back" || k === "+" || k === "−" || k === "clear";
        return (
          <button
            key={k}
            type="button"
            aria-label={LABEL[k] ?? k}
            onClick={() => {
              navigator.vibrate?.(8);
              onKey(k);
            }}
            className={cn(
              "grid h-12 place-items-center rounded-lg text-xl font-medium select-none transition-colors active:scale-[0.97]",
              side ? "bg-secondary text-muted-foreground active:bg-muted" : "num bg-card active:bg-secondary",
              k === "clear" && "text-sm"
            )}
          >
            {k === "back" ? <Delete className="size-5" /> : k === "clear" ? "C" : k}
          </button>
        );
      })}
    </div>
  );
}
