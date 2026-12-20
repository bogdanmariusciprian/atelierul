-- =========================================================
-- Migrarea 0145: VERBGAME, al doilea joc de la Teste → Clasa a 8-a → Jocuri.
-- Verbele și formele lor sunt în 0144.
--
-- O RUNDĂ are 20 de verbe, toate diferite. Apare o formă, cu pronumele în față dacă e
-- la un mod personal („noi cântaserăm”), iar elevul alege din 2, 3 ori 4 variante modul,
-- timpul, persoana și numărul. Câte variante, atât de greu: nivelul 1, 2 ori 3.
-- Fiecare al cincilea e VERBUL DE AUR, întors pe dos: se dă descrierea și se alege forma.
--
-- VIEȚILE: 3. O greșeală (ori timpul trecut) ia una; verbul de aur, nimerit, dă una
-- înapoi. La zero, runda se încheie.
-- PUNCTELE: _verb_puncte. Aceeași regulă e și în pagină (verb-coduri.js), pentru cine
-- joacă fără cont; se schimbă în amândouă locurile.
--
-- VARIANTELE GREȘITE SUNT GREȘITE CU ADEVĂRAT. Multe forme se scriu la fel: „cântă” e și
-- prezent, și perfect simplu; „tu ai fi plecat” e condiționalul perfect al lui „a pleca”,
-- dar și prezentul lui „a fi” urmat de „plecat”. Ce s-ar putea susține drept răspuns bun
-- nu se dă niciodată ca variantă greșită: regula e într-un singur loc, _verb_gresite.
--
-- CINSTIT PRIN CONSTRUCȚIE, ca la FlashGame: runda pleacă fără răspunsuri, iar cu cont de
-- elev serverul scrie fiecare răspuns, viețile și punctele (jocuri_runde, 0143). Pagina nu
-- trimite niciodată un punctaj. Fără cont se joacă la fel, dar nu se salvează nimic.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

-- Timpul unei căsuțe, 1–17: șapte la indicativ, câte două la conjunctiv și la
-- condițional-optativ, imperativul, apoi infinitiv prezent, infinitiv perfect, gerunziu,
-- participiu, supin.
create or replace function public._verb_grup(p_cod integer)
returns integer language sql immutable set search_path = public as $$
  select case when p_cod <= 66 then (p_cod + 5) / 6 when p_cod <= 70 then 12 else p_cod - 58 end;
$$;

-- Persoana, 1–6: eu, tu, el/ea, noi, voi, ei/ele; 0 la modurile nepersonale.
create or replace function public._verb_pers(p_cod integer)
returns integer language sql immutable set search_path = public as $$
  select case when p_cod <= 66 then (p_cod - 1) % 6 + 1
              when p_cod in (67, 69) then 2
              when p_cod in (68, 70) then 5
              else 0 end;
$$;

-- Forma așa cum se arată: cu pronumele în față la modurile personale. Cele nepersonale nu
-- primesc pronume, iar asta e chiar semnul după care se recunosc.
create or replace function public._verb_text(p_forme text[], p_cod integer, p_fem boolean)
returns text language sql immutable set search_path = public as $$
  select case case when p_cod <= 66 then (p_cod - 1) % 6 + 1 when p_cod in (67, 69) then 2 when p_cod in (68, 70) then 5 end
              when 1 then 'eu ' when 2 then 'tu ' when 4 then 'noi ' when 5 then 'voi '
              when 3 then case when p_fem then 'ea ' else 'el ' end
              when 6 then case when p_fem then 'ele ' else 'ei ' end
              else '' end || p_forme[p_cod];
$$;

-- „Ea”, „ele” ori „el”, „ei”: jumătate-jumătate, mereu la fel pentru aceeași formă. La
-- „ea va fi plecat” și „ea ar fi plecat” e totdeauna „ea”: cu „el” s-ar putea citi și ca
-- „a fi” + „plecat”, pe când cu „ea” ar fi trebuit „plecată”.
create or replace function public._verb_fem(p_id integer, p_cod integer, p_aur boolean)
returns boolean language sql immutable set search_path = public as $$
  select p_aur or p_id % 2 = 0 or p_cod between 37 and 42 or p_cod between 61 and 66;
$$;

