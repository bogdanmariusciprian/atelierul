-- =========================================================
-- Migrarea 0147: VERBGAME, două schimbări cerute de profesor.
--
-- 1. NUMAI MODUL ȘI TIMPUL. La Ușor, Mediu și Greu, variantele nu mai întreabă și de persoană
-- și număr. Cine le vrea bifează la Greu „Și persoana, și numărul”: e nivelul 4, tot cu două
-- variante, dar greșeala poate fi și la persoană; aduce 40 de puncte, iar recordul lui e
-- separat. (_verb_variante, verb_runda, verb_incepe)
--
-- 2. FORMELE LĂSATE AFARĂ LA 0144, puse în joc, după DOOM 3 (2021):
--   „a fi”: fui, fuși, fu, furăm, furăți, fură. „A avea”: avui…, avusesem…. „A vrea”: vream
--     (rar), vrui…, vrusesem…. Din 2021 norma păstrează o singură formă la perfectul simplu:
--     „fusei” și „avusei”, primite până atunci, nu mai sunt; jocul o spune într-o notă.
--   Imperativul „minte!”, „simte!”: tot o singură formă.
--   CU DOUĂ FORME, bune amândouă: „el așază / așează” (verb nou aici, „a așeza”), „tu ajungi! /
--     ajunge!”, „arzi! / arde!”, „crești! / crește!”, „atinge! / atingi!”, „naște! / naști!”,
--     „petrece! / petreci!”, „plângi! / plânge!”.
--   Nu intră „el vrea” și „ei vreau” la imperfect: se citesc și ca prezent.
--
-- CUM SE ȚIN DOUĂ FORME. O căsuță cu două forme le are pe amândouă, despărțite de „|”
-- („așază|așează”). În joc apare când una, când alta; numărul formei arătate e cel din
-- verb_forme, iar la a doua, același + 100000. Așa un răspuns, o semnalare ori o rundă din
-- cont știu ce s-a văzut, iar socoteala (jucate, corecte, în joc ori nu) rămâne a căsuței.
-- O variantă greșită nu poate fi niciodată o căsuță care primește forma arătată, fie ea și
-- a doua: regula e tot în _verb_gresite.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

-- ---------------------------------------------------------
-- Formele.
-- ---------------------------------------------------------
do $$
declare
  r record;
  f text[];
begin
  for r in
    select * from (values
      ('fi',      19, '{fui,fuși,fu,furăm,furăți,fură}'::text[]),
      ('avea',    19, '{avui,avuși,avu,avurăm,avurăți,avură}'),
      ('avea',    25, '{avusesem,avuseseși,avusese,avuseserăm,avuseserăți,avuseseră}'),
      ('vrea',     7, '{vream,vreai,vrea,vream,vreați,vreau}'),
      ('vrea',    19, '{vrui,vruși,vru,vrurăm,vrurăți,vrură}'),
      ('vrea',    25, '{vrusesem,vruseseși,vrusese,vruseserăm,vruseserăți,vruseseră}'),
      ('minți',   67, '{minte!}'),
      ('simți',   67, '{simte!}'),
      ('ajunge',  67, '{ajungi!|ajunge!}'),
      ('arde',    67, '{arzi!|arde!}'),
      ('crește',  67, '{crești!|crește!}'),
      ('atinge',  67, '{atinge!|atingi!}'),
      ('naște',   67, '{naște!|naști!}'),
      ('petrece', 67, '{petrece!|petreci!}'),
      ('plânge',  67, '{plângi!|plânge!}')) as x(infinitiv, dela, forme)
  loop
    select v.forme into f from public.verb_verbe v where v.infinitiv = r.infinitiv;
    f[r.dela : r.dela + cardinality(r.forme) - 1] := r.forme;
    update public.verb_verbe v set forme = f where v.infinitiv = r.infinitiv and v.forme is distinct from f;
  end loop;
end $$;

insert into public.verb_verbe (id, infinitiv, conjugare, forme)
values (251, 'așeza', 'I', public._verb_conjuga(
  'așeza I așez așezi așază|așează așezăm așezați așază|așează așeze așeza așeza așeză așeza așezat așezând așază!|așează'))
on conflict do nothing;

-- Ce nu se dă drept greșeală (perechile de la 0144): „ei vreau”, la imperfect, se aude și în loc
-- de „ei vor”; „tu minți”, „tu simți” se aud și ca imperative, deși norma cere „minte!”, „simte!”.
update public.verb_verbe v
   set exceptii = e.perechi
  from (values ('vrea', '{1206}'::int[]), ('minți', '{267}'), ('simți', '{267}')) as e(infinitiv, perechi)
 where v.infinitiv = e.infinitiv and v.exceptii is distinct from e.perechi;

