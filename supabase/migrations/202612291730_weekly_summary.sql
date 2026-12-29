-- Pazar özeti için yalnızca o haftanın görevlerini döndürür. Not metni ve özel hâl bilgisi okunmaz,
-- sadece o gün not olup olmadığı bildirilir. Açık rızası olmayanların haftası hiç okunmaz. Yalnızca sunucu çağırabilir. İki kez çalışması güvenlidir.
create or replace function public.week_progress(user_ids uuid[], first_day text, last_day text)
returns table (user_id uuid, days jsonb)
language sql
stable
set search_path = ''
as $$
  select journey.user_id, coalesce((
    select jsonb_agg(jsonb_build_object(
      'tasks', coalesce(day -> 'tasks', '[]'::jsonb),
      'noted', coalesce(jsonb_typeof(day -> 'reflection') = 'object', false)
    ))
    from jsonb_array_elements(journey.days) as day
    where day ->> 'date' between first_day and last_day
  ), '[]'::jsonb)
  from public.journeys as journey
  where journey.user_id = any(user_ids)
    and exists (
      select 1 from public.consents as consent
      where consent.user_id = journey.user_id and consent.kind = 'special' and consent.granted
    );
$$;

revoke all on function public.week_progress(uuid[], text, text) from public, anon, authenticated;
grant execute on function public.week_progress(uuid[], text, text) to service_role;
