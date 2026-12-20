-- =========================================================
-- 0155 · PUTERILE din jocuri: 50:50, timpul înghețat și scutul.
--
-- Se câștigă cu răspunsuri bune la rând și se folosesc în aceeași rundă:
--   VerbGame:  la 3 la rând (punctele trec la ×2) un 50:50, la 6 (×3) timpul înghețat, la 10 (×4) un scut;
--   FlashGame: la 3, la 5 și la 8 la rând (când intră câte un instrument nou), aceleași.
-- După o greșeală șirul o ia de la capăt, deci se pot câștiga din nou. Unde una n-ar avea rost, vine alta:
-- fără cronometru, în loc de timpul înghețat, un 50:50; cu numai două variante (VerbGame, Greu), în loc de
-- 50:50, timpul înghețat ori, fără cronometru, un scut. (_joc_putere_noua)
--
--   50:50     ascunde variante greșite, până rămân două. Le alege serverul: pagina nu știe care e cea bună.
--   timpul    cronometrul stă 10 secunde. Ele nu se socotesc nici la punctele de viteză (0154).
--   scutul    stă pregătit până la prima greșeală. La VerbGame păstrează viața și șirul. La FlashGame dă a doua
--             încercare, fără să spună care era răspunsul; dacă nimerești, vin punctele (fără scântei) și șirul
--             merge mai departe. Greșeala rămâne greșeală: runda nu mai e „fără nicio greșeală”, deci nu aduce
--             piesele ei. La FlashGame nu se folosește când a trecut timpul și nici la întrebările speciale, unde
--             o greșeală oricum nu schimbă nimic.
--
-- CINE ȚINE SOCOTEALA: serverul, la rundele din cont, în jocuri_runde.puteri:
--   { "j": 1, "t": 0, "s": 1,                                   câte are din fiecare
--     "sir": 4,                                                 (FlashGame) câte răspunsuri bune la rând
--     "acum": { "loc": 3, "j": [0, 2], "t": "…", "r1": "2" } }  ce s-a folosit la întrebarea deschisă
-- Răspunsul scris în `raspunsuri` ține minte și ce s-a folosit la el: pj (variantele ascunse), pt (milisecundele
-- înghețate), ps (scutul; la FlashGame, prima încercare), pc (puterea câștigată cu el).
-- jocuri_runde.scutite: câte greșeli a apărat scutul.
--
-- Puterile sunt numai ale paginilor noi, care trimit { "puteri": true } (flash_da, verb_da). Paginile deschise
-- dinainte joacă mai departe ca până acum. Fără cont (și la profesor) socoteala o ține jocul, după aceeași
-- regulă; serverul spune numai ce variante se pot ascunde (flash_jumatate, verb_jumatate) și, la scut, dacă
-- prima încercare e bună (flash_incearca), fără să numere.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

alter table public.jocuri_runde
  add column if not exists puteri  jsonb    not null default '{}'::jsonb,
  add column if not exists scutite smallint not null default 0;
comment on column public.jocuri_runde.puteri  is 'Puterile rundei (0155): câte are, șirul la FlashGame și ce s-a folosit la întrebarea deschisă.';
comment on column public.jocuri_runde.scutite is 'Câte greșeli a apărat scutul (0155). Cu una, runda nu mai e fără greșeală.';
grant select (scutite) on public.jocuri_runde to authenticated;

-- ---------------------------------------------------------
-- Ce putere aduce al p_sir-lea răspuns bun la rând; null = niciuna. p_cate: câte variante are o întrebare.
-- ---------------------------------------------------------
create or replace function public._joc_putere_noua(p_joc text, p_ceas integer, p_cate integer, p_sir integer)
returns text
language sql immutable
set search_path = public
as $$
  select case
           when x.ce = 'j' and p_cate < 3 then case when p_ceas > 0 then 't' else 's' end
           when x.ce = 't' and p_ceas = 0 then case when p_cate >= 3 then 'j' else 's' end
           else x.ce end
    from (select case when p_joc = 'verbgame' then case p_sir when 3 then 'j' when 6 then 't' when 10 then 's' end
                      else case p_sir when 3 then 'j' when 5 then 't' when 8 then 's' end end as ce) x;
$$;
revoke all on function public._joc_putere_noua(text, integer, integer, integer) from public, anon, authenticated;

