-- =========================================================
-- 0169: jocurile învață din greșeli, runda întreruptă se reia, răspunsul nu mai poate fi aflat dinainte.
--
-- 1. GREȘELILE REVIN (FlashGame și VerbGame): o întrebare greșită se întoarce până e nimerită de trei ori la rând, dar
--    niciodată în runda imediat următoare (cel mult o dată la două runde). Contează și ce s-a greșit „Cu colegii”.
-- 2. RĂSPUNSUL NU SE MAI POATE CERE ÎNAINTE. Paginile primesc numere cifrate în locul celor adevărate, altele pentru
--    rundele din cont decât pentru cei fără cont. Funcțiile deschise tuturor (flash_raspuns, verb_raspuns, 50:50, prima
--    încercare) le înțeleg numai pe ale celor fără cont; întrebările unei runde din cont își spun răspunsul numai runda aceea.
-- 3. CRONOMETRUL îl ține și serverul: un răspuns venit mult după timp nu se mai pune, iar unul întârziat rămâne fără bonus.
-- 4. O RUNDĂ ÎNTRERUPTĂ se poate relua o zi: joc_neterminata (este vreuna?) și joc_reia (toată, cu ce s-a răspuns).
-- 5. PAUZA: o dată pe rundă, cât pagina nu se vede, cronometrul stă (cel mult un minut).
-- 6. COMPLETĂRILE primesc și „un/o” în față, și o singură literă greșită la un cuvânt lung (nu la gramatică, corectare,
--    redactare, unde tocmai scrierea se întreabă). Atunci verdictul are `aproape`, ca pagina să arate cum se scrie.
-- 7. „CU COLEGII”: răspunsurile fiecăruia rămân după rundă (camere_raspunsuri) și se pot revedea: camera_revede.
-- 8. SEMNALĂRILE din jocuri primesc răspuns de la profesor, ca notificare. Fără puncte; rundele vechi rămân cum au fost.
--
-- Numai adaugă: un tabel cu cheia, unul cu răspunsurile din camere, funcții noi. Funcțiile vechi rămân, cu aceleași
-- nume și aceleași răspunsuri, deci paginile deschise dinainte merg mai departe. Nu șterge nimic. Se poate rula de două ori.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Numerele cifrate
-- ---------------------------------------------------------
create table if not exists public.jocuri_taina (
  id    smallint primary key default 1 check (id = 1),
  cheie bytea not null default extensions.gen_random_bytes(32)   -- nu iese niciodată din bază
);
insert into public.jocuri_taina (id) values (1) on conflict (id) do nothing;
alter table public.jocuri_taina enable row level security;
revoke all on public.jocuri_taina from public, anon, authenticated;

-- `p_fel`: 'o' = pentru cei fără cont (și profesorul), 'c' = pentru rundele din cont.
create or replace function public._joc_cheie(p_fel text)
returns bytea
language sql stable
set search_path = public
as $$ select substr(extensions.digest(t.cheie || convert_to(p_fel, 'UTF8'), 'sha256'), 1, 16) from public.jocuri_taina t where t.id = 1 $$;
revoke all on function public._joc_cheie(text) from public, anon, authenticated;

-- Un uuid are exact 16 octeți, cât un bloc AES: cifrat, e tot un uuid, deci paginile nu simt nimic.
create or replace function public._joc_ascunde(p_id uuid, p_cheie bytea)
returns uuid
language sql immutable
set search_path = public
as $$ select encode(extensions.encrypt(uuid_send(p_id), p_cheie, 'aes-ecb/pad:none'), 'hex')::uuid $$;
revoke all on function public._joc_ascunde(uuid, bytea) from public, anon, authenticated;
create or replace function public._joc_descopera(p_id uuid, p_cheie bytea)
returns uuid
language sql immutable
set search_path = public
as $$ select encode(extensions.decrypt(uuid_send(p_id), p_cheie, 'aes-ecb/pad:none'), 'hex')::uuid $$;
revoke all on function public._joc_descopera(uuid, bytea) from public, anon, authenticated;

-- Pentru verbe (numere întregi): o amestecare Feistel pe 30 de biți. A doua formă a unei căsuțe (id + 100000) e bitul 30.
create or replace function public._joc_ascunde_nr(p_id integer, p_cheie bytea)
returns integer
language plpgsql immutable
set search_path = public
as $$
declare
  s integer := ((p_id % 100000) >> 15) & 32767;
  d integer := (p_id % 100000) & 32767;
  t integer;
begin
  for i in 1..6 loop
    t := s # (('x' || left(md5(p_cheie || int4send(i * 65536 + d)), 8))::bit(32)::int & 32767);
    s := d; d := t;
  end loop;
  return (s << 15) | d | ((p_id / 100000) << 30);
end $$;
revoke all on function public._joc_ascunde_nr(integer, bytea) from public, anon, authenticated;
create or replace function public._joc_descopera_nr(p_id integer, p_cheie bytea)
returns integer
language plpgsql immutable
set search_path = public
as $$
declare
  s integer := (p_id >> 15) & 32767;
  d integer := p_id & 32767;
  t integer;
begin
  if p_id is null or p_id < 0 then return null; end if;
  for i in reverse 6..1 loop
    t := d # (('x' || left(md5(p_cheie || int4send(i * 65536 + s)), 8))::bit(32)::int & 32767);
    d := s; s := t;
  end loop;
  t := (s << 15) | d;
  return case when t between 1 and 99999 then t + (p_id >> 30) * 100000 end;   -- altceva: nu e unul de-al nostru
end $$;
revoke all on function public._joc_descopera_nr(integer, bytea) from public, anon, authenticated;

-- O listă de întrebări ori de verbe, cu numerele ascunse (numai câmpul `id`).
create or replace function public._joc_lista(p_lista jsonb, p_fel text)
returns jsonb
language sql stable
set search_path = public
as $$
  select coalesce(jsonb_agg(e.q || jsonb_build_object('id',
           case when jsonb_typeof(e.q -> 'id') = 'number' then to_jsonb(public._joc_ascunde_nr((e.q ->> 'id')::int, k.k))
                else to_jsonb(public._joc_ascunde((e.q ->> 'id')::uuid, k.k)) end) order by e.loc), '[]'::jsonb)
    from jsonb_array_elements(p_lista) with ordinality as e(q, loc)
   cross join (select public._joc_cheie(p_fel) as k) k;
$$;
revoke all on function public._joc_lista(jsonb, text) from public, anon, authenticated;

-- Ce ține minte browserul, întors la numerele adevărate, în aceeași ordine: și cele de dinainte de 0169, și cele cifrate.
create or replace function public._joc_ids(p uuid[])
returns uuid[]
language sql stable
set search_path = public
as $$
  with k as materialized (select public._joc_cheie('o') as o, public._joc_cheie('c') as c)
  select coalesce(array_agg(y.id order by u.loc), '{}')
    from k cross join unnest(p[greatest(1, cardinality(p) - 1999):]) with ordinality as u(id, loc)
   cross join lateral (values (u.id), (public._joc_descopera(u.id, k.o)), (public._joc_descopera(u.id, k.c))) as y(id)
   where u.id is not null and exists (select 1 from public.flash_intrebari q where q.id = y.id);
