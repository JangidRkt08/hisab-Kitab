import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-sm space-y-4 text-center">
        <Logo className="justify-center" />
        <h1 className="font-heading text-2xl font-semibold">Page not found</h1>
        <p className="text-muted-foreground">This link doesn&apos;t go anywhere in Paisa. It may have been a deleted friend or an old bookmark.</p>
        <Button asChild>
          <Link href="/">Go to Home</Link>
        </Button>
      </div>
    </main>
  );
}
