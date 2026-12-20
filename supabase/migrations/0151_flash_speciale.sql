-- =========================================================
-- Migrarea 0151: ÎNTREBĂRILE SPECIALE din FlashGame. Mai grele, cu bonus.
--
-- O rundă are cele 10 întrebări obișnuite, din care se face punctajul din 100, și, printre ele, cel
-- mult două speciale. Una nimerită aduce 20 de puncte peste sută. Una greșită nu schimbă nimic: nici
-- punctajul, nici șirul, nici runda fără greșeală, cea care aduce piesele albumului.
--
--   flash_intrebari.special   – întrebarea e specială (o bifează profesorul, în tabelul lui);
--   jocuri_runde.speciale     – care au fost speciale în runda aceasta (`intrebari` le are pe toate);
--   jocuri_runde.total        – câte obișnuite; corecte – câte dintre ele, bune;
--   jocuri_runde.bonus        – punctele aduse de cele speciale;
--   recordul                  – punctajul cu tot cu bonus.
--
-- PORNIREA e acum o singură funcție, și cu cont, și fără: flash_porneste. Cele vechi (flash_incepe,
-- flash_runda) rămân pentru paginile deschise dinainte și dau numai întrebări obișnuite.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

alter table public.flash_intrebari add column if not exists special boolean not null default false;
comment on column public.flash_intrebari.special is 'Mai grea: aduce bonus, iar greșită nu strică punctajul.';

alter table public.jocuri_runde
  add column if not exists speciale uuid[] not null default '{}',
  add column if not exists bonus    smallint not null default 0;
comment on column public.jocuri_runde.speciale is 'FlashGame: întrebările speciale ale rundei. Nu intră în total și nici în corecte.';
comment on column public.jocuri_runde.bonus is 'Puncte peste punctaj, din întrebările speciale.';
grant select (bonus) on public.jocuri_runde to authenticated;

-- ---------------------------------------------------------
-- ALEGEREA întrebărilor: zece obișnuite, ca la 0142 (patru grile, trei completări, trei cu intrus; la
-- „toate”, jumătate gramatică, jumătate text literar; întâi cele nejucate, apoi cele mai demult văzute;
-- din fiecare temă întâi câte una), și p_speciale dintre cele speciale, așezate printre ele: prima după
-- a treia, a patra ori a cincea, a doua după a șaptea, a opta ori a noua. Ultima e mereu una obișnuită.
-- ---------------------------------------------------------
create or replace function public._flash_alege(p_domeniu text, p_vazute uuid[], p_speciale integer)
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  v_toate boolean := p_domeniu is null;
  v_x     integer := 1 + floor(random() * 2)::int;   -- 1 ori 2: completări din gramatică, la „toate”
  v_iese  jsonb;
begin
  with vz as (
    select u.id, min(u.loc) as loc from unnest(p_vazute) with ordinality as u(id, loc) group by u.id
  ), c as (
    select q.id, q.tip, q.tema, q.special,
           case when not v_toate then '' when q.domeniu = 'gramatica' then 'g' else 'l' end as grup,
           coalesce(vz.loc, 0) as vazut, random() as r
      from public.flash_intrebari q
      left join vz on vz.id = q.id
     where q.activ
       and (v_toate or q.domeniu = p_domeniu
            or (p_domeniu = 'literatura' and q.domeniu <> 'gramatica'))
  ), t as (
    select c.*, row_number() over (partition by c.tip, c.tema
                                   order by (c.vazut > 0), c.vazut, c.r) as pe_tema
      from c where not c.special
  ), o as (
    select t.*, row_number() over (partition by t.tip, t.grup
                                   order by (t.vazut > 0), t.pe_tema, t.vazut, t.r) as loc,
           case
             when not v_toate then case t.tip when 'grila' then 4 else 3 end
             when t.tip = 'grila' then 2
             when (t.tip = 'completare') = (t.grup = 'g') then v_x
             else 3 - v_x
           end as cota
      from t
  ), zece as (
    -- dacă dintr-un fel nu sunt destule (profesorul a oprit multe), se umple cu altele
    select id from o order by (loc <= cota) desc, (vazut > 0), vazut, r limit 10
  ), s as (
    select c.*, row_number() over (partition by c.grup order by (c.vazut > 0), c.vazut, c.r) as loc
      from c where c.special
  ), sp as (
    select id from s order by loc, (vazut > 0), vazut, r limit greatest(coalesce(p_speciale, 0), 0)
  ), alese as (
    select id, false as special, row_number() over (order by random()) + 0.0 as loc from zece
    union all
    select x.id, true, x.k * 4 - 0.5 + floor(random() * 3)
      from (select sp.id, row_number() over (order by random()) as k from sp) x
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', q.id, 'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'special', a.special,
           'enunt', q.enunt, 'variante', q.variante) order by a.loc), '[]'::jsonb)
    into v_iese
    from alese a join public.flash_intrebari q on q.id = a.id;
  return v_iese;
