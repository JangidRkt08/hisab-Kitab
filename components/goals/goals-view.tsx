"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CalendarClock, Check, EllipsisVertical, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/money";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { deleteGoal } from "@/app/actions/goals";
import { formatINR } from "@/lib/format";
import { deadlineLabel, goalStatus } from "@/lib/goal-math";
import { cn } from "@/lib/utils";
import type { Goal } from "@/lib/types";
import { GoalForm, MoveMoneyForm } from "./goal-forms";
import { ProgressRing } from "./progress-ring";

type Sheet =
  | { kind: "new"; preset?: Partial<Goal> }
  | { kind: "edit"; goal: Goal }
  | { kind: "move"; goal: Goal; mode: "add" | "out"; suggestion?: number };

type Essentials = { amount: number; basis: "history" | "income" | "none"; months: number };

function GoalMenu({ goal, onEdit, onTakeOut }: { goal: Goal; onEdit: () => void; onTakeOut: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [, start] = useTransition();
  return (
    <DropdownMenu onOpenChange={(o) => !o && setConfirm(false)}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label={`More for ${goal.name}`}>
          <EllipsisVertical className="size-4.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onSelect={onTakeOut}>Take money out</DropdownMenuItem>
        <DropdownMenuItem onSelect={onEdit}>
          <Pencil className="size-4" /> Edit goal
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={(e) => {
            e.preventDefault();
            if (!confirm) return setConfirm(true);
            start(async () => {
              const res = await deleteGoal(goal.id);
              toast(res.ok ? (res.preview ? "Deleted (preview mode: not stored)" : `Deleted ${goal.name}`) : res.error);
            });
          }}
        >
          <Trash2 className="size-4" /> {confirm ? "Tap again to delete" : "Delete goal"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function EmergencyFund({
  goal,
  essentials,
  open,
}: {
  goal: Goal | undefined;
  essentials: Essentials;
  open: (s: Sheet) => void;
}) {
  const perMonth = essentials.amount;
  const full = perMonth * 6;
  const basisText =
    essentials.basis === "history"
      ? `Your essentials (rent, groceries, bills, travel, health) average ${formatINR(perMonth)} a month.`
      : essentials.basis === "income"
        ? `Based on half your take-home pay (${formatINR(perMonth)}) until there's enough spending history.`
        : "";

  if (!goal) {
    return (
      <section className="rounded-xl border border-primary/30 bg-accent/40 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" />
          </span>
          <div className="space-y-2">
            <h2 className="font-heading text-lg font-semibold">Start with an emergency fund</h2>
            <p className="text-sm text-muted-foreground">
              Money set aside for a job loss, a hospital visit or a family need, so you never have to borrow or break an investment.
              Aim for 3 months of essentials first, then 6.
            </p>
            {perMonth > 0 ? (
              <>
                <p className="text-sm">{basisText}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button onClick={() => open({ kind: "new", preset: { name: "Emergency fund", target: full, isEmergencyFund: true } })}>
                    Start with {formatINR(full)} target
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm">
                <Link href="/budgets" className="font-medium text-primary hover:underline">Set your take-home pay</Link> to get a suggested target.
              </p>
            )}
          </div>
        </div>
      </section>
    );
  }

  const covered = perMonth > 0 ? goal.saved / perMonth : 0;
  const milestones = perMonth > 0 ? [1, 3, 6].map((m) => ({ m, amount: perMonth * m, hit: goal.saved >= perMonth * m })) : [];
  const nextStep = milestones.find((x) => !x.hit);

  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex items-start gap-5">
        <ProgressRing value={goal.saved / goal.target} size={96} stroke={9} />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <h2 className="flex items-center gap-1.5 font-heading text-lg font-semibold">
              <ShieldCheck className="size-4.5 text-primary" aria-hidden /> {goal.name}
            </h2>
            <GoalMenu goal={goal} onEdit={() => open({ kind: "edit", goal })} onTakeOut={() => open({ kind: "move", goal, mode: "out" })} />
          </div>
          <p className="num text-2xl font-semibold">
            {formatINR(goal.saved)} <span className="text-base font-normal text-muted-foreground">of {formatINR(goal.target)}</span>
          </p>
          {perMonth > 0 && (
            <p className="text-sm text-muted-foreground">
              Covers <strong className="num font-semibold text-foreground">{covered.toFixed(1)} months</strong> of essentials ({formatINR(perMonth)}/month)
            </p>
          )}
        </div>
      </div>

      {milestones.length > 0 && (
        <ol className="mt-5 grid grid-cols-3 gap-2" aria-label="Milestones">
          {milestones.map((x) => (
            <li
              key={x.m}
              className={cn("rounded-lg border px-3 py-2 text-sm", x.hit ? "border-primary/40 bg-accent text-accent-foreground" : "bg-secondary/40")}
            >
              <span className="flex items-center gap-1 font-medium">
                {x.hit && <Check className="size-3.5" aria-hidden />}
                {x.m} {x.m === 1 ? "month" : "months"}
              </span>
              <span className="num block text-xs text-muted-foreground">{formatINR(x.amount)}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={() => open({ kind: "move", goal, mode: "add" })} className="gap-2">
          <Plus className="size-4" /> Add money
        </Button>
        {nextStep && (
          <p className="num text-sm text-muted-foreground">
            {formatINR(Math.max(nextStep.amount - goal.saved, 0))} more to reach {nextStep.m} {nextStep.m === 1 ? "month" : "months"}
          </p>
        )}
      </div>
      <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">
        Keep it somewhere safe and quick to withdraw, like a savings account, sweep FD or liquid mutual fund. Not in stocks.
      </p>
    </section>
  );
}

function GoalCard({ goal, today, open }: { goal: Goal; today: string; open: (s: Sheet) => void }) {
  const st = goalStatus(goal, today);
  return (
    <li className="flex flex-col rounded-xl border bg-card p-5">
      <div className="flex items-start gap-4">
        <ProgressRing value={goal.saved / goal.target} color={st.kind === "overdue" ? "var(--want)" : "var(--save)"} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-heading text-base font-semibold">{goal.name}</h3>
            <GoalMenu goal={goal} onEdit={() => open({ kind: "edit", goal })} onTakeOut={() => open({ kind: "move", goal, mode: "out" })} />
          </div>
          <p className="num text-lg font-semibold">
            {formatINR(goal.saved)} <span className="text-sm font-normal text-muted-foreground">of {formatINR(goal.target)}</span>
          </p>
          {goal.deadline && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarClock className="size-3.5" aria-hidden /> by {deadlineLabel(goal.deadline)}
            </p>
          )}
        </div>
      </div>
      <p className="mt-4 text-sm">
        {st.kind === "done" && <span className="font-medium text-income">Goal reached. Well done.</span>}
        {st.kind === "on-the-way" && (
          <>
            Save <strong className="num font-semibold">{formatINR(st.perMonth)}/month</strong>
            <span className="text-muted-foreground"> for {st.months} {st.months === 1 ? "month" : "months"} to make it</span>
          </>
        )}
        {st.kind === "overdue" && <span className="text-pending">Date passed, {formatINR(st.remaining)} to go. Pick a new date?</span>}
        {st.kind === "no-deadline" && <span className="num text-muted-foreground">{formatINR(st.remaining)} to go</span>}
      </p>
      {st.kind !== "done" && (
        <Button
          variant="outline"
          className="mt-4 gap-2 self-start"
          onClick={() => open({ kind: "move", goal, mode: "add", suggestion: st.kind === "on-the-way" ? st.perMonth : undefined })}
        >
          <Plus className="size-4" /> Add money
        </Button>
      )}
    </li>
  );
}

export function GoalsView({ goals, essentials, today }: { goals: Goal[]; essentials: Essentials; today: string }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const ef = goals.find((g) => g.isEmergencyFund);
  const totalSaved = goals.reduce((s, g) => s + g.saved, 0);
  const others = goals.filter((g) => !g.isEmergencyFund);
  const close = () => setSheet(null);

  const title =
    sheet?.kind === "new"
      ? sheet.preset?.isEmergencyFund
        ? "Emergency fund"
        : "New goal"
      : sheet?.kind === "edit"
        ? `Edit ${sheet.goal.name}`
        : sheet?.kind === "move"
          ? sheet.goal.name
          : "Goal";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {goals.length > 0 ? (
          <div>
            <p className="text-sm text-muted-foreground">Saved across all goals</p>
            <p className="text-4xl"><Money amount={totalSaved} tone="income" /></p>
          </div>
        ) : (
          <span />
        )}
        <Button variant="outline" className="gap-2" onClick={() => setSheet({ kind: "new" })}>
          <Plus className="size-4" /> New goal
        </Button>
      </div>

      <EmergencyFund goal={ef} essentials={essentials} open={setSheet} />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Your goals</h2>
        {others.length ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {others.map((g) => (
              <GoalCard key={g.id} goal={g} today={today} open={setSheet} />
            ))}
          </ul>
        ) : (
          <div className="rounded-xl border border-dashed bg-card/60 px-6 py-10 text-center">
            <p className="font-medium">Saving for something?</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              A trip, a phone, a course. Add a target and a date and Paisa tells you how much to set aside each month.
            </p>
            <Button className="mt-4 gap-2" onClick={() => setSheet({ kind: "new" })}>
              <Plus className="size-4" /> Add a goal
            </Button>
          </div>
        )}
      </section>

      <ResponsiveSheet open={sheet !== null} onOpenChange={(o) => !o && close()} title={title}>
        {sheet?.kind === "new" && <GoalForm preset={sheet.preset} showIdeas={!sheet.preset} onDone={close} />}
        {sheet?.kind === "edit" && <GoalForm key={sheet.goal.id} goal={sheet.goal} onDone={close} />}
        {sheet?.kind === "move" && (
          <MoveMoneyForm key={`${sheet.goal.id}-${sheet.mode}`} goal={sheet.goal} mode={sheet.mode} suggestion={sheet.suggestion} onDone={close} />
        )}
      </ResponsiveSheet>
    </div>
  );
}
