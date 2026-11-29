import { PiggyBank } from "lucide-react";
import { ComingUp } from "@/components/coming-up";

export const metadata = { title: "Budgets" };

export default function Page() {
  return (
    <ComingUp
      title="Budgets"
      description="Set a monthly limit per category."
      step={6}
      icon={PiggyBank}
      points={["Needs / wants / savings split based on your take-home pay", "Progress per category with warnings at 80% and 100%"]}
    />
  );
}