-- Câte are, din fiecare.
create or replace function public._joc_puteri(p jsonb)
returns jsonb
language sql immutable
set search_path = public
as $$
  select jsonb_build_object('j', coalesce((p ->> 'j')::int, 0), 't', coalesce((p ->> 't')::int, 0), 's', coalesce((p ->> 's')::int, 0));
$$;
revoke all on function public._joc_puteri(jsonb) from public, anon, authenticated;

-- Câte milisecunde a stat înghețat cronometrul întrebării p_loc (cel mult 10 000).
create or replace function public._joc_inghetat(r public.jocuri_runde, p_loc integer)
returns integer
language sql stable
set search_path = public
as $$
  select case when (r.puteri -> 'acum' ->> 'loc')::int = p_loc and r.puteri -> 'acum' ? 't'
              then least(10000, greatest(0, extract(epoch from now() - (r.puteri -> 'acum' ->> 't')::timestamptz) * 1000))::int
              else 0 end;
$$;
revoke all on function public._joc_inghetat(public.jocuri_runde, integer) from public, anon, authenticated;

-- Cât a durat (0154), fără secundele înghețate.
create or replace function public._joc_masurat(r public.jocuri_runde, p_loc integer, p_ms integer)
returns integer
language sql stable
set search_path = public
as $$
  select case when p_ms is null then null else least(3600000, greatest(0, p_ms,
           (extract(epoch from now() - coalesce(r.aratata, r.inceputa)) * 1000)::bigint
           - case when r.aratat = p_loc then 2000 else 8000 end
           - public._joc_inghetat(r, p_loc)))::int end;
$$;
revoke all on function public._joc_masurat(public.jocuri_runde, integer, integer) from public, anon, authenticated;

