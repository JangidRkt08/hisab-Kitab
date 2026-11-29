import { cn } from "@/lib/utils";

/** Wordmark: a rupee-coin mark + "Paisa" set in the display face. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-foreground", className)}>
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="var(--primary)" />
        <path
          d="M11 10h10M11 14.5h10M11 10h3.5a4.5 4.5 0 0 1 0 9H11l8 4"
          fill="none"
          stroke="var(--primary-foreground)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="font-heading text-xl font-semibold tracking-tight">Paisa</span>
      )}
    </span>
  );
}
