-- DESPERTAI — Fase 2. Cole no Supabase > SQL Editor > Run (uma vez).
create table if not exists public.musicas (
  id uuid primary key default gen_random_uuid(),
  nome text not null, artista text, tom text, bpm int, letra text, cifra text, link_audio text,
  criado_em timestamptz not null default now()
);
create table if not exists public.repertorio (
  id uuid primary key default gen_random_uuid(),
  culto_id uuid not null references public.cultos(id) on delete cascade,
  musica_id uuid not null references public.musicas(id) on delete cascade,
  ordem int not null default 1,
  unique (culto_id, musica_id)
);
alter table public.musicas enable row level security;
alter table public.repertorio enable row level security;
drop policy if exists "musicas leitura" on public.musicas;
drop policy if exists "musicas lider" on public.musicas;
drop policy if exists "repertorio leitura" on public.repertorio;
drop policy if exists "repertorio lider" on public.repertorio;
create policy "musicas leitura" on public.musicas for select to authenticated using (true);
create policy "musicas lider" on public.musicas for all to authenticated using (public.is_lider()) with check (public.is_lider());
create policy "repertorio leitura" on public.repertorio for select to authenticated using (true);
create policy "repertorio lider" on public.repertorio for all to authenticated using (public.is_lider()) with check (public.is_lider());

-- Líder define papel e acesso ao Estúdio de qualquer integrante
create or replace function public.definir_acesso(alvo uuid, novo_papel text, novo_estudio boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_lider() then raise exception 'Apenas o líder pode fazer isso'; end if;
  update public.profiles set papel = novo_papel, estudio_autorizado = novo_estudio where id = alvo;
end; $$;
grant execute on function public.definir_acesso(uuid, text, boolean) to authenticated;