-- ---------------------------------------------------------
-- CE SE POATE DA DREPT VARIANTĂ GREȘITĂ, pentru o căsuță.
--   Un verb obișnuit: se arată forma din p_cod, iar greșelile sunt nume de căsuțe.
--   p_invers (verbul de aur): se dă numele lui p_cod, iar greșelile sunt formele altora.
-- În amândouă cazurile, a = căsuța a cărei formă se vede, n = cea al cărei nume se citește;
-- perechea intră numai dacă nimeni n-ar putea spune că numele n se potrivește formei a.
-- ---------------------------------------------------------
create or replace function public._verb_gresite(p_forme text[], p_exceptii integer[], p_cod integer, p_invers boolean)
returns table (cod integer, grup integer, pers integer)
language sql immutable
set search_path = public
as $$
  with c as materialized (
    select i::int as cod,
           (case when i <= 66 then (i + 5) / 6 when i <= 70 then 12 else i - 58 end)::int as grup,
           (case when i <= 66 then (i - 1) % 6 + 1 when i in (67, 69) then 2 when i in (68, 70) then 5 else 0 end)::int as pers,
           -- fără „nu” și fără „!”: „cântați!” și „cântați” sunt același cuvânt
           regexp_replace(regexp_replace(f, '!$', ''), '^nu ', '') as gol
      from unnest(p_forme) with ordinality as u(f, i)
     where f is not null
  )
  select x.cod, x.grup, x.pers
    from c q
    join c x on x.cod <> q.cod
   cross join lateral (select case when p_invers then x.cod else q.cod end as a, case when p_invers then q.cod else x.cod end as n,
                              case when p_invers then x.grup else q.grup end as ga, case when p_invers then q.grup else x.grup end as gn) z
   where q.cod = p_cod
     -- imperativul și forma lui negativă au același nume: nu stau una lângă alta
     and not (z.n in (69, 70) and z.a not in (69, 70))
     and not (z.n in (67, 68) and z.a in (69, 70))
     -- același cuvânt, la aceeași persoană: ar fi bune amândouă
     and not (x.pers = q.pers and x.gol = q.gol)
     -- „tu ai fi plecat”, „tu vei fi plecat”, „a fi plecat” se pot citi și ca „a fi”, la
     -- prezent ori la viitor, urmat de „plecat”. La plural nu: ar fi „plecați”.
     and not (x.pers = q.pers and q.pers <= 2 and (z.ga, z.gn) in ((7, 6), (11, 10), (14, 13)))
     -- „plecat”, singur, poate fi și supin fără prepoziție
     and not (z.a = 74 and z.n = 75)
     -- ce ține de un singur verb (0144)
     and z.a * 100 + z.n <> all (p_exceptii);
$$;

-- Timpurile cu care se încurcă cel mai des fiecare: de acolo vin, de preferință, variantele.
create or replace function public._verb_vecini(p_grup integer)
returns integer[] language sql immutable set search_path = public as $$
  select (case p_grup
    when 1  then '{8,2,4,12,6,10}'  when 2  then '{4,5,1,10,3}'    when 3  then '{10,11,4,7,5,2}'
    when 4  then '{2,5,1,3}'        when 5  then '{4,2,3,7}'       when 6  then '{7,10,8,1}'
    when 7  then '{11,6,9,3,5}'     when 8  then '{9,1,10,12,6}'   when 9  then '{8,11,7,14,3}'
    when 10 then '{11,3,6,8,2}'     when 11 then '{10,7,9,3,5}'    when 12 then '{1,8,10,13}'
    when 13 then '{15,17,16,14,8}'  when 14 then '{9,16,17,15,11}' when 15 then '{16,13,17,14,2}'
    when 16 then '{15,13,14,3,4}'   else '{16,13,15,14,8}' end)::integer[];
$$;

-- Ce timpuri intră la o temă din joc; null ori necunoscută = toate.
create or replace function public._verb_tema(p_tema text)
returns integer[] language sql immutable set search_path = public as $$
  select (case p_tema
    when 'indicativ'   then '{1,2,3,4,5,6,7}'
    when 'trecut'      then '{2,3,4,5}'
    when 'personale'   then '{8,9,10,11,12}'
    when 'nepersonale' then '{13,14,15,16,17}'
    else '{1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17}' end)::integer[];
$$;

-- Punctele unui răspuns corect. p_sir: al câtelea corect la rând, cu acesta cu tot.
create or replace function public._verb_puncte(p_nivel integer, p_ceas integer, p_sir integer, p_aur boolean)
returns integer language sql immutable set search_path = public as $$
  select (p_nivel * 10 + case when p_ceas = 0 then 0 when p_ceas <= 15 then 10 else 5 end)
         * case when p_sir >= 10 then 4 when p_sir >= 6 then 3 when p_sir >= 3 then 2 else 1 end
         * case when p_aur then 2 else 1 end;
