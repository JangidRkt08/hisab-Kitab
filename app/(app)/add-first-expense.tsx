"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuickAdd } from "@/components/shell/quick-add-context";

export function AddFirstExpense() {
  const { open } = useQuickAdd();
  return (
    <section className="flex flex-col items-start gap-4 rounded-xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-heading text-lg font-semibold">No expenses this month yet</h2>
        <p className="text-sm text-muted-foreground">
          Log today&apos;s chai, auto or UPI payment. Charts and comparisons fill in as you go.
        </p>
      </div>
      <Button onClick={open} className="gap-2">
        <Plus className="size-4" strokeWidth={2.6} />
        Add expense
      </Button>
    </section>
  );
}
