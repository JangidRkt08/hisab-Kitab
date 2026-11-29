import { Users } from "lucide-react";
import { ComingUp } from "@/components/coming-up";

export const metadata = { title: "Friends" };

export default function Page() {
  return (
    <ComingUp
      title="Friends"
      description="Who owes whom, and settling up."
      step={4}
      icon={Users}
      points={["Running balance with each friend", "Settle in full or in parts, by UPI or cash", "Open your UPI app with the amount filled in"]}
    />
  );
}
