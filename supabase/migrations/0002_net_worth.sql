-- Paisa: monthly net-worth snapshots (one row per user per month, overwritten as the month goes on)
-- Run in Supabase → SQL Editor after 0001_init.sql.

create table if not exists net_worth_snapshots (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  total numeric(14,2) not null,
  parts jsonb not null default '{}',
  updated_at timestamptz default now(),
  primary key (user_id, month)
);

alter table net_worth_snapshots enable row level security;
create policy "own rows" on net_worth_snapshots for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on net_worth_snapshots to authenticated;
