-- =========================================================
-- BILETELE DE PE ACASĂ: SURSELE CARE NU SE MAI ARATĂ.
--
-- Pe 15 dec. 2026 profesorul a cerut ca, oriunde apare ca sursă Mariana Badea,
-- „Eseul” (Art), cursul „Istoria literaturii române. Poezia interbelică III-I”,
-- Bogdan Rațiu, Emil Alexandrescu ori „Sinteze de literatura română”, sursa să
-- nu mai apară pe site.
--
-- - Regula ține de sursă, nu de fiecare fapt: stă în tabelul surse_ascunse, ca un
--   tipar (ILIKE) pe coloana „sursa”. Faptele și citatele aduse mai târziu din
--   aceleași cărți rămân și ele fără sursă, fără altă migrare.
-- - Datele rămân în bază, neatinse. Doar _bilet_json nu le mai trimite paginii
--   (sursa, cartea, pagina, legătura), nimănui, nici profesorului; pe bilet nu
--   mai apare rândul „sursa: …” ori „după …”.
-- - La citate, sursa nu s-a arătat niciodată pe site, dar pleca spre browser odată
--   cu citatul; de acum nu mai pleacă.
-- - Nu șterge nimic, deci nici comenzi de ștergere nu are. Se poate rula de mai
--   multe ori.
-- Cuprins în română, nume în engleză (unde sunt).
-- =========================================================

create table if not exists public.surse_ascunse (
  tipar      text primary key,              -- ILIKE pe „sursa”, de pildă 'Mariana Badea%'
  de_ce      text not null default '',
  created_at timestamptz not null default now()
);
alter table public.surse_ascunse enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                   and tablename = 'surse_ascunse' and policyname = 'surse_ascunse_profesor') then
    create policy surse_ascunse_profesor on public.surse_ascunse
      for select using (public.is_admin_user());
  end if;
end $$;
revoke all on public.surse_ascunse from anon, authenticated;
grant select on public.surse_ascunse to authenticated;

insert into public.surse_ascunse (tipar, de_ce) values
  ('Mariana Badea%',                 'cerut de profesor, 15 dec. 2026'),
  ('M. Badea%',                      'cerut de profesor, 15 dec. 2026'),
  ('Emil Alexandrescu%',             'cerut de profesor, 15 dec. 2026'),
  ('E. Alexandrescu%',               'cerut de profesor, 15 dec. 2026'),
  ('Eseul%',                         'cerut de profesor, 15 dec. 2026'),
  ('Curs%Poezia interbelică%',       'cerut de profesor, 15 dec. 2026'),
  ('Bogdan Rațiu%',                  'cerut de profesor, 15 dec. 2026'),
  ('B. Rațiu%',                      'cerut de profesor, 15 dec. 2026'),
  ('Sinteze de literatura română%',  'cerut de profesor, 15 dec. 2026')
on conflict (tipar) do nothing;

-- e una dintre sursele de mai sus?
create or replace function public._sursa_ascunsa(p_sursa text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce(p_sursa, '') <> ''
     and exists (select 1 from public.surse_ascunse s where p_sursa ilike s.tipar);
$$;
revoke all on function public._sursa_ascunsa(text) from public, anon, authenticated;

-- Ce primește pagina despre un bilet: ca în 0135, plus scoaterea surselor ascunse.
create or replace function public._bilet_json(p_tip text, p_id bigint, p_schimba_la timestamptz,
                                              p_oaspete uuid default null)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  t record; tvo text; r jsonb;
  v_cont smallint; v_oasp smallint;
  sus_c int; jos_c int; sus_o int; jos_o int;
begin
  select * into t from public._bilet_tabele(p_tip);
  tvo := t.tv || '_oaspeti';
  execute format('select to_jsonb(i) - ''created_at'' - ''activ'' from public.%I i where id = $1', t.ti)
    into r using p_id;
  if r is null then return null; end if;

  -- sursele pe care profesorul nu le vrea pe site (0136): nu pleacă nici spre browser
  if public._sursa_ascunsa(r ->> 'sursa') then
    r := r - 'sursa' - 'carte' - 'pagina' - 'link';
  end if;

  -- votul meu: al contului; dacă n-am votat cu contul, cel dat din browserul ăsta
  if auth.uid() is not null then
    execute format('select vot from public.%I where %I = $1 and user_id = auth.uid()', t.tv, t.col)
      into v_cont using p_id;
  end if;
  if p_oaspete is not null then
    execute format('select vot from public.%I where %I = $1 and oaspete = $2', tvo, t.col)
      into v_oasp using p_id, p_oaspete;
  end if;
  r := r || jsonb_build_object('tip', p_tip, 'schimba_la', p_schimba_la,
                               'votul_meu', coalesce(v_cont, v_oasp));

  -- numerele: doar profesorului, fără voturile vreunui cont de admin
  if public.is_admin_user() then
    execute format('select count(*) filter (where v.vot = 1), count(*) filter (where v.vot = -1)
                    from public.%I v
                    where v.%I = $1
                      and not exists (select 1 from public.profiles p
                                      where p.id = v.user_id and p.role = ''admin'')', t.tv, t.col)
      into sus_c, jos_c using p_id;
    execute format('select count(*) filter (where vot = 1), count(*) filter (where vot = -1)
                    from public.%I where %I = $1', tvo, t.col)
      into sus_o, jos_o using p_id;
    r := r || jsonb_build_object('sus', sus_c + sus_o, 'jos', jos_c + jos_o,
                                 'sus_cont', sus_c, 'jos_cont', jos_c,
                                 'sus_oaspeti', sus_o, 'jos_oaspeti', jos_o);
    -- aparițiile pe site (0135), de la cea mai veche la cea de acum
    r := r || jsonb_build_object('aparitii', coalesce((
      select jsonb_agg(jsonb_build_object('la', a.pus_la, 'pana', a.pana_la, 'acum', a.tura = tu.tura)
                       order by a.tura)
        from public.bilete_aparitii a cross join public._bilet_tura(p_tip) tu
       where a.tip = p_tip and a.bilet_id = p_id), '[]'::jsonb));
  end if;
  return r;
end $$;
revoke all on function public._bilet_json(text, bigint, timestamptz, uuid) from public, anon, authenticated;
