import { filterTransactions, getMonthTransactions, parseFilters } from "@/lib/data/transactions";
import { currentMonth, isMonth } from "@/lib/dates";
import { transactionsToCsv } from "@/lib/csv";

/** GET /transactions/export?month=2026-11&cat=… → CSV download of that (filtered) month. */
export async function GET(request: Request) {
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const now = currentMonth();
  const month = isMonth(sp.month) && sp.month <= now ? sp.month : now;
  const rows = filterTransactions(await getMonthTransactions(month), parseFilters(sp));

  return new Response(transactionsToCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="paisa-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
