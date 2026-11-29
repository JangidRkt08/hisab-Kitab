import { Goal } from "lucide-react";
import { ComingUp } from "@/components/coming-up";

export const metadata = { title: "Goals" };

export default function Page() {
  return (
    <ComingUp
      title="Goals"
      description="Save towards what matters, starting with an emergency fund."
      step={8}
      icon={Goal}
      points={["Emergency fund target from your real monthly spending", "Custom goals with the amount you need to save each month"]}
    />
  );
}
