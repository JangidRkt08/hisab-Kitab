"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { QuickAddForm } from "@/components/expense/quick-add-form";
import { getQuickAddData } from "@/app/actions/transactions";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { QuickAddData, TransactionRow } from "@/lib/types";

type QuickAdd = { open: () => void; edit: (row: TransactionRow) => void };
const Ctx = createContext<QuickAdd>({ open: () => {}, edit: () => {} });
export const useQuickAdd = () => useContext(Ctx);

const STALE_MS = 2 * 60 * 1000;

function FormSkeleton() {
  return (
    <div className="space-y-5 px-6 pb-8" aria-busy="true" aria-label="Loading">
      <Skeleton className="mx-auto h-16 w-40" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9 w-24 rounded-full" />)}
      </div>
      <Skeleton className="h-9 w-64 rounded-full" />
    </div>
  );
}

/**
 * Owns the "add expense" sheet so any screen (sidebar, bottom bar, empty
 * states, the N shortcut) can open it. Bottom drawer on phones, dialog on desktop.
 */
export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [data, setData] = useState<QuickAddData | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<TransactionRow | null>(null);
  const loadedAt = useRef(0);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const touch = useMediaQuery("(pointer: coarse)");

  const load = useCallback(async () => {
    loadedAt.current = Date.now();
    try {
      setData(await getQuickAddData());
    } catch {
      loadedAt.current = 0;
    }
  }, []);

  const show = useCallback(() => {
    setOpen(true);
    if (Date.now() - loadedAt.current > STALE_MS) void load();
  }, [load]);

  const open = useCallback(() => {
    setEditing(null);
    show();
  }, [show]);

  const edit = useCallback(
    (row: TransactionRow) => {
      setEditing(row);
      show();
    },
    [show]
  );

  // Warm the options up shortly after load so the sheet opens instantly.
  useEffect(() => {
    const id = setTimeout(() => {
      if (!loadedAt.current) void load();
    }, 1500);
    return () => clearTimeout(id);
  }, [load]);

  // Home-screen shortcut "Add expense" opens /?add=1
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("add") !== "1") return;
    url.searchParams.delete("add");
    window.history.replaceState(null, "", url.pathname + url.search);
    // Wait a frame so the page has painted before the sheet slides up.
    const id = requestAnimationFrame(() => open());
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        open();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const body = data ? (
    <QuickAddForm
      key={editing ? `edit-${editing.id}` : formKey}
      data={data}
      initial={editing ?? undefined}
      touch={touch || !isDesktop}
      onSaved={() => {
        setOpen(false);
        setFormKey((k) => k + 1);
        setEditing(null);
      }}
      onFriendAdded={(f) => setData((d) => (d ? { ...d, friends: [...d.friends, f] } : d))}
    />
  ) : (
    <FormSkeleton />
  );

  const title = editing ? (editing.type === "income" ? "Edit income" : "Edit expense") : "Add expense";
  const description = "Amount, category and how you paid. Add friends if someone else paid or you split it.";

  return (
    <Ctx.Provider value={{ open, edit }}>
      {children}
      {isDesktop ? (
        <Dialog open={isOpen} onOpenChange={setOpen}>
          <DialogContent className="flex max-h-[min(92dvh,860px)] flex-col gap-0 p-0 sm:max-w-lg">
            <DialogHeader className="px-6 pt-6 pb-2">
              <DialogTitle className="font-heading text-xl">{title}</DialogTitle>
              <DialogDescription className="sr-only">{description}</DialogDescription>
            </DialogHeader>
            {body}
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={isOpen} onOpenChange={setOpen} repositionInputs={false}>
          <DrawerContent className="flex max-h-[94dvh] flex-col">
            <DrawerHeader className="pb-1">
              <DrawerTitle className="sr-only">{title}</DrawerTitle>
              <DrawerDescription className="sr-only">{description}</DrawerDescription>
            </DrawerHeader>
            {body}
          </DrawerContent>
        </Drawer>
      )}
    </Ctx.Provider>
  );
}
