import {
  ArrowLeftRight,
  ChartNoAxesColumn,
  Goal,
  House,
  PiggyBank,
  Repeat,
  Sprout,
  Users,
  type LucideIcon,
} from "lucide-react";
import { FEATURES } from "@/lib/features";

export type NavItem = { href: string; label: string; icon: LucideIcon; locked?: boolean };

/** Everyday screens — shown in the sidebar and (first four) in the mobile bar. */
export const primaryNav: NavItem[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/friends", label: "Friends", icon: Users },
  { href: "/insights", label: "Insights", icon: ChartNoAxesColumn },
];

/** Planning screens — sidebar group on desktop, "More" sheet on mobile. */
export const planNav: NavItem[] = [
  { href: "/budgets", label: "Budgets", icon: PiggyBank },
  { href: "/goals", label: "Goals", icon: Goal },
  { href: "/recurring", label: "Repeating", icon: Repeat },
  { href: "/invest", label: "Grow wealth", icon: Sprout, locked: !FEATURES.growWealth },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
