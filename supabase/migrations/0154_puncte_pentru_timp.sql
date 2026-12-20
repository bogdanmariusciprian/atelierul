-- =========================================================
-- Migrarea 0154: PUNCTE PENTRU TIMPUL RĂMAS și rezervorul care aduce o piesă pentru album.
--
-- Până acum o rundă perfectă avea mereu același punctaj, deci recordul se oprea repede. De aici înainte
-- fiecare răspuns BUN aduce și puncte de viteză: cu atât mai multe, cu cât a rămas mai mult timp.
--
--   CÂTE (_joc_viteza; aceeași regulă e în jocuri-repo.js):
--     FlashGame   10 la cronometrul de 25 de secunde, 5 la cel de 45, 3 fără cronometru (din 30 de secunde)
--     VerbGame    20 la cronometrul de 15 secunde, 10 la cel de 30, 5 fără cronometru (din 15 secunde)
--   Atât s-ar lua la un răspuns dat într-o clipă. Se scade pe măsură ce trece timpul, până la zero.
--
--   CINE MĂSOARĂ. Pagina spune cât a durat, dar serverul are și ceasul lui: ea îl anunță când se vede
--   întrebarea (joc_arat), iar timpul socotit nu poate fi mai scurt decât cel dintre anunț și răspuns, cu
--   două secunde îngăduite pentru drumul prin rețea. (_joc_masurat)
--
--   REZERVORUL (la FlashGame, borcanul cu scântei). Punctele de viteză se adună de la o rundă la alta, pe
--   fiecare joc. La 100 în FlashGame și la 400 în VerbGame, elevul primește o piesă, oricâte greșeli ar fi
--   avut; restul rămâne pentru următoarea. Intră în rezervor numai rundele cu cel puțin 7 din 10
--   răspunsuri bune: altfel s-ar umple ghicind repede. (_rezervor)
--
--   Piesele pentru rundele fără greșeală rămân cum erau. (_puzzle_cate, 0149)
--
-- RĂSPUNSURILE vin acum prin flash_da și verb_da, cu { "ms": cât a durat }. Cele vechi (flash_raspunde,
-- verb_raspunde) rămân pentru paginile deschise dinainte și nu aduc puncte de viteză.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

alter table public.jocuri_runde
  add column if not exists viteza  smallint not null default 0,
  add column if not exists aratat  smallint,
  add column if not exists aratata timestamptz;
comment on column public.jocuri_runde.viteza  is 'Punctele pentru timpul rămas la răspunsurile bune. La VerbGame sunt cuprinse și în `puncte`.';
comment on column public.jocuri_runde.aratat  is 'A câta întrebare e acum pe ecran; null = încă nu s-a anunțat.';
comment on column public.jocuri_runde.aratata is 'De când e pe ecran; dacă `aratat` e null, când s-a răspuns ultima oară.';
grant select (viteza) on public.jocuri_runde to authenticated;

-- ---------------------------------------------------------
-- Cât aduce un răspuns bun dat în p_ms. null (pagini vechi) = nimic.
-- ---------------------------------------------------------
create or replace function public._joc_viteza(p_joc text, p_ceas integer, p_special boolean, p_ms integer)
returns integer
language sql immutable
set search_path = public
as $$
  select case when p_ms is null then 0 else greatest(0, round(x.m * (1 - p_ms / (x.s * 1000.0)))::int) end
    from (select case when p_joc = 'verbgame' then case when p_ceas = 0 then 15 else p_ceas end
                      when p_ceas = 0 then case when p_special then 45 else 30 end
                      -- la o întrebare specială e de gândit mai mult (ca în joc-flash.js)
                      when p_special then round(p_ceas * 0.16)::int * 10
                      else p_ceas end as s,
                 case when p_joc = 'verbgame' then case when p_ceas = 0 then 5 when p_ceas <= 15 then 20 else 10 end
                      when p_ceas = 0 then 3 when p_ceas <= 25 then 10 else 5 end as m) x;
$$;
revoke all on function public._joc_viteza(text, integer, boolean, integer) from public, anon, authenticated;

