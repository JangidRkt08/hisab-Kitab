import { ChartNoAxesColumn } from "lucide-react";
import { ComingUp } from "@/components/coming-up";

export const metadata = { title: "Insights" };

export default function Page() {
  return (
    <ComingUp
      title="Insights"
      description="How this month compares with the ones before."
      step={7}
      icon={ChartNoAxesColumn}
      points={["Month vs last month, and 6-month trends", "Which categories went up or down, and by how much", "Your biggest spends"]}
    />
  );
}
