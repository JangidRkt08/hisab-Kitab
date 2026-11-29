"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { FriendForm } from "./friend-form";

export function AddFriendButton({ label = "Add friend" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} variant="outline" className="gap-2">
        <UserPlus className="size-4" /> {label}
      </Button>
      <ResponsiveSheet open={open} onOpenChange={setOpen} title="Add friend">
        <FriendForm onDone={() => setOpen(false)} />
      </ResponsiveSheet>
    </>
  );
}
