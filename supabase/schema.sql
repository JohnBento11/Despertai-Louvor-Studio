-- DESPERTAI LOUVOR ESTÚDIO — Fase 1
-- Cole este arquivo inteiro em Supabase > SQL Editor > Run (uma única vez).

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  papel text not null default 'integrante' check (papel in ('lider','integrante')),
  estudio_autorizado boolean not null default false,
  criado_em timestamptz not null default now()
);
create table if not exists public.cultos (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  titulo text not null,
  criado_em timestamptz not null default now()
);
create table if not exists public.escalas (
  id uuid primary key default gen_random_uuid(),
  culto_id uuid not null references public.cultos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  funcao text not null default 'Vocal',
  presenca text not null default 'pendente' check (presenca in ('pendente','confirmado','ausente')),
  unique (culto_id, user_id)
);
create table if not exists public.avisos (
  id uuid primary key default gen_random_uuid(),
  texto text not null,
  autor uuid references public.profiles(id),
  criado_em timestamptz not null default now()
);

create or replace function public.is_lider() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and papel = 'lider');
$$;

-- O primeiro usuário cadastrado vira líder automaticamente.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nome, papel)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome',''),
          case when exists (select 1 from public.profiles) then 'integrante' else 'lider' end);
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.cultos enable row level security;
alter table public.escalas enable row level security;
alter table public.avisos enable row level security;

create policy "perfis visíveis" on public.profiles for select to authenticated using (true);
create policy "editar próprio nome" on public.profiles for update to authenticated using (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (nome) on public.profiles to authenticated;

create policy "cultos leitura" on public.cultos for select to authenticated using (true);
create policy "cultos líder" on public.cultos for all to authenticated using (public.is_lider()) with check (public.is_lider());

create policy "escalas leitura" on public.escalas for select to authenticated using (true);
create policy "escalas líder" on public.escalas for all to authenticated using (public.is_lider()) with check (public.is_lider());
create policy "confirmar própria presença" on public.escalas for update to authenticated using (user_id = auth.uid());
revoke update on public.escalas from authenticated;
grant update (presenca) on public.escalas to authenticated;

create policy "avisos leitura" on public.avisos for select to authenticated using (true);
create policy "avisos líder" on public.avisos for all to authenticated using (public.is_lider()) with check (public.is_lider());
