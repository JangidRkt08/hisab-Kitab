"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, Plus } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isActive, planNav, primaryNav, type NavItem } from "./nav";
import { useQuickAdd } from "./quick-add-context";

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-foreground",
        active && "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      <item.icon className="size-4.5" strokeWidth={active ? 2.4 : 2} />
      {item.label}
      {item.locked && <Lock className="ml-auto size-3.5 opacity-60" aria-label="Locked" />}
    </Link>
  );
}

/** Active-tab highlight needs the URL, so it streams in; the fallback is the same nav unhighlighted. */
export function Sidebar({ account }: { account: React.ReactNode }) {
  return (
    <Suspense fallback={<SidebarBody pathname="" account={account} />}>
      <SidebarWithPath account={account} />
    </Suspense>
  );
}

function SidebarWithPath({ account }: { account: React.ReactNode }) {
  return <SidebarBody pathname={usePathname()} account={account} />;
}

function SidebarBody({ pathname, account }: { pathname: string; account: React.ReactNode }) {
  const { open } = useQuickAdd();

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-sidebar px-3 py-5 md:flex">
      <Link href="/" className="px-3">
        <Logo />
      </Link>

      <Button onClick={open} className="mx-1 mt-7 h-10 justify-start gap-2">
        <Plus className="size-4.5" strokeWidth={2.6} />
        Add expense
        <kbd className="ml-auto rounded border border-primary-foreground/30 px-1.5 text-[11px] font-medium opacity-80">
          N
        </kbd>
      </Button>

      <nav className="mt-6 space-y-0.5" aria-label="Main">
        {primaryNav.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>

      <p className="mt-7 mb-2 px-3 text-xs font-medium text-muted-foreground">Plan ahead</p>
      <nav className="space-y-0.5" aria-label="Planning">
        {planNav.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>

      <div className="mt-auto">
        {account}
      </div>
    </aside>
  );
}
