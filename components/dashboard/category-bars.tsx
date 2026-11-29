import Link from "next/link";
import { CategoryIcon } from "@/lib/category-icons";
import { formatINR } from "@/lib/format";

type Cat = { id: string; name: string; icon: string; color: string; amount: number };

/** Ranked list: biggest categories first, one neutral bar colour (the icon carries identity). */
export function CategoryBars({ categories, total }: { categories: Cat[]; total: number }) {
  if (!categories.length) return <p className="text-sm text-muted-foreground">No spending yet this month.</p>;
  const max = categories[0].amount;
  return (
    <ul className="space-y-3.5">
      {categories.map((c) => {
        const share = total > 0 ? Math.round((c.amount / total) * 100) : 0;
        const linkable = c.id !== "other" && c.id !== "none";
        const body = (
          <>
            <div className="flex items-center gap-2.5">
              <span
                className="grid size-7 shrink-0 place-items-center rounded-full"
                style={{ background: `color-mix(in oklab, ${c.color} 14%, transparent)`, color: c.color }}
              >
                <CategoryIcon name={c.icon} className="size-3.5" />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{c.name}</span>
              <span className="num shrink-0 text-sm font-semibold">{formatINR(c.amount)}</span>
              <span className="num w-9 shrink-0 text-right text-xs text-muted-foreground">{share}%</span>
            </div>
            <div className="mt-1.5 ml-9.5 h-1.5 rounded-full bg-secondary">
              <div className="h-full rounded-full bg-bar" style={{ width: `${Math.max((c.amount / max) * 100, 2)}%` }} />
            </div>
          </>
        );
        return (
          <li key={c.id}>
            {linkable ? (
              <Link href={`/transactions?cat=${c.id}`} className="-mx-2 block rounded-lg px-2 py-1 transition-colors hover:bg-secondary/60">
                {body}
              </Link>
            ) : (
              <div className="py-1">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
