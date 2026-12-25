-- =========================================================
-- 0170: JOCURILE, îndreptări la 0169, găsite la recitire.
-- 1. Greșelile care revin, trimise de cei fără cont, se descifrează numai cu cheia lor: altfel numărul unei întrebări dintr-o
--    rundă din cont se putea schimba pe unul la care flash_raspuns ori verb_raspuns răspund.
-- 2. Îngăduința la un net slab: 150 de secunde, cât pot dura retrimiterile și mesajul „Mai încearcă”. Punctele de viteză și
--    de cronometru rămân tăiate după ceasul serverului (_joc_masurat, _joc_ceas_bun), deci cine întârzie nu câștigă nimic.
-- 3. La „o literă greșită” se spune forma cu care s-a potrivit cuvântul scris, nu totdeauna răspunsul model.
-- 4. Runda reluată știe și ce puteri s-au folosit până atunci.
-- 5. Răspunsul la o semnalare: textul întrebării fără acolade; dacă era deja rezolvată, e bine și a doua oară.
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

-- Greșelile ținute de browser: numai numere cifrate cu cheia celor fără cont (la verbe, și cele de dinainte de 0169).
create or replace function public._joc_ids_o(p uuid[])
returns uuid[]
language sql stable
set search_path = public
as $$
  select coalesce(array_agg(y.id order by u.loc), '{}')
    from (select public._joc_cheie('o') as o) k cross join unnest(p[1:200]) with ordinality as u(id, loc)
   cross join lateral (select public._joc_descopera(u.id, k.o) as id) y
   where u.id is not null and exists (select 1 from public.flash_intrebari q where q.id = y.id);
$$;
revoke all on function public._joc_ids_o(uuid[]) from public, anon, authenticated;
create or replace function public._joc_nrs_o(p integer[])
returns integer[]
language sql stable
set search_path = public
as $$
  select coalesce(array_agg(y.id % 100000 order by u.loc), '{}')
    from (select public._joc_cheie('o') as o) k cross join unnest(p[1:200]) with ordinality as u(id, loc)
   cross join lateral (values (case when u.id between 1 and 199999 then u.id end), (public._joc_descopera_nr(u.id, k.o))) as y(id)
   where y.id % 100000 <> 0;
$$;
revoke all on function public._joc_nrs_o(integer[]) from public, anon, authenticated;

create or replace function public._flash_incepe(p_tema text, p_vazute uuid[], p_ceas integer, p_speciale integer, p_reiau uuid[])
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  v_eu       uuid := auth.uid();
  v_ceas     smallint := least(greatest(coalesce(p_ceas, 0), 0), 600);
  v_texte    boolean := coalesce(p_speciale, 0) > 0 and v_ceas = 0;
  v_cont     uuid[];
  v_reiau    uuid[];
  v_vazute   uuid[] := public._joc_ids(coalesce(p_vazute, '{}'));
  v_lista    jsonb;
  v_ids      uuid[];
  v_speciale uuid[];
  v_runda    uuid;
