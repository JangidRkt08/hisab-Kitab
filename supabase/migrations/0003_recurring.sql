-- Paisa: entries that repeat every month (rent, SIP, recharge, salary)
-- Run in Supabase → SQL Editor after 0001_init.sql.

create table if not exists recurring (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  type txn_type not null default 'expense' check (type in ('expense', 'income')),
  amount numeric(12,2) not null check (amount > 0),
  category_id uuid references categories on delete set null,
  account_id uuid references accounts on delete set null,
  note text,
  day_of_month smallint not null check (day_of_month between 1 and 31),
  last_done_month text check (last_done_month ~ '^\d{4}-\d{2}$'), -- month it was last added or skipped
  created_at timestamptz default now()
);

alter table recurring enable row level security;
create policy "own rows" on recurring for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on recurring to authenticated;
