create table public.categories (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  name text not null check (length(trim(name)) > 0),
  archived boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (owner_id, name),
  unique (id, owner_id)
);

create table public.tickets (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  seq bigint generated always as identity,
  title text not null check (length(trim(title)) > 0),
  note text not null default '',
  solution text not null default '',
  category_id uuid,
  location text not null default '',
  reporter text not null default '',
  priority text not null default 'normal' check (priority in ('rendah', 'normal', 'tinggi')),
  status text not null default 'baru' check (status in ('baru', 'dikerjakan', 'menunggu', 'selesai')),
  created_at timestamptz not null,
  closed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (category_id, owner_id) references public.categories (id, owner_id)
);

create table public.status_history (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  ticket_id uuid not null,
  status text not null check (status in ('baru', 'dikerjakan', 'menunggu', 'selesai')),
  changed_at timestamptz not null,
  synced_at timestamptz not null default now(),
  foreign key (ticket_id, owner_id) references public.tickets (id, owner_id)
);

create table public.attachments (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  ticket_id uuid not null,
  path text not null,
  created_at timestamptz not null,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  foreign key (ticket_id, owner_id) references public.tickets (id, owner_id)
);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.categories
  for each row execute function public.touch_updated_at();
create trigger touch before update on public.tickets
  for each row execute function public.touch_updated_at();
create trigger touch before update on public.attachments
  for each row execute function public.touch_updated_at();

alter table public.categories enable row level security;
alter table public.tickets enable row level security;
alter table public.status_history enable row level security;
alter table public.attachments enable row level security;

create policy milik_sendiri on public.categories for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy milik_sendiri on public.tickets for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy milik_sendiri on public.status_history for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy milik_sendiri on public.attachments for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

grant select, insert, update on
  public.categories, public.tickets, public.status_history, public.attachments
  to authenticated;

insert into storage.buckets (id, name, public) values ('bukti', 'bukti', false);

create policy bukti_milik_sendiri on storage.objects for all to authenticated
  using (bucket_id = 'bukti' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'bukti' and (storage.foldername(name))[1] = (select auth.uid())::text);
