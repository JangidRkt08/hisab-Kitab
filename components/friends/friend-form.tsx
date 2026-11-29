import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveFriend } from "@/app/actions/friends";

/** Add or edit a friend: name, plus optional phone for WhatsApp reminders. */
export function FriendForm({
  friend,
  onDone,
}: {
  friend?: { id: string; name: string; phone: string | null };
  onDone: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(friend?.name ?? "");
  const [phone, setPhone] = useState(friend?.phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    start(async () => {
      const res = await saveFriend(friend?.id ?? null, { name, phone });
      if (!res.ok) return setError(res.error);
      toast.success(friend ? "Friend updated" : `Added ${name.trim()}`, {
        description: res.preview ? "Preview mode: not stored" : undefined,
      });
      onDone();
      if (!friend && res.id && !res.preview) router.push(`/friends/${res.id}`);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="f-name">Name</Label>
        <Input id="f-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={60} placeholder="Rahul" className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="f-phone">Phone <span className="font-normal text-muted-foreground">(optional)</span></Label>
        <Input id="f-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" className="h-11" />
        <p className="text-xs text-muted-foreground">Opens their WhatsApp chat when you send a reminder.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" size="lg" disabled={pending} className="h-11 w-full">
        {pending ? <Loader2 className="size-4 animate-spin" /> : friend ? "Save changes" : "Add friend"}
      </Button>
    </form>
  );
}