-- ---------------------------------------------------------
-- O putere folosită la întrebarea p_loc (de la 1), cea de pe ecran: 'j' (50:50) ori 't' (timpul).
-- { ok, ascunse: [variantele de ascuns, în ordinea serverului], puteri } ori { error }.
-- A doua cerere pentru același lucru întoarce același răspuns și nu mai ia nimic.
-- ---------------------------------------------------------
create or replace function public.joc_putere(p_runda uuid, p_loc integer, p_ce text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  r         public.jocuri_runde;
  q         jsonb;
  v_id      uuid;
  v_bun     integer;
  v_cate    integer;
  v_incerc  integer;
  v_acum    jsonb;
  v_ascunse jsonb;
begin
  select * into r from public.jocuri_runde where id = p_runda and user_id = auth.uid() for update;
  if not found or r.terminata is not null then
    return jsonb_build_object('error', 'runda');
  end if;
  if p_ce is null or p_ce not in ('j', 't') then
    return jsonb_build_object('error', 'putere');
  end if;
  if r.joc = 'verbgame' then
    q := r.verbe -> (p_loc - 1);
    if q is null or p_loc < 1 or r.raspunsuri ? p_loc::text
       or p_loc <> (select count(*) from jsonb_object_keys(r.raspunsuri)) + 1 then
      return jsonb_build_object('error', 'loc');
    end if;
  else
    v_id := r.intrebari[p_loc];
    if v_id is null or r.raspunsuri ? v_id::text then
      return jsonb_build_object('error', 'loc');
    end if;
  end if;

  v_acum := case when (r.puteri -> 'acum' ->> 'loc')::int = p_loc then r.puteri -> 'acum'
                 else jsonb_build_object('loc', p_loc) end;
  if v_acum ? p_ce then
    return jsonb_build_object('ok', true, 'ascunse', v_acum -> 'j', 'puteri', public._joc_puteri(r.puteri));
  end if;
  if coalesce((r.puteri ->> p_ce)::int, 0) < 1 then
    return jsonb_build_object('error', 'nu-are');
  end if;

  if p_ce = 't' then
    if r.ceas = 0 then
      return jsonb_build_object('error', 'fara-ceas');
    end if;
    v_acum := v_acum || jsonb_build_object('t', now());
  else
    if r.joc = 'verbgame' then
      select f.cod into v_bun from public.verb_forme f where f.id = (q ->> 'f')::int % 100000;
      select coalesce(jsonb_agg(x.k - 1), '[]'::jsonb) into v_ascunse from (
        select e.k from jsonb_array_elements_text(q -> 'v') with ordinality as e(c, k)
         where e.c::int is distinct from v_bun
         order by random() limit greatest(jsonb_array_length(q -> 'v') - 2, 0)) x;
    else
      select x.corect, case when x.tip = 'completare' then 0 else jsonb_array_length(x.variante) end
        into v_bun, v_cate
        from public.flash_intrebari x where x.id = v_id;
      -- după scut, varianta încercată e deja stinsă: se ascund numai dintre celelalte
      v_incerc := case when coalesce(v_acum ->> 'r1', '') ~ '^[0-9]$' then (v_acum ->> 'r1')::int end;
      select coalesce(jsonb_agg(x.k), '[]'::jsonb) into v_ascunse from (
        select k from generate_series(0, v_cate - 1) k
         where k is distinct from v_bun and k is distinct from v_incerc
         order by random() limit greatest(v_cate - 2 - (v_incerc is not null)::int, 0)) x;
    end if;
    if jsonb_array_length(v_ascunse) = 0 then
      return jsonb_build_object('error', 'nu-se-poate');
    end if;
    v_acum := v_acum || jsonb_build_object('j', v_ascunse);
  end if;

  update public.jocuri_runde
     set puteri = puteri || jsonb_build_object(p_ce, (puteri ->> p_ce)::int - 1, 'acum', v_acum)
   where id = r.id
  returning * into r;
  return jsonb_build_object('ok', true, 'ascunse', v_acum -> 'j', 'puteri', public._joc_puteri(r.puteri));
end $$;
revoke all on function public.joc_putere(uuid, integer, text) from public, anon;
grant execute on function public.joc_putere(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------
-- FĂRĂ CONT: ce variante se pot ascunde la un 50:50 și dacă prima încercare de după scut e bună. Nu numără
-- nimic și nu spun nimic din ce n-ar spune deja flash_raspuns ori verb_raspuns.
-- ---------------------------------------------------------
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
   where q.id = p_id and q.tip <> 'completare';
$$;
revoke all on function public.flash_jumatate(uuid, text) from public;
grant execute on function public.flash_jumatate(uuid, text) to anon, authenticated;

create or replace function public.flash_incearca(p_id uuid, p_raspuns text)
returns jsonb
language sql stable security definer
set search_path = public
as $$ select jsonb_build_object('bun', (public._flash_verdict(p_id, p_raspuns) ->> 'bun')::boolean) $$;
revoke all on function public.flash_incearca(uuid, text) from public;
grant execute on function public.flash_incearca(uuid, text) to anon, authenticated;

-- p_variante: cum le are pagina (căsuțe, ori forme la verbul de aur).
create or replace function public.verb_jumatate(p_id integer, p_aur boolean, p_variante jsonb)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_cod integer;
  v_bun text;
begin
  if jsonb_typeof(p_variante) is distinct from 'array' or jsonb_array_length(p_variante) not between 3 and 4 then
    return jsonb_build_object('ascunse', '[]'::jsonb);
  end if;
  select f.cod, case when p_aur then public._verb_text(public._verb_aratat(v.forme, f.cod, p_id), f.cod, true) else f.cod::text end
    into v_cod, v_bun
    from public.verb_forme f join public.verb_verbe v on v.id = f.verb
   where f.id = p_id % 100000;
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

-- ---------------------------------------------------------
-- PIESELE: o rundă cu o greșeală apărată de scut nu mai e fără greșeală (ca la 0154, plus `scutite`).
-- ---------------------------------------------------------
create or replace function public._puzzle_da()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  i      public.puzzle_imagini;
  v_cate integer;
begin
  -- două runde terminate deodată, în două file, nu primesc aceleași piese și nu umplu de două ori rezervorul
  perform pg_advisory_xact_lock(hashtextextended('puzzle:' || new.user_id, 0));
  v_cate := case when new.corecte = new.total and new.scutite = 0 then public._puzzle_cate(new.joc, new.nivel, new.ceas) else 0 end
            + (public._rezervor(new) ->> 'piese')::int;
  for k in 1 .. v_cate loop
    select x.* into i
      from public.puzzle_imagini x
     cross join lateral (select count(*) as are from public.puzzle_piese p where p.user_id = new.user_id and p.imagine = x.id) n
     where n.are < x.coloane * x.randuri and (x.activ or n.are > 0)
     order by (n.are = 0), x.ordine, x.id
     limit 1;
    exit when i.id is null; -- le are pe toate
    insert into public.puzzle_piese (user_id, imagine, piesa, runda)
    select new.user_id, i.id, g, case when k = 1 then new.id end
      from generate_series(0, i.coloane * i.randuri - 1) g
     where not exists (select 1 from public.puzzle_piese p where p.user_id = new.user_id and p.imagine = i.id and p.piesa = g)
     order by random()
     limit 1
    on conflict do nothing;
  end loop;
  return null;
exception when others then
  raise warning 'puzzle: %', sqlerrm; -- fără piese, dar răspunsul elevului rămâne scris
  return null;
end $$;
revoke all on function public._puzzle_da() from public, anon, authenticated;

create or replace trigger puzzle_da
  after update of terminata on public.jocuri_runde
  for each row when (old.terminata is null and new.terminata is not null)
  execute function public._puzzle_da();

-- ---------------------------------------------------------
-- FLASHGAME: pornirea (ca la 0154, cu puterile puse la zero) și răspunsul.
-- ---------------------------------------------------------
create or replace function public._flash_incepe(p_tema text, p_vazute uuid[], p_ceas integer, p_speciale integer)
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  v_eu       uuid := auth.uid();
  v_ceas     smallint := least(greatest(coalesce(p_ceas, 0), 0), 600);
  v_texte    boolean := coalesce(p_speciale, 0) > 0 and v_ceas = 0;
  v_cont     uuid[];
  v_lista    jsonb;
  v_ids      uuid[];
  v_speciale uuid[];
  v_runda    uuid;
begin
  if v_eu is null or public.is_admin_user() then
    return jsonb_build_object('runda', null, 'intrebari', public._flash_alege(p_tema, coalesce(p_vazute, '{}'), p_speciale, v_texte));
  end if;

  select coalesce(array_agg(x.id order by x.ultima), '{}') into v_cont
    from (select k.id::uuid as id, max(r.inceputa) as ultima
            from public.jocuri_runde r
           cross join lateral jsonb_object_keys(r.raspunsuri) as k(id)
           where r.user_id = v_eu and r.joc = 'flashgame'
           group by k.id) x;

  v_lista := public._flash_alege(p_tema,
    array(select u.id from unnest(coalesce(p_vazute, '{}')) with ordinality as u(id, loc)
           where u.id not in (select y from unnest(v_cont) y) order by u.loc) || v_cont, p_speciale, v_texte);
  select array_agg((e.q ->> 'id')::uuid order by e.loc),
         coalesce(array_agg((e.q ->> 'id')::uuid order by e.loc) filter (where (e.q ->> 'special')::boolean), '{}')
    into v_ids, v_speciale
    from jsonb_array_elements(v_lista) with ordinality as e(q, loc);
  if v_ids is null or cardinality(v_ids) = cardinality(v_speciale) then
    return jsonb_build_object('runda', null, 'intrebari', v_lista);
  end if;

  update public.jocuri_runde
     set tema = p_tema, ceas = v_ceas, intrebari = v_ids, speciale = v_speciale, raspunsuri = '{}'::jsonb,
         total = cardinality(v_ids) - cardinality(v_speciale), corecte = 0, bonus = 0, inceputa = now(),
         viteza = 0, aratat = null, aratata = null, puteri = '{}'::jsonb, scutite = 0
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

-- Un răspuns într-o rundă salvată (ca la 0154), cu puterile. p_cu: { "ms": cât a durat, "puteri": true }.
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
begin
  select * into r from public.jocuri_runde
   where id = p_runda and user_id = auth.uid() and joc = 'flashgame'
     for update;
  if not found or p_id <> all (r.intrebari) then
    return public.flash_raspuns(p_id, p_raspuns) || jsonb_build_object('salvat', false);
  end if;

  v_dat := r.raspunsuri -> p_id::text;
  if v_dat is null then
    v := public._flash_verdict(p_id, p_raspuns);
    if v is null then
      return jsonb_build_object('error', 'not-available');
    end if;
    v_bun  := (v ->> 'bun')::boolean;
    v_loc  := array_position(r.intrebari, p_id);
    v_acum := case when (r.puteri -> 'acum' ->> 'loc')::int = v_loc then r.puteri -> 'acum' end;
    v_spec := p_id = any (r.speciale);

    if v_acum ? 'r1' then
      -- după scut: aceeași primă încercare, trimisă din nou, primește același răspuns; alta e a doua încercare
      if v_scris = v_acum ->> 'r1' then
        return jsonb_build_object('salvat', true, 'bun', false, 'scut', true, 'incearca', true, 'r', v_scris,
                                  'ales', v -> 'ales', 'puteri', public._joc_puteri(r.puteri));
      end if;
      v_doua := true;
    elsif v_puteri and not v_bun and not v_spec and v_scris <> ''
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
      update public.flash_intrebari set jucate = jucate + 1, corecte = corecte + v_bun::int where id = p_id;
    end if;
    v_ms := public._joc_masurat(r, v_loc, public._joc_ms(p_cu));
    if v_bun and not v_doua then
      v_z := public._joc_viteza(r.joc, r.ceas, v_spec, v_ms);
    end if;
    -- șirul: o greșeală la o întrebare specială nu-l rupe
    v_sir := case when v_bun then coalesce((r.puteri ->> 'sir')::int, 0) + 1
                  when v_spec then coalesce((r.puteri ->> 'sir')::int, 0) else 0 end;
    v_noua := case when v_puteri and v_bun then public._joc_putere_noua(r.joc, r.ceas, 4, v_sir) end;
    v_dat := jsonb_build_object('r', v_scris, 't', v -> 'ales', 'bun', v_bun, 'z', v_z)
             || jsonb_strip_nulls(jsonb_build_object('ms', v_ms, 'pj', v_acum -> 'j',
                  'pt', case when v_acum ? 't' then public._joc_inghetat(r, v_loc) end,
                  'ps', v_acum -> 'r1', 'pc', v_noua));
    update public.jocuri_runde
       set raspunsuri = raspunsuri || jsonb_build_object(p_id::text, v_dat),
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
    v := public._flash_verdict(p_id, v_dat ->> 'r') || jsonb_build_object('bun', v_dat -> 'bun');
  end if;

  return v || jsonb_build_object(
    'salvat', true,
    'r', v_dat ->> 'r',
    'z', coalesce((v_dat ->> 'z')::int, 0),
    'putere', v_dat -> 'pc',
    'scut', v_dat ? 'ps',
    'puteri', public._joc_puteri(r.puteri),
    'final', case when r.terminata is not null then jsonb_build_object(
        'punctaj', r.punctaj, 'corecte', r.corecte, 'bonus', r.bonus, 'viteza', r.viteza, 'scutite', r.scutite,
        'rezervor', public._rezervor(r),
        'record', (select max(x.punctaj + x.bonus + x.viteza) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.tema is not distinct from r.tema
                      and x.terminata is not null and x.id <> r.id)) end);
end $$;
revoke all on function public._flash_da(uuid, uuid, text, jsonb) from public, anon, authenticated;

-- Numele de la 0154 rămân, pentru paginile deschise dinainte: fără puteri.
create or replace function public._flash_raspunde(p_runda uuid, p_id uuid, p_raspuns text, p_ms integer)
returns jsonb
language sql volatile
set search_path = public
as $$ select public._flash_da(p_runda, p_id, p_raspuns, case when p_ms is not null then jsonb_build_object('ms', p_ms) end) $$;
revoke all on function public._flash_raspunde(uuid, uuid, text, integer) from public, anon, authenticated;

create or replace function public.flash_da(p_runda uuid, p_id uuid, p_raspuns text, p_cu jsonb default '{}')
returns jsonb
language sql volatile security definer
set search_path = public
as $$ select public._flash_da(p_runda, p_id, p_raspuns, p_cu) $$;
revoke all on function public.flash_da(uuid, uuid, text, jsonb) from public, anon;
grant execute on function public.flash_da(uuid, uuid, text, jsonb) to authenticated;

-- ---------------------------------------------------------
-- VERBGAME: pornirea (ca la 0154, cu puterile puse la zero) și răspunsul.
-- ---------------------------------------------------------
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
         total = jsonb_array_length(v_verbe), corecte = 0, puncte = 0, vieti = 3, inceputa = now(),
         viteza = 0, aratat = null, aratata = null, puteri = '{}'::jsonb, scutite = 0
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

-- Un răspuns într-o rundă salvată (ca la 0154), cu puterile. Scutul păstrează viața și șirul.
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
    v := public._verb_verdict((q ->> 'f')::int, q ? 'a', case when p_ales >= 0 then (q -> 'v' ->> p_ales)::int end);
    v_bun := (v ->> 'bun')::boolean;
    v_vieti := r.vieti;
    v_ms := public._joc_masurat(r, p_loc, public._joc_ms(p_cu));
    v_sir := coalesce((r.raspunsuri -> v_cate::text ->> 's')::int, 0);
    if v_bun then
      v_sir := v_sir + 1;
      v_p := public._verb_puncte(r.nivel, r.ceas, v_sir, q ? 'a');
      v_z := public._joc_viteza(r.joc, r.ceas, false, v_ms);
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
              'ps', case when v_scut then true end, 'pc', v_noua));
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
    'putere', d -> 'pc', 'scut', d ? 'ps', 'puteri', public._joc_puteri(r.puteri),
    'puncte', (select sum((x.value ->> 'p')::int + coalesce((x.value ->> 'z')::int, 0)) from jsonb_each(r.raspunsuri) x where x.key::int <= p_loc),
    'final', case when r.terminata is not null then jsonb_build_object(
        'puncte', r.puncte, 'bonus', r.vieti * r.nivel * 50, 'viteza', r.viteza, 'corecte', r.corecte, 'punctaj', r.punctaj,
        'scutite', r.scutite, 'rezervor', public._rezervor(r),
        'record', (select max(x.puncte) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.nivel = r.nivel
                      and x.terminata is not null and x.id <> r.id)) end);
