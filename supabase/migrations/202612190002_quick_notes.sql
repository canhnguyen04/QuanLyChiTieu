create table public.quick_notes (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null check (length(btrim(text)) > 0),
  kind text not null check (kind in ('income', 'expense')),
  amount_minor bigint not null check (amount_minor > 0),
  currency_code text not null default 'VND' check (currency_code ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1 check (version > 0),
  unique (user_id, id)
);

create index quick_notes_user_updated_idx
  on public.quick_notes (user_id, updated_at, id);

alter table public.quick_notes enable row level security;

create policy quick_notes_select_own on public.quick_notes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy quick_notes_insert_own on public.quick_notes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy quick_notes_update_own on public.quick_notes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create trigger quick_notes_record_sync_change
  before insert or update on public.quick_notes
  for each row execute function public.record_sync_change();