-- În joc: toate cele noi, iar de la „a așeza” câte 40, alese ca la celelalte (0144), plus
-- căsuțele lui cu două forme.
with f as (
  select v.id as verb, v.infinitiv, c as cod, v.forme, (c - 1) % 6 + 1 as p, public._verb_grup(c) as grup,
         md5(v.infinitiv || '/' || c) collate "C" as m
    from public.verb_verbe v cross join generate_series(1, 75) c
   where v.infinitiv = 'așeza' and v.forme[c] is not null
), l as (
  select f.*, row_number() over (partition by grup order by m) as loc,
         ('{3,3,2,3,3,2,3,3,3,3,3,4,1,1,1,1,1}'::int[])[grup] as cate
    from f
   where not (grup = 4 and (forme[cod] = forme[p] or forme[cod] = forme[6 + p])) and not (grup = 2 and forme[cod] = forme[p])
), asaza as (
  select verb, infinitiv, cod, row_number() over (order by (loc > cate), case when loc > cate then loc else 0 end, m) as rang from l
), noi as (
  select verb, infinitiv, cod from asaza where rang <= 40 or cod in (3, 6, 67)
  union all
  select v.id, v.infinitiv, c
    from public.verb_verbe v
    join (values ('fi', '{19,20,21,22,23,24}'::int[]),
                 ('avea', '{19,20,21,22,23,24,25,26,27,28,29,30}'),
                 ('vrea', '{7,8,10,11,19,20,21,22,23,24,25,26,27,28,29,30}'),
                 ('minți', '{67}'), ('simți', '{67}'), ('ajunge', '{67}'), ('arde', '{67}'), ('crește', '{67}'),
                 ('atinge', '{67}'), ('naște', '{67}'), ('petrece', '{67}'), ('plânge', '{67}')) as x(infinitiv, coduri)
      on x.infinitiv = v.infinitiv
   cross join unnest(x.coduri) c
)
insert into public.verb_forme (id, verb, cod)
select 10000 + row_number() over (order by md5(infinitiv || ':' || cod) collate "C"), verb, cod from noi
on conflict do nothing;

-- ---------------------------------------------------------
-- Funcțiile. Cele din 0145 și 0146, cu a doua formă a unei căsuțe.
-- ---------------------------------------------------------

-- Cuprinsul verbului, cu forma care se arată pusă prima în căsuța ei (p_id ≥ 100000 = a doua).
create or replace function public._verb_aratat(p_forme text[], p_cod integer, p_id integer)
returns text[] language sql immutable set search_path = public as $$
  select case when p_id < 100000 or position('|' in p_forme[p_cod]) = 0 then p_forme
              else p_forme[1 : p_cod - 1] || (split_part(p_forme[p_cod], '|', 2) || '|' || split_part(p_forme[p_cod], '|', 1))
                   || p_forme[p_cod + 1 : 75] end;
$$;
revoke all on function public._verb_aratat(text[], integer, integer) from public, anon, authenticated;

-- Se arată prima formă a căsuței.
create or replace function public._verb_text(p_forme text[], p_cod integer, p_fem boolean)
returns text language sql immutable set search_path = public as $$
  select case case when p_cod <= 66 then (p_cod - 1) % 6 + 1 when p_cod in (67, 69) then 2 when p_cod in (68, 70) then 5 end
              when 1 then 'eu ' when 2 then 'tu ' when 4 then 'noi ' when 5 then 'voi '
              when 3 then case when p_fem then 'ea ' else 'el ' end
              when 6 then case when p_fem then 'ele ' else 'ei ' end
              else '' end || split_part(p_forme[p_cod], '|', 1);
$$;

