create table public.wallets (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  kind text not null check (kind in ('cash', 'bank', 'credit_card', 'e_wallet', 'savings')),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  opening_balance_minor bigint not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1 check (version > 0),
  unique (user_id, id)
);

create table public.categories (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  kind text not null check (kind in ('income', 'expense')),
  icon text not null default 'category',
  color text not null default '#64748B' check (color ~ '^#[0-9A-Fa-F]{6}$'),
  parent_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1 check (version > 0),
  unique (user_id, id),
  foreign key (user_id, parent_id) references public.categories (user_id, id)
);

create table public.transactions (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense', 'transfer')),
  wallet_id uuid not null,
  destination_wallet_id uuid,
  category_id uuid,
  amount_minor bigint not null check (amount_minor > 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  destination_amount_minor bigint,
  destination_currency_code text,
  occurred_at timestamptz not null,
  note text not null default '',
  transfer_group_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1 check (version > 0),
  unique (user_id, id),
  foreign key (user_id, wallet_id) references public.wallets (user_id, id),
  foreign key (user_id, destination_wallet_id) references public.wallets (user_id, id),
  foreign key (user_id, category_id) references public.categories (user_id, id),
  check (
    (
      kind = 'transfer'
      and destination_wallet_id is not null
      and destination_wallet_id <> wallet_id
      and category_id is null
      and destination_amount_minor is not null
      and destination_amount_minor > 0
      and destination_currency_code is not null
      and destination_currency_code ~ '^[A-Z]{3}$'
      and transfer_group_id is not null
    )
    or (
      kind in ('income', 'expense')
      and destination_wallet_id is null
      and destination_amount_minor is null
      and destination_currency_code is null
      and transfer_group_id is null
    )
  )
);

create table public.transaction_history (
  id bigint generated always as identity primary key,
  transaction_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  version bigint not null,
  record_snapshot jsonb not null,
  changed_at timestamptz not null default now(),
  changed_by uuid
);

create table public.sync_changes (
  sequence bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  operation text not null check (operation in ('upsert', 'delete')),
  changed_at timestamptz not null default now()
);

create index wallets_user_updated_idx on public.wallets (user_id, updated_at, id);
create index categories_user_updated_idx on public.categories (user_id, updated_at, id);
create index transactions_user_occurred_idx on public.transactions (user_id, occurred_at desc, id);
create index transactions_user_updated_idx on public.transactions (user_id, updated_at, id);
create index transaction_history_user_transaction_idx
  on public.transaction_history (user_id, transaction_id, version desc);
create index sync_changes_user_sequence_idx on public.sync_changes (user_id, sequence);

alter table public.wallets enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_history enable row level security;
alter table public.sync_changes enable row level security;

create policy wallets_select_own on public.wallets
  for select to authenticated using ((select auth.uid()) = user_id);
create policy wallets_insert_own on public.wallets
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy wallets_update_own on public.wallets
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy categories_select_own on public.categories
  for select to authenticated using ((select auth.uid()) = user_id);
create policy categories_insert_own on public.categories
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy categories_update_own on public.categories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy transactions_select_own on public.transactions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy transactions_insert_own on public.transactions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy transactions_update_own on public.transactions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy transaction_history_select_own on public.transaction_history
  for select to authenticated using ((select auth.uid()) = user_id);

create policy sync_changes_select_own on public.sync_changes
  for select to authenticated using ((select auth.uid()) = user_id);

create function public.record_sync_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.updated_at := clock_timestamp();
    new.version := old.version + 1;
  end if;

  insert into public.sync_changes (user_id, entity_type, entity_id, operation)
  values (new.user_id, tg_table_name, new.id, 'upsert');

  return new;
end;
$$;

create function public.save_transaction_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.transaction_history (
    transaction_id,
    user_id,
    version,
    record_snapshot,
    changed_by
  )
  values (
    old.id,
    old.user_id,
    old.version,
    to_jsonb(old),
    (select auth.uid())
  );

  return new;
end;
$$;

revoke all on function public.record_sync_change() from public, anon, authenticated;
revoke all on function public.save_transaction_history() from public, anon, authenticated;

create trigger wallets_record_sync_change
  before insert or update on public.wallets
  for each row execute function public.record_sync_change();
create trigger categories_record_sync_change
  before insert or update on public.categories
  for each row execute function public.record_sync_change();
create trigger transactions_record_sync_change
  before insert or update on public.transactions
  for each row execute function public.record_sync_change();
create trigger transactions_save_history
  before update on public.transactions
  for each row execute function public.save_transaction_history();