end $$;
revoke all on function public._verb_da(uuid, integer, integer, jsonb) from public, anon, authenticated;

create or replace function public._verb_raspunde(p_runda uuid, p_loc integer, p_ales integer, p_ms integer)
returns jsonb
language sql volatile
set search_path = public
as $$ select public._verb_da(p_runda, p_loc, p_ales, case when p_ms is not null then jsonb_build_object('ms', p_ms) end) $$;
revoke all on function public._verb_raspunde(uuid, integer, integer, integer) from public, anon, authenticated;

create or replace function public.verb_da(p_runda uuid, p_loc integer, p_ales integer, p_cu jsonb default '{}')
returns jsonb
language sql volatile security definer
set search_path = public
as $$ select public._verb_da(p_runda, p_loc, p_ales, p_cu) $$;
revoke all on function public.verb_da(uuid, integer, integer, jsonb) from public, anon;
grant execute on function public.verb_da(uuid, integer, integer, jsonb) to authenticated;

-- ---------------------------------------------------------
-- O rundă terminată, recitită: ca la 0154, plus puterile folosite la fiecare răspuns.
-- ---------------------------------------------------------
create or replace function public.flash_revede(p_runda uuid)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_agg(jsonb_build_object(
           'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'text', q.text_id, 'enunt', q.enunt,
           'special', q.id = any (r.speciale),
           'raspuns', public._flash_verdict(q.id, '') ->> 'raspuns',
           'explicatie', q.explicatie,
           'bun', r.raspunsuri -> q.id::text -> 'bun',
           'ms', r.raspunsuri -> q.id::text -> 'ms',
           'z', r.raspunsuri -> q.id::text -> 'z',
           'pj', r.raspunsuri -> q.id::text -> 'pj', 'pt', r.raspunsuri -> q.id::text -> 'pt',
           'ps', r.raspunsuri -> q.id::text -> 'ps', 'pc', r.raspunsuri -> q.id::text -> 'pc',
           'ales', r.raspunsuri -> q.id::text ->> 't') order by e.loc)
    from public.jocuri_runde r
   cross join lateral unnest(r.intrebari) with ordinality as e(id, loc)
    join public.flash_intrebari q on q.id = e.id
   where r.id = p_runda and r.joc = 'flashgame' and r.terminata is not null
     and (r.user_id = auth.uid() or public.is_admin_user());
$$;
revoke all on function public.flash_revede(uuid) from public, anon;
grant execute on function public.flash_revede(uuid) to authenticated;

create or replace function public.verb_revede(p_runda uuid)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_agg((public._verb_verdict((e.q ->> 'f')::int, e.q ? 'a', (d.d ->> 'c')::int) - 'rand')
           || jsonb_build_object('id', (e.q ->> 'f')::int, 'aur', e.q ? 'a', 'bun', d.d -> 'bun', 'p', d.d -> 'p', 'ms', d.d -> 'ms', 'z', d.d -> 'z',
                                'pj', d.d -> 'pj', 'pt', d.d -> 'pt', 'ps', d.d -> 'ps', 'pc', d.d -> 'pc')
           order by e.loc)
    from public.jocuri_runde r
   cross join lateral jsonb_array_elements(r.verbe) with ordinality as e(q, loc)
   cross join lateral (select r.raspunsuri -> e.loc::text as d) d
   where r.id = p_runda and r.joc = 'verbgame' and r.terminata is not null and d.d is not null
     and (r.user_id = auth.uid() or public.is_admin_user());
$$;
revoke all on function public.verb_revede(uuid) from public, anon;
grant execute on function public.verb_revede(uuid) to authenticated;
