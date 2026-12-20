-- =========================================================
-- Migrarea 0146: VERBGAME, nivelurile puse invers față de 0145 (cerut de profesor):
--   Ușor  = 4 variante, bine deosebite între ele: se pot elimina pe rând;
--   Mediu = 3 variante, dintre care una seamănă cu forma bună;
--   Greu  = 2 variante, tocmai cele care se confundă: nu mai e nimic de eliminat.
--
-- Cu două variante, la ghicit se nimerește jumătate din timp. De aceea nu se schimbă numai
-- numărul lor, ci și CARE sunt: la Greu, greșeala e timpul cel mai apropiat (_verb_vecini,
-- 0145), la aceeași persoană; la Ușor, timpurile cele mai depărtate. Iar cine ghicește la
-- Greu rămâne fără vieți, în medie, după vreo șase verbe.
--
-- Punctele rămân după nivel (10, 20, 30), deci _verb_puncte nu se schimbă. Ce se poate da
-- drept variantă greșită hotărăște tot _verb_gresite (0145).
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

-- ---------------------------------------------------------
-- VARIANTELE GREȘITE ale unei forme: p_cate căsuțe (3 la Ușor, 2 la Mediu, 1 la Greu).
--   Din fiecare timp se ia cel mult o căsuță, de trei feluri:
--     timp     – alt timp, la aceeași persoană (ori alt mod nepersonal);
--     persoana – același timp, la altă persoană, ca să se citească și rândul al doilea;
--     fel      – un mod nepersonal la o formă cu pronume, ori invers.
--   `loc`: cât de ușor se confundă cu forma arătată, 1 = cel mai ușor, 8 = deloc.
--   p_invers: verbul de aur. Acolo se aleg forme, deci trebuie să se și scrie diferit.
-- ---------------------------------------------------------
create or replace function public._verb_variante(p_forme text[], p_exceptii integer[], p_cod integer, p_cate integer, p_invers boolean)
returns integer[]
language plpgsql volatile
set search_path = public
as $$
declare
  g1         integer := public._verb_grup(p_cod);
  p1         integer := public._verb_pers(p_cod);
  vecini     integer[] := public._verb_vecini(g1);
  v_persoana boolean := not p_invers and random() < case p_cate when 3 then 0.4 when 2 then 0.35 else 0 end;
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
       where x.grup = g1 or x.pers = p1 or p1 = 0 or (x.pers = 0 and not p_invers)
       order by x.grup, random()
    ), a as (
      -- cel mai apropiat iese primul; de cele mai multe ori vecinul dintâi, uneori al doilea ori al treilea
      select c.*, case when c.fel = 'persoana' then 100 when c.loc = 8 then 50 else c.loc end + random() * 3.5 as langa
        from c
    ), o as (
      select a.*, row_number() over (order by a.langa) as al, row_number() over (partition by a.fel order by random()) as al_fel from a
    )
    select o.cod
      from o
     order by case
       when p_cate = 1 then o.langa
       when o.fel = 'persoana' then case when v_persoana then 0 else 100 end
       when p_cate = 2 then case when o.al = 1 then -1 else o.loc + random() * 6 end
       when o.fel = 'fel' then case when v_fel and o.al_fel = 1 then 1 else 60 + random() end
       else 20 - o.loc + random() * 3.5 end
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
revoke all on function public._verb_variante(text[], integer[], integer, integer, boolean) from public, anon, authenticated;

-- ---------------------------------------------------------
-- O RUNDĂ, întocmai ca în 0145; se schimbă numai câte variante greșite are fiecare verb:
-- 4 - nivelul (Ușor 3, Mediu 2, Greu 1). Serverul o ține minte așa:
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
          from unnest(public._verb_variante(r.forme, r.exceptii, r.cod, 4 - p_nivel, e_aur) || r.cod::int) w))
      || case when e_aur then '{"a": true}'::jsonb else '{}'::jsonb end
      || case when v_id = any (v_vechi) then '{"x": true}'::jsonb else '{}'::jsonb end);
  end loop;
  return v_iese;
end $$;
revoke all on function public._verb_runda(text, integer, integer[], integer[]) from public, anon, authenticated;
