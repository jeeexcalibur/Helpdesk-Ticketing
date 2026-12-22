alter table public.tickets add column if not exists deleted_at timestamptz;

notify pgrst, 'reload schema';