begin
  if v_eu is null or public.is_admin_user() then
    return jsonb_build_object('runda', null, 'intrebari',
      public._joc_lista(public._flash_alege(p_tema, v_vazute, p_speciale, v_texte, public._joc_ids_o(coalesce(p_reiau, '{}'))), 'o'));
  end if;

  -- ce a jucat contul, de la cea mai veche la cea mai nouă, și ce revine: greșit, nenimerit încă de trei ori la rând și cu
  -- cel puțin o rundă între timp. Întâi cele începute (nimerite o dată ori de două ori), apoi cele care așteaptă de mai mult.
  select coalesce(array_agg(x.id::uuid order by x.ultima), '{}'),
         coalesce(array_agg(x.id::uuid order by x.sir > 0 desc, x.ultima) filter (where x.gresit and x.sir < 3 and x.pauza >= 1), '{}')
    into v_cont, v_reiau
    from public._joc_istoric(v_eu, 'flashgame') x;

  v_lista := public._flash_alege(p_tema,
    array(select u.id from unnest(v_vazute) with ordinality as u(id, loc)
           where u.id not in (select y from unnest(v_cont) y) order by u.loc) || v_cont, p_speciale, v_texte, v_reiau);
  select array_agg((e.q ->> 'id')::uuid order by e.loc),
         coalesce(array_agg((e.q ->> 'id')::uuid order by e.loc) filter (where (e.q ->> 'special')::boolean), '{}')
    into v_ids, v_speciale
    from jsonb_array_elements(v_lista) with ordinality as e(q, loc);
  if v_ids is null or cardinality(v_ids) = cardinality(v_speciale) then
    return jsonb_build_object('runda', null, 'intrebari', public._joc_lista(v_lista, 'o'));
  end if;

  update public.jocuri_runde
     set tema = p_tema, ceas = v_ceas, intrebari = v_ids, speciale = v_speciale, raspunsuri = '{}'::jsonb,
         total = cardinality(v_ids) - cardinality(v_speciale), corecte = 0, bonus = 0, inceputa = now(),
         viteza = 0, aratat = null, aratata = null, puteri = '{}'::jsonb, scutite = 0
   where id = (select r.id from public.jocuri_runde r
                where r.user_id = v_eu and r.joc = 'flashgame'
                  and r.terminata is null and r.inceputa < now() - interval '1 day' and r.raspunsuri = '{}'::jsonb  -- răspunsurile date se țin minte
                order by r.inceputa limit 1)
  returning id into v_runda;
  if v_runda is null then
    insert into public.jocuri_runde (user_id, joc, tema, ceas, intrebari, speciale, total)
    values (v_eu, 'flashgame', p_tema, v_ceas, v_ids, v_speciale, cardinality(v_ids) - cardinality(v_speciale))
    returning id into v_runda;
  end if;
  return jsonb_build_object('runda', v_runda, 'intrebari', public._joc_lista(v_lista, 'c'));
end $$;
revoke all on function public._flash_incepe(text, uuid[], integer, integer, uuid[]) from public, anon, authenticated;

create or replace function public.verb_runda(p_tema text default null, p_nivel integer default 2,
                                             p_vazute integer[] default '{}', p_gresite integer[] default '{}')
returns jsonb
language sql volatile security definer
set search_path = public
as $$
  select public._joc_lista(public._verb_de_aratat(public._verb_runda(p_tema, least(greatest(coalesce(p_nivel, 2), 1), 4),
           public._joc_nrs(coalesce(p_vazute, '{}')), public._joc_nrs_o(coalesce(p_gresite, '{}')))), 'o');
$$;
revoke all on function public.verb_runda(text, integer, integer[], integer[]) from public;
grant execute on function public.verb_runda(text, integer, integer[], integer[]) to anon, authenticated;

-- Prea târziu? Fără anunțul că întrebarea s-a arătat (joc_arat pierdut), se socotește și cititul explicației dinainte.
create or replace function public._joc_tarziu(r public.jocuri_runde, p_loc integer, p_secunde integer)
returns boolean
language sql stable
set search_path = public
as $$ select r.ceas > 0 and public._joc_trecut(r, p_loc) > p_secunde * 1000 + case when r.aratat = p_loc then 150000 else 300000 end $$;
revoke all on function public._joc_tarziu(public.jocuri_runde, integer, integer) from public, anon, authenticated;

create or replace function public._flash_verdict(p_id uuid, p_raspuns text)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
           'bun', b.bun or b.aproape,
           'varianta', q.corect,
           'raspuns', case when q.tip = 'completare' then q.raspunsuri[1]
                           else q.variante ->> q.corect::int end,
           'explicatie', q.explicatie,
           'ales', case when q.tip = 'completare' then left(btrim(coalesce(p_raspuns, '')), 60)
                        when btrim(coalesce(p_raspuns, '')) ~ '^[0-3]$' then q.variante ->> btrim(p_raspuns)::int
                        else '' end)
         || case when b.aproape then jsonb_build_object('aproape', true, 'forma', (
              select x.t from unnest(q.raspunsuri) with ordinality as x(t, k)
               cross join lateral (select regexp_replace(public._flash_curat(x.t), '^(un|o) ', '') as c, regexp_replace(p.p, '^(un|o) ', '') as s) c
               where public._flash_o_litera(c.c, c.s) or public._flash_o_litera(public._flash_fara_articol(c.c), public._flash_fara_articol(c.s))
               order by public._flash_o_litera(c.c, c.s) desc, x.k limit 1)) else '{}'::jsonb end
    from public.flash_intrebari q
   cross join lateral (select public._flash_curat(p_raspuns) as p) p
   cross join lateral (
     select case when q.tip = 'completare'
              then p.p <> ''
                   and exists (select 1 from unnest(q.raspunsuri) x cross join lateral (select public._flash_curat(x) as c) c
                                where c.c = p.p
                                   or (q.domeniu not in ('gramatica', 'corectare')
                                       and public._flash_fara_articol(regexp_replace(c.c, '^(un|o) ', ''))
                                           = public._flash_fara_articol(regexp_replace(p.p, '^(un|o) ', ''))))
              else btrim(coalesce(p_raspuns, '')) = q.corect::text end as bun) a
   cross join lateral (
     select a.bun, case when a.bun or q.tip <> 'completare' or q.domeniu in ('gramatica', 'corectare', 'redactare') or length(p.p) < 6 then false
                        else public._flash_aproape(q.raspunsuri, p_raspuns) end as aproape) b
   where q.id = p_id;
