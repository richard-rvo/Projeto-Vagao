-- Reparo do Vagão · banco do report
-- Rode uma vez no Supabase: SQL Editor › New query › cole tudo › Run.
-- Leitura: qualquer um com o link. Escrita: só usuário logado (Authentication › Users).

-- Estado de cada vagão (chapas, desvios, seções ligadas): o mesmo JSON do backup do app.
create table if not exists public.estados (
  vagao_id      text primary key,
  dados         jsonb not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por text
);

-- Plano diário do report (OPR): chapas planejadas por dia e a ocorrência do dia.
create table if not exists public.plano (
  vagao_id   text not null,
  dia        date not null,
  planejado  integer not null default 0 check (planejado >= 0),
  ocorrencia text not null default '',
  primary key (vagao_id, dia)
);

alter table public.estados enable row level security;
alter table public.plano   enable row level security;

drop policy if exists "leitura publica" on public.estados;
drop policy if exists "escrita logado"  on public.estados;
drop policy if exists "leitura publica" on public.plano;
drop policy if exists "escrita logado"  on public.plano;

create policy "leitura publica" on public.estados for select to anon, authenticated using (true);
create policy "escrita logado"  on public.estados for all    to authenticated using (true) with check (true);
create policy "leitura publica" on public.plano   for select to anon, authenticated using (true);
create policy "escrita logado"  on public.plano   for all    to authenticated using (true) with check (true);

grant select on public.estados, public.plano to anon;
grant select, insert, update, delete on public.estados, public.plano to authenticated;

-- Plano inicial do Vagão 02 (fundo, 176 chapas), conforme OPR REV01:
-- 9 chapas/dia de 07/12 a 11/12; 18 chapas/dia (2 turnos) a partir de 14/12, em dias úteis.
insert into public.plano (vagao_id, dia, planejado, ocorrencia) values
  ('vagao-02','2026-12-07',9,'Atraso na mobilização e início das atividades'),
  ('vagao-02','2026-12-08',9,'Emergência na Locomotiva 01'),
  ('vagao-02','2026-12-09',9,''),
  ('vagao-02','2026-12-10',9,''),
  ('vagao-02','2026-12-11',9,'Emergência na Locomotiva 01'),
  ('vagao-02','2026-12-14',18,''),
  ('vagao-02','2026-12-15',18,''),
  ('vagao-02','2026-12-16',18,''),
  ('vagao-02','2026-12-17',18,''),
  ('vagao-02','2026-12-18',18,''),
  ('vagao-02','2026-12-21',18,''),
  ('vagao-02','2026-12-22',18,''),
  ('vagao-02','2026-12-23',5,'')
on conflict (vagao_id, dia) do nothing;
