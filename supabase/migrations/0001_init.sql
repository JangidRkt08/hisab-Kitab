-- Paisa: initial schema
-- Run in Supabase → SQL Editor (or `supabase db push`).

create extension if not exists "pgcrypto";

-- ---------- enums ----------
create type bucket as enum ('need', 'want', 'savings');
create type account_kind as enum ('upi', 'cash', 'card', 'wallet', 'bank');
create type txn_type as enum ('expense', 'income', 'transfer');
create type investment_kind as enum ('sip', 'ppf', 'nps', 'fd', 'rd', 'stocks', 'gold', 'other');

-- ---------- profiles ----------
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  avatar_url text,
  monthly_income numeric(12,2) default 0,
  payday smallint default 1 check (payday between 1 and 31),
  need_pct smallint default 50,
  want_pct smallint default 30,
  savings_pct smallint default 20,
  created_at timestamptz default now()
);

-- ---------- accounts (payment sources) ----------
create table accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null,
  kind account_kind not null,
  opening_balance numeric(12,2) default 0,
  archived boolean default false,
  created_at timestamptz default now()
);

-- ---------- categories ----------
create table categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null,
  icon text not null default 'circle',
  color text not null default '#64748b',
  bucket bucket not null default 'want',
  kind txn_type not null default 'expense',
  sort smallint default 0,
  archived boolean default false,
  unique (user_id, name, kind)
);

-- ---------- friends ----------
create table friends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null,
  phone text,
  upi_id text,
  created_at timestamptz default now()
);

-- ---------- transactions ----------
-- amount = full bill amount. my_share = what it actually cost ME (used for spending stats).
-- paid_by_friend_id null  -> I paid; non-null -> that friend paid the bill.
create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  type txn_type not null default 'expense',
  amount numeric(12,2) not null check (amount > 0),
  my_share numeric(12,2) not null check (my_share >= 0),
  occurred_on date not null default current_date,
  category_id uuid references categories on delete set null,
  account_id uuid references accounts on delete set null,
  to_account_id uuid references accounts on delete set null,
  paid_by_friend_id uuid references friends on delete set null,
  note text,
  tags text[] default '{}',
  created_at timestamptz default now()
);
create index transactions_user_date on transactions (user_id, occurred_on desc);

-- ---------- splits / IOUs ----------
-- One row per friend per transaction.
-- amount > 0  : friend owes me;  amount < 0 : I owe friend.
create table splits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  transaction_id uuid references transactions on delete cascade,
  friend_id uuid not null references friends on delete cascade,
  amount numeric(12,2) not null,
  created_at timestamptz default now()
);
create index splits_user_friend on splits (user_id, friend_id);

-- ---------- settlements (money actually exchanged with a friend) ----------
-- amount > 0 : friend paid me;  amount < 0 : I paid friend.
create table settlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  friend_id uuid not null references friends on delete cascade,
  amount numeric(12,2) not null,
  account_id uuid references accounts on delete set null,
  settled_on date not null default current_date,
  note text,
  created_at timestamptz default now()
);

-- ---------- budgets ----------
create table budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  category_id uuid not null references categories on delete cascade,
  monthly_limit numeric(12,2) not null check (monthly_limit > 0),
  unique (user_id, category_id)
);

-- ---------- goals ----------
create table goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null,
  target numeric(12,2) not null check (target > 0),
  saved numeric(12,2) not null default 0,
  deadline date,
  is_emergency_fund boolean default false,
  created_at timestamptz default now()
);

-- ---------- investments ----------
create table investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null,
  kind investment_kind not null,
  monthly_amount numeric(12,2) default 0,
  invested numeric(12,2) default 0,
  current_value numeric(12,2) default 0,
  started_on date,
  created_at timestamptz default now()
);

-- ---------- Row Level Security: each user sees only their own rows ----------
alter table profiles enable row level security;
create policy "own profile" on profiles for all
  using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['accounts','categories','friends','transactions','splits','settlements','budgets','goals','investments']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own rows" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- ---------- friend balance view (positive = they owe me) ----------
create view friend_balances with (security_invoker = true) as
select f.id as friend_id, f.user_id, f.name,
  coalesce((select sum(s.amount) from splits s where s.friend_id = f.id), 0)
  - coalesce((select sum(st.amount) from settlements st where st.friend_id = f.id), 0) as balance
from friends f;

-- ---------- new user bootstrap: profile + default accounts + categories ----------
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');

  insert into accounts (user_id, name, kind) values
    (new.id, 'UPI', 'upi'), (new.id, 'Cash', 'cash'), (new.id, 'Card', 'card');

  insert into categories (user_id, name, icon, color, bucket, kind, sort) values
    (new.id, 'Food',          'utensils',        '#E07A3F', 'want',    'expense', 1),
    (new.id, 'Groceries',     'shopping-basket', '#5E9E4A', 'need',    'expense', 2),
    (new.id, 'Rent',          'home',            '#4F6BD8', 'need',    'expense', 3),
    (new.id, 'Travel',        'bus',             '#2B9EB3', 'need',    'expense', 4),
    (new.id, 'Bills',         'receipt',         '#7A6FD0', 'need',    'expense', 5),
    (new.id, 'Shopping',      'shopping-bag',    '#D2558C', 'want',    'expense', 6),
    (new.id, 'Lifestyle',     'sparkles',        '#B9578F', 'want',    'expense', 7),
    (new.id, 'Health',        'heart-pulse',     '#D1423A', 'need',    'expense', 8),
    (new.id, 'Emergency',     'siren',           '#B5452F', 'need',    'expense', 9),
    (new.id, 'Education',     'graduation-cap',  '#3F7FBF', 'need',    'expense', 10),
    (new.id, 'Entertainment', 'clapperboard',    '#9A5CC6', 'want',    'expense', 11),
    (new.id, 'Gifts',         'gift',            '#C9853A', 'want',    'expense', 12),
    (new.id, 'Investments',   'trending-up',     '#0E8A5F', 'savings', 'expense', 13),
    (new.id, 'Other',         'circle',          '#7B8580', 'want',    'expense', 14),
    (new.id, 'Salary',        'wallet',          '#0E8A5F', 'savings', 'income',  1),
    (new.id, 'Other income',  'plus-circle',     '#3E9C7A', 'savings', 'income',  2);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- keep-alive helper (called daily by cron so the free project never pauses) ----------
create table keep_alive (id smallint primary key default 1, pinged_at timestamptz default now());
insert into keep_alive default values;
alter table keep_alive enable row level security;
create policy "public ping read" on keep_alive for select using (true);

-- ---------- API access ----------
-- Explicit grants so the app works even on projects that don't expose new tables by default.
-- Row Level Security above still limits every signed-in user to their own rows.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  profiles, accounts, categories, friends, transactions, splits, settlements, budgets, goals, investments
  to authenticated;
grant select on friend_balances to authenticated;
grant select on keep_alive to anon, authenticated;
