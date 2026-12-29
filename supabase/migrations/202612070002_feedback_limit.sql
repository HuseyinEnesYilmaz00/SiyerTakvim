create schema if not exists private;

create table if not exists private.feedback_windows (
  user_id uuid primary key references auth.users(id) on delete cascade,
  next_allowed timestamptz not null
);

create or replace function public.claim_feedback_slot()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    return false;
  end if;
  insert into private.feedback_windows (user_id, next_allowed)
  values (current_user_id, now() + interval '1 minute')
  on conflict (user_id) do update set next_allowed = excluded.next_allowed
  where private.feedback_windows.next_allowed <= now();
  return found;
end;
$$;

revoke all on function public.claim_feedback_slot() from public, anon;
grant execute on function public.claim_feedback_slot() to authenticated;