$$;

-- ---------------------------------------------------------
-- VARIANTELE GREȘITE ale unei forme: p_cate căsuțe.
--   De obicei, aceeași persoană la timpurile cu care se încurcă. Din când în când, una cu
--   altă persoană (ca să se citească și rândul al doilea), iar la formele nepersonale, una
--   de la un mod personal (pronumele lipsește, deci nu poate fi ea).
--   p_invers: verbul de aur. Acolo se aleg forme, deci trebuie să se și scrie diferit.
-- ---------------------------------------------------------
create or replace function public._verb_variante(p_forme text[], p_exceptii integer[], p_cod integer, p_cate integer, p_invers boolean)
returns integer[]
language plpgsql volatile
set search_path = public
as $$
declare
  g1      integer := public._verb_grup(p_cod);
  p1      integer := public._verb_pers(p_cod);
  vecini  integer[] := public._verb_vecini(g1);
  v_alta  integer := (not p_invers and random() < case when p1 = 0 then 0.4 else 0.3 end
                                                  * case when p_cate = 1 then 0.5 else 1 end)::int;
  v       integer[] := '{}';
  texte   text[] := array[public._verb_text(p_forme, p_cod, true)];
  t       text;
  r       record;
begin
  for r in
    with f as (
      select c.cod, array_position(vecini, c.grup) as loc,
             case when p1 > 0 and c.pers = p1 and c.grup <> g1 then 'timp'
                  when p1 > 0 and c.pers = 0 and c.grup = any (vecini) and not p_invers then 'timp'
                  when p1 > 0 and c.grup = g1 then 'alta'
                  when p1 = 0 and c.pers = 0 then 'timp'
                  when p1 = 0 and c.grup = any (vecini) and c.cod <= 66 then 'alta' end as fel
        from public._verb_gresite(p_forme, p_exceptii, p_cod, p_invers) c
    ), o as (
      select f.cod, f.fel, row_number() over (partition by f.fel order by
               case when f.fel = 'timp' or p1 = 0 then coalesce(f.loc, 8) + random() * 3.5 else random() end) as loc
        from f where f.fel is not null
    )
    select o.cod
      from o
     order by case when o.fel = 'timp' and o.loc <= p_cate - v_alta then 1
                   when o.fel = 'alta' and o.loc <= v_alta then 2
                   when o.fel = 'timp' then 3 else 4 end, o.loc
  loop
    exit when cardinality(v) >= p_cate;
    if p_invers then
      t := public._verb_text(p_forme, r.cod, true);
      continue when t = any (texte);
      texte := texte || t;
    end if;
    v := v || r.cod;
  end loop;
  return v;
end $$;

-- ---------------------------------------------------------
-- O RUNDĂ, așa cum o ține minte serverul:
--   [{ "f": forma, "v": [căsuțele variantelor, în ordinea arătată], "a": true la verbul de
--      aur, "x": true dacă s-a întors fiindcă o greșise }, …]
--   Cele 20 de verbe sunt diferite și acoperă, pe rând, toate timpurile temei.
--   p_vazute: formele jucate (vin întâi cele nejucate); p_gresite: cele greșite ultima
--   oară, din care se întorc cel mult patru.
-- ---------------------------------------------------------
create or replace function public._verb_runda(p_tema text, p_nivel integer, p_vazute integer[], p_gresite integer[])
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  c_cate   constant integer := 20;
  v_grupe  integer[] := public._verb_tema(p_tema);
  v_ids    integer[] := '{}';
  v_verbe  integer[] := '{}';
  v_timpi  integer[] := '{}';
  v_vechi  integer[] := '{}';
  v_cota   integer[] := array_fill(0, array[17]);
  v_aur    integer[];
  v_rest   integer[];
  v_iese   jsonb := '[]'::jsonb;
  v_id     integer;
  e_aur    boolean;
  i_aur    integer := 0;
  i_rest   integer := 0;
  r        record;