-- Milisecundele trimise de pagină. Orice altceva decât un număr = null.
create or replace function public._joc_ms(p_cu jsonb)
returns integer
language sql immutable
set search_path = public
as $$ select case when jsonb_typeof(p_cu -> 'ms') = 'number' then least(3600000, greatest(0, (p_cu ->> 'ms')::numeric))::int end $$;
revoke all on function public._joc_ms(jsonb) from public, anon, authenticated;

-- Cât a durat: ce spune pagina, dar nu mai puțin decât a măsurat serverul. Dacă anunțul s-a pierdut pe
-- drum, se socotește de la răspunsul dinainte, cu opt secunde îngăduite (trecerea și strigătele).
create or replace function public._joc_masurat(r public.jocuri_runde, p_loc integer, p_ms integer)
returns integer
language sql stable
set search_path = public
as $$
  select case when p_ms is null then null else least(3600000, greatest(0, p_ms,
           (extract(epoch from now() - coalesce(r.aratata, r.inceputa)) * 1000)::bigint
           - case when r.aratat = p_loc then 2000 else 8000 end))::int end;
$$;
revoke all on function public._joc_masurat(public.jocuri_runde, integer, integer) from public, anon, authenticated;

-- Întrebarea (de la 1) tocmai a apărut pe ecran. Contează numai primul anunț de după fiecare răspuns.
create or replace function public.joc_arat(p_runda uuid, p_loc integer)
returns void
language sql volatile security definer
set search_path = public
as $$
  update public.jocuri_runde set aratat = p_loc, aratata = now()
   where id = p_runda and user_id = auth.uid() and terminata is null and aratat is null and p_loc between 1 and 100;
$$;
revoke all on function public.joc_arat(uuid, integer) from public, anon;
grant execute on function public.joc_arat(uuid, integer) to authenticated;

-- ---------------------------------------------------------
-- REZERVORUL
-- ---------------------------------------------------------
create or replace function public._rezervor_cat(p_joc text)
returns integer
language sql immutable
set search_path = public
as $$ select case p_joc when 'verbgame' then 400 else 100 end $$;
revoke all on function public._rezervor_cat(text) from public, anon;
grant execute on function public._rezervor_cat(text) to authenticated; -- o cheamă jocurile_mele, cu drepturile elevului

-- Ce face o rundă terminată cu rezervorul jocului ei: `inainte` (cât era în el), `plus` (cât a intrat),
-- `din` (cât încape), `piese` (de câte ori s-a umplut), `intra` (a avut destule răspunsuri bune?).
create or replace function public._rezervor(r public.jocuri_runde)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object('din', c.din, 'intra', c.intra, 'inainte', a.n % c.din, 'plus', c.plus,
                            'piese', (a.n + c.plus) / c.din - a.n / c.din)
    from (select public._rezervor_cat(r.joc) as din, r.corecte * 10 >= r.total * 7 as intra,
                 case when r.corecte * 10 >= r.total * 7 then r.viteza else 0 end as plus) c
   cross join lateral (
     select coalesce(sum(x.viteza), 0)::int as n from public.jocuri_runde x
      where x.user_id = r.user_id and x.joc = r.joc and x.terminata is not null and x.id <> r.id
        and x.corecte * 10 >= x.total * 7) a;
$$;
revoke all on function public._rezervor(public.jocuri_runde) from public, anon, authenticated;

-- Piesele, la sfârșitul unei runde: ca la 0149 pentru cea fără greșeală, plus câte una de fiecare dată
-- când s-a umplut rezervorul.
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
  v_cate := case when new.corecte = new.total then public._puzzle_cate(new.joc, new.nivel, new.ceas) else 0 end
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
-- FLASHGAME: pornirea (ca la 0152, cu măsurătorile puse la zero) și răspunsul.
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
         viteza = 0, aratat = null, aratata = null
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

