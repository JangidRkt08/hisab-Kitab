import { Sprout } from "lucide-react";
import { ComingUp } from "@/components/coming-up";

export const metadata = { title: "Grow wealth" };

export default function Page() {
  return (
    <ComingUp
      title="Grow wealth"
      description="A simple order for building wealth on an Indian salary."
      step={9}
      icon={Sprout}
      points={["Emergency fund → insurance → index fund SIP → PPF / NPS", "SIP calculator and investment tracker", "Net worth over time"]}
    />
  );
}
