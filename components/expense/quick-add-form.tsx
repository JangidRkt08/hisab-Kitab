import { useMemo, useRef, useState, useTransition } from "react";
import { format, subDays } from "date-fns";
import { CalendarDays, Check, Loader2, Plus, Trash2, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Keypad } from "./keypad";
import { createFriend, createTransaction, deleteTransaction, updateTransaction } from "@/app/actions/transactions";
import { createRecurring } from "@/app/actions/recurring";
import { evaluateAmount, hasOperator, pressKey } from "@/lib/amount";
import { ACCOUNT_ICONS, CategoryIcon } from "@/lib/category-icons";
import { formatINR, ordinal } from "@/lib/format";
import { computeSplit } from "@/lib/split";
import { cn } from "@/lib/utils";
import type { Friend, QuickAddData, TransactionRow } from "@/lib/types";

const LAST_ACCOUNT_KEY = "paisa:last-account";
const VISIBLE_CATEGORIES = 8;

function readLastAccount() {
  try {
    return localStorage.getItem(LAST_ACCOUNT_KEY);
  } catch {
    return null;
  }
}
function rememberAccount(id: string) {
  try {
    localStorage.setItem(LAST_ACCOUNT_KEY, id);
  } catch {}
}

/* ---------- small building blocks ---------- */

function Chip({
  selected,
  onClick,
  children,
  color,
  className,
  ...rest
}: React.ComponentProps<"button"> & { selected?: boolean; color?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      style={color ? ({ "--chip": color } as React.CSSProperties) : undefined}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected
          ? color
            ? "border-[var(--chip)] bg-[color-mix(in_oklab,var(--chip)_14%,var(--card))] text-foreground"
            : "border-primary bg-accent text-accent-foreground"
          : "text-muted-foreground hover:text-foreground",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-secondary p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full px-3.5 py-1 text-sm font-medium text-muted-foreground transition-colors",
            value === o.value && "bg-card text-foreground shadow-sm"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-xs font-medium text-muted-foreground">{children}</p>;
}

function AddFriendChip({ onAdded }: { onAdded: (f: Friend) => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [pending, start] = useTransition();

  function save() {
    if (!name.trim()) return;
    start(async () => {
      const res = await createFriend(name);
      if (!res.ok) return void toast.error(res.error);
      onAdded(res.friend);
      setName("");
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <Chip onClick={() => setEditing(true)} className="border-dashed">
        <UserPlus className="size-4" /> New friend
      </Chip>
    );
  }
  return (
    <span className="inline-flex h-9 items-center gap-1 rounded-full border border-primary bg-card pr-1 pl-3">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            save();
          }
          if (e.key === "Escape") setEditing(false);
        }}
        placeholder="Friend's name"
        aria-label="Friend's name"
        className="w-28 bg-transparent text-sm outline-none"
      />
      <button type="button" onClick={save} aria-label="Add friend" className="grid size-7 place-items-center rounded-full bg-primary text-primary-foreground">
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
      </button>
      <button type="button" onClick={() => setEditing(false)} aria-label="Cancel" className="grid size-7 place-items-center rounded-full text-muted-foreground">
        <X className="size-3.5" />
      </button>
    </span>
  );
}

/* ---------- the form ---------- */