-- Un răspuns într-o rundă salvată: ca la 0151, plus `ms` (cât a durat) și `z` (punctele de viteză).
create or replace function public._flash_raspunde(p_runda uuid, p_id uuid, p_raspuns text, p_ms integer)
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  r     public.jocuri_runde;
  v     jsonb;
  v_dat jsonb;
  v_bun boolean;
  v_ms  integer;
  v_z   integer := 0;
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
    v_ms := public._joc_masurat(r, array_position(r.intrebari, p_id), p_ms);
    if v_bun then
      v_z := public._joc_viteza(r.joc, r.ceas, p_id = any (r.speciale), v_ms);
    end if;
    v_dat := jsonb_build_object('r', left(btrim(coalesce(p_raspuns, '')), 60), 't', v -> 'ales', 'bun', v_bun, 'z', v_z)
             || jsonb_strip_nulls(jsonb_build_object('ms', v_ms));
    update public.jocuri_runde
       set raspunsuri = raspunsuri || jsonb_build_object(p_id::text, v_dat),
           corecte    = corecte + (v_bun and p_id <> all (speciale))::int,
           bonus      = bonus + case when v_bun and p_id = any (speciale) then 20 else 0 end,
           viteza     = viteza + v_z,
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
    'final', case when r.terminata is not null then jsonb_build_object(
        'punctaj', r.punctaj, 'corecte', r.corecte, 'bonus', r.bonus, 'viteza', r.viteza, 'rezervor', public._rezervor(r),
        'record', (select max(x.punctaj + x.bonus + x.viteza) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.tema is not distinct from r.tema
                      and x.terminata is not null and x.id <> r.id)) end);
end $$;
revoke all on function public._flash_raspunde(uuid, uuid, text, integer) from public, anon, authenticated;

-- `p_cu`: { "ms": câte milisecunde a stat întrebarea pe ecran }.
create or replace function public.flash_da(p_runda uuid, p_id uuid, p_raspuns text, p_cu jsonb default '{}')
returns jsonb
language sql volatile security definer
set search_path = public
as $$ select public._flash_raspunde(p_runda, p_id, p_raspuns, public._joc_ms(p_cu)) $$;
revoke all on function public.flash_da(uuid, uuid, text, jsonb) from public, anon;
grant execute on function public.flash_da(uuid, uuid, text, jsonb) to authenticated;

create or replace function public.flash_raspunde(p_runda uuid, p_id uuid, p_raspuns text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$ begin return public._flash_raspunde(p_runda, p_id, p_raspuns, null); end $$;
revoke all on function public.flash_raspunde(uuid, uuid, text) from public, anon;
grant execute on function public.flash_raspunde(uuid, uuid, text) to authenticated;

-- ---------------------------------------------------------
-- VERBGAME: pornirea (ca la 0147) și răspunsul.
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
         viteza = 0, aratat = null, aratata = null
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

-- Un răspuns într-o rundă salvată: ca la 0145, plus `ms` și `z`. Punctele de viteză nu se înmulțesc cu șirul
-- și nici cu verbul de aur: se adună la punctele rundei așa cum sunt.
create or replace function public._verb_raspunde(p_runda uuid, p_loc integer, p_ales integer, p_ms integer)
returns jsonb
language plpgsql volatile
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
  v_ms    integer;
  v_z     integer := 0;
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
    v_ms := public._joc_masurat(r, p_loc, p_ms);
    if v_bun then
      v_sir := coalesce((r.raspunsuri -> v_cate::text ->> 's')::int, 0) + 1;
      v_p := public._verb_puncte(r.nivel, r.ceas, v_sir, q ? 'a');
      v_z := public._joc_viteza(r.joc, r.ceas, false, v_ms);
      v_viata := q ? 'a' and v_vieti < 3;
      v_vieti := v_vieti + v_viata::int;
    else
      v_vieti := v_vieti - 1;
    end if;
    v_gata := v_vieti = 0 or p_loc = r.total;
    d := jsonb_build_object('r', case when v -> 'ales' <> 'null'::jsonb then p_ales end, 'c', v -> 'ales' -> 'cod',
                            'bun', v_bun, 'p', v_p, 'z', v_z, 's', v_sir, 'v', v_vieti, 'i', v_viata)
         || jsonb_strip_nulls(jsonb_build_object('ms', v_ms));
    update public.jocuri_runde
       set raspunsuri = raspunsuri || jsonb_build_object(p_loc::text, d),
           corecte = corecte + v_bun::int, vieti = v_vieti, viteza = viteza + v_z,
           -- fiecare viață rămasă la capăt aduce cât cinci răspunsuri simple
           puncte = puncte + v_p + v_z + case when v_gata then v_vieti * r.nivel * 50 else 0 end,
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
    'puncte', (select sum((x.value ->> 'p')::int + coalesce((x.value ->> 'z')::int, 0)) from jsonb_each(r.raspunsuri) x where x.key::int <= p_loc),
    'final', case when r.terminata is not null then jsonb_build_object(
        'puncte', r.puncte, 'bonus', r.vieti * r.nivel * 50, 'viteza', r.viteza, 'corecte', r.corecte, 'punctaj', r.punctaj,
        'rezervor', public._rezervor(r),
        'record', (select max(x.puncte) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.nivel = r.nivel
                      and x.terminata is not null and x.id <> r.id)) end);