$$;
revoke all on function public._joc_ids(uuid[]) from public, anon, authenticated;
create or replace function public._joc_nrs(p integer[])
returns integer[]
language sql stable
set search_path = public
as $$
  with k as materialized (select public._joc_cheie('o') as o, public._joc_cheie('c') as c)
  select coalesce(array_agg(y.id % 100000 order by u.loc), '{}')
    from k cross join unnest(p[greatest(1, cardinality(p) - 1999):]) with ordinality as u(id, loc)
   cross join lateral (values (case when u.id between 1 and 199999 then u.id end),
                              (public._joc_descopera_nr(u.id, k.o)), (public._joc_descopera_nr(u.id, k.c))) as y(id)
   where y.id % 100000 <> 0;
$$;
revoke all on function public._joc_nrs(integer[]) from public, anon, authenticated;


-- ---------------------------------------------------------
-- 2. Verdictul la completări: „un/o” în față și o literă greșită
-- ---------------------------------------------------------
-- Cel mult o literă în plus, în minus ori alta, sau două litere vecine încurcate.
create or replace function public._flash_o_litera(a text, b text)
returns boolean
language plpgsql immutable
set search_path = public
as $$
declare
  i  integer := 1;
  la integer := length(a);
  lb integer := length(b);
begin
  if a is null or b is null or abs(la - lb) > 1 then return false; end if;
  while i <= least(la, lb) and substr(a, i, 1) = substr(b, i, 1) loop i := i + 1; end loop;
  if la = lb then
    return substr(a, i + 1) = substr(b, i + 1)
        or (substr(a, i, 1) = substr(b, i + 1, 1) and substr(a, i + 1, 1) = substr(b, i, 1) and substr(a, i + 2) = substr(b, i + 2));
  elsif la > lb then
    return substr(a, i + 1) = substr(b, i);
  end if;
  return substr(a, i) = substr(b, i + 1);
end $$;
revoke all on function public._flash_o_litera(text, text) from public, anon, authenticated;

-- A scris aproape bine? Numai la cuvinte de cel puțin șase litere, cu aceeași literă la început și fără cifre. Dacă ce a
-- scris e el însuși un cuvânt din joc („romanic” la „romantic”, „personal” la „personaj”), nu e o scăpare: e altceva.
create or replace function public._flash_aproape(p_raspunsuri text[], p_scris text)
returns boolean
language sql stable
set search_path = public
as $$
  with p as materialized (select regexp_replace(public._flash_curat(p_scris), '^(un|o) ', '') as p)   -- o singură dată, nu la fiecare rând
  select length(p.p) >= 6 and p.p !~ '[0-9]'
         and p.p not in ('romanic', 'romanism', 'personal', 'dramatic', 'gramatic', 'realist', 'moral', 'literal', 'accident', 'originar', 'familial')
         and exists (select 1 from unnest(p_raspunsuri) x cross join lateral (select regexp_replace(public._flash_curat(x), '^(un|o) ', '') as c) c
                      where length(c.c) >= 6 and left(c.c, 1) = left(p.p, 1)
                        and (public._flash_o_litera(c.c, p.p)
                             or public._flash_o_litera(public._flash_fara_articol(c.c), public._flash_fara_articol(p.p))))
         and not exists (select 1 from public.flash_intrebari q
                          cross join lateral (select unnest(q.raspunsuri) as t
                                              union all select jsonb_array_elements_text(case when q.tip = 'completare' then '[]'::jsonb else q.variante end)) w
                          -- întâi ce e ieftin de comparat (lungimea și prima literă), apoi curățarea întreagă
                          where length(w.t) between length(p.p) - 1 and length(p.p) + 1
                            and translate(lower(left(w.t, 1)), 'ăâîșț', 'aaist') = left(p.p, 1) and public._flash_curat(w.t) = p.p)
    from p;
$$;
revoke all on function public._flash_aproape(text[], text) from public, anon, authenticated;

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
         || case when b.aproape then '{"aproape": true}'::jsonb else '{}'::jsonb end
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


-- ---------------------------------------------------------
-- 3. Alegerea celor zece, cu greșelile care revin: cel mult trei din cele zece și una dintre cele speciale, în ordinea
--    primită, numai câte încap în socoteala pe feluri. Fără ele (p_reiau gol), e chiar cea din 0168.
-- ---------------------------------------------------------

create or replace function public._flash_alege(p_domeniu text, p_vazute uuid[], p_speciale integer, p_texte boolean, p_reiau uuid[])
 returns jsonb
 language plpgsql
 set search_path to 'public'
as $function$
declare
  v_toate boolean := p_domeniu is null;                    -- toate, la clasa a 8-a
  v_liceu boolean := coalesce(p_domeniu = 'liceu', false); -- toate, la clasa a 12-a (0160)
  v_text  text := case when p_domeniu like 'text:%' then substr(p_domeniu, 6) end;  -- un singur text
  v_texte boolean := coalesce(p_domeniu = 'texte', false);                          -- din toate textele (gimnaziu)
  v_x     integer := 1 + floor(random() * 2)::int;   -- 1 ori 2: completări din gramatică, la „toate”
  v_iese  jsonb;
begin
  with vz as (
    select u.id, min(u.loc) as loc from unnest(p_vazute) with ordinality as u(id, loc) group by u.id
  ), rr as (
    select u.id, min(u.loc) as loc from unnest(p_reiau) with ordinality as u(id, loc) group by u.id
  ), c as (
    select q.id, q.tip, q.special,
           case when v_texte or v_text is not null then q.tema
                when q.text_id is not null and q.clasa = 8 then '#texte'
                when v_toate and q.domeniu = 'redactare' then '#redactare'
                else q.tema end as tema,
           case when not v_toate then '' when q.domeniu = 'gramatica' then 'g' else 'l' end as grup,
           coalesce(vz.loc, 0) as vazut, random() as r, rr.loc as reia
      from public.flash_intrebari q
      left join public.flash_texte x on x.slug = q.text_id
      left join vz on vz.id = q.id
      left join rr on rr.id = q.id
     where q.activ and coalesce(x.activ, true)
       and case when v_text is not null then q.text_id = v_text
                when v_texte then q.text_id is not null and q.clasa = 8
                when v_liceu then q.clasa = 12
                else (p_texte or q.text_id is null or q.clasa = 12)
                     and ((v_toate and q.clasa = 8) or q.domeniu = p_domeniu
                          or (p_domeniu = 'literatura' and q.domeniu in ('narativ', 'liric', 'dramatic')))
           end
  ), t as (
    select c.*, row_number() over (partition by c.tip, c.tema
                                   order by (c.vazut > 0), c.vazut, c.r) as pe_tema
      from c where not c.special
  ), o0 as (
    select t.*,
           case
             when not v_toate then case t.tip when 'grila' then 4 else 3 end
             when t.tip = 'grila' then 2
             when (t.tip = 'completare') = (t.grup = 'g') then v_x
             else 3 - v_x
           end as cota
      from t
  ), rv as (   -- cele care revin: întâi câte încap la felul lor, apoi primele trei
    select x.id from (select o0.id, o0.reia, o0.cota, row_number() over (partition by o0.tip, o0.grup order by o0.reia) as k
                        from o0 where o0.reia is not null) x
     where x.k <= x.cota order by x.reia limit 3
  ), o as (
    select o0.*, row_number() over (partition by o0.tip, o0.grup
                                    order by (rv.id is not null) desc, (o0.vazut > 0), o0.pe_tema, o0.vazut, o0.r) as loc
      from o0 left join rv on rv.id = o0.id
  ), zece as (
    -- dacă dintr-un fel nu sunt destule (profesorul a oprit multe), se umple cu altele
    select id from o order by (loc <= cota) desc, (vazut > 0), vazut, r limit 10
  ), st as (
    select c.*, row_number() over (partition by c.tema order by (c.vazut > 0), c.vazut, c.r) as pe_tema
      from c where c.special
  ), s as (
    select st.*, row_number() over (partition by st.grup order by (st.vazut > 0), st.pe_tema, st.vazut, st.r) as loc,
           st.reia is not null and row_number() over (order by st.reia nulls last) = 1 as revine
      from st
  ), sp as (
    select id from s order by revine desc, loc, (vazut > 0), vazut, r limit greatest(coalesce(p_speciale, 0), 0)
  ), alese as (
    select id, false as special, row_number() over (order by random()) + 0.0 as loc from zece
    union all
    select x.id, true, x.k * 4 - 0.5 + floor(random() * 3)
      from (select sp.id, row_number() over (order by random()) as k from sp) x
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', q.id, 'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'text', q.text_id, 'special', a.special,
           'opera', public._flash_opera(q.id), 'enunt', q.enunt, 'variante', q.variante)
           || case when q.id = any (p_reiau) then '{"revenit": true}'::jsonb else '{}'::jsonb end order by a.loc), '[]'::jsonb)
    into v_iese
    from alese a join public.flash_intrebari q on q.id = a.id;
  return v_iese;
