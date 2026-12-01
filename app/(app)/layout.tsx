import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { BottomBar } from "@/components/shell/bottom-bar";
import { QuickAddProvider } from "@/components/shell/quick-add-context";
import { Sidebar } from "@/components/shell/sidebar";
import { UserMenu } from "@/components/shell/user-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { OfflineBanner } from "@/components/pwa";
import { getSessionUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** Reads the session (cookies), so it streams in inside <Suspense>. */
async function AccountMenu({ variant }: { variant: "full" | "icon" }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <UserMenu user={user} variant={variant} />;
}

function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-16 w-64" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <QuickAddProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh">
        <Sidebar
          account={
            <Suspense fallback={<Skeleton className="h-12 w-full" />}>
              <AccountMenu variant="full" />
            </Suspense>
          }
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <OfflineBanner />
          {!isSupabaseConfigured && (
            <p className="border-b border-pending/30 bg-pending-soft px-4 py-2 text-center text-xs sm:text-sm">
              Preview mode: nothing is saved until Supabase is connected.
            </p>
          )}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/92 px-4 backdrop-blur-md md:hidden">
            <Link href="/"><Logo /></Link>
            <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
              <AccountMenu variant="icon" />
            </Suspense>
          </header>
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl outline-none flex-1 px-4 pt-6 pb-28 sm:px-6 md:px-10 md:pt-10 md:pb-12">
            <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
          </main>
        </div>
      </div>
      <BottomBar />
    </QuickAddProvider>
  );
}
