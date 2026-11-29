"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Loader2, Search, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };

/** Search + filter chips. All state lives in the URL so filtered views can be bookmarked. */
export function TransactionFilters({
  categories,
  accounts,
  friends,
}: {
  categories: Option[];
  accounts: Option[];
  friends: Option[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const lastPushed = useRef(params.get("q") ?? "");

  function update(key: string, value: string | null) {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(key, value);
    else sp.delete(key);
    const qs = sp.toString();
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  // Debounced search → URL
  useEffect(() => {
    if (q === lastPushed.current) return;
    const id = setTimeout(() => {
      lastPushed.current = q;
      update("q", q.trim() || null);
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const filters: { key: string; label: string; all: string; options: Option[] }[] = [
    { key: "type", label: "Type", all: "All types", options: [{ value: "expense", label: "Expenses" }, { value: "income", label: "Income" }] },
    { key: "cat", label: "Category", all: "All categories", options: categories },
    { key: "acct", label: "Paid with", all: "Any payment mode", options: accounts },
    ...(friends.length ? [{ key: "friend", label: "Friend", all: "Any friend", options: friends }] : []),
  ];
  const active = filters.filter((f) => params.get(f.key));

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search notes, categories, friends, amounts"
          aria-label="Search transactions"
          className="h-11 w-full rounded-xl border bg-card pr-10 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        />
        {pending && <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {filters.map((f) => {
          const value = params.get(f.key) ?? "";
          const selected = f.options.find((o) => o.value === value);
          return (
            <DropdownMenu key={f.key}>
              <DropdownMenuTrigger
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                  selected && "border-primary bg-accent text-accent-foreground"
                )}
              >
                {selected ? selected.label : f.label}
                <ChevronDown className="size-3.5 opacity-70" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="max-h-80 w-56 overflow-y-auto">
                <DropdownMenuRadioGroup value={value} onValueChange={(v) => update(f.key, v || null)}>
                  <DropdownMenuRadioItem value="">{f.all}</DropdownMenuRadioItem>
                  {f.options.map((o) => (
                    <DropdownMenuRadioItem key={o.value} value={o.value}>{o.label}</DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })}
        {(active.length > 0 || params.get("q")) && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              lastPushed.current = "";
              const sp = new URLSearchParams();
              const month = params.get("month");
              if (month) sp.set("month", month);
              const qs = sp.toString();
              start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
            }}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" /> Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
