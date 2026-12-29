-- Aydınlatma teyidi ve açık rıza kayıtları. Satırlar değişmez; rıza geri alınınca yeni satır eklenir,
-- geçerli olan en son satırdır. Dosya iki kez çalışsa da sonuç değişmez.
create table if not exists public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  -- notice: aydınlatma metni okundu; special: özel nitelikli veriler; ai: Gemini'ye gönderim.
  kind text not null check (kind in ('notice', 'special', 'ai')),
  version text not null check (char_length(version) between 1 and 20),
  granted boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists consents_user_idx on public.consents (user_id, id desc);

alter table public.consents enable row level security;
revoke all on public.consents from anon, authenticated;
grant select on public.consents to authenticated;
-- Tarihi ve kullanıcıyı istemci belirleyemez; ikisi de veritabanından gelir.
grant insert (kind, version, granted) on public.consents to authenticated;
-- Pazar özeti (week_progress) yalnızca rızası olanların haftasını okur.
grant select on public.consents to service_role;

drop policy if exists "Read own consents" on public.consents;
create policy "Read own consents" on public.consents
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own consents" on public.consents;
create policy "Insert own consents" on public.consents
  for insert to authenticated with check ((select auth.uid()) = user_id);
