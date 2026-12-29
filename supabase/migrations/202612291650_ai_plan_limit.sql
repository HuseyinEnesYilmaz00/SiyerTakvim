-- Gemini ile plan önerisi kişi başı günde 3, takvim ayında 10 ile sınırlıdır (İstanbul saatiyle).
-- Dosya iki kez çalışsa da sonuç değişmez.
create schema if not exists private;

create table if not exists private.ai_plan_usage (
  user_id uuid primary key references auth.users(id) on delete cascade,
  day date not null,
  day_count integer not null,
  month_count integer not null
);

-- Hak varsa birini kullanır ve true döner. Satır kilidi sayesinde eşzamanlı istekler sınırı aşamaz.
create or replace function public.claim_ai_plan_slot()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  today date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if current_user_id is null then
    return false;
  end if;
  insert into private.ai_plan_usage as usage (user_id, day, day_count, month_count)
  values (current_user_id, today, 1, 1)
  on conflict (user_id) do update set
    day = today,
    day_count = case when usage.day = today then usage.day_count + 1 else 1 end,
    month_count = case when date_trunc('month', usage.day) = date_trunc('month', today) then usage.month_count + 1 else 1 end
  where (usage.day <> today or usage.day_count < 3)
    and (date_trunc('month', usage.day) <> date_trunc('month', today) or usage.month_count < 10);
  return found;
end;
$$;

revoke all on function public.claim_ai_plan_slot() from public, anon;
grant execute on function public.claim_ai_plan_slot() to authenticated;
