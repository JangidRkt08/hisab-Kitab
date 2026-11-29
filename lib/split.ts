/**
 * Turns "who paid" + "split with" into what the expense cost me and who owes whom.
 *
 * Split amounts follow the DB convention: positive = friend owes me, negative = I owe friend.
 * Shares are split in paise; leftover paise go to me first so totals always add up.
 */
export type SplitInput = {
  amount: number;
  paidBy: "me" | string; // "me" or a friend id
  splitWith: string[]; // friend ids sharing the bill (besides the payer, if a friend paid)
  includeMe: boolean; // false = I paid only for them (a loan)
};

export type SplitResult = {
  myShare: number;
  splits: { friendId: string; amount: number }[];
};

function shareOut(totalPaise: number, people: number) {
  const base = Math.floor(totalPaise / people);
  const extra = totalPaise - base * people;
  return Array.from({ length: people }, (_, i) => base + (i < extra ? 1 : 0));
}

export function computeSplit({ amount, paidBy, splitWith, includeMe }: SplitInput): SplitResult {
  const total = Math.round(amount * 100);
  const toRupees = (p: number) => p / 100;

  if (paidBy === "me") {
    const friends = [...new Set(splitWith)];
    if (friends.length === 0) return { myShare: amount, splits: [] };
    const people = friends.length + (includeMe ? 1 : 0);
    const shares = shareOut(total, people);
    const mine = includeMe ? shares.shift()! : 0;
    return {
      myShare: toRupees(mine),
      splits: friends.map((friendId, i) => ({ friendId, amount: toRupees(shares[i]) })),
    };
  }

  // A friend paid the bill.
  const others = [...new Set(splitWith)].filter((id) => id !== paidBy);
  const isSplit = splitWith.length > 0;
  if (!isSplit) {
    // They covered my whole expense — I owe them all of it.
    return { myShare: amount, splits: [{ friendId: paidBy, amount: -amount }] };
  }
  // Split between me, the payer and any others; I owe the payer my share only.
  const people = 2 + others.length;
  const mine = shareOut(total, people)[0];
  return { myShare: toRupees(mine), splits: [{ friendId: paidBy, amount: -toRupees(mine) }] };
}
