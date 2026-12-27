-- 0180: „Adevărat sau fals” la VerbGame. Aplicată pe 27 dec. 2026.
-- Afirmațiile stau în verb_afirmatii, fiecare legată de o formă a unui verb. În rundă, o afirmație e {"f": 50000 + id, "v": [1, 0]}:
-- numărul peste 50000 o deosebește de forme (sub 20000), deci tot ce lucrează cu `f` (istoric, cifrare, semnalări) merge mai departe.
-- Într-o rundă de 20 intră cel mult 4: câte una la fiecare cinci locuri, niciodată la primele două, la verbul de aur ori la
-- cele care se întorc. „Cu colegii” nu le are (camerele cheamă _verb_runda direct).
create table if not exists public.verb_afirmatii (
  id         integer primary key check (id between 1 and 49999),
  forma      integer not null references public.verb_forme (id),
  fel        text    not null,
  enunt      text    not null unique check (length(enunt) between 5 and 300),
  adevarat   boolean not null,
  explicatie text    not null check (length(explicatie) between 10 and 400),
  activ      boolean not null default true,
  jucate     integer not null default 0,
  corecte    integer not null default 0
);
create index if not exists verb_afirmatii_forma on public.verb_afirmatii (forma);
alter table public.verb_afirmatii enable row level security;
create policy verb_afirmatii_profesor on public.verb_afirmatii for all to authenticated
  using ((select public.is_admin_user())) with check ((select public.is_admin_user()));
revoke all on public.verb_afirmatii from anon, authenticated;
grant select, update (enunt, adevarat, explicatie, activ) on public.verb_afirmatii to authenticated;

create or replace function public._verb_cu_afirmatii(p_runda jsonb, p_tema text, p_vazute integer[])
 returns jsonb language plpgsql set search_path to 'public'
as $function$
declare
  v_iese jsonb;
begin
  with r as (
    select x.q, x.loc::int as loc, f.verb
      from jsonb_array_elements(p_runda) with ordinality as x(q, loc)
      left join public.verb_forme f on f.id = (x.q ->> 'f')::int % 100000
  ), locuri as (   -- câte unul din fiecare cinci
    select l.loc, row_number() over (order by l.loc) as k from (
      select distinct on ((r.loc - 1) / 5) r.loc from r
       where r.loc > 2 and not (r.q ? 'a') and not (r.q ? 'x')
       order by (r.loc - 1) / 5, random()) l
  ), a as (        -- despre verbe care nu mai sunt în rundă, din timpurile alese; cele nevăzute, întâi
    select z.id, row_number() over (order by z.vazuta, random()) as k from (
      select distinct on (f.verb) x.id, (50000 + x.id) = any (coalesce(p_vazute, '{}')) as vazuta
        from public.verb_afirmatii x
        join public.verb_forme f on f.id = x.forma
        join public.verb_verbe v on v.id = f.verb
       where x.activ and f.activ and v.activ and f.grup = any (public._verb_tema(p_tema))
         and not exists (select 1 from r where r.verb = f.verb)
       order by f.verb, (50000 + x.id) = any (coalesce(p_vazute, '{}')), random()) z
  )
  select coalesce(jsonb_agg(case when a.id is null then r.q else jsonb_build_object('f', 50000 + a.id, 'v', '[1, 0]'::jsonb) end order by r.loc), '[]'::jsonb)
    into v_iese
    from r left join locuri l on l.loc = r.loc left join a on a.k = l.k;
  return v_iese;