end $$;
revoke all on function public._flash_alege(text, uuid[], integer) from public, anon, authenticated;

-- ---------------------------------------------------------
-- PORNIREA. Întoarce { runda, intrebari }: `runda` e numărul sub care se scrie în contul elevului;
-- null fără cont, ori la profesor. Ce a jucat contul, de pe orice dispozitiv, contează înaintea a ce
-- ține minte browserul. O rundă lăsată neterminată de peste o zi își dă locul celei noi.
-- ---------------------------------------------------------
create or replace function public._flash_incepe(p_tema text, p_vazute uuid[], p_ceas integer, p_speciale integer)
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  v_eu       uuid := auth.uid();
  v_ceas     smallint := least(greatest(coalesce(p_ceas, 0), 0), 600);
  v_cont     uuid[];
  v_lista    jsonb;
  v_ids      uuid[];
  v_speciale uuid[];
  v_runda    uuid;
begin
  if v_eu is null or public.is_admin_user() then
    return jsonb_build_object('runda', null, 'intrebari', public._flash_alege(p_tema, coalesce(p_vazute, '{}'), p_speciale));
  end if;

  select coalesce(array_agg(x.id order by x.ultima), '{}') into v_cont
    from (select k.id::uuid as id, max(r.inceputa) as ultima
            from public.jocuri_runde r
           cross join lateral jsonb_object_keys(r.raspunsuri) as k(id)
           where r.user_id = v_eu and r.joc = 'flashgame'
           group by k.id) x;

  v_lista := public._flash_alege(p_tema,
    array(select u.id from unnest(coalesce(p_vazute, '{}')) with ordinality as u(id, loc)
           where u.id not in (select y from unnest(v_cont) y) order by u.loc) || v_cont, p_speciale);
  select array_agg((e.q ->> 'id')::uuid order by e.loc),
         coalesce(array_agg((e.q ->> 'id')::uuid order by e.loc) filter (where (e.q ->> 'special')::boolean), '{}')
    into v_ids, v_speciale
    from jsonb_array_elements(v_lista) with ordinality as e(q, loc);
  if v_ids is null or cardinality(v_ids) = cardinality(v_speciale) then
    return jsonb_build_object('runda', null, 'intrebari', v_lista);
  end if;

  update public.jocuri_runde
     set tema = p_tema, ceas = v_ceas, intrebari = v_ids, speciale = v_speciale, raspunsuri = '{}'::jsonb,
         total = cardinality(v_ids) - cardinality(v_speciale), corecte = 0, bonus = 0, inceputa = now()
   where id = (select r.id from public.jocuri_runde r
                where r.user_id = v_eu and r.joc = 'flashgame'
                  and r.terminata is null and r.inceputa < now() - interval '1 day'
                order by r.inceputa limit 1)
  returning id into v_runda;
  if v_runda is null then
    insert into public.jocuri_runde (user_id, joc, tema, ceas, intrebari, speciale, total)
    values (v_eu, 'flashgame', p_tema, v_ceas, v_ids, v_speciale, cardinality(v_ids) - cardinality(v_speciale))
    returning id into v_runda;
  end if;
  return jsonb_build_object('runda', v_runda, 'intrebari', v_lista);
