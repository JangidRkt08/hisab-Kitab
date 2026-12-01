export type Bucket = "need" | "want" | "savings";
export type TxnType = "expense" | "income" | "transfer";
export type AccountKind = "upi" | "cash" | "card" | "wallet" | "bank";

export type Category = {
  id: string;
  name: string;
  icon: string;
  color: string;
  bucket: Bucket;
  kind: TxnType;
};

export type Account = { id: string; name: string; kind: AccountKind };

export type Friend = { id: string; name: string; upi_id: string | null };

export type QuickAddData = {
  categories: Category[];
  accounts: Account[];
  friends: Friend[];
  preview: boolean;
};

export type SplitRow = { friendId: string; name: string; amount: number };

/** A transaction with everything the UI needs to show and edit it. */
export type TransactionRow = {
  id: string;
  type: TxnType;
  amount: number;
  myShare: number;
  occurredOn: string;
  note: string | null;
  category: Category | null;
  account: Account | null;
  payer: Friend | null; // set when a friend paid the bill
  splits: SplitRow[]; // + friend owes me, − I owe friend
};

export type TransactionFilters = {
  q?: string;
  type?: "expense" | "income";
  cat?: string;
  acct?: string;
  friend?: string;
};

export type FriendSummary = Friend & {
  phone: string | null;
  balance: number; // + they owe me, − I owe them
  lastActivity: string | null;
};

export type FriendActivity =
  | { kind: "split"; id: string; date: string; title: string; bill: number; paidByFriend: boolean; amount: number }
  | { kind: "settlement"; id: string; date: string; amount: number; accountName: string | null; note: string | null };

export type Goal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  deadline: string | null;
  isEmergencyFund: boolean;
};

export type Investment = {
  id: string;
  name: string;
  kind: "sip" | "ppf" | "nps" | "fd" | "rd" | "stocks" | "gold" | "other";
  monthly: number;
  invested: number;
  currentValue: number;
  startedOn: string | null;
};

export type RecurringRule = {
  id: string;
  type: "expense" | "income";
  amount: number;
  note: string | null;
  dayOfMonth: number;
  lastDoneMonth: string | null;
  category: Category | null;
  account: Account | null;
};