$$;
revoke all on function public._flash_verdict(uuid, text) from public, anon, authenticated;

create or replace function public.joc_reia(p_runda uuid)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  r       public.jocuri_runde;
  v_loc   integer;
  v_lista jsonb;
  v_date  jsonb;
  v_acum  jsonb;
begin
  select * into r from public.jocuri_runde
   where id = p_runda and user_id = auth.uid() and terminata is null and inceputa > now() - interval '1 day' for update;
  if not found then
    return jsonb_build_object('error', 'runda');
  end if;
  if r.joc = 'verbgame' then
    select count(*) + 1 into v_loc from jsonb_object_keys(r.raspunsuri);
    v_lista := public._verb_de_aratat(r.verbe);
    select coalesce(jsonb_agg(public._verb_da(r.id, g, null, '{}'::jsonb)
                              || jsonb_build_object('loc', g, 'ms', r.raspunsuri -> g::text -> 'ms', 'pj', r.raspunsuri -> g::text -> 'pj', 'pt', r.raspunsuri -> g::text -> 'pt') order by g), '[]'::jsonb)
      into v_date from generate_series(1, v_loc - 1) as g;
  else
    select min(u.loc) into v_loc from unnest(r.intrebari) with ordinality as u(id, loc) where not (r.raspunsuri ? u.id::text);
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', q.id, 'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'text', q.text_id, 'special', q.id = any (r.speciale),
             'opera', public._flash_opera(q.id), 'enunt', q.enunt, 'variante', q.variante) order by u.loc), '[]'::jsonb)
      into v_lista from unnest(r.intrebari) with ordinality as u(id, loc) join public.flash_intrebari q on q.id = u.id;
    select coalesce(jsonb_agg(public._flash_da(r.id, u.id, '', '{}'::jsonb)
                              || jsonb_build_object('loc', u.loc, 'ms', r.raspunsuri -> u.id::text -> 'ms', 'pj', r.raspunsuri -> u.id::text -> 'pj', 'pt', r.raspunsuri -> u.id::text -> 'pt') order by u.loc), '[]'::jsonb)
      into v_date from unnest(r.intrebari) with ordinality as u(id, loc) where r.raspunsuri ? u.id::text;
  end if;
  if v_loc is null then return jsonb_build_object('error', 'runda'); end if;
  v_acum := case when (r.puteri -> 'acum' ->> 'loc')::int = v_loc then r.puteri -> 'acum' else '{}'::jsonb end;
  update public.jocuri_runde
     set aratat = v_loc, aratata = now(), puteri = puteri || jsonb_build_object('reluat', v_loc)
   where id = r.id;
  return jsonb_build_object(
    'runda', r.id, 'joc', r.joc, 'tema', r.tema, 'nivel', r.nivel, 'ceas', r.ceas, 'loc', v_loc,
    'intrebari', public._joc_lista(v_lista, 'c'), 'raspunsuri', v_date, 'puteri', public._joc_puteri(r.puteri),
    'sir', case when r.joc = 'verbgame' then coalesce((r.raspunsuri -> (v_loc - 1)::text ->> 's')::int, 0) else coalesce((r.puteri ->> 'sir')::int, 0) end,
    'ascunse', coalesce(v_acum -> 'j', '[]'::jsonb), 'incercat', v_acum ->> 'r1', 'pauza', r.puteri ? 'pauza',
    'corecte', r.corecte, 'bonus', r.bonus, 'viteza', r.viteza, 'puncte', r.puncte, 'vieti', r.vieti, 'scutite', r.scutite);