end $$;
revoke all on function public._flash_incepe(text, uuid[], integer, integer) from public, anon, authenticated;

create or replace function public.flash_porneste(p_tema text default null, p_vazute uuid[] default '{}', p_ceas integer default 0)
returns jsonb
language sql volatile security definer
set search_path = public
as $$ select public._flash_incepe(p_tema, p_vazute, p_ceas, 2) $$;
revoke all on function public.flash_porneste(text, uuid[], integer) from public;
grant execute on function public.flash_porneste(text, uuid[], integer) to anon, authenticated;

-- Pentru paginile deschise dinainte: fără speciale.
create or replace function public.flash_incepe(p_tema text default null, p_vazute uuid[] default '{}', p_ceas integer default 0)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$ begin return public._flash_incepe(p_tema, p_vazute, p_ceas, 0); end $$;
revoke all on function public.flash_incepe(text, uuid[], integer) from public, anon;
grant execute on function public.flash_incepe(text, uuid[], integer) to authenticated;

create or replace function public.flash_runda(p_domeniu text default null, p_vazute uuid[] default '{}')
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$ begin return public._flash_alege(p_domeniu, coalesce(p_vazute, '{}'), 0); end $$;
revoke all on function public.flash_runda(text, uuid[]) from public;
grant execute on function public.flash_runda(text, uuid[]) to anon, authenticated;

