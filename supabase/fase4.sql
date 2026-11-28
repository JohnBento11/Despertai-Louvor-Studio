-- DESPERTAI — Fase 4 (separação por IA no navegador, 100% gratuita). Rodar depois de fase3.sql. Reexecutável.
create table if not exists public.separacoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  stems jsonb not null default '{}'::jsonb,
  status text not null default 'concluido',
  autor uuid references public.profiles(id),
  criado_em timestamptz not null default now()
);
-- Compatibilidade caso uma versão anterior da tabela já exista
do $$ begin
  alter table public.separacoes drop constraint if exists separacoes_status_check;
  alter table public.separacoes alter column arquivo drop not null;
exception when others then null; end $$;
alter table public.separacoes enable row level security;
drop policy if exists p_sep_todos on public.separacoes;
create policy p_sep_todos on public.separacoes for all to authenticated
  using (public.pode_estudio()) with check (public.pode_estudio());
grant select, insert, update, delete on public.separacoes to authenticated;

insert into storage.buckets (id, name, public) values ('separacoes', 'separacoes', false) on conflict (id) do nothing;
drop policy if exists p_sepst_ler on storage.objects;
drop policy if exists p_sepst_enviar on storage.objects;
drop policy if exists p_sepst_atualizar on storage.objects;
drop policy if exists p_sepst_apagar on storage.objects;
create policy p_sepst_ler on storage.objects for select to authenticated using (bucket_id = 'separacoes' and public.pode_estudio());
create policy p_sepst_enviar on storage.objects for insert to authenticated with check (bucket_id = 'separacoes' and public.pode_estudio());
create policy p_sepst_atualizar on storage.objects for update to authenticated using (bucket_id = 'separacoes' and public.pode_estudio());
create policy p_sepst_apagar on storage.objects for delete to authenticated using (bucket_id = 'separacoes' and public.pode_estudio());
notify pgrst, 'reload schema';
