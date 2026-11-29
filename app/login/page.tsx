import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleSignIn } from "./google-sign-in";
import { Logo } from "@/components/logo";
import { Money } from "@/components/money";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Sign in" };

async function SignInError({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      Sign-in didn&apos;t finish. Try again, and allow the Google pop-up if your browser blocked it.
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Left: the product in one glance */}
      <section className="relative hidden overflow-hidden bg-[#0B3D2C] p-12 text-[#E6F4EC] lg:flex lg:flex-col lg:justify-between">
        <Logo className="text-[#E6F4EC]" />
        <div className="max-w-md space-y-10">
          <p className="font-heading text-4xl leading-tight font-semibold tracking-tight text-balance">
            Know where every rupee went. Keep more of the next one.
          </p>
          <dl className="space-y-5 border-l border-[#E6F4EC]/20 pl-6">
            <div>
              <dt className="text-sm text-[#E6F4EC]/60">Spent this month</dt>
              <dd className="text-4xl"><Money amount={18240.5} className="text-[#E6F4EC]" /></dd>
            </div>
            <div>
              <dt className="text-sm text-[#E6F4EC]/60">Rahul owes you</dt>
              <dd className="text-2xl"><Money amount={450} className="text-[#F2C46D]" /></dd>
            </div>
            <div>
              <dt className="text-sm text-[#E6F4EC]/60">Emergency fund</dt>
              <dd className="text-2xl"><Money amount={62000} className="text-[#7FE0B4]" /></dd>
            </div>
          </dl>
        </div>
        <p className="text-sm text-[#E6F4EC]/50">UPI, cash or a friend paid — log it in seconds.</p>
      </section>

      {/* Right: sign in */}
      <section className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm space-y-8">
          <Logo className="lg:hidden" />
          <div className="space-y-2">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">Sign in to Paisa</h1>
            <p className="text-muted-foreground">
              Your expenses, friend balances and savings, synced on your phone and laptop.
            </p>
          </div>

          {isSupabaseConfigured ? (
            <GoogleSignIn />
          ) : (
            <div className="rounded-lg border border-pending/40 bg-pending-soft p-4 text-sm">
              <p className="font-medium">Supabase isn&apos;t connected yet.</p>
              <p className="mt-1 text-muted-foreground">
                Add your keys to <code className="font-mono">.env.local</code> to turn on Google
                sign-in. Until then, the app opens in preview mode.
              </p>
            </div>
          )}

          <Suspense>
            <SignInError searchParams={searchParams} />
          </Suspense>

          <p className="text-xs text-muted-foreground">
            Only you can see your data. Nothing is shared with friends you add.
          </p>
        </div>
      </section>
    </main>
  );
}