-- ---------------------------------------------------------
-- UN RĂSPUNS într-o rundă salvată: ca la 0143, dar o întrebare specială nu intră în `corecte`, ci aduce
-- bonus (20; aceeași cifră e în joc-flash.js). Runda se încheie când s-a răspuns la toate.
-- ---------------------------------------------------------
create or replace function public.flash_raspunde(p_runda uuid, p_id uuid, p_raspuns text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  r     public.jocuri_runde;
  v     jsonb;
  v_dat jsonb;
  v_bun boolean;
begin
  select * into r from public.jocuri_runde
   where id = p_runda and user_id = auth.uid() and joc = 'flashgame'
     for update;
  if not found or p_id <> all (r.intrebari) then
    return public.flash_raspuns(p_id, p_raspuns) || jsonb_build_object('salvat', false);
  end if;

  v_dat := r.raspunsuri -> p_id::text;
  if v_dat is null then
    v := public.flash_raspuns(p_id, p_raspuns);
    if v ? 'error' then
      return v;
    end if;
    v_bun := (v ->> 'bun')::boolean;
    v_dat := jsonb_build_object('r', left(btrim(coalesce(p_raspuns, '')), 60), 't', v -> 'ales', 'bun', v_bun);
    update public.jocuri_runde
       set raspunsuri = raspunsuri || jsonb_build_object(p_id::text, v_dat),
           corecte    = corecte + (v_bun and p_id <> all (speciale))::int,
           bonus      = bonus + case when v_bun and p_id = any (speciale) then 20 else 0 end,
           terminata  = case when (select count(*) from jsonb_object_keys(r.raspunsuri)) + 1 >= cardinality(intrebari) then now() end
     where id = r.id
    returning * into r;
  else
    v := public._flash_verdict(p_id, v_dat ->> 'r') || jsonb_build_object('bun', v_dat -> 'bun');
  end if;

  return v || jsonb_build_object(
    'salvat', true,
    'r', v_dat ->> 'r',
    'final', case when r.terminata is not null then jsonb_build_object(
        'punctaj', r.punctaj, 'corecte', r.corecte, 'bonus', r.bonus,
        'record', (select max(x.punctaj + x.bonus) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.tema is not distinct from r.tema
                      and x.terminata is not null and x.id <> r.id)) end);
end $$;
revoke all on function public.flash_raspunde(uuid, uuid, text) from public, anon;
grant execute on function public.flash_raspunde(uuid, uuid, text) to authenticated;

-- O rundă terminată, recitită: ca la 0143, cu cele speciale însemnate.
create or replace function public.flash_revede(p_runda uuid)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_agg(jsonb_build_object(
           'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'enunt', q.enunt,
           'special', q.id = any (r.speciale),
           'raspuns', public._flash_verdict(q.id, '') ->> 'raspuns',
           'explicatie', q.explicatie,
           'bun', r.raspunsuri -> q.id::text -> 'bun',
           'ales', r.raspunsuri -> q.id::text ->> 't') order by e.loc)
    from public.jocuri_runde r
   cross join lateral unnest(r.intrebari) with ordinality as e(id, loc)
    join public.flash_intrebari q on q.id = e.id
   where r.id = p_runda and r.joc = 'flashgame' and r.terminata is not null
     and (r.user_id = auth.uid() or public.is_admin_user());
$$;
revoke all on function public.flash_revede(uuid) from public, anon;
grant execute on function public.flash_revede(uuid) to authenticated;

-- Ce are elevul la fiecare joc: ca la 0145, cu recordul socotit cu tot cu bonus.
create or replace function public.jocurile_mele()
returns jsonb
language sql stable security invoker
set search_path = public
as $$
  with r as (
    select joc, coalesce(tema, 'toate') as tema, nivel, punctaj, punctaj + bonus as cu_bonus, puncte
      from public.jocuri_runde
     where user_id = (select auth.uid()) and terminata is not null
  )
  select coalesce(jsonb_object_agg(j.joc, jsonb_strip_nulls(jsonb_build_object(
           'runde', j.runde, 'medie', j.medie, 'record', j.record,
           'recorduri', (select jsonb_object_agg(t.tema, t.m)
                           from (select r.tema, max(r.cu_bonus) as m from r where r.joc = j.joc group by r.tema) t),
           'puncte', (select jsonb_object_agg(n.nivel, n.m)
                        from (select r.nivel, max(r.puncte) as m from r
                               where r.joc = j.joc and r.nivel is not null group by r.nivel) n)))), '{}'::jsonb)
    from (select joc, count(*) as runde, round(avg(punctaj)) as medie, max(cu_bonus) as record from r group by joc) j;
$$;
revoke all on function public.jocurile_mele() from public, anon;
grant execute on function public.jocurile_mele() to authenticated;

-- Mai multe întrebări deodată: ca la 0142, cu `special`.
create or replace function public.flash_importa(p_randuri jsonb)
returns integer
language plpgsql volatile security invoker
set search_path = public
as $$
declare v_n integer;
begin
  if not public.is_admin_user() then
    raise exception 'numai profesorul';
  end if;
  insert into public.flash_intrebari as f (nr, tip, domeniu, tema, enunt, variante, corect, raspunsuri, explicatie, special)
  select (r ->> 'nr')::int, r ->> 'tip', r ->> 'domeniu', coalesce(r ->> 'tema', ''), r ->> 'enunt',
         case when r ->> 'tip' = 'completare' then null else r -> 'variante' end,
         case when r ->> 'tip' = 'completare' then null else (r ->> 'corect')::smallint end,
         case when r ->> 'tip' = 'completare' then array(select jsonb_array_elements_text(r -> 'raspunsuri')) else '{}' end,
         coalesce(r ->> 'explicatie', ''), coalesce((r ->> 'special')::boolean, false)
    from jsonb_array_elements(p_randuri) r
  on conflict (nr) do update
     set tip = excluded.tip, domeniu = excluded.domeniu, tema = excluded.tema, enunt = excluded.enunt,
         variante = excluded.variante, corect = excluded.corect, raspunsuri = excluded.raspunsuri,
         explicatie = excluded.explicatie, special = excluded.special, updated_at = now()
   where (f.tip, f.domeniu, f.tema, f.enunt, f.variante, f.corect, f.raspunsuri, f.explicatie, f.special)
         is distinct from (excluded.tip, excluded.domeniu, excluded.tema, excluded.enunt, excluded.variante,
                           excluded.corect, excluded.raspunsuri, excluded.explicatie, excluded.special);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.flash_importa(jsonb) from public, anon;
grant execute on function public.flash_importa(jsonb) to authenticated;
