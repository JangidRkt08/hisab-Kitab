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
