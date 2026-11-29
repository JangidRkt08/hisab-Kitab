import { Money } from "@/components/money";
import { AddFirstExpense } from "./add-first-expense";
import { Greeting, MonthName } from "./greeting";
import { getSessionUser } from "@/lib/supabase/server";

export default async function HomePage() {
  const user = await getSessionUser();
  const firstName = user?.name.split(" ")[0] ?? "";
  // Real figures arrive with the dashboard in step 5.
  const spent = 0;
  const income = 0;

  return (
    <div className="space-y-10">
      <section>
        <p className="text-muted-foreground">
          <Greeting name={firstName} />
        </p>
        <h1 className="sr-only">Home</h1>
        <div className="mt-6 space-y-1">
          <p className="text-sm text-muted-foreground">Spent in <MonthName /></p>
          <p className="text-6xl leading-none sm:text-7xl">
            <Money amount={spent} />
          </p>
        </div>
        <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Income</dt>
            <dd className="text-lg"><Money amount={income} tone="income" /></dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Friends owe you</dt>
            <dd className="text-lg"><Money amount={0} tone="pending" /></dd>
          </div>
          <div>
            <dt className="text-muted-foreground">You owe friends</dt>
            <dd className="text-lg"><Money amount={0} tone="muted" /></dd>
          </div>
        </dl>
      </section>

      <AddFirstExpense />
    </div>
  );
}
