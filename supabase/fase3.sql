-- DESPERTAI — Fase 3. Cole no Supabase > SQL Editor > Run (uma vez).
create or replace function public.pode_estudio() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and (papel = 'lider' or estudio_autorizado));
$$;
grant execute on function public.pode_estudio() to authenticated;

create table if not exists public.gravacoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  caminho text not null,
  autor uuid references public.profiles(id),
  criado_em timestamptz not null default now()
);
alter table public.gravacoes enable row level security;
drop policy if exists p_grav_ler on public.gravacoes;
drop policy if exists p_grav_inserir on public.gravacoes;
drop policy if exists p_grav_apagar on public.gravacoes;
create policy p_grav_ler on public.gravacoes for select to authenticated using (public.pode_estudio());
create policy p_grav_inserir on public.gravacoes for insert to authenticated with check (public.pode_estudio());
create policy p_grav_apagar on public.gravacoes for delete to authenticated using (public.is_lider() or autor = auth.uid());
grant select, insert, delete on public.gravacoes to authenticated;

insert into storage.buckets (id, name, public) values ('gravacoes', 'gravacoes', false) on conflict (id) do nothing;
drop policy if exists p_storage_ler on storage.objects;
drop policy if exists p_storage_enviar on storage.objects;
create policy p_storage_ler on storage.objects for select to authenticated using (bucket_id = 'gravacoes' and public.pode_estudio());
create policy p_storage_enviar on storage.objects for insert to authenticated with check (bucket_id = 'gravacoes' and public.pode_estudio());
notify pgrst, 'reload schema';