end $function$;
revoke all on function public._flash_alege(text, uuid[], integer, boolean, uuid[]) from public, anon, authenticated;
-- Fără greșeli de reluat: camerele și rundele obișnuite.
create or replace function public._flash_alege(p_domeniu text, p_vazute uuid[], p_speciale integer, p_texte boolean)
returns jsonb
language sql volatile
set search_path = public
as $$ select public._flash_alege(p_domeniu, p_vazute, p_speciale, p_texte, '{}'::uuid[]) $$;
revoke all on function public._flash_alege(text, uuid[], integer, boolean) from public, anon, authenticated;


-- ---------------------------------------------------------
-- 4. „Cu colegii”: răspunsurile rămân
-- ---------------------------------------------------------
create table if not exists public.camere_raspunsuri (
  camera     uuid not null,                           -- fără cheie străină, ca la camere_rezultate
  runda      smallint not null,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  joc        text not null,
  raspunsuri jsonb not null,                          -- [{ loc, q, f?, aur?, special?, t (ce a ales), c?, bun, ms, p }]
  la         timestamptz not null default now(),
  primary key (camera, runda, user_id)
);
create index if not exists camere_raspunsuri_eu on public.camere_raspunsuri (user_id, la desc);
alter table public.camere_raspunsuri enable row level security;
revoke all on public.camere_raspunsuri from public, anon, authenticated;  -- se citesc numai prin camera_revede

create or replace function public._camera_podium(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
declare
  c      public.camere;
  v_cati integer;
begin
  update public.camere
     set faza = 'podium', deschisa_la = null, termen = null, urmatoarea_la = null, pauza_la = null, pauza_viu = null,
         expira = least(creata_la + interval '4 hours', now() + interval '30 minutes')
   where id = p_camera
  returning * into c;
  select count(*) into v_cati from public.camere_jucatori x
   where x.camera = p_camera and x.joaca and not x.scos and not x.profesor and x.raspunsuri <> '{}'::jsonb;
  if c.intreaga and v_cati >= 2 then
    insert into public.camere_rezultate (camera, runda, user_id, joc, setari, nume, locul, jucatori, puncte, bune, intrebari)
    select p_camera, c.runda, z.user_id, c.joc, c.setari, z.nume, z.locul, v_cati, z.puncte, z.bune, c.n
      from (select x.user_id, x.nume, x.puncte, x.bune,
                   rank() over (order by x.puncte desc, x.bune desc, x.timp asc) as locul
              from public.camere_jucatori x
             where x.camera = p_camera and x.joaca and not x.scos and not x.profesor and x.raspunsuri <> '{}'::jsonb) z
    on conflict (camera, runda, user_id) do nothing;
  end if;
  -- ce a răspuns fiecare rămâne și după ce se închide camera: pentru „revezi runda” și pentru greșelile care revin.
  -- O întrebare rămasă fără răspuns se scrie numai dacă jucătorul a mai răspuns după ea (altfel plecase).
  insert into public.camere_raspunsuri (camera, runda, user_id, joc, raspunsuri)
  select p_camera, c.runda, x.user_id, c.joc, y.lista
    from public.camere_jucatori x
   cross join lateral (
     select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
              'loc', g, 'q', coalesce(i.i ->> 'id', ((i.i ->> 'f')::int % 100000)::text), 'f', i.i -> 'f',
              'aur', case when i.i ->> 'a' = 'true' then true end, 'special', case when i.i ->> 'special' = 'true' then true end,
              't', case when jsonb_typeof(v.v) = 'array' and a.r ->> 'a' ~ '^[0-9]$' then v.v ->> (a.r ->> 'a')::int else a.r ->> 'a' end,
              'c', case when i.i ? 'v' and a.r ->> 'a' ~ '^[0-9]$' then i.i -> 'v' -> (a.r ->> 'a')::int end,
              'ms', a.r -> 'ms', 'p', a.r -> 'p'))
              || jsonb_build_object('bun', coalesce((a.r ->> 'bun')::boolean, false)) order by g) as lista
       from generate_series(1, jsonb_array_length(c.dezvaluiri)) as g
      cross join lateral (select c.itemi -> (g - 1) as i) i
      cross join lateral (select c.arata -> (g - 1) -> 'variante' as v) v
      cross join lateral (select x.raspunsuri -> g::text as r) a
      where i.i is not null and not coalesce(c.dezvaluiri -> (g - 1) ? 'anulata', false)
        and g <= (select max(k.k::int) from jsonb_object_keys(x.raspunsuri) as k(k))) y
   where x.camera = p_camera and x.joaca and not x.scos and not x.profesor and x.raspunsuri <> '{}'::jsonb and y.lista is not null
  on conflict (camera, runda, user_id) do nothing;
  perform public._camera_ating(p_camera);
end $$;
revoke all on function public._camera_podium(uuid) from public, anon, authenticated;

-- O rundă „Cu colegii”, recitită: ca flash_revede și verb_revede, cu punctele din cameră (`p`). Elevul, numai pe a lui;
-- profesorul, pe a oricui (`p_elev`). NULL = n-au rămas răspunsurile (rundele de dinainte de 0169).
create or replace function public.camera_revede(p_camera uuid, p_runda integer, p_elev uuid default null)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select case when z.joc = 'verbgame' then (
      select jsonb_agg((public._verb_verdict((e.x ->> 'f')::int, e.x ? 'aur', (e.x ->> 'c')::int) - 'rand')
               || jsonb_build_object('loc', e.x -> 'loc', 'aur', e.x ? 'aur', 'bun', e.x -> 'bun', 'ms', e.x -> 'ms', 'p', e.x -> 'p') order by e.k)
        from jsonb_array_elements(z.raspunsuri) with ordinality as e(x, k))
    else (
      select jsonb_agg(jsonb_build_object(
               'loc', e.x -> 'loc', 'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'text', q.text_id, 'enunt', q.enunt,
               'special', e.x ? 'special', 'raspuns', case when q.tip = 'completare' then q.raspunsuri[1] else q.variante ->> q.corect::int end,
               'explicatie', q.explicatie, 'ales', coalesce(e.x ->> 't', ''), 'bun', e.x -> 'bun', 'ms', e.x -> 'ms', 'p', e.x -> 'p') order by e.k)
        from jsonb_array_elements(z.raspunsuri) with ordinality as e(x, k)
        join public.flash_intrebari q on q.id = (e.x ->> 'q')::uuid) end
    from public.camere_raspunsuri z
   where z.camera = p_camera and z.runda = p_runda
     and z.user_id = case when p_elev is not null and public.is_admin_user() then p_elev else auth.uid() end;