create or replace function public._verb_gresite(p_forme text[], p_exceptii integer[], p_cod integer, p_invers boolean)
returns table (cod integer, grup integer, pers integer)
language sql immutable
set search_path = public
as $$
  with c as materialized (
    select i::int as cod,
           (case when i <= 66 then (i + 5) / 6 when i <= 70 then 12 else i - 58 end)::int as grup,
           (case when i <= 66 then (i - 1) % 6 + 1 when i in (67, 69) then 2 when i in (68, 70) then 5 else 0 end)::int as pers,
           -- fără „nu” și fără „!”: „cântați!” și „cântați” sunt același cuvânt; prima e cea arătată
           string_to_array(replace(regexp_replace(f, '^nu ', ''), '!', ''), '|') as goale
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
     and not (x.pers = q.pers and case when p_invers then x.goale[1] = any (q.goale) else q.goale[1] = any (x.goale) end)
     -- „tu ai fi plecat”, „tu vei fi plecat”, „a fi plecat” se pot citi și ca „a fi”, la
     -- prezent ori la viitor, urmat de „plecat”. La plural nu: ar fi „plecați”.
     and not (x.pers = q.pers and q.pers <= 2 and (z.ga, z.gn) in ((7, 6), (11, 10), (14, 13)))
     -- „plecat”, singur, poate fi și supin fără prepoziție
     and not (z.a = 74 and z.n = 75)
     -- ce ține de un singur verb (0144)
     and z.a * 100 + z.n <> all (p_exceptii);
$$;

-- VARIANTELE GREȘITE (0146). p_cate: 3 la Ușor, 2 la Mediu, 1 la Greu, 0 la Greu cu persoana și
-- numărul: tot una, dar uneori e același timp la altă persoană. La celelalte niveluri pe butoane
-- scrie numai modul și timpul, deci același timp nu se dă niciodată.
create or replace function public._verb_variante(p_forme text[], p_exceptii integer[], p_cod integer, p_cate integer, p_invers boolean)
returns integer[]
language plpgsql volatile
set search_path = public
as $$
declare
  g1         integer := public._verb_grup(p_cod);
  p1         integer := public._verb_pers(p_cod);
  vecini     integer[] := public._verb_vecini(g1);
  v_cate     integer := greatest(p_cate, 1);
  v_persoana boolean := p_cate = 0 and random() < 0.4;
  v_fel      boolean := random() < 0.4;
  v          integer[] := '{}';
  texte      text[] := array[public._verb_text(p_forme, p_cod, true)];
  t          text;
  r          record;
begin
  for r in
    with c as (
      select distinct on (x.grup) x.cod, coalesce(array_position(vecini, x.grup), 8) as loc,
             case when x.grup = g1 then 'persoana' when (x.pers = 0) <> (p1 = 0) then 'fel' else 'timp' end as fel
        from public._verb_gresite(p_forme, p_exceptii, p_cod, p_invers) x
       where case when x.grup = g1 then v_persoana else x.pers = p1 or p1 = 0 or (x.pers = 0 and not p_invers) end
       order by x.grup, random()
    ), a as (
      -- cel mai apropiat iese primul; de cele mai multe ori vecinul dintâi, uneori al doilea ori al treilea
      select c.*, case when c.loc = 8 then 50 else c.loc end + random() * 3.5 as langa
        from c
    ), o as (
      select a.*, row_number() over (order by a.langa) as al, row_number() over (partition by a.fel order by random()) as al_fel from a
    )
    select o.cod
      from o
     order by case
       when o.fel = 'persoana' then 0
       when v_cate = 1 then o.langa
       when v_cate = 2 then case when o.al = 1 then -1 else o.loc + random() * 6 end
       when o.fel = 'fel' then case when v_fel and o.al_fel = 1 then 1 else 60 + random() end
       else 20 - o.loc + random() * 3.5 end
  loop
    exit when cardinality(v) >= v_cate;
    if p_invers then
      t := public._verb_text(p_forme, r.cod, true);
      continue when t = any (texte);
      texte := texte || t;
    end if;
    v := v || r.cod;
  end loop;
  return v;
end $$;

-- Runda: la o căsuță cu două forme alege una.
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
  v_arat   integer;
  e_aur    boolean;
  i_aur    integer := 0;
  i_rest   integer := 0;
  r        record;
begin
  for r in
    select x.* from (
      select distinct on (f.verb) f.id, f.verb, f.grup
        from public.verb_forme f join public.verb_verbe v on v.id = f.verb
       where f.id in (select g % 100000 from unnest(p_gresite) g) and f.activ and v.activ and f.grup = any (v_grupe)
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
      with z as (select distinct x % 100000 as id from unnest(p_vazute) x),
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
    -- căsuța are două forme: se arată când una, când alta
    v_arat := v_id + case when position('|' in r.forme[r.cod]) > 0 and random() < 0.5 then 100000 else 0 end;
    v_iese := v_iese || jsonb_build_array(
      jsonb_build_object('f', v_arat, 'v', (
        select jsonb_agg(w order by random())
          from unnest(public._verb_variante(public._verb_aratat(r.forme, r.cod, v_arat), r.exceptii, r.cod, 4 - p_nivel, e_aur) || r.cod::int) w))
      || case when e_aur then '{"a": true}'::jsonb else '{}'::jsonb end
      || case when v_id = any (v_vechi) then '{"x": true}'::jsonb else '{}'::jsonb end);
  end loop;
  return v_iese;
end $$;

create or replace function public._verb_de_aratat(p_runda jsonb)
returns jsonb
language sql stable
set search_path = public
as $$
  select coalesce(jsonb_agg(
           jsonb_build_object('id', e.id, 'aur', e.q ? 'a', 'revenit', e.q ? 'x')
           || case when e.q ? 'a' then jsonb_build_object('cod', f.cod, 'variante',
                     (select jsonb_agg(public._verb_text(public._verb_aratat(v.forme, f.cod, e.id), x.w::int, true) order by x.loc)
                        from jsonb_array_elements_text(e.q -> 'v') with ordinality as x(w, loc)))
                   else jsonb_build_object('forma', public._verb_text(public._verb_aratat(v.forme, f.cod, e.id), f.cod, public._verb_fem(f.id, f.cod, false)),
                     'variante', e.q -> 'v') end
           order by e.loc), '[]'::jsonb)
    from (select x.q, x.loc, (x.q ->> 'f')::int as id from jsonb_array_elements(p_runda) with ordinality as x(q, loc)) e
    join public.verb_forme f on f.id = e.id % 100000
    join public.verb_verbe v on v.id = f.verb;
$$;

-- „rand” duce amândouă formele, gata de scris: „așază / așează”.
create or replace function public._verb_verdict(p_id integer, p_aur boolean, p_ales integer)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
           'bun', f.cod is not distinct from p_ales::smallint,
           'cod', f.cod,
           'forma', public._verb_text(a.forme, f.cod, public._verb_fem(f.id, f.cod, p_aur)),
           'infinitiv', v.infinitiv, 'conjugare', v.conjugare,
           'rand', (select jsonb_agg(replace(x, '|', ' / ') order by i)
                      from unnest(case when f.grup <= 11 then v.forme[(f.grup - 1) * 6 + 1 : f.grup * 6]
                                 when f.grup = 12 then v.forme[67:70] else v.forme[71:75] end) with ordinality as u(x, i)),
           'ales', case when v.forme[p_ales] is not null then jsonb_build_object(
                     'cod', p_ales, 'forma', public._verb_text(a.forme, p_ales, public._verb_fem(f.id, p_ales, p_aur))) end)
    from public.verb_forme f join public.verb_verbe v on v.id = f.verb
   cross join lateral (select public._verb_aratat(v.forme, f.cod, p_id) as forme) a
   where f.id = p_id % 100000;
$$;

create or replace function public._verb_numara(p_id integer, p_bun boolean)
returns void
language sql volatile
set search_path = public
as $$
  update public.verb_forme set jucate = jucate + 1, corecte = corecte + p_bun::int
   where id = p_id % 100000 and not public.is_admin_user();
$$;

create or replace function public.verb_runda(p_tema text default null, p_nivel integer default 2,
                                             p_vazute integer[] default '{}', p_gresite integer[] default '{}')
returns jsonb
language sql volatile security definer
set search_path = public
as $$
  select public._verb_de_aratat(public._verb_runda(p_tema, least(greatest(coalesce(p_nivel, 2), 1), 4),
           (coalesce(p_vazute, '{}'))[1:2000], (coalesce(p_gresite, '{}'))[1:200]));
$$;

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
     where f.id = p_id % 100000 and public._verb_text(public._verb_aratat(x.forme, f.cod, p_id), w, true) = p_ales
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

create or replace function public.verb_incepe(p_tema text default null, p_nivel integer default 2, p_ceas integer default 0,
                                              p_vazute integer[] default '{}', p_gresite integer[] default '{}')
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu      uuid := auth.uid();
  v_nivel   smallint := least(greatest(coalesce(p_nivel, 2), 1), 4);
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
    from (select distinct on (f) (e.q ->> 'f')::int % 100000 as f, (r.raspunsuri -> e.loc::text ->> 'bun')::boolean as bun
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
  select public._verb_text(public._verb_aratat(v.forme, f.cod, p_id), f.cod, public._verb_fem(f.id, f.cod, false)) into v_forma
    from public.verb_forme f join public.verb_verbe v on v.id = f.verb where f.id = p_id % 100000;
  if v_forma is null then
    raise exception 'forma inexistenta';
  end if;
  insert into public.forum_reports (reporter_id, target_type, target_id, reason, meta)
  values (auth.uid(), 'exercise', md5('verb:' || p_id)::uuid,
          left('VerbGame, „' || v_forma || '”: ' || v_txt, 500),
          jsonb_build_object('verb', p_id, 'raspuns', nullif(left(btrim(coalesce(p_raspuns, '')), 120), '')));
end $$;
