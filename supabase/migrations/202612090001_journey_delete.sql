grant delete on public.journeys to authenticated;

drop policy if exists "Delete own journey" on public.journeys;
create policy "Delete own journey" on public.journeys
  for delete to authenticated using ((select auth.uid()) = user_id);
