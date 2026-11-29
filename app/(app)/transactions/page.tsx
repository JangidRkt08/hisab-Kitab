import { ArrowLeftRight } from "lucide-react";
import { ComingUp } from "@/components/coming-up";

export const metadata = { title: "Transactions" };

export default function Page() {
  return (
    <ComingUp
      title="Transactions"
      description="Every payment, by day."
      step={3}
      icon={ArrowLeftRight}
      points={["Grouped by day with daily totals", "Search and filter by month, category, UPI / cash / card, friend", "Edit, delete and export to CSV"]}
    />
  );
}