begin
  for r in
    select x.* from (
      select distinct on (f.verb) f.id, f.verb, f.grup
        from public.verb_forme f join public.verb_verbe v on v.id = f.verb
       where f.id = any (p_gresite) and f.activ and v.activ and f.grup = any (v_grupe)
       order by f.verb, random()) x
     order by random() limit 4
  loop
    v_ids := v_ids || r.id; v_vechi := v_vechi || r.id;
    v_verbe := v_verbe || r.verb::int; v_timpi := v_timpi || r.grup::int;
  end loop;

  -- câte mai trebuie din fiecare timp: pe rând, câte una; ce e greu are întâietate la rest
  for r in
    select g from unnest(v_grupe) g cross join generate_series(1, c_cate) k
     where k > (select count(*) from unnest(v_timpi) t where t = g)
     order by k, random() * case when g in (5, 7, 9, 11) then 0.6 else 1 end
     limit c_cate - cardinality(v_ids)
  loop
    v_cota[r.g] := v_cota[r.g] + 1;
  end loop;

  -- a doua trecere, fără socoteala pe timpuri, numai dacă profesorul a scos multe din joc
  for v_trecerea in 1..2 loop
    exit when cardinality(v_ids) >= c_cate;
    for r in
      with z as (select distinct unnest(p_vazute) as id),
      c as (
        select distinct on (f.grup, f.verb) f.id, f.verb, f.grup, (z.id is not null) as vazuta
          from public.verb_forme f
          join public.verb_verbe v on v.id = f.verb
          left join z on z.id = f.id
         where f.activ and v.activ and f.grup = any (v_grupe)
         order by f.grup, f.verb, (z.id is not null), random()
      ), t as (
        select c.*, row_number() over (partition by c.grup order by c.vazuta, random()) as loc from c
      )
      select t.id, t.verb, t.grup from t where t.loc <= 45 order by t.loc, random()
    loop
      exit when cardinality(v_ids) >= c_cate;
      continue when r.verb = any (v_verbe) or (v_trecerea = 1 and v_cota[r.grup] = 0);
      v_ids := v_ids || r.id;
      v_verbe := v_verbe || r.verb::int; v_timpi := v_timpi || r.grup::int;
      v_cota[r.grup] := v_cota[r.grup] - 1;
    end loop;
  end loop;

  -- verbele de aur: din modurile personale, dacă sunt (la imperativ, „!” ar spune tot)
  select coalesce(array_agg(x.id), '{}') into v_aur from (
    select u.id from unnest(v_ids, v_timpi) as u(id, g)
     where u.g <> 12 order by (u.g > 12), random() limit cardinality(v_ids) / 5) x;
  -- restul la întâmplare, dar primele două sunt dintre cele ușoare
  select coalesce(array_agg(x.id order by x.usoara desc, random()), '{}') into v_rest from (
    select u.id, u.g in (1, 3, 6, 13, 15)
                 and row_number() over (partition by u.g in (1, 3, 6, 13, 15) order by random()) <= 2 as usoara
      from unnest(v_ids, v_timpi) as u(id, g) where u.id <> all (v_aur)) x;

  for i in 1..cardinality(v_ids) loop
    e_aur := (i % 5 = 0 and i_aur < cardinality(v_aur)) or i_rest >= cardinality(v_rest);
    if e_aur then i_aur := i_aur + 1; v_id := v_aur[i_aur];
    else i_rest := i_rest + 1; v_id := v_rest[i_rest]; end if;
    select f.cod, v.forme, v.exceptii into r
      from public.verb_forme f join public.verb_verbe v on v.id = f.verb where f.id = v_id;
    v_iese := v_iese || jsonb_build_array(
      jsonb_build_object('f', v_id, 'v', (
        select jsonb_agg(w order by random())
          from unnest(public._verb_variante(r.forme, r.exceptii, r.cod, p_nivel, e_aur) || r.cod::int) w))
      || case when e_aur then '{"a": true}'::jsonb else '{}'::jsonb end
      || case when v_id = any (v_vechi) then '{"x": true}'::jsonb else '{}'::jsonb end);
  end loop;
  return v_iese;
end $$;

-- Runda așa cum o primește pagina: fără răspunsuri.
--   un verb obișnuit: { id, forma, variante: [căsuțe] }; pagina le știe numele;
--   verbul de aur:    { id, aur: true, cod, variante: [forme] }.
create or replace function public._verb_de_aratat(p_runda jsonb)
returns jsonb
language sql stable
set search_path = public
as $$
  select coalesce(jsonb_agg(
           jsonb_build_object('id', f.id, 'aur', e.q ? 'a', 'revenit', e.q ? 'x')
           || case when e.q ? 'a' then jsonb_build_object('cod', f.cod, 'variante',
                     (select jsonb_agg(public._verb_text(v.forme, x.w::int, true) order by x.loc)
                        from jsonb_array_elements_text(e.q -> 'v') with ordinality as x(w, loc)))
                   else jsonb_build_object('forma', public._verb_text(v.forme, f.cod, public._verb_fem(f.id, f.cod, false)),
                     'variante', e.q -> 'v') end
           order by e.loc), '[]'::jsonb)
    from jsonb_array_elements(p_runda) with ordinality as e(q, loc)
    join public.verb_forme f on f.id = (e.q ->> 'f')::int
    join public.verb_verbe v on v.id = f.verb;