$$;
revoke all on function public.camera_revede(uuid, integer, uuid) from public, anon, authenticated;
grant execute on function public.camera_revede(uuid, integer, uuid) to authenticated;

-- ---------------------------------------------------------
-- 5. Ce a jucat un elev și ce trebuie să revină
-- ---------------------------------------------------------
-- Pe fiecare întrebare (ori formă de verb): când a fost ultima oară, de câte ori la rând a nimerit-o de la ultima greșeală
-- și câte runde ale jocului au trecut de atunci. Din rundele lui și din cele „Cu colegii”.
create or replace function public._joc_istoric(p_user uuid, p_joc text)
returns table (id text, ultima timestamptz, sir integer, gresit boolean, pauza integer)
language sql stable
set search_path = public
as $$
  with ras as (
    select k.key as id, r.id::text as runda, r.inceputa as la, array_position(r.intrebari, k.key::uuid) as loc, (k.value ->> 'bun')::boolean as bun
      from public.jocuri_runde r cross join lateral jsonb_each(r.raspunsuri) as k
     where r.user_id = p_user and r.joc = 'flashgame' and p_joc = 'flashgame'
    union all
    select ((r.verbe -> (k.key::int - 1) ->> 'f')::int % 100000)::text, r.id::text, r.inceputa, k.key::int, (k.value ->> 'bun')::boolean
      from public.jocuri_runde r cross join lateral jsonb_each(r.raspunsuri) as k
     where r.user_id = p_user and r.joc = 'verbgame' and p_joc = 'verbgame'
    union all
    select e.x ->> 'q', z.camera || ':' || z.runda, z.la, e.k::int, (e.x ->> 'bun')::boolean
      from public.camere_raspunsuri z cross join lateral jsonb_array_elements(z.raspunsuri) with ordinality as e(x, k)
     where z.user_id = p_user and z.joc = p_joc
  ), runde as (
    select ras.runda, row_number() over (order by min(ras.la) desc) as nr from ras group by ras.runda
  ), o as (
    select ras.id, ras.la, coalesce(ras.bun, false) as bun, runde.nr,
           row_number() over (partition by ras.id order by ras.la desc, ras.loc desc) as k
      from ras join runde using (runda) where ras.id is not null
  )
  select o.id, max(o.la), coalesce(min(o.k) filter (where not o.bun) - 1, count(*))::int, bool_or(not o.bun), min(o.nr)::int - 1
    from o group by o.id;
$$;
revoke all on function public._joc_istoric(uuid, text) from public, anon, authenticated;


-- ---------------------------------------------------------
-- 6. FlashGame: pornirea
-- ---------------------------------------------------------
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
      public._joc_lista(public._flash_alege(p_tema, v_vazute, p_speciale, v_texte, public._joc_ids(coalesce(p_reiau, '{}'))), 'o'));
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
-- Pentru paginile deschise dinainte (flash_porneste, flash_incepe).
create or replace function public._flash_incepe(p_tema text, p_vazute uuid[], p_ceas integer, p_speciale integer)
returns jsonb
language sql volatile
set search_path = public
as $$ select public._flash_incepe(p_tema, p_vazute, p_ceas, p_speciale, '{}'::uuid[]) $$;
revoke all on function public._flash_incepe(text, uuid[], integer, integer) from public, anon, authenticated;
-- Pornirea de acum: `p_reiau` = greșelile care revin, ținute de browser (numai fără cont; la cont le știe baza).
create or replace function public.flash_runda_noua(p_tema text default null, p_vazute uuid[] default '{}', p_ceas integer default 0, p_reiau uuid[] default '{}')
returns jsonb
language sql volatile security definer
set search_path = public
as $$ select public._flash_incepe(p_tema, p_vazute, p_ceas, 2, (coalesce(p_reiau, '{}'))[1:200]) $$;
revoke all on function public.flash_runda_noua(text, uuid[], integer, uuid[]) from public;
grant execute on function public.flash_runda_noua(text, uuid[], integer, uuid[]) to anon, authenticated;

create or replace function public.flash_runda(p_domeniu text default null, p_vazute uuid[] default '{}')
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$ begin return public._joc_lista(public._flash_alege(p_domeniu, public._joc_ids(coalesce(p_vazute, '{}')), 0), 'o'); end $$;
revoke all on function public.flash_runda(text, uuid[]) from public;
grant execute on function public.flash_runda(text, uuid[]) to anon, authenticated;

-- ---------------------------------------------------------
-- 7. Cronometrul, ținut și de server
-- ---------------------------------------------------------
-- Pauza rundei, dacă a fost la întrebarea aceasta (milisecunde).
create or replace function public._joc_pauza(r public.jocuri_runde, p_loc integer)
returns integer
language sql immutable
set search_path = public
as $$ select case when (r.puteri -> 'pauza' ->> 'loc')::int = p_loc then coalesce((r.puteri -> 'pauza' ->> 'ms')::int, 0) else 0 end $$;
revoke all on function public._joc_pauza(public.jocuri_runde, integer) from public, anon, authenticated;

-- Cât a trecut după ceasul serverului, fără gheață și fără pauză.
create or replace function public._joc_trecut(r public.jocuri_runde, p_loc integer)
returns bigint
language sql stable
set search_path = public
as $$
  select (extract(epoch from now() - coalesce(r.aratata, r.inceputa)) * 1000)::bigint - public._joc_inghetat(r, p_loc) - public._joc_pauza(r, p_loc);
$$;
revoke all on function public._joc_trecut(public.jocuri_runde, integer) from public, anon, authenticated;

create or replace function public._joc_masurat(r public.jocuri_runde, p_loc integer, p_ms integer)
returns integer
language sql stable
set search_path = public
as $$
  select case when p_ms is null then null else least(3600000, greatest(0, p_ms,
           public._joc_trecut(r, p_loc) - case when r.aratat = p_loc then 2000 else 8000 end))::int end;
$$;
revoke all on function public._joc_masurat(public.jocuri_runde, integer, integer) from public, anon, authenticated;

-- Prea târziu? Pagina trimite răspunsul în clipa în care iese timpul, dar pe un net slab îl mai poate trimite de câteva
-- ori: se îngăduie 35 de secunde. Fără anunțul că întrebarea s-a arătat (joc_arat pierdut), se socotește și cititul
-- explicației dinainte, deci se îngăduie mult mai mult.
create or replace function public._joc_tarziu(r public.jocuri_runde, p_loc integer, p_secunde integer)
returns boolean
language sql stable
set search_path = public
as $$ select r.ceas > 0 and public._joc_trecut(r, p_loc) > p_secunde * 1000 + case when r.aratat = p_loc then 35000 else 300000 end $$;
revoke all on function public._joc_tarziu(public.jocuri_runde, integer, integer) from public, anon, authenticated;

-- Pentru punctele de cronometru: ceasul rundei, ori 0 dacă răspunsul a trecut de timp ori dacă întrebarea a fost reluată.
create or replace function public._joc_ceas_bun(r public.jocuri_runde, p_loc integer, p_secunde integer)
returns integer
language sql stable
set search_path = public
as $$
  select case when r.ceas = 0 or (r.puteri ->> 'reluat')::int = p_loc
                or public._joc_trecut(r, p_loc) > p_secunde * 1000 + case when r.aratat = p_loc then 6000 else 60000 end then 0 else r.ceas end;
