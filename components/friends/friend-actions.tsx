"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EllipsisVertical, HandCoins, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { deleteFriend } from "@/app/actions/friends";
import { formatINR } from "@/lib/format";
import { whatsappLink } from "@/lib/contact";
import type { Account } from "@/lib/types";
import { FriendForm } from "./friend-form";
import { SettleForm } from "./settle-form";

type FriendInfo = { id: string; name: string; phone: string | null };

export function FriendActions({
  friend,
  balance,
  accounts,
  recentTitles,
}: {
  friend: FriendInfo;
  balance: number;
  accounts: Account[];
  recentTitles: string[];
}) {
  const router = useRouter();
  const [sheet, setSheet] = useState<"settle" | "edit" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [, start] = useTransition();

  const theyOwe = balance > 0;

  const reminder =
    `Hi ${friend.name}, quick reminder: ${formatINR(balance)} is pending from` +
    (recentTitles.length ? ` ${[...new Set(recentTitles)].slice(0, 3).join(", ")}` : " our recent expenses") +
    ". Send when you can, thanks!";

  function remove() {
    if (!confirmDelete) return setConfirmDelete(true);
    start(async () => {
      const res = await deleteFriend(friend.id);
      if (!res.ok) return void toast.error(res.error);
      toast(res.preview ? "Deleted (preview mode: not stored)" : `Removed ${friend.name}`);
      router.push("/friends");
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" className="h-11 gap-2" onClick={() => setSheet("settle")}>
          <HandCoins className="size-4.5" /> Settle up
        </Button>

        {theyOwe && (
          <Button asChild size="lg" variant="outline" className="h-11 gap-2">
            <a href={whatsappLink(reminder, friend.phone)} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" /> Remind on WhatsApp
            </a>
          </Button>
        )}

        <DropdownMenu onOpenChange={(o) => !o && setConfirmDelete(false)}>
          <DropdownMenuTrigger asChild>
            <Button size="icon-lg" variant="ghost" className="size-11" aria-label="More actions">
              <EllipsisVertical className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onSelect={() => setSheet("edit")}>
              <Pencil className="size-4" /> Edit friend
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onSelect={(e) => {
                e.preventDefault();
                remove();
              }}
            >
              <Trash2 className="size-4" />
              {confirmDelete ? "Tap again: deletes history too" : "Delete friend"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ResponsiveSheet open={sheet === "settle"} onOpenChange={(o) => setSheet(o ? "settle" : null)} title={`Settle up with ${friend.name}`}>
        <SettleForm friend={friend} balance={balance} accounts={accounts} onDone={() => setSheet(null)} />
      </ResponsiveSheet>
      <ResponsiveSheet open={sheet === "edit"} onOpenChange={(o) => setSheet(o ? "edit" : null)} title="Edit friend">
        <FriendForm friend={friend} onDone={() => setSheet(null)} />
      </ResponsiveSheet>
    </>
  );
}