$$;

-- ---------------------------------------------------------
-- VERDICTUL: nu numără și nu scrie nimic.
--   p_ales: căsuța aleasă (la verbul de aur, căsuța formei alese); null = timpul a trecut.
--   rand: toată conjugarea timpului; la imperativ, cele patru forme; la modurile
--   nepersonale, toate cinci.
-- ---------------------------------------------------------
create or replace function public._verb_verdict(p_id integer, p_aur boolean, p_ales integer)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
           'bun', f.cod is not distinct from p_ales::smallint,
           'cod', f.cod,
           'forma', public._verb_text(v.forme, f.cod, public._verb_fem(f.id, f.cod, p_aur)),
           'infinitiv', v.infinitiv, 'conjugare', v.conjugare,
           'rand', to_jsonb(case when f.grup <= 11 then v.forme[(f.grup - 1) * 6 + 1 : f.grup * 6]
                                 when f.grup = 12 then v.forme[67:70] else v.forme[71:75] end),
           'ales', case when v.forme[p_ales] is not null then jsonb_build_object(
                     'cod', p_ales, 'forma', public._verb_text(v.forme, p_ales, public._verb_fem(f.id, p_ales, p_aur))) end)
    from public.verb_forme f join public.verb_verbe v on v.id = f.verb
   where f.id = p_id;
$$;

-- Cât de greu e, pentru tabelul profesorului; jocurile lui nu se numără.
create or replace function public._verb_numara(p_id integer, p_bun boolean)
returns void
language sql volatile
set search_path = public
as $$
  update public.verb_forme set jucate = jucate + 1, corecte = corecte + p_bun::int
   where id = p_id and not public.is_admin_user();
$$;