$$;
revoke all on function public._joc_ceas_bun(public.jocuri_runde, integer, integer) from public, anon, authenticated;

-- Pagina n-a fost văzută (alt program, ecran stins): o dată pe rundă, cronometrul stă cât a lipsit elevul, cel mult un minut.
create or replace function public.joc_pauza(p_runda uuid, p_loc integer, p_ms integer)
returns boolean
language plpgsql volatile security definer
set search_path = public
as $$
begin
  update public.jocuri_runde r
     set puteri = r.puteri || jsonb_build_object('pauza', jsonb_build_object('loc', p_loc, 'ms', least(60000, greatest(0, coalesce(p_ms, 0)))))
   where r.id = p_runda and r.user_id = auth.uid() and r.terminata is null and not (r.puteri ? 'pauza') and p_loc between 1 and 100;
  return found;
end $$;
revoke all on function public.joc_pauza(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.joc_pauza(uuid, integer, integer) to authenticated;


-- ---------------------------------------------------------
-- 8. FlashGame: răspunsul într-o rundă din cont și, pentru cei fără cont, funcțiile deschise
-- ---------------------------------------------------------
create or replace function public._flash_da(p_runda uuid, p_id uuid, p_raspuns text, p_cu jsonb)
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  r        public.jocuri_runde;
  v        jsonb;
  v_dat    jsonb;
  v_bun    boolean;
  v_ms     integer;
  v_z      integer := 0;
  v_loc    integer;
  v_acum   jsonb;
  v_puteri boolean := coalesce(p_cu -> 'puteri' = 'true'::jsonb, false);
  v_spec   boolean;
  v_scris  text := left(btrim(coalesce(p_raspuns, '')), 60);
  v_doua   boolean := false;
  v_sir    integer;
  v_noua   text;
  v_id     uuid := public._joc_descopera(p_id, public._joc_cheie('c'));
  v_expirat boolean := coalesce(p_cu -> 'expirat' = 'true'::jsonb, false);   -- a ieșit timpul: s-a trimis ce era scris
  v_tarziu boolean := false;
  v_sec    integer;
begin
  select * into r from public.jocuri_runde
   where id = p_runda and user_id = auth.uid() and joc = 'flashgame'
     for update;
  if found and p_id = any (r.intrebari) then v_id := p_id; end if;   -- o rundă începută înainte de 0169
  if not found or v_id <> all (r.intrebari) then
    return jsonb_build_object('error', 'runda');
  end if;

  v_dat := r.raspunsuri -> v_id::text;
  if v_dat is null then
    v_loc  := array_position(r.intrebari, v_id);
    v_spec := v_id = any (r.speciale);
    v_sec  := case when v_spec then round(r.ceas * 0.16)::int * 10 else r.ceas end;
    v_tarziu := v_scris <> '' and public._joc_tarziu(r, v_loc, v_sec);
    if v_tarziu then p_raspuns := ''; v_scris := ''; end if;
    v := public._flash_verdict(v_id, p_raspuns);
    if v is null then
      return jsonb_build_object('error', 'not-available');
    end if;
    v_bun  := (v ->> 'bun')::boolean;
    v_acum := case when (r.puteri -> 'acum' ->> 'loc')::int = v_loc then r.puteri -> 'acum' end;

    if v_acum ? 'r1' then
      -- după scut: aceeași primă încercare, trimisă din nou, primește același răspuns; alta e a doua încercare
      if v_scris = v_acum ->> 'r1' then
        return jsonb_build_object('salvat', true, 'bun', false, 'scut', true, 'incearca', true, 'r', v_scris,
                                  'ales', v -> 'ales', 'puteri', public._joc_puteri(r.puteri));
      end if;
      v_doua := true;
    elsif v_puteri and not v_bun and not v_spec and v_scris <> '' and not v_expirat
          and coalesce((r.puteri ->> 's')::int, 0) > 0 then
      -- scutul: nu se spune ce era; mai ai o încercare
      update public.jocuri_runde
         set puteri = puteri || jsonb_build_object('s', (puteri ->> 's')::int - 1,
                        'acum', coalesce(v_acum, jsonb_build_object('loc', v_loc)) || jsonb_build_object('r1', v_scris)),
             scutite = scutite + 1
       where id = r.id
      returning * into r;
      return jsonb_build_object('salvat', true, 'bun', false, 'scut', true, 'incearca', true, 'r', v_scris,
                                'ales', v -> 'ales', 'puteri', public._joc_puteri(r.puteri));
    end if;

    -- cât de grea e întrebarea, pentru tabelul profesorului (ca în flash_raspuns): o dată, la răspunsul care rămâne
    if not public.is_admin_user() then
      update public.flash_intrebari set jucate = jucate + 1, corecte = corecte + v_bun::int where id = v_id;
    end if;
    v_ms := public._joc_masurat(r, v_loc, public._joc_ms(p_cu));
    if v_bun and not v_doua and not v_expirat and coalesce((r.puteri ->> 'reluat')::int, 0) <> v_loc then
      v_z := public._joc_viteza(r.joc, r.ceas, v_spec, v_ms);
    end if;
    -- șirul: o greșeală la o întrebare specială nu-l rupe
    v_sir := case when v_bun then coalesce((r.puteri ->> 'sir')::int, 0) + 1
                  when v_spec then coalesce((r.puteri ->> 'sir')::int, 0) else 0 end;
    v_noua := case when v_puteri and v_bun then public._joc_putere_noua(r.joc, r.ceas, 4, v_sir) end;
    v_dat := jsonb_build_object('r', v_scris, 't', v -> 'ales', 'bun', v_bun, 'z', v_z)
             || jsonb_strip_nulls(jsonb_build_object('ms', v_ms, 'pj', v_acum -> 'j',
                  'pt', case when v_acum ? 't' then public._joc_inghetat(r, v_loc) end,
                  'ps', v_acum -> 'r1', 'pc', v_noua,
                  'tz', case when v_tarziu then true end, 'x', case when v_expirat then true end));
    update public.jocuri_runde
       set raspunsuri = raspunsuri || jsonb_build_object(v_id::text, v_dat),
           corecte    = corecte + (v_bun and not v_spec)::int,
           bonus      = bonus + case when v_bun and v_spec then 20 else 0 end,
           viteza     = viteza + v_z,
           puteri     = (puteri - 'acum') || jsonb_build_object('sir', v_sir)
                        || case when v_noua is null then '{}'::jsonb
                                else jsonb_build_object(v_noua, coalesce((puteri ->> v_noua)::int, 0) + 1) end,
           aratat     = null,
           aratata    = now(),
           terminata  = case when (select count(*) from jsonb_object_keys(r.raspunsuri)) + 1 >= cardinality(intrebari) then now() end
     where id = r.id
    returning * into r;
  else
    v := public._flash_verdict(v_id, v_dat ->> 'r') || jsonb_build_object('bun', v_dat -> 'bun');
  end if;

  return v || jsonb_build_object(
    'salvat', true,
    'r', v_dat ->> 'r',
    'z', coalesce((v_dat ->> 'z')::int, 0),
    'putere', v_dat -> 'pc',
    'scut', v_dat ? 'ps',
    'tarziu', v_dat ? 'tz',
    'puteri', public._joc_puteri(r.puteri),
    'final', case when r.terminata is not null then jsonb_build_object(
        'punctaj', r.punctaj, 'corecte', r.corecte, 'bonus', r.bonus, 'viteza', r.viteza, 'scutite', r.scutite,
        'rezervor', public._rezervor(r),
        'record', (select max(x.punctaj + x.bonus + x.viteza) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.tema is not distinct from r.tema
                      and x.terminata is not null and x.id <> r.id)) end);
end $$;
revoke all on function public._flash_da(uuid, uuid, text, jsonb) from public, anon, authenticated;

create or replace function public.flash_raspuns(p_id uuid, p_raspuns text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_id uuid := public._joc_descopera(p_id, public._joc_cheie('o'));   -- numai întrebările primite fără cont
  v    jsonb := public._flash_verdict(v_id, p_raspuns);
begin
  if v is null then
    return jsonb_build_object('error', 'not-available');
  end if;
  -- cât de grea e întrebarea, pentru tabelul profesorului; jocurile lui nu se numără
  if not public.is_admin_user() then
    update public.flash_intrebari
       set jucate = jucate + 1, corecte = corecte + (v ->> 'bun')::boolean::int
     where id = v_id;
  end if;
  return v;
end $$;
revoke all on function public.flash_raspuns(uuid, text) from public;
grant execute on function public.flash_raspuns(uuid, text) to anon, authenticated;

create or replace function public.flash_incearca(p_id uuid, p_raspuns text)
returns jsonb
language sql stable security definer
set search_path = public
as $$ select jsonb_build_object('bun', (public._flash_verdict(public._joc_descopera(p_id, public._joc_cheie('o')), p_raspuns) ->> 'bun')::boolean) $$;
revoke all on function public.flash_incearca(uuid, text) from public;
grant execute on function public.flash_incearca(uuid, text) to anon, authenticated;

create or replace function public.flash_jumatate(p_id uuid, p_fara text default null)
returns jsonb
language sql volatile security definer
set search_path = public
as $$
  select jsonb_build_object('ascunse', coalesce((
    select jsonb_agg(x.k) from (
      select k from generate_series(0, jsonb_array_length(q.variante) - 1) k
       where k <> q.corect and k::text is distinct from btrim(p_fara)
       order by random()
       limit greatest(jsonb_array_length(q.variante) - 2
                      - (coalesce(btrim(p_fara), '') ~ '^[0-9]$' and btrim(p_fara)::int <> q.corect)::int, 0)) x), '[]'::jsonb))
    from public.flash_intrebari q
   where q.id = public._joc_descopera(p_id, public._joc_cheie('o')) and q.tip <> 'completare';
$$;
revoke all on function public.flash_jumatate(uuid, text) from public;
grant execute on function public.flash_jumatate(uuid, text) to anon, authenticated;

create or replace function public.flash_semnaleaza(p_id uuid, p_motiv text, p_raspuns text default null::text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_txt text := nullif(btrim(coalesce(p_motiv, '')), '');
  v_nr integer;
  v_clasa smallint;
  v_id uuid;
begin
  -- numărul primit de pagină (cifrat) ori cel adevărat, din camere
  select q.id into v_id from public.flash_intrebari q
   where q.id in (p_id, public._joc_descopera(p_id, public._joc_cheie('c')), public._joc_descopera(p_id, public._joc_cheie('o'))) limit 1;
  if v_txt is null then
    raise exception 'explicatia e obligatorie';
  end if;
  select nr, clasa into v_nr, v_clasa from public.flash_intrebari where id = v_id;
  if v_nr is null then
    raise exception 'intrebare inexistenta';
  end if;
  insert into public.forum_reports (reporter_id, target_type, target_id, reason, meta)
  values (auth.uid(), 'exercise', v_id, left('FlashGame, întrebarea ' || v_nr || ': ' || v_txt, 500),
          jsonb_build_object('flash', v_nr, 'clasa', v_clasa, 'raspuns', nullif(left(btrim(coalesce(p_raspuns, '')), 120), '')));
end $function$;
revoke all on function public.flash_semnaleaza(uuid, text, text) from public;
grant execute on function public.flash_semnaleaza(uuid, text, text) to anon, authenticated;


-- ---------------------------------------------------------
-- 9. VerbGame: la fel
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
  v_arat   integer;
  e_aur    boolean;
  i_aur    integer := 0;
  i_rest   integer := 0;
  r        record;
begin
  for r in
    select x.* from (
      select distinct on (f.verb) f.id, f.verb, f.grup, u.k
        from unnest(p_gresite) with ordinality as u(g, k)
        join public.verb_forme f on f.id = u.g % 100000
        join public.verb_verbe v on v.id = f.verb
       where f.activ and v.activ and f.grup = any (v_grupe)
       order by f.verb, u.k) x
     order by x.k limit 4   -- în ordinea primită: cele de reluat mai întâi (0169)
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
revoke all on function public._verb_runda(text, integer, integer[], integer[]) from public, anon, authenticated;

create or replace function public.verb_runda(p_tema text default null, p_nivel integer default 2,
                                             p_vazute integer[] default '{}', p_gresite integer[] default '{}')
returns jsonb
language sql volatile security definer
set search_path = public
as $$
  select public._joc_lista(public._verb_de_aratat(public._verb_runda(p_tema, least(greatest(coalesce(p_nivel, 2), 1), 4),
           public._joc_nrs(coalesce(p_vazute, '{}')), public._joc_nrs((coalesce(p_gresite, '{}'))[1:200]))), 'o');
$$;
revoke all on function public.verb_runda(text, integer, integer[], integer[]) from public;
grant execute on function public.verb_runda(text, integer, integer[], integer[]) to anon, authenticated;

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

  -- ce a jucat contul, de pe orice dispozitiv, și ce revine: greșit, nenimerit încă de trei ori la rând și cu cel puțin o
  -- rundă între timp (aceeași regulă ca la FlashGame)
  select coalesce(array_agg(x.id::int), '{}'),
         coalesce(array_agg(x.id::int order by x.sir > 0 desc, x.ultima) filter (where x.gresit and x.sir < 3 and x.pauza >= 1), '{}')
    into v_vazute, v_gresite
    from public._joc_istoric(v_eu, 'verbgame') x;
  v_vazute := v_vazute || public._joc_nrs(coalesce(p_vazute, '{}'));

  v_verbe := public._verb_runda(p_tema, v_nivel, v_vazute, v_gresite);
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
end $$;
revoke all on function public.verb_incepe(text, integer, integer, integer[], integer[]) from public, anon, authenticated;
grant execute on function public.verb_incepe(text, integer, integer, integer[], integer[]) to authenticated;

create or replace function public._verb_da(p_runda uuid, p_loc integer, p_ales integer, p_cu jsonb)
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  r        public.jocuri_runde;
  q        jsonb;
  v        jsonb;
  d        jsonb;
  v_cate   integer;
  v_bun    boolean;
  v_sir    integer := 0;
  v_vieti  integer;
  v_viata  boolean := false;
  v_p      integer := 0;
  v_ms     integer;
  v_z      integer := 0;
  v_gata   boolean;
  v_acum   jsonb;
  v_puteri boolean := coalesce(p_cu -> 'puteri' = 'true'::jsonb, false);
  v_scut   boolean := false;
  v_noua   text;
  v_tarziu boolean := false;
  v_ceas   integer;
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
    v_acum := case when (r.puteri -> 'acum' ->> 'loc')::int = p_loc then r.puteri -> 'acum' end;
    v_tarziu := p_ales is not null and public._joc_tarziu(r, p_loc, r.ceas);
    if v_tarziu then p_ales := null; end if;
    v_ceas := public._joc_ceas_bun(r, p_loc, r.ceas);
    v := public._verb_verdict((q ->> 'f')::int, q ? 'a', case when p_ales >= 0 then (q -> 'v' ->> p_ales)::int end);
    v_bun := (v ->> 'bun')::boolean;
    v_vieti := r.vieti;
    v_ms := public._joc_masurat(r, p_loc, public._joc_ms(p_cu));
    v_sir := coalesce((r.raspunsuri -> v_cate::text ->> 's')::int, 0);
    if v_bun then
      v_sir := v_sir + 1;
      v_p := public._verb_puncte(r.nivel, v_ceas, v_sir, q ? 'a');
      v_z := case when coalesce((r.puteri ->> 'reluat')::int, 0) = p_loc then 0 else public._joc_viteza(r.joc, r.ceas, false, v_ms) end;
      v_viata := q ? 'a' and v_vieti < 3;
      v_vieti := v_vieti + v_viata::int;
      if v_puteri then
        v_noua := public._joc_putere_noua(r.joc, r.ceas, jsonb_array_length(q -> 'v'), v_sir);
      end if;
    elsif v_puteri and coalesce((r.puteri ->> 's')::int, 0) > 0 then
      v_scut := true; -- viața și șirul rămân
    else
      v_sir := 0;
      v_vieti := v_vieti - 1;
    end if;
    v_gata := v_vieti = 0 or p_loc = r.total;
    d := jsonb_build_object('r', case when v -> 'ales' <> 'null'::jsonb then p_ales end, 'c', v -> 'ales' -> 'cod',
                            'bun', v_bun, 'p', v_p, 'z', v_z, 's', v_sir, 'v', v_vieti, 'i', v_viata)
         || jsonb_strip_nulls(jsonb_build_object('ms', v_ms, 'pj', v_acum -> 'j',
              'pt', case when v_acum ? 't' then public._joc_inghetat(r, p_loc) end,
              'ps', case when v_scut then true end, 'pc', v_noua, 'tz', case when v_tarziu then true end));
    update public.jocuri_runde
       set raspunsuri = raspunsuri || jsonb_build_object(p_loc::text, d),
           corecte = corecte + v_bun::int, vieti = v_vieti, viteza = viteza + v_z,
           -- fiecare viață rămasă la capăt aduce cât cinci răspunsuri simple
           puncte = puncte + v_p + v_z + case when v_gata then v_vieti * r.nivel * 50 else 0 end,
           puteri = (puteri - 'acum')
                    || case when v_scut then jsonb_build_object('s', (puteri ->> 's')::int - 1) else '{}'::jsonb end
                    || case when v_noua is null then '{}'::jsonb
                            else jsonb_build_object(v_noua, coalesce((puteri ->> v_noua)::int, 0) + 1) end,
           scutite = scutite + v_scut::int,
           aratat = null, aratata = now(),
           terminata = case when v_gata then now() end
     where id = r.id
    returning * into r;
    perform public._verb_numara((q ->> 'f')::int, v_bun);
  else
    v := public._verb_verdict((q ->> 'f')::int, q ? 'a', (d ->> 'c')::int);
  end if;

  return v || jsonb_build_object(
    'salvat', true, 'r', d -> 'r', 'p', d -> 'p', 'z', coalesce((d ->> 'z')::int, 0), 'sir', d -> 's', 'vieti', d -> 'v', 'viata', d -> 'i',
    'putere', d -> 'pc', 'scut', d ? 'ps', 'tarziu', d ? 'tz', 'puteri', public._joc_puteri(r.puteri),
    'puncte', (select sum((x.value ->> 'p')::int + coalesce((x.value ->> 'z')::int, 0)) from jsonb_each(r.raspunsuri) x where x.key::int <= p_loc),
    'final', case when r.terminata is not null then jsonb_build_object(
        'puncte', r.puncte, 'bonus', r.vieti * r.nivel * 50, 'viteza', r.viteza, 'corecte', r.corecte, 'punctaj', r.punctaj,
        'scutite', r.scutite, 'rezervor', public._rezervor(r),
        'record', (select max(x.puncte) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.nivel = r.nivel
                      and x.terminata is not null and x.id <> r.id)) end);
end $$;
revoke all on function public._verb_da(uuid, integer, integer, jsonb) from public, anon, authenticated;

create or replace function public.verb_raspuns(p_id integer, p_aur boolean, p_ales text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v      jsonb;
  v_ales integer;
  v_id   integer := public._joc_descopera_nr(p_id, public._joc_cheie('o'));   -- numai verbele primite fără cont
begin
  if p_aur then
    select w into v_ales
      from public.verb_forme f join public.verb_verbe x on x.id = f.verb cross join generate_series(1, 75) w
     where f.id = v_id % 100000 and public._verb_text(public._verb_aratat(x.forme, f.cod, v_id), w, true) = p_ales
     order by (w = f.cod) desc, w limit 1;
  elsif p_ales ~ '^[0-9]{1,2}$' then
    v_ales := p_ales::int;
  end if;
  v := public._verb_verdict(v_id, coalesce(p_aur, false), v_ales);
  if v is null then
    return jsonb_build_object('error', 'not-available');
  end if;
  perform public._verb_numara(v_id, (v ->> 'bun')::boolean);
  return v;
end $$;
revoke all on function public.verb_raspuns(integer, boolean, text) from public;
grant execute on function public.verb_raspuns(integer, boolean, text) to anon, authenticated;

create or replace function public.verb_jumatate(p_id integer, p_aur boolean, p_variante jsonb)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_cod integer;
  v_bun text;
  v_id  integer := public._joc_descopera_nr(p_id, public._joc_cheie('o'));
begin
  if jsonb_typeof(p_variante) is distinct from 'array' or jsonb_array_length(p_variante) not between 3 and 4 then
    return jsonb_build_object('ascunse', '[]'::jsonb);
  end if;
  select f.cod, case when p_aur then public._verb_text(public._verb_aratat(v.forme, f.cod, v_id), f.cod, true) else f.cod::text end
    into v_cod, v_bun
    from public.verb_forme f join public.verb_verbe v on v.id = f.verb
   where f.id = v_id % 100000;
  if v_cod is null then
    return jsonb_build_object('error', 'not-available');
  end if;
  return jsonb_build_object('ascunse', coalesce((
    select jsonb_agg(x.k - 1) from (
      select e.k from jsonb_array_elements_text(p_variante) with ordinality as e(t, k)
       where e.t is distinct from v_bun
       order by random() limit jsonb_array_length(p_variante) - 2) x), '[]'::jsonb));
end $$;
revoke all on function public.verb_jumatate(integer, boolean, jsonb) from public;
grant execute on function public.verb_jumatate(integer, boolean, jsonb) to anon, authenticated;

create or replace function public.verb_semnaleaza(p_id integer, p_motiv text, p_raspuns text default null)
returns void
language plpgsql volatile security definer
set search_path = public
as $$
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
  if v_forma is null then
    raise exception 'forma inexistenta';
  end if;
  insert into public.forum_reports (reporter_id, target_type, target_id, reason, meta)
  values (auth.uid(), 'exercise', md5('verb:' || v_id)::uuid,
          left('VerbGame, „' || v_forma || '”: ' || v_txt, 500),
          jsonb_build_object('verb', v_id, 'raspuns', nullif(left(btrim(coalesce(p_raspuns, '')), 120), '')));
end $$;
revoke all on function public.verb_semnaleaza(integer, text, text) from public;
grant execute on function public.verb_semnaleaza(integer, text, text) to anon, authenticated;


-- ---------------------------------------------------------
-- 10. Runda întreruptă
-- ---------------------------------------------------------
-- Ultima rundă la care s-a răspuns, dacă a rămas neterminată și e de cel mult o zi. `p_clasa`: 8 ori 12, la FlashGame.
create or replace function public.joc_neterminata(p_joc text, p_clasa integer default null)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select case when x.terminata is null and x.inceputa > now() - interval '1 day' then jsonb_build_object(
           'runda', x.id, 'tema', x.tema, 'ceas', x.ceas, 'nivel', x.nivel, 'puncte', x.puncte, 'corecte', x.corecte, 'la', x.inceputa,
           'raspunse', (select count(*) from jsonb_object_keys(x.raspunsuri)),
           'total', case when x.joc = 'verbgame' then x.total else cardinality(x.intrebari) end) end
    from (select r.* from public.jocuri_runde r
           where r.user_id = auth.uid() and r.joc = p_joc and r.raspunsuri <> '{}'::jsonb
             and (p_joc <> 'flashgame' or p_clasa is null
                  or exists (select 1 from public.flash_intrebari q where q.id = r.intrebari[1] and q.clasa = p_clasa))
           order by r.inceputa desc limit 1) x;
$$;
revoke all on function public.joc_neterminata(text, integer) from public, anon, authenticated;
grant execute on function public.joc_neterminata(text, integer) to authenticated;

-- Runda întreagă, ca s-o continue pagina: întrebările (cu numerele ascunse), verdictele date și unde a rămas. Întrebarea la
-- care a rămas pornește din nou, cu tot timpul ei, dar nu mai aduce puncte de viteză ori de cronometru.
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
                              || jsonb_build_object('loc', g, 'ms', r.raspunsuri -> g::text -> 'ms') order by g), '[]'::jsonb)
      into v_date from generate_series(1, v_loc - 1) as g;
  else
    select min(u.loc) into v_loc from unnest(r.intrebari) with ordinality as u(id, loc) where not (r.raspunsuri ? u.id::text);
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', q.id, 'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'text', q.text_id, 'special', q.id = any (r.speciale),
             'opera', public._flash_opera(q.id), 'enunt', q.enunt, 'variante', q.variante) order by u.loc), '[]'::jsonb)
      into v_lista from unnest(r.intrebari) with ordinality as u(id, loc) join public.flash_intrebari q on q.id = u.id;
    select coalesce(jsonb_agg(public._flash_da(r.id, u.id, '', '{}'::jsonb)
                              || jsonb_build_object('loc', u.loc, 'ms', r.raspunsuri -> u.id::text -> 'ms') order by u.loc), '[]'::jsonb)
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

