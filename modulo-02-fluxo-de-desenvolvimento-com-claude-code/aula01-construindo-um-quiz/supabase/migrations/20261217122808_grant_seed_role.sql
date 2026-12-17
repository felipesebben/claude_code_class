-- The seed script (npm run seed) uses the secret key, i.e. the service_role. It bypasses
-- RLS, but still needs table privileges: newer Supabase projects no longer grant tables
-- created in `public` to the API roles automatically. Grant only what the seed uses.
grant select, insert, update on public.questions to service_role;