do $$
declare f text;
begin
  foreach f in array array[
    '_verb_grup(integer)', '_verb_pers(integer)', '_verb_text(text[], integer, boolean)',
    '_verb_fem(integer, integer, boolean)', '_verb_gresite(text[], integer[], integer, boolean)',
    '_verb_vecini(integer)', '_verb_tema(text)', '_verb_puncte(integer, integer, integer, boolean)',
    '_verb_variante(text[], integer[], integer, integer, boolean)',
    '_verb_runda(text, integer, integer[], integer[])', '_verb_de_aratat(jsonb)',
    '_verb_verdict(integer, boolean, integer)', '_verb_numara(integer, boolean)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

-- =========================================================
-- FĂRĂ CONT (și profesorul): nu se salvează nimic, iar viețile și punctele le ține pagina.
-- =========================================================
create or replace function public.verb_runda(p_tema text default null, p_nivel integer default 2,
                                             p_vazute integer[] default '{}', p_gresite integer[] default '{}')
returns jsonb
language sql volatile security definer
set search_path = public
as $$
  select public._verb_de_aratat(public._verb_runda(p_tema, least(greatest(coalesce(p_nivel, 2), 1), 3),
           (coalesce(p_vazute, '{}'))[1:2000], (coalesce(p_gresite, '{}'))[1:200]));
$$;
revoke all on function public.verb_runda(text, integer, integer[], integer[]) from public;
grant execute on function public.verb_runda(text, integer, integer[], integer[]) to anon, authenticated;

-- p_ales: varianta, așa cum a venit în rundă (căsuța ori, la verbul de aur, forma scrisă);
-- gol = timpul a trecut.
create or replace function public.verb_raspuns(p_id integer, p_aur boolean, p_ales text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v      jsonb;
  v_ales integer;
begin
  if p_aur then
    select w into v_ales
      from public.verb_forme f join public.verb_verbe x on x.id = f.verb cross join generate_series(1, 75) w
     where f.id = p_id and public._verb_text(x.forme, w, true) = p_ales
     order by (w = f.cod) desc, w limit 1;
  elsif p_ales ~ '^[0-9]{1,2}$' then
    v_ales := p_ales::int;
  end if;
  v := public._verb_verdict(p_id, coalesce(p_aur, false), v_ales);
  if v is null then
    return jsonb_build_object('error', 'not-available');
  end if;
  perform public._verb_numara(p_id, (v ->> 'bun')::boolean);
  return v;
end $$;
revoke all on function public.verb_raspuns(integer, boolean, text) from public;
grant execute on function public.verb_raspuns(integer, boolean, text) to anon, authenticated;

-- =========================================================
-- CU CONT DE ELEV: runda stă în jocuri_runde, lângă cele de la FlashGame.
--   nivel 1–3; puncte; vieti rămase; verbe = runda, ca la _verb_runda.
--   raspunsuri: { "<al câtelea verb>": { "r": a câta variantă, "c": căsuța ei, "bun", "p":
--                 puncte, "s": câte corecte la rând, "v": vieți, "i": a primit o viață } }
-- =========================================================
alter table public.jocuri_runde
  add column if not exists nivel  smallint,
  add column if not exists puncte integer,
  add column if not exists vieti  smallint,
  add column if not exists verbe  jsonb;

-- Elevul își citește rundele, dar nu și cuprinsul uneia în curs.
revoke select on public.jocuri_runde from authenticated;
grant select (id, user_id, joc, tema, ceas, total, corecte, punctaj, inceputa, terminata, nivel, puncte, vieti)
  on public.jocuri_runde to authenticated;

create or replace function public.verb_incepe(p_tema text default null, p_nivel integer default 2, p_ceas integer default 0,
                                              p_vazute integer[] default '{}', p_gresite integer[] default '{}')
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu      uuid := auth.uid();
  v_nivel   smallint := least(greatest(coalesce(p_nivel, 2), 1), 3);
  v_ceas    smallint := least(greatest(coalesce(p_ceas, 0), 0), 600);
  v_vazute  integer[];
  v_gresite integer[];
  v_verbe   jsonb;
  v_runda   uuid;
begin
  if v_eu is null or public.is_admin_user() then
    return jsonb_build_object('runda', null, 'verbe', public.verb_runda(p_tema, p_nivel, p_vazute, p_gresite));
  end if;

  -- ce a jucat contul, de pe orice dispozitiv, și ce a greșit ultima oară
  select coalesce(array_agg(x.f), '{}'), coalesce(array_agg(x.f) filter (where not x.bun), '{}')
    into v_vazute, v_gresite
    from (select distinct on (f) (e.q ->> 'f')::int as f, (r.raspunsuri -> e.loc::text ->> 'bun')::boolean as bun
            from public.jocuri_runde r
           cross join lateral jsonb_array_elements(r.verbe) with ordinality as e(q, loc)
           where r.user_id = v_eu and r.joc = 'verbgame' and r.raspunsuri ? e.loc::text
           order by f, r.inceputa desc, e.loc desc) x;
  v_vazute := v_vazute || (coalesce(p_vazute, '{}'))[1:2000];

  v_verbe := public._verb_runda(p_tema, v_nivel, v_vazute, v_gresite);
  if jsonb_array_length(v_verbe) = 0 then
    return jsonb_build_object('runda', null, 'verbe', v_verbe);
  end if;

  -- o rundă lăsată neterminată de peste o zi nu mai e de folos: i se ia locul
  update public.jocuri_runde
     set tema = p_tema, ceas = v_ceas, nivel = v_nivel, verbe = v_verbe, raspunsuri = '{}'::jsonb,
         total = jsonb_array_length(v_verbe), corecte = 0, puncte = 0, vieti = 3, inceputa = now()
   where id = (select r.id from public.jocuri_runde r
                where r.user_id = v_eu and r.joc = 'verbgame'
                  and r.terminata is null and r.inceputa < now() - interval '1 day'
                order by r.inceputa limit 1)
  returning id into v_runda;
  if v_runda is null then
    insert into public.jocuri_runde (user_id, joc, tema, ceas, intrebari, total, nivel, puncte, vieti, verbe)
    values (v_eu, 'verbgame', p_tema, v_ceas, '{}', jsonb_array_length(v_verbe), v_nivel, 0, 3, v_verbe)
    returning id into v_runda;
  end if;
  return jsonb_build_object('runda', v_runda, 'verbe', public._verb_de_aratat(v_verbe));
end $$;
revoke all on function public.verb_incepe(text, integer, integer, integer[], integer[]) from public, anon;
grant execute on function public.verb_incepe(text, integer, integer, integer[], integer[]) to authenticated;

-- ---------------------------------------------------------
-- UN RĂSPUNS într-o rundă salvată. p_loc: al câtelea verb (1–20); p_ales: a câta variantă
-- (de la 0); null = timpul a trecut. Întoarce verdictul, plus:
--   r       – varianta scrisă în cont. Contează PRIMA: dacă netul a înghițit verdictul și
--             pagina întreabă iar, vine verdictul primului răspuns;
--   p, sir, vieti, viata, puncte – ce a adus răspunsul și cum stă acum;
--   final   – când s-a încheiat runda: puncte (cu bonusul vieților), bonus, corecte și
--             recordul de dinainte la același nivel (null la prima rundă).
-- O rundă care nu e a ta, ori un verb sărit: { error }.
-- ---------------------------------------------------------
create or replace function public.verb_raspunde(p_runda uuid, p_loc integer, p_ales integer)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  r       public.jocuri_runde;
  q       jsonb;
  v       jsonb;
  d       jsonb;
  v_cate  integer;
  v_bun   boolean;
  v_sir   integer := 0;
  v_vieti integer;
  v_viata boolean := false;
  v_p     integer := 0;
  v_gata  boolean;
begin
  select * into r from public.jocuri_runde
   where id = p_runda and user_id = auth.uid() and joc = 'verbgame' for update;
  q := r.verbe -> (p_loc - 1);
  if q is null or p_loc < 1 then
    return jsonb_build_object('error', 'runda');
  end if;

  d := r.raspunsuri -> p_loc::text;
  if d is null then
    select count(*) into v_cate from jsonb_object_keys(r.raspunsuri);
    if r.terminata is not null or p_loc <> v_cate + 1 then
      return jsonb_build_object('error', 'loc');
    end if;
    v := public._verb_verdict((q ->> 'f')::int, q ? 'a', case when p_ales >= 0 then (q -> 'v' ->> p_ales)::int end);
    v_bun := (v ->> 'bun')::boolean;
    v_vieti := r.vieti;
    if v_bun then
      v_sir := coalesce((r.raspunsuri -> v_cate::text ->> 's')::int, 0) + 1;
      v_p := public._verb_puncte(r.nivel, r.ceas, v_sir, q ? 'a');
      v_viata := q ? 'a' and v_vieti < 3;
      v_vieti := v_vieti + v_viata::int;
    else
      v_vieti := v_vieti - 1;
    end if;
    v_gata := v_vieti = 0 or p_loc = r.total;
    d := jsonb_build_object('r', case when v -> 'ales' <> 'null'::jsonb then p_ales end, 'c', v -> 'ales' -> 'cod',
                            'bun', v_bun, 'p', v_p, 's', v_sir, 'v', v_vieti, 'i', v_viata);
    update public.jocuri_runde
       set raspunsuri = raspunsuri || jsonb_build_object(p_loc::text, d),
           corecte = corecte + v_bun::int, vieti = v_vieti,
           -- fiecare viață rămasă la capăt aduce cât cinci răspunsuri simple
           puncte = puncte + v_p + case when v_gata then v_vieti * r.nivel * 50 else 0 end,
           terminata = case when v_gata then now() end
     where id = r.id
    returning * into r;
    perform public._verb_numara((q ->> 'f')::int, v_bun);
  else
    v := public._verb_verdict((q ->> 'f')::int, q ? 'a', (d ->> 'c')::int);
  end if;

  return v || jsonb_build_object(
    'salvat', true, 'r', d -> 'r', 'p', d -> 'p', 'sir', d -> 's', 'vieti', d -> 'v', 'viata', d -> 'i',
    'puncte', (select sum((x.value ->> 'p')::int) from jsonb_each(r.raspunsuri) x where x.key::int <= p_loc),
    'final', case when r.terminata is not null then jsonb_build_object(
        'puncte', r.puncte, 'bonus', r.vieti * r.nivel * 50, 'corecte', r.corecte, 'punctaj', r.punctaj,
        'record', (select max(x.puncte) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.nivel = r.nivel
                      and x.terminata is not null and x.id <> r.id)) end);
end $$;
revoke all on function public.verb_raspunde(uuid, integer, integer) from public, anon;
grant execute on function public.verb_raspunde(uuid, integer, integer) to authenticated;

-- ---------------------------------------------------------
-- O RUNDĂ TERMINATĂ, recitită: verbele la care a răspuns, ce a ales și ce era bun. O poate
-- citi numai cel care a jucat-o și profesorul.
-- ---------------------------------------------------------
create or replace function public.verb_revede(p_runda uuid)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_agg((public._verb_verdict((e.q ->> 'f')::int, e.q ? 'a', (d.d ->> 'c')::int) - 'rand')
           || jsonb_build_object('id', (e.q ->> 'f')::int, 'aur', e.q ? 'a', 'bun', d.d -> 'bun', 'p', d.d -> 'p')
           order by e.loc)
    from public.jocuri_runde r
   cross join lateral jsonb_array_elements(r.verbe) with ordinality as e(q, loc)
   cross join lateral (select r.raspunsuri -> e.loc::text as d) d
   where r.id = p_runda and r.joc = 'verbgame' and r.terminata is not null and d.d is not null
     and (r.user_id = auth.uid() or public.is_admin_user());
$$;
revoke all on function public.verb_revede(uuid) from public, anon;
grant execute on function public.verb_revede(uuid) to authenticated;

-- ---------------------------------------------------------
-- „SEMNALEAZĂ O GREȘEALĂ”: ajunge la Moderare, lângă cele de la FlashGame. Merge și fără cont.
-- ---------------------------------------------------------
create or replace function public.verb_semnaleaza(p_id integer, p_motiv text, p_raspuns text default null)
returns void
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_txt   text := nullif(btrim(coalesce(p_motiv, '')), '');
  v_forma text;
begin
  if v_txt is null then
    raise exception 'explicatia e obligatorie';
  end if;
  select public._verb_text(v.forme, f.cod, public._verb_fem(f.id, f.cod, false)) into v_forma
    from public.verb_forme f join public.verb_verbe v on v.id = f.verb where f.id = p_id;
  if v_forma is null then
    raise exception 'forma inexistenta';
  end if;
  insert into public.forum_reports (reporter_id, target_type, target_id, reason, meta)
  values (auth.uid(), 'exercise', md5('verb:' || p_id)::uuid,
          left('VerbGame, „' || v_forma || '”: ' || v_txt, 500),
          jsonb_build_object('verb', p_id, 'raspuns', nullif(left(btrim(coalesce(p_raspuns, '')), 120), '')));
end $$;
revoke all on function public.verb_semnaleaza(integer, text, text) from public;
grant execute on function public.verb_semnaleaza(integer, text, text) to anon, authenticated;

-- ---------------------------------------------------------
-- PENTRU PROFESOR: verbele, cu toată conjugarea și cu formele din joc (numărul, căsuța, dacă
-- se joacă, de câte ori s-a răspuns, de câte ori bine). Politica din 0144 nu lasă pe altcineva.
-- ---------------------------------------------------------
create or replace function public.verb_tabel()
returns jsonb
language sql stable security invoker
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', v.id, 'infinitiv', v.infinitiv, 'conjugare', v.conjugare, 'activ', v.activ, 'forme', v.forme,
           'joc', j.joc) order by v.id), '[]'::jsonb)
    from public.verb_verbe v
    join (select f.verb, jsonb_agg(jsonb_build_array(f.id, f.cod, f.activ::int, f.jucate, f.corecte) order by f.cod) as joc
            from public.verb_forme f group by f.verb) j on j.verb = v.id;