end $$;
revoke all on function public._verb_raspunde(uuid, integer, integer, integer) from public, anon, authenticated;

create or replace function public.verb_da(p_runda uuid, p_loc integer, p_ales integer, p_cu jsonb default '{}')
returns jsonb
language sql volatile security definer
set search_path = public
as $$ select public._verb_raspunde(p_runda, p_loc, p_ales, public._joc_ms(p_cu)) $$;
revoke all on function public.verb_da(uuid, integer, integer, jsonb) from public, anon;
grant execute on function public.verb_da(uuid, integer, integer, jsonb) to authenticated;

create or replace function public.verb_raspunde(p_runda uuid, p_loc integer, p_ales integer)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$ begin return public._verb_raspunde(p_runda, p_loc, p_ales, null); end $$;
revoke all on function public.verb_raspunde(uuid, integer, integer) from public, anon;
grant execute on function public.verb_raspunde(uuid, integer, integer) to authenticated;

-- ---------------------------------------------------------
-- O rundă terminată, recitită: ca la 0152 și 0145, plus cât a durat fiecare răspuns și ce a adus.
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
           || jsonb_build_object('id', (e.q ->> 'f')::int, 'aur', e.q ? 'a', 'bun', d.d -> 'bun', 'p', d.d -> 'p', 'ms', d.d -> 'ms', 'z', d.d -> 'z')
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
-- Ce are elevul la fiecare joc: ca la 0151, cu recordul socotit și cu viteza, și cu ce e în rezervor:
--   "rezervor": { "are": 64, "din": 100 }
-- ---------------------------------------------------------
create or replace function public.jocurile_mele()
returns jsonb
language sql stable security invoker
set search_path = public
as $$
  with r as (
    select joc, coalesce(tema, 'toate') as tema, nivel, punctaj, puncte,
           punctaj + bonus + case when joc = 'flashgame' then viteza else 0 end as cu_bonus,
           case when corecte * 10 >= total * 7 then viteza else 0 end as strans
      from public.jocuri_runde
     where user_id = (select auth.uid()) and terminata is not null
  )
  select coalesce(jsonb_object_agg(j.joc, jsonb_strip_nulls(jsonb_build_object(
           'runde', j.runde, 'medie', j.medie, 'record', j.record,
           'recorduri', (select jsonb_object_agg(t.tema, t.m)
                           from (select r.tema, max(r.cu_bonus) as m from r where r.joc = j.joc group by r.tema) t),
           'puncte', (select jsonb_object_agg(n.nivel, n.m)
                        from (select r.nivel, max(r.puncte) as m from r
                               where r.joc = j.joc and r.nivel is not null group by r.nivel) n),
           'rezervor', jsonb_build_object('are', j.strans % public._rezervor_cat(j.joc), 'din', public._rezervor_cat(j.joc))))), '{}'::jsonb)
    from (select joc, count(*) as runde, round(avg(punctaj)) as medie, max(cu_bonus) as record, sum(strans)::int as strans from r group by joc) j;
$$;
revoke all on function public.jocurile_mele() from public, anon;
grant execute on function public.jocurile_mele() to authenticated;
