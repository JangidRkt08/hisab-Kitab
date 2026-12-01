"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type LadderStep = {
  key: string;
  title: string;
  why: string;
  /** "auto" steps are worked out from your data; "manual" ones you tick yourself. */
  mode: "auto" | "manual";
  done?: boolean;
  progress?: string;
  href?: string;
  cta?: string;
  optional?: boolean;
};

const STORE = "paisa:wealth-ticks";

const CHANGE = "paisa:wealth-ticks-change";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(CHANGE, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CHANGE, cb);
  };
}
function readRaw() {
  try {
    return localStorage.getItem(STORE) ?? "{}";
  } catch {
    return "{}";
  }
}

/** The order to build wealth in; the first unfinished step is highlighted. */
export function Ladder({ steps }: { steps: LadderStep[] }) {
  // Ticks for the manual steps live on this device only.
  const raw = useSyncExternalStore(subscribe, readRaw, () => "{}");
  const ticks = useMemo<Record<string, boolean>>(() => {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }, [raw]);

  function toggle(key: string) {
    try {
      localStorage.setItem(STORE, JSON.stringify({ ...ticks, [key]: !ticks[key] }));
    } catch {}
    window.dispatchEvent(new Event(CHANGE));
  }

  const isDone = (s: LadderStep) => (s.mode === "auto" ? Boolean(s.done) : Boolean(ticks[s.key]));
  const nextKey = steps.find((s) => !isDone(s) && !s.optional)?.key;

  return (
    <ol className="space-y-2">
      {steps.map((s, i) => {
        const done = isDone(s);
        const next = s.key === nextKey;
        return (
          <li
            key={s.key}
            className={cn(
              "flex gap-3 rounded-xl border p-4 transition-colors",
              next ? "border-primary/50 bg-accent/40" : "bg-card",
              done && "opacity-75"
            )}
          >
            {s.mode === "manual" ? (
              <button
                type="button"
                onClick={() => toggle(s.key)}
                aria-pressed={done}
                aria-label={done ? `Mark "${s.title}" as not done` : `Mark "${s.title}" as done`}
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold",
                  done ? "border-primary bg-primary text-primary-foreground" : "border-input text-muted-foreground hover:border-primary"
                )}
              >
                {done ? <Check className="size-4" /> : i + 1}
              </button>
            ) : (
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold",
                  done ? "border-primary bg-primary text-primary-foreground" : "border-input text-muted-foreground"
                )}
                aria-hidden
              >
                {done ? <Check className="size-4" /> : i + 1}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                <span className={cn(done && "line-through decoration-muted-foreground/60")}>{s.title}</span>
                {next && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">Your next step</span>}
                {s.optional && <span className="text-xs font-normal text-muted-foreground">if it applies</span>}
                <span className="sr-only">{done ? "(done)" : "(not done)"}</span>
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">{s.why}</p>
              {(s.progress || s.href) && (
                <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  {s.progress && <span className="num font-medium">{s.progress}</span>}
                  {s.href && !done && (
                    <Link href={s.href} className="inline-flex items-center font-medium text-primary hover:underline">
                      {s.cta ?? "Open"} <ChevronRight className="size-4" />
                    </Link>
                  )}
                </p>
              )}
              {s.mode === "manual" && !done && <p className="mt-1 text-xs text-muted-foreground">Tap the circle when this is done.</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
