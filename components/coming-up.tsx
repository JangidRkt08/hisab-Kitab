import type { LucideIcon } from "lucide-react";
import { PageHeader } from "./page-header";

/** Placeholder for screens built in later steps — says what will live here. */
export function ComingUp({
  title,
  description,
  step,
  icon: Icon,
  points,
}: {
  title: string;
  description: string;
  step: number;
  icon: LucideIcon;
  points: string[];
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <section className="rounded-xl border border-dashed bg-card/60 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
            <Icon className="size-5" />
          </span>
          <div className="space-y-3">
            <p className="font-medium">Built in step {step}</p>
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              {points.map((p) => (
                <li key={p} className="flex gap-2">
                  <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