export function QuickAddForm({
  data,
  touch,
  onSaved,
  onFriendAdded,
  initial,
}: {
  data: QuickAddData;
  touch: boolean;
  /** When set, the form edits this transaction instead of adding a new one. */
  initial?: TransactionRow;
  onSaved: () => void;
  onFriendAdded: (f: Friend) => void;
}) {
  const today = format(new Date(), "yyyy-MM-dd");
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

  const payer = initial?.payer;
  const [type, setType] = useState<"expense" | "income">(initial?.type === "income" ? "income" : "expense");
  const [expr, setExpr] = useState(initial ? String(initial.amount) : "");
  const [categoryId, setCategoryId] = useState<string | null>(initial?.category?.id ?? null);
  const [accountId, setAccountId] = useState<string | null>(() => {
    if (initial?.account) return initial.account.id;
    const last = readLastAccount();
    return data.accounts.find((a) => a.id === last)?.id ?? data.accounts[0]?.id ?? null;
  });
  const [date, setDate] = useState(initial?.occurredOn ?? today);
  const [note, setNote] = useState(initial?.note ?? "");
  const [withFriends, setWithFriends] = useState(Boolean(payer || initial?.splits.length));
  const [paidBy, setPaidBy] = useState<string>(payer?.id ?? "me");
  const [splitWith, setSplitWith] = useState<string[]>(() => {
    if (!initial) return [];
    if (payer) return initial.myShare < initial.amount ? [payer.id] : [];
    return initial.splits.map((s) => s.friendId);
  });
  const [includeMe, setIncludeMe] = useState(initial ? Boolean(payer) || initial.myShare > 0 : true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dateInput = useRef<HTMLInputElement>(null);

  const amount = evaluateAmount(expr);
  const isExpense = type === "expense";
  const friendsActive = isExpense && withFriends;
  const friendPaid = friendsActive && paidBy !== "me";

  const categories = data.categories.filter((c) => c.kind === type);
  const selectedIndex = categories.findIndex((c) => c.id === categoryId);
  const visible = showAll || selectedIndex >= VISIBLE_CATEGORIES ? categories : categories.slice(0, VISIBLE_CATEGORIES);
  const category = categories[selectedIndex];

  const friendName = (id: string) => data.friends.find((f) => f.id === id)?.name ?? "Friend";

  const split = useMemo(() => {
    if (!friendsActive || !amount) return null;
    return computeSplit({ amount, paidBy, splitWith, includeMe });
  }, [friendsActive, amount, paidBy, splitWith, includeMe]);

  function toggleSplit(id: string) {
    setSplitWith((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  function choosePayer(id: string) {
    setPaidBy(id);
    setSplitWith([]);
    setIncludeMe(true);
  }

  function submit(e?: React.SyntheticEvent<HTMLFormElement>) {
    e?.preventDefault();
    if (!amount || amount <= 0) return setError("Enter an amount");
    if (!category) return setError("Pick a category");
    if (friendsActive && paidBy === "me" && splitWith.length === 0) {
      return setError("Pick who you're splitting with, or turn off “With friends”");
    }
    setError(null);

    const input = {
      type,
      amount,
      categoryId: category.id,
      accountId: friendPaid ? null : accountId,
      occurredOn: date,
      note,
      paidBy: friendsActive ? paidBy : "me",
      splitWith: friendsActive ? splitWith : [],
      includeMe,
    };

    start(async () => {
      if (initial) {
        const res = await updateTransaction(initial.id, input);
        if (!res.ok) return setError(res.error);
        toast.success(`Updated ${formatINR(amount)} · ${category.name}`, {
          description: res.preview ? "Preview mode: not stored" : undefined,
        });
        return onSaved();
      }

      const res = await createTransaction(input);
      if (!res.ok) return setError(res.error);
      if (accountId && !friendPaid) rememberAccount(accountId);

      if (repeat && !friendsActive) {
        const r = await createRecurring({
          type,
          amount,
          categoryId: category.id,
          accountId,
          note,
          dayOfMonth: Number(date.slice(8, 10)),
          lastDoneMonth: date.slice(0, 7), // this month's entry was just added
        });
        if (r.ok) toast(`Repeats every month on the ${ordinal(Number(date.slice(8, 10)))}`);
        else toast.error(r.error);
      }

      const id = res.id;
      toast.success(`Saved ${formatINR(amount)} · ${category.name}`, {
        description: res.preview ? "Preview mode: not stored" : undefined,
        action: res.preview
          ? undefined
          : {
              label: "Undo",
              onClick: async () => {
                const r = await deleteTransaction(id);
                toast(r.ok ? "Removed" : r.error);
              },
            },
      });
      if (res.alert) {
        const a = res.alert;
        const msg = a.over
          ? `${a.name} is over budget: ${formatINR(a.spent)} of ${formatINR(a.limit)}`
          : `${a.name} budget ${Math.round((a.spent / a.limit) * 100)}% used: ${formatINR(a.limit - a.spent)} left`;
        if (a.over) toast.error(msg);
        else toast.warning(msg);
      }
      onSaved();
    });
  }

  function remove() {
    if (!initial) return;
    if (!confirmDelete) return setConfirmDelete(true);
    start(async () => {
      const res = await deleteTransaction(initial.id);
      if (!res.ok) return setError(res.error);
      toast(res.preview ? "Deleted (preview mode: not stored)" : "Deleted");
      onSaved();
    });
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4 sm:px-6">
        {/* Type */}
        <div className="flex justify-center">
          <Segmented
            label="Type"
            value={type}
            onChange={(v) => {
              setType(v);
              setCategoryId(null);
              setError(null);
            }}
            options={[
              { value: "expense", label: "Expense" },
              { value: "income", label: "Income" },
            ]}
          />
        </div>

        {/* Amount */}
        <div className="text-center">
          <label htmlFor="qa-amount" className="sr-only">Amount in rupees</label>
          <div className="num flex items-baseline justify-center gap-1">
            <span className={cn("font-sans text-3xl font-normal text-muted-foreground", amount && (isExpense ? "text-spend" : "text-income"))}>₹</span>
            <input
              id="qa-amount"
              autoFocus={!touch}
              inputMode={touch ? "none" : "decimal"}
              autoComplete="off"
              value={expr}
              placeholder="0"
              onChange={(e) => setExpr(e.target.value.replace(/-/g, "−").replace(/[^\d.+−]/g, ""))}
              style={{ width: `${Math.max(expr.length, 1) + 0.5}ch` }}
              className="max-w-[80%] bg-transparent text-6xl font-semibold tracking-tight caret-primary outline-none placeholder:text-muted-foreground/40"
            />
          </div>
          <p className="h-5 text-sm text-muted-foreground" aria-live="polite">
            {hasOperator(expr) && amount !== null ? `= ${formatINR(amount)}` : ""}
          </p>
        </div>

        {/* Category */}
        <div>
          <FieldLabel>Category</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {visible.map((c) => {
              return (
                <Chip
                  key={c.id}
                  color={c.color}
                  selected={c.id === categoryId}
                  onClick={() => {
                    setCategoryId(c.id);
                    setError(null);
                  }}
                >
                  <CategoryIcon name={c.icon} className="size-4" style={{ color: c.color }} />
                  {c.name}
                </Chip>
              );
            })}
            {categories.length > VISIBLE_CATEGORIES && !showAll && selectedIndex < VISIBLE_CATEGORIES && (
              <Chip onClick={() => setShowAll(true)}>
                <Plus className="size-4" /> {categories.length - VISIBLE_CATEGORIES} more
              </Chip>
            )}
          </div>
        </div>

        {/* Paid with / received in */}
        {!friendPaid && (
          <div>
            <FieldLabel>{isExpense ? "Paid with" : "Received in"}</FieldLabel>
            <div className="flex flex-wrap gap-2">
              {data.accounts.map((a) => {
                const Icon = ACCOUNT_ICONS[a.kind];
                return (
                  <Chip key={a.id} selected={a.id === accountId} onClick={() => setAccountId(a.id)}>
                    <Icon className="size-4" /> {a.name}
                  </Chip>
                );
              })}
            </div>
          </div>
        )}

        {/* Friends */}
        {isExpense && (
          <div className="rounded-xl border bg-card/60">
            <button
              type="button"
              aria-expanded={withFriends}
              onClick={() => setWithFriends((v) => !v)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left"
            >
              <Users className="size-4.5 text-pending" />
              <span className="flex-1">
                <span className="block text-sm font-medium">With friends</span>
                <span className="block text-xs text-muted-foreground">A friend paid, or you split the bill</span>
              </span>
              <span
                aria-hidden
                className={cn(
                  "relative h-6 w-10 rounded-full bg-input transition-colors",
                  withFriends && "bg-primary"
                )}
              >
                <span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-card shadow transition-transform", withFriends && "translate-x-4")} />
              </span>
            </button>

            {withFriends && (
              <div className="space-y-4 border-t px-4 py-4">
                <div>
                  <FieldLabel>Who paid?</FieldLabel>
                  <div className="flex flex-wrap gap-2">
                    <Chip selected={paidBy === "me"} onClick={() => choosePayer("me")}>You</Chip>
                    {data.friends.map((f) => (
                      <Chip key={f.id} selected={paidBy === f.id} onClick={() => choosePayer(f.id)}>
                        {f.name}
                      </Chip>
                    ))}
                    <AddFriendChip
                      onAdded={(f) => {
                        onFriendAdded(f);
                        choosePayer(f.id);
                      }}
                    />
                  </div>
                </div>

                {paidBy === "me" ? (
                  <div>
                    <FieldLabel>Split with</FieldLabel>
                    <div className="flex flex-wrap gap-2">
                      {data.friends.map((f) => (
                        <Chip key={f.id} selected={splitWith.includes(f.id)} onClick={() => toggleSplit(f.id)}>
                          {splitWith.includes(f.id) && <Check className="size-3.5" />}
                          {f.name}
                        </Chip>
                      ))}
                      {data.friends.length === 0 && (
                        <AddFriendChip
                          onAdded={(f) => {
                            onFriendAdded(f);
                            toggleSplit(f.id);
                          }}
                        />
                      )}
                    </div>
                    {splitWith.length > 0 && (
                      <label className="mt-3 flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={!includeMe}
                          onChange={(e) => setIncludeMe(!e.target.checked)}
                          className="size-4 accent-[var(--primary)]"
                        />
                        I paid only for them (my share is ₹0)
                      </label>
                    )}
                  </div>
                ) : (
                  <div>
                    <FieldLabel>Whose expense?</FieldLabel>
                    <Segmented
                      label="Whose expense"
                      value={splitWith.length ? "split" : "mine"}
                      onChange={(v) => setSplitWith(v === "split" ? [paidBy] : [])}
                      options={[
                        { value: "mine", label: "All mine" },
                        { value: "split", label: `Split with ${friendName(paidBy)}` },
                      ]}
                    />
                  </div>
                )}

                {split && (
                  <div className="rounded-lg bg-pending-soft px-3 py-2.5 text-sm" aria-live="polite">
                    {split.splits.map((s) => (
                      <p key={s.friendId}>
                        {s.amount > 0 ? (
                          <><strong className="font-semibold">{friendName(s.friendId)}</strong> owes you <strong className="num font-semibold text-pending">{formatINR(s.amount)}</strong></>
                        ) : (
                          <>You owe <strong className="font-semibold">{friendName(s.friendId)}</strong> <strong className="num font-semibold text-pending">{formatINR(-s.amount)}</strong></>
                        )}
                      </p>
                    ))}
                    <p className="text-muted-foreground">
                      Counts as your spending: <span className="num">{formatINR(split.myShare)}</span>
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Date */}
        <div>
          <FieldLabel>Date</FieldLabel>
          <div className="flex flex-wrap gap-2">
            <Chip selected={date === today} onClick={() => setDate(today)}>Today</Chip>
            <Chip selected={date === yesterday} onClick={() => setDate(yesterday)}>Yesterday</Chip>
            <Chip
              selected={date !== today && date !== yesterday}
              onClick={() => dateInput.current?.showPicker?.()}
              className="relative"
            >
              <CalendarDays className="size-4" />
              {date !== today && date !== yesterday ? format(new Date(date), "d MMM") : "Pick date"}
              <input
                ref={dateInput}
                type="date"
                max={today}
                value={date}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                aria-label="Pick a date"
                tabIndex={-1}
                className="pointer-events-none absolute inset-0 opacity-0"
              />
            </Chip>
          </div>
        </div>

        {/* Note */}
        <div>
          <label htmlFor="qa-note" className="mb-2 block text-xs font-medium text-muted-foreground">Note</label>
          <input
            id="qa-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder={isExpense ? "Swiggy dinner, auto to office…" : "November salary…"}
            className="h-10 w-full rounded-lg border bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </div>

        {/* Repeat monthly (new entries without friends) */}
        {!initial && !friendsActive && (
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={repeat}
              onChange={(e) => setRepeat(e.target.checked)}
              className="size-4 accent-[var(--primary)]"
            />
            <span>
              Repeat every month
              <span className="block text-xs text-muted-foreground">For rent, SIP, recharge, salary. You&apos;ll get a one-tap reminder when it&apos;s due.</span>
            </span>
          </label>
        )}
      </div>

      {/* Pinned bottom: keypad + save */}
      <div className="space-y-3 border-t px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
        {error && (
          <p role="alert" className="text-center text-sm text-destructive">{error}</p>
        )}
        {touch && <Keypad onKey={(k) => setExpr((e) => pressKey(e, k))} />}
        <div className="flex gap-2">
          {initial && (
            <Button
              type="button"
              size="lg"
              variant="outline"
              disabled={pending}
              onClick={remove}
              onBlur={() => setConfirmDelete(false)}
              aria-label={confirmDelete ? "Confirm delete" : "Delete"}
              className={cn("h-12 text-destructive hover:text-destructive", confirmDelete ? "px-4" : "w-12 px-0")}
            >
              <Trash2 className="size-5" />
              {confirmDelete && "Tap again to delete"}
            </Button>
          )}
          <Button type="submit" size="lg" disabled={pending} className="h-12 flex-1 text-base">
            {pending ? (
              <Loader2 className="size-5 animate-spin" />
            ) : amount ? (
              <>{initial ? "Save changes" : `Save ${formatINR(amount)}${category ? ` · ${category.name}` : ""}`}</>
            ) : (
              "Save"
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
