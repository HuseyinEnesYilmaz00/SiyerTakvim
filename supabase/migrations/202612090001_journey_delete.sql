grant delete on public.journeys to authenticated;

create policy "Delete own journey" on public.journeys
  for delete to authenticated using ((select auth.uid()) = user_id);