$$;
revoke all on function public.verb_tabel() from public, anon;
grant execute on function public.verb_tabel() to authenticated;

-- ---------------------------------------------------------
-- CE ARE ELEVUL LA FIECARE JOC, pe scurt (0143), acum și cu cele mai multe puncte pe nivel:
--   { "flashgame": { runde, medie, record, recorduri: { toate: 90, … } },
--     "verbgame":  { runde, medie, record, recorduri, puncte: { "1": 420, "3": 1310 } } }
-- ---------------------------------------------------------
create or replace function public.jocurile_mele()
returns jsonb
language sql stable security invoker
set search_path = public
as $$
  with r as (
    select joc, coalesce(tema, 'toate') as tema, nivel, punctaj, puncte
      from public.jocuri_runde
     where user_id = (select auth.uid()) and terminata is not null
  )
  select coalesce(jsonb_object_agg(j.joc, jsonb_strip_nulls(jsonb_build_object(
           'runde', j.runde, 'medie', j.medie, 'record', j.record,
           'recorduri', (select jsonb_object_agg(t.tema, t.m)
                           from (select r.tema, max(r.punctaj) as m from r where r.joc = j.joc group by r.tema) t),
           'puncte', (select jsonb_object_agg(n.nivel, n.m)
                        from (select r.nivel, max(r.puncte) as m from r
                               where r.joc = j.joc and r.nivel is not null group by r.nivel) n)))), '{}'::jsonb)
    from (select joc, count(*) as runde, round(avg(punctaj)) as medie, max(punctaj) as record from r group by joc) j;
$$;
revoke all on function public.jocurile_mele() from public, anon;
grant execute on function public.jocurile_mele() to authenticated;
