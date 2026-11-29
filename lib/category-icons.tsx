import {
  Banknote,
  Bus,
  Circle,
  CirclePlus,
  Clapperboard,
  CreditCard,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  ReceiptText,
  ShoppingBag,
  ShoppingBasket,
  Siren,
  Smartphone,
  Sparkles,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { AccountKind } from "./types";

const ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  "shopping-basket": ShoppingBasket,
  home: House,
  bus: Bus,
  receipt: ReceiptText,
  "shopping-bag": ShoppingBag,
  sparkles: Sparkles,
  "heart-pulse": HeartPulse,
  siren: Siren,
  "graduation-cap": GraduationCap,
  clapperboard: Clapperboard,
  gift: Gift,
  "trending-up": TrendingUp,
  circle: Circle,
  wallet: Wallet,
  "plus-circle": CirclePlus,
};

export function categoryIcon(name: string): LucideIcon {
  return ICONS[name] ?? Circle;
}

export const ACCOUNT_ICONS: Record<AccountKind, LucideIcon> = {
  upi: Smartphone,
  cash: Banknote,
  card: CreditCard,
  wallet: Wallet,
  bank: Landmark,
};
