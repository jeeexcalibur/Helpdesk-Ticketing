create or replace function public.awalan_nomor(waktu timestamptz) returns text
language sql immutable set search_path = '' as $$
  select (array['JAN','FEB','MAR','APR','MEI','JUN','JUL','AGU','SEP','OKT','NOV','DES'])
    [extract(month from waktu at time zone 'Asia/Makassar')::int]
    || to_char(waktu at time zone 'Asia/Makassar', 'YY')
$$;

create or replace function public.susun_nomor(awalan text, urutan bigint) returns text
language sql immutable set search_path = '' as $$
  select awalan || '-' || lpad(urutan::text, greatest(3, length(urutan::text)), '0')
$$;

grant execute on function
  public.awalan_nomor(timestamptz), public.susun_nomor(text, bigint)
  to authenticated;

alter table public.tickets add column if not exists code text;

update public.tickets t set code = n.code
from (
  select id, public.susun_nomor(
    public.awalan_nomor(created_at),
    row_number() over (
      partition by owner_id, public.awalan_nomor(created_at) order by created_at, seq
    )
  ) as code
  from public.tickets
) n
where t.id = n.id and t.code is null;

alter table public.tickets alter column code set not null;
create unique index if not exists tickets_code on public.tickets (owner_id, code);

create or replace function public.isi_nomor() returns trigger
language plpgsql set search_path = '' as $$
declare
  awalan text := public.awalan_nomor(new.created_at);
begin
  -- HP dan laptop yang mengirim bersamaan harus antre, supaya tidak dapat nomor yang sama.
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text || awalan, 0));
  select public.susun_nomor(awalan, coalesce(max(split_part(t.code, '-', 2)::bigint), 0) + 1)
    into new.code
    from public.tickets t
    where t.owner_id = new.owner_id and t.code like awalan || '-%';
  return new;
end $$;

create or replace trigger isi_nomor before insert on public.tickets
  for each row execute function public.isi_nomor();

notify pgrst, 'reload schema';
