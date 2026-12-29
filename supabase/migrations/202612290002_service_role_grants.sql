-- Supabase yeni tablolara service_role yetkisini artık kendiliğinden vermiyor.
-- Hatırlatıcıyı gönderen Worker bu tablolara service_role ile erişir. İki kez çalışması güvenlidir.
grant usage on schema public to service_role;
grant select, insert, update on public.push_subscriptions to service_role;
-- Yalnızca sınav tarihlerini okumak için.
grant select on public.journeys to service_role;
