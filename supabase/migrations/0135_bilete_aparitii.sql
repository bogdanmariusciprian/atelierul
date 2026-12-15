-- =========================================================
-- Migrarea 0135: aparițiile biletelor de pe Acasă („Știai că…” și citatul
-- din colț), văzute doar de profesor.
--
-- CE ȚINE MINTE
--   · bilete_aparitii: un rând pentru fiecare tură în care un bilet a stat pe
--     Acasă: felul ('stiai' ori 'citat'), id-ul biletului, tura, când a fost pus;
--   · se scrie singur, din programul turelor (stiai_ca_program, citate_program):
--     la tura nouă, la ↻ (următorul), la 👎 (scos și înlocuit) și la „Anulează”;
--   · când profesorul trece la altul înainte de capătul turei (↻, ori „Anulează”
--     după 👎), se notează și până când a stat (pana_la): un bilet sărit după
--     câteva clipe se vede așa;
--   · fără legătură cu tabelele biletelor: unul scos cu 👎 și pus înapoi cu
--     „Anulează” își păstrează aparițiile.
-- Cele de dinainte se iau din program, care există din 8 dec. 2026 (0129).
-- Biletele sărite cu ↻ înainte de 0135 nu se mai știu (programul le-a suprascris).
--
-- CE VEDE PROFESORUL: _bilet_json îi trimite, pe lângă voturi, `aparitii`:
-- [{la, pana, acum}], de la cea mai veche la cea de acum. Ceilalți nu primesc nimic.
-- Se poate rula de mai multe ori. Nu șterge nimic, deci nici comenzi de ștergere
-- nu are (conectorul Supabase ar cere încuviințare pentru ele).
-- =========================================================

create table if not exists public.bilete_aparitii (
  tip      text not null check (tip in ('stiai', 'citat')),
  bilet_id bigint not null,
  tura     bigint not null,
  pus_la   timestamptz not null default now(),
  pana_la  timestamptz,
  primary key (tip, bilet_id, tura)
);
alter table public.bilete_aparitii enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies
                  where schemaname = 'public' and tablename = 'bilete_aparitii'
                    and policyname = 'bilete_aparitii_profesor') then
    create policy bilete_aparitii_profesor on public.bilete_aparitii for select
      using (public.is_admin_user());
  end if;
end $$;
revoke all on public.bilete_aparitii from anon, authenticated;
grant select on public.bilete_aparitii to authenticated;

-- ---------------------------------------------------------
-- Scrisul aparițiilor, din programul turelor
-- (argumentele: felul biletului și coloana cu id-ul lui din program)
-- ---------------------------------------------------------
create or replace function public._bilet_aparitie()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tip text := tg_argv[0];
  v_col text := tg_argv[1];
  v_vechi bigint;
  v_nou bigint := (to_jsonb(new) ->> v_col)::bigint;
begin
  if tg_op = 'UPDATE' then v_vechi := (to_jsonb(old) ->> v_col)::bigint; end if;
  if v_vechi is not distinct from v_nou then return null; end if;

  -- cel care pleacă din tura de acum (↻ ori „Anulează”): până când a stat
  if v_vechi is not null then
    if old.tura = (select tura from public._bilet_tura(v_tip)) then
      update public.bilete_aparitii set pana_la = now()
       where tip = v_tip and bilet_id = v_vechi and tura = old.tura and pana_la is null;
    end if;
  end if;

  -- cel care vine; dacă revine în aceeași tură („Anulează”), stă de la prima punere
  update public.bilete_aparitii set pana_la = null
   where tip = v_tip and bilet_id = v_nou and tura = new.tura;
  if not found then
    insert into public.bilete_aparitii (tip, bilet_id, tura, pus_la)
    values (v_tip, v_nou, new.tura, coalesce(new.pus_la, now()))
    on conflict do nothing;
  end if;
  return null;
end $$;
revoke all on function public._bilet_aparitie() from public, anon, authenticated;

create or replace trigger stiai_ca_program_aparitii
  after insert or update on public.stiai_ca_program
  for each row execute function public._bilet_aparitie('stiai', 'fapt_id');

create or replace trigger citate_program_aparitii
  after insert or update on public.citate_program
  for each row execute function public._bilet_aparitie('citat', 'citat_id');

-- ce s-a pus până acum (din 8 dec. 2026)
insert into public.bilete_aparitii (tip, bilet_id, tura, pus_la)
select 'stiai', fapt_id, tura, pus_la from public.stiai_ca_program
union all
select 'citat', citat_id, tura, pus_la from public.citate_program
on conflict do nothing;

-- ---------------------------------------------------------
-- Ce primește pagina: ca în 0132, plus aparițiile, doar profesorului
-- ---------------------------------------------------------
create or replace function public._bilet_json(p_tip text, p_id bigint, p_schimba_la timestamptz, p_oaspete uuid default null)
returns jsonb
language plpgsql
security definer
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
