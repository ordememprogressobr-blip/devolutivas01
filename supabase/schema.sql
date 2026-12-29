-- Cole no Supabase: SQL Editor > New query > Run
create table if not exists public.docs (
  path text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
-- ninguém acessa direto pela internet: só o servidor do site, com a chave secreta
alter table public.docs enable row level security;
revoke all on public.docs from anon, authenticated;
grant select, insert, update on public.docs to service_role;
