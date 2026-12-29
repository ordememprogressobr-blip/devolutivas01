create table if not exists public.docs (
  path text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.admins (email text primary key);

alter table public.docs enable row level security;
alter table public.admins enable row level security; -- sem policy: ninguém lê pela internet

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where lower(a.email) = lower(auth.jwt() ->> 'email'))
$$;

drop policy if exists admin_le on public.docs;
drop policy if exists admin_insere on public.docs;
drop policy if exists admin_altera on public.docs;
create policy admin_le on public.docs for select to authenticated using (public.is_admin());
create policy admin_insere on public.docs for insert to authenticated with check (public.is_admin() and path <> 'dados/cnie');
create policy admin_altera on public.docs for update to authenticated using (public.is_admin() and path <> 'dados/cnie') with check (public.is_admin() and path <> 'dados/cnie');
grant select, insert, update on public.docs to authenticated;

-- TROQUE pelos e-mails reais de quem pode acessar:
insert into public.admins(email) values ('seu-email@exemplo.com') on conflict do nothing;
