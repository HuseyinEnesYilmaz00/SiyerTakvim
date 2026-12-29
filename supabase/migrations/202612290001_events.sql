-- Kullanıcının kendi eklediği etkinlikler. Dosya iki kez çalışsa da sonuç değişmez.
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 1 and 120),
  note text not null default '' check (char_length(note) <= 1000),
  start_date date not null,
  end_date date not null,
  -- İkisi de boşsa etkinlik tüm gün sürer.
  start_time time,
  end_time time,
  repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekly', 'monthly', 'yearly')),
  repeat_until date,
  created_at timestamptz not null default now(),
  constraint events_dates check (end_date >= start_date),
  constraint events_times check (
    (start_time is null) = (end_time is null)
    and (start_time is null or end_date > start_date or end_time > start_time)
  ),
  constraint events_repeat check (
    (repeat = 'none' and repeat_until is null)
    or (repeat <> 'none' and end_date = start_date and (repeat_until is null or repeat_until >= start_date))
  )
);

create index if not exists events_user_idx on public.events (user_id, start_date);

alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
grant select, insert, update, delete on public.events to authenticated;

drop policy if exists "Read own events" on public.events;
create policy "Read own events" on public.events
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own events" on public.events;
create policy "Insert own events" on public.events
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Update own events" on public.events;
create policy "Update own events" on public.events
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Delete own events" on public.events;
create policy "Delete own events" on public.events
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Google Takvim bağlantısı. Yalnızca sunucu okur; anahtar şifreli saklanır.
create table if not exists public.google_calendar_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  refresh_token text not null,
  account_email text not null default '',
  created_at timestamptz not null default now()
);

alter table public.google_calendar_links enable row level security;
revoke all on public.google_calendar_links from anon, authenticated;
grant select, insert, update, delete on public.google_calendar_links to service_role;