-- ---------------------------------------------------------
-- 11. Răspunsul la o greșeală semnalată din jocuri
-- ---------------------------------------------------------
-- Ca resolve_test_report (0043), dar fără puncte: punctele sunt numai ale rundei, iar rundele vechi rămân cum au fost.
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
  if not found then return false; end if;
  update public.forum_reports set status = 'resolved' where id = s.id;
  if s.reporter_id is null or s.reporter_id = auth.uid() then return true; end if;   -- un vizitator n-are unde primi răspuns
  if s.meta ? 'flash' then
    select left(regexp_replace(q.enunt, '\[\[|\]\]', '', 'g'), 160) into v_text from public.flash_intrebari q where q.nr = (s.meta ->> 'flash')::int;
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


-- ---------------------------------------------------------
-- 12. PAZA: dacă ceva nu e cum trebuie, migrarea se oprește și nu rămâne nimic
-- ---------------------------------------------------------
do $$
declare
  v_o bytea := public._joc_cheie('o');
  v_c bytea := public._joc_cheie('c');
  v_x uuid;
  v_n integer;
  v_l jsonb;
  v_f text;
begin
  if octet_length(v_o) <> 16 or v_o = v_c then raise exception 'PAZA 0169: cheile'; end if;
  select q.id into v_x from public.flash_intrebari q where q.activ limit 1;
  if public._joc_descopera(public._joc_ascunde(v_x, v_o), v_o) is distinct from v_x
     or public._joc_ascunde(v_x, v_o) in (v_x, public._joc_ascunde(v_x, v_c)) then raise exception 'PAZA 0169: numerele cifrate'; end if;
  for v_n in select f.id from public.verb_forme f loop
    if public._joc_descopera_nr(public._joc_ascunde_nr(v_n, v_o), v_o) is distinct from v_n
       or public._joc_descopera_nr(public._joc_ascunde_nr(v_n + 100000, v_c), v_c) is distinct from v_n + 100000 then
      raise exception 'PAZA 0169: numărul cifrat al verbului %', v_n;
    end if;
  end loop;
  -- ce vine dintr-o rundă din cont nu se poate întreba pe drumul celor fără cont
  if public.flash_raspuns(public._joc_ascunde(v_x, v_c), '0') ->> 'error' is distinct from 'not-available'
     or public.flash_raspuns(v_x, '0') ->> 'error' is distinct from 'not-available' then raise exception 'PAZA 0169: răspunsul se poate cere'; end if;
  -- alegerea: zece întrebări, cu cele cerute printre ele
  select jsonb_agg(q.id) into v_l from (select q.id from public.flash_intrebari q where q.activ and q.clasa = 12 and q.domeniu = 'teorie' and not q.special and q.tip = 'grila' order by q.nr limit 5) q;
  v_l := public._flash_alege('teorie', '{}', 2, false, array(select jsonb_array_elements_text(v_l)::uuid));
  if (select count(*) from jsonb_array_elements(v_l) e where e ? 'revenit') <> 3
     or (select count(*) from jsonb_array_elements(v_l) e where not (e ->> 'special')::boolean) <> 10 then raise exception 'PAZA 0169: greșelile nu revin cum trebuie'; end if;
  if not public._flash_o_litera('metafora', 'metafra') or not public._flash_o_litera('metafora', 'metafroa') or not public._flash_o_litera('metafora', 'metafore')
     or public._flash_o_litera('metafora', 'metaofra1') or public._flash_o_litera('metafora', 'anafora') then raise exception 'PAZA 0169: o literă'; end if;
  -- nimic nou deschis celor fără cont, în afară de pornirea rundei
  foreach v_f in array array['public._joc_cheie(text)', 'public._flash_da(uuid,uuid,text,jsonb)', 'public._verb_da(uuid,integer,integer,jsonb)', 'public._joc_istoric(uuid,text)',
                             'public.joc_reia(uuid)', 'public.joc_neterminata(text,integer)', 'public.joc_pauza(uuid,integer,integer)', 'public.camera_revede(uuid,integer,uuid)',
                             'public.joc_raspunde_semnalarea(uuid,boolean,text)', 'public._camera_podium(uuid)', 'public._flash_verdict(uuid,text)'] loop
    if has_function_privilege('anon', v_f, 'execute') then raise exception 'PAZA 0169: % e deschisă tuturor', v_f; end if;
  end loop;
  if has_table_privilege('authenticated', 'public.jocuri_taina', 'select') or has_table_privilege('anon', 'public.jocuri_taina', 'select')
     or has_table_privilege('authenticated', 'public.camere_raspunsuri', 'select') then raise exception 'PAZA 0169: tabelele'; end if;
end $$;