end $$;
revoke all on function public.joc_reia(uuid) from public, anon, authenticated;
grant execute on function public.joc_reia(uuid) to authenticated;

create or replace function public.joc_raspunde_semnalarea(p_report uuid, p_founded boolean, p_note text default null)
returns boolean
language plpgsql volatile security definer
set search_path = public
as $$
declare
  s      public.forum_reports%rowtype;
  v_text text;
begin
  if not public.is_admin_user() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into s from public.forum_reports
   where id = p_report and status = 'open' and (meta ? 'flash' or meta ? 'verb') for update;
  if not found then   -- închisă deja, poate chiar de aceeași apăsare, retrimisă pe un net slab: a doua oară nu mai pleacă nimic
    return exists (select 1 from public.forum_reports where id = p_report and status = 'resolved' and (meta ? 'flash' or meta ? 'verb'));
  end if;
  update public.forum_reports set status = 'resolved' where id = s.id;
  if s.reporter_id is null or s.reporter_id = auth.uid() then return true; end if;   -- un vizitator n-are unde primi răspuns
  if s.meta ? 'flash' then
    select left(regexp_replace(q.enunt, '\[\[|\]\]|[{}]', '', 'g'), 160) into v_text from public.flash_intrebari q where q.nr = (s.meta ->> 'flash')::int;
  else
    v_text := substring(s.reason from '„([^”]+)”');
  end if;
  insert into public.social_notifications (user_id, type, payload)
  values (s.reporter_id, 'joc_semnalare', jsonb_strip_nulls(jsonb_build_object(
            'founded', coalesce(p_founded, false), 'note', nullif(left(btrim(coalesce(p_note, '')), 500), ''),
            'joc', case when s.meta ? 'flash' then 'flashgame' else 'verbgame' end,
            'clasa', coalesce((s.meta ->> 'clasa')::int, 8), 'text', v_text)));
  return true;
end $$;
revoke all on function public.joc_raspunde_semnalarea(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.joc_raspunde_semnalarea(uuid, boolean, text) to authenticated;

-- PAZA
do $$
declare
  v_q uuid;
  v_f integer;
  v   jsonb;
begin
  select q.id into v_q from public.flash_intrebari q where q.activ and q.clasa = 12 and q.domeniu = 'teorie' and not q.special and q.tip = 'grila' order by q.nr limit 1;
  select f.id into v_f from public.verb_forme f order by f.id limit 1;
  -- numărul dintr-o rundă din cont nu se mai recunoaște pe drumul celor fără cont; al lor, da
  if public._joc_ids_o(array[public._joc_ascunde(v_q, public._joc_cheie('c')), v_q]) <> '{}'
     or public._joc_ids_o(array[public._joc_ascunde(v_q, public._joc_cheie('o'))]) <> array[v_q]
     or v_f = any (public._joc_nrs_o(array[public._joc_ascunde_nr(v_f, public._joc_cheie('c'))]))
     or public._joc_nrs_o(array[public._joc_ascunde_nr(v_f, public._joc_cheie('o'))]) <> array[v_f] then raise exception 'PAZA 0170: numerele'; end if;
  -- „povestitro” la o întrebare cu [narator, …, povestitor, …]: se spune „povestitor”
  select public._flash_verdict(q.id, 'povestitro') into v from public.flash_intrebari q where q.nr = 539;
  if not (v ->> 'bun')::boolean or v ->> 'forma' is distinct from 'povestitor' then raise exception 'PAZA 0170: forma %', v; end if;
  if has_function_privilege('anon', 'public.joc_reia(uuid)', 'execute') or has_function_privilege('anon', 'public.joc_raspunde_semnalarea(uuid,boolean,text)', 'execute')
     or has_function_privilege('authenticated', 'public._joc_ids_o(uuid[])', 'execute') or has_function_privilege('authenticated', 'public._joc_nrs_o(integer[])', 'execute')
     or not has_function_privilege('anon', 'public.verb_runda(text,integer,integer[],integer[])', 'execute') then raise exception 'PAZA 0170: drepturile'; end if;
end $$;
