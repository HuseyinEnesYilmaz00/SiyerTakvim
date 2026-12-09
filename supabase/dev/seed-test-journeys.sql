-- Create and confirm these two test users from Authentication > Users first.
-- Re-running this file leaves an existing test journey in place.
with fixtures(email, profile) as (
  values
    ('esma.test@example.com', '{"displayName":"Esma","gender":"kadin","role":"ogrenci","education":"lise","examDates":["2026-12-21","2027-01-06"],"termEnd":"2027-01-15","classes":[{"weekday":1,"start":"08:00","end":"15:30"},{"weekday":2,"start":"08:00","end":"15:30"},{"weekday":3,"start":"08:00","end":"15:30"},{"weekday":4,"start":"08:00","end":"15:30"},{"weekday":5,"start":"08:00","end":"15:30"}],"rampStart":"2026-12-10"}'::jsonb),
    ('musab.test@example.com', '{"displayName":"Musab","gender":"erkek","role":"ikisi","education":"universite","finalsStart":"2027-01-04","finalsEnd":"2027-01-15","termEnd":"2026-12-31","classes":[{"weekday":1,"start":"09:00","end":"12:00"},{"weekday":3,"start":"10:00","end":"14:00"}],"commitments":[{"weekday":2,"start":"10:00","end":"18:00"},{"weekday":6,"start":"09:00","end":"15:00"}],"rampStart":"2026-12-10"}'::jsonb)
), day_keys as (
  select (date '2026-12-10' + offset_day) as day, offset_day from generate_series(0, 6) offset_day
), seed as (
  select u.id, f.profile || '{"minutes":10,"busyMinutes":5,"busyDays":[],"exam":false,"goals":["kuran","namaz","siyer"],"period":"esnek","intention":"devam","currentRoutine":"ara-sira"}'::jsonb as profile,
    (select jsonb_agg(jsonb_build_object(
      'date', k.day, 'budget', case when k.offset_day = 0 then 20 else 5 end, 'period', 'esnek',
      'tasks', case when k.offset_day = 0 then jsonb_build_array(
        jsonb_build_object('id', k.day || '-kuran', 'goal','kuran','minutes',15,'pages',20,'done',false),
        jsonb_build_object('id', k.day || '-namaz', 'goal','namaz','minutes',5,'done',false)
      ) else jsonb_build_array(
        jsonb_build_object('id', k.day || '-siyer', 'goal','siyer','minutes',5,'done',false)
      ) end
    ) order by k.day) from day_keys k) as days
  from fixtures f join auth.users u on lower(u.email) = f.email
)
insert into public.journeys (user_id, profile, days)
select id, profile, days from seed
on conflict (user_id) do nothing
returning profile->>'displayName' as test_profile;