end $function$;
revoke all on function public._verb_cu_afirmatii(jsonb, text, integer[]) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public._verb_verdict(p_id integer, p_aur boolean, p_ales integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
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
         || jsonb_strip_nulls(jsonb_build_object('cerinta', f.cerinta, 'explicatie', f.explicatie))
    from public.verb_forme f join public.verb_verbe v on v.id = f.verb
   cross join lateral (select public._verb_aratat(v.forme, f.cod, p_id) as forme) a
   where f.id = p_id % 100000 and p_id % 100000 <= 50000
  union all
  -- „Adevărat sau fals” (0180): p_ales = 1 (adevărat) ori 0 (fals); restul, ca la verbul despre care vorbește afirmația
  select jsonb_build_object(
           'bun', x.adevarat::int is not distinct from p_ales,
           'cod', f.cod, 'forma', public._verb_text(v.forme, f.cod, public._verb_fem(f.id, f.cod, false)),
           'infinitiv', v.infinitiv, 'conjugare', v.conjugare, 'rand', '[]'::jsonb,
           'ales', case when p_ales in (0, 1) then jsonb_build_object('cod', p_ales, 'forma', case p_ales when 1 then 'Adevărat' else 'Fals' end) end,
           'af', jsonb_build_object('enunt', x.enunt, 'adevarat', x.adevarat, 'deCe', x.explicatie))
    from public.verb_afirmatii x join public.verb_forme f on f.id = x.forma join public.verb_verbe v on v.id = f.verb
   where p_id % 100000 > 50000 and x.id = p_id % 100000 - 50000;
$function$;

CREATE OR REPLACE FUNCTION public._verb_de_aratat(p_runda jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(
           jsonb_build_object('id', e.id, 'aur', e.q ? 'a', 'revenit', e.q ? 'x')
           || case when x.id is not null then jsonb_build_object('afirmatie', x.enunt, 'variante', e.q -> 'v')
                   when e.q ? 'a' then jsonb_build_object('cod', f.cod, 'variante',
                     (select jsonb_agg(public._verb_text(public._verb_aratat(v.forme, f.cod, e.id), y.w::int, true) order by y.loc)
                        from jsonb_array_elements_text(e.q -> 'v') with ordinality as y(w, loc)))
                   else jsonb_build_object('forma', public._verb_text(public._verb_aratat(v.forme, f.cod, e.id), f.cod, public._verb_fem(f.id, f.cod, false)),
                     'variante', e.q -> 'v')
                     || case when f.cerinta is not null then jsonb_build_object('cerinta', f.cerinta) else '{}'::jsonb end end
           order by e.loc), '[]'::jsonb)
    from (select x.q, x.loc, (x.q ->> 'f')::int as id from jsonb_array_elements(p_runda) with ordinality as x(q, loc)) e
    left join public.verb_afirmatii x on e.id % 100000 > 50000 and x.id = e.id % 100000 - 50000   -- „Adevărat sau fals” (0180)
    join public.verb_forme f on f.id = coalesce(x.forma, e.id % 100000)
    join public.verb_verbe v on v.id = f.verb;
$function$;

CREATE OR REPLACE FUNCTION public._verb_numara(p_id integer, p_bun boolean)
 RETURNS void
 LANGUAGE sql
 SET search_path TO 'public'
AS $function$
  update public.verb_forme set jucate = jucate + 1, corecte = corecte + p_bun::int
   where id = p_id % 100000 and not public.is_admin_user();
  update public.verb_afirmatii set jucate = jucate + 1, corecte = corecte + p_bun::int
   where p_id % 100000 > 50000 and id = p_id % 100000 - 50000 and not public.is_admin_user();
$function$;

CREATE OR REPLACE FUNCTION public.verb_incepe(p_tema text DEFAULT NULL::text, p_nivel integer DEFAULT 2, p_ceas integer DEFAULT 0, p_vazute integer[] DEFAULT '{}'::integer[], p_gresite integer[] DEFAULT '{}'::integer[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  -- ce a jucat contul, de pe orice dispozitiv, și ce revine: greșit, nenimerit încă de trei ori la rând și cu cel puțin o
  -- rundă între timp (aceeași regulă ca la FlashGame)
  select coalesce(array_agg(x.id::int), '{}'),
         coalesce(array_agg(x.id::int order by x.sir > 0 desc, x.ultima) filter (where x.gresit and x.sir < 3 and x.pauza >= 1), '{}')
    into v_vazute, v_gresite
    from public._joc_istoric(v_eu, 'verbgame') x;
  v_vazute := v_vazute || public._joc_nrs(coalesce(p_vazute, '{}'));

  v_verbe := public._verb_cu_afirmatii(public._verb_runda(p_tema, v_nivel, v_vazute, v_gresite), p_tema, v_vazute);
  if jsonb_array_length(v_verbe) = 0 then
    return jsonb_build_object('runda', null, 'verbe', v_verbe);
  end if;

  -- o rundă lăsată neterminată de peste o zi nu mai e de folos: i se ia locul
  update public.jocuri_runde
     set tema = p_tema, ceas = v_ceas, nivel = v_nivel, verbe = v_verbe, raspunsuri = '{}'::jsonb,
         total = jsonb_array_length(v_verbe), corecte = 0, puncte = 0, vieti = 3, inceputa = now(),
         viteza = 0, aratat = null, aratata = null, puteri = '{}'::jsonb, scutite = 0
   where id = (select r.id from public.jocuri_runde r
                where r.user_id = v_eu and r.joc = 'verbgame'
                  and r.terminata is null and r.inceputa < now() - interval '1 day' and r.raspunsuri = '{}'::jsonb  -- răspunsurile date se țin minte
                order by r.inceputa limit 1)
  returning id into v_runda;
  if v_runda is null then
    insert into public.jocuri_runde (user_id, joc, tema, ceas, intrebari, total, nivel, puncte, vieti, verbe)
    values (v_eu, 'verbgame', p_tema, v_ceas, '{}', jsonb_array_length(v_verbe), v_nivel, 0, 3, v_verbe)
    returning id into v_runda;
  end if;
  return jsonb_build_object('runda', v_runda, 'verbe', public._joc_lista(public._verb_de_aratat(v_verbe), 'c'));
end $function$;

CREATE OR REPLACE FUNCTION public.verb_runda(p_tema text DEFAULT NULL::text, p_nivel integer DEFAULT 2, p_vazute integer[] DEFAULT '{}'::integer[], p_gresite integer[] DEFAULT '{}'::integer[])
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public._joc_lista(public._verb_de_aratat(public._verb_cu_afirmatii(
           public._verb_runda(p_tema, least(greatest(coalesce(p_nivel, 2), 1), 4),
             public._joc_nrs(coalesce(p_vazute, '{}')), public._joc_nrs_o(coalesce(p_gresite, '{}'))),
           p_tema, public._joc_nrs(coalesce(p_vazute, '{}')))), 'o');
$function$;

CREATE OR REPLACE FUNCTION public.verb_semnaleaza(p_id integer, p_motiv text, p_raspuns text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_txt   text := nullif(btrim(coalesce(p_motiv, '')), '');
  v_forma text;
  v_id    integer := case when p_id between 1 and 199999 and exists (select 1 from public.verb_forme f where f.id = p_id % 100000) then p_id  -- din camere
                          else coalesce(public._joc_descopera_nr(p_id, public._joc_cheie('c')), public._joc_descopera_nr(p_id, public._joc_cheie('o'))) end;
begin
  if v_txt is null then
    raise exception 'explicatia e obligatorie';
  end if;
  select public._verb_text(public._verb_aratat(v.forme, f.cod, v_id), f.cod, public._verb_fem(f.id, f.cod, false)) into v_forma
    from public.verb_forme f join public.verb_verbe v on v.id = f.verb where f.id = v_id % 100000;
  if v_forma is null and v_id % 100000 > 50000 then   -- „Adevărat sau fals” (0180)
    select a.enunt into v_forma from public.verb_afirmatii a where a.id = v_id % 100000 - 50000;
  end if;
  if v_forma is null then
    raise exception 'forma inexistenta';
  end if;
  insert into public.forum_reports (reporter_id, target_type, target_id, reason, meta)
  values (auth.uid(), 'exercise', md5('verb:' || v_id)::uuid,
          left('VerbGame, „' || v_forma || '”: ' || v_txt, 500),
          jsonb_build_object('verb', v_id, 'raspuns', nullif(left(btrim(coalesce(p_raspuns, '')), 120), '')));
end $function$;
