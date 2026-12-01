"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, Lock, Plus } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { isActive, planNav, primaryNav, type NavItem } from "./nav";
import { useQuickAdd } from "./quick-add-context";
import { Suspense, useState } from "react";

function BarLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground",
        active && "text-primary"
      )}
    >
      <item.icon className="size-5.5" strokeWidth={active ? 2.4 : 1.9} />
      {item.label === "Transactions" ? "Activity" : item.label}
    </Link>
  );
}

/** Mobile navigation: four destinations + a raised add button in the thumb zone. */
export function BottomBar() {
  return (
    <Suspense fallback={<BottomBarBody pathname="" />}>
      <BottomBarWithPath />
    </Suspense>
  );
}

function BottomBarWithPath() {
  return <BottomBarBody pathname={usePathname()} />;
}

function BottomBarBody({ pathname }: { pathname: string }) {
  const { open } = useQuickAdd();
  const [moreOpen, setMoreOpen] = useState(false);
  const [home, activity, friends] = primaryNav;
  const moreItems = [primaryNav[3], ...planNav];
  const moreActive = moreItems.some((i) => isActive(pathname, i.href));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/92 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-end px-2">
        <BarLink item={home} pathname={pathname} />
        <BarLink item={activity} pathname={pathname} />

        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={open}
            aria-label="Add expense"
            className="-mt-5 mb-1 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_16px_-4px_color-mix(in_oklab,var(--primary)_60%,transparent)] ring-4 ring-background transition-transform active:scale-95"
          >
            <Plus className="size-7" strokeWidth={2.6} />
          </button>
        </div>

        <BarLink item={friends} pathname={pathname} />

        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger
            className={cn(
              "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground",
              moreActive && "text-primary"
            )}
          >
            <Ellipsis className="size-5.5" strokeWidth={moreActive ? 2.4 : 1.9} />
            More
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-2xl pb-safe">
            <SheetHeader>
              <SheetTitle className="font-heading">More</SheetTitle>
            </SheetHeader>
            <div className="grid grid-cols-2 gap-2 px-4 pb-6">
              {moreItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border p-4 text-sm font-medium",
                    isActive(pathname, item.href) && "border-primary/40 bg-accent text-accent-foreground"
                  )}
                >
                  <item.icon className="size-5" />
                  {item.label}
                  {item.locked && <Lock className="ml-auto size-3.5 opacity-60" aria-label="Locked" />}
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
