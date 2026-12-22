-- =========================================================
-- 0156_lobby.sql · „Cu colegii”: camere de joc cu un cod din 5 cifre (FlashGame, VerbGame).
--
-- Gazda face o cameră și primește un cod între 10000 și 99999, unic între camerele deschise.
-- Colegii intră din cont, scriind codul. Ceasul, întrebările și punctele le ține baza: pagina
-- primește numai ce se vede (fără id-uri, fără chei), iar răspunsurile se judecă toate odată,
-- când se închide întrebarea. Ordinea variantelor diferă de la un telefon la altul.
--
-- Fără comenzi de ștergere: o cameră nu dispare, se închide, iar ce era secret în ea se golește.
-- Se poate rula de două ori (if not exists, create or replace, politicile în blocuri do).
-- Jocurile de unul singur rămân cum sunt: funcțiile lor doar se cheamă, iar numărătorile
-- jucate/corecte din flash_intrebari și verb_forme doar cresc (o scriere pe întrebare, fără profesor).
-- Proiectul întreg: Diverse/LOBBY-PROIECT.md.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Tabelele
-- ---------------------------------------------------------

-- O cameră: setările, faza, ceasul întrebării de acum și secretele rundei.
create table if not exists public.camere (
  id            uuid primary key default gen_random_uuid(),
  cod           integer not null check (cod between 10000 and 99999),
  joc           text not null check (joc in ('flashgame', 'verbgame')),
  gazda         uuid not null references public.profiles (id) on delete cascade,
  setari        jsonb not null default '{}'::jsonb,
  faza          text not null default 'asteapta' check (faza in ('asteapta', 'joc', 'podium', 'inchisa')),
  runda         smallint not null default 1,          -- a câta rundă în camera asta („Încă o rundă”)
  intreaga      boolean not null default true,        -- false: gazda a oprit-o mai devreme (nu intră în istoric)
  loc           smallint not null default 0,          -- întrebarea de acum, de la 1 la n (0 înainte de prima)
  n             smallint not null default 0,          -- câte întrebări are runda
  deschisa_la   timestamptz,                          -- de când se poate răspunde (după numărătoare)
  termen        timestamptz,                          -- până când (se mai primește o secundă după)
  urmatoarea_la timestamptz,                          -- când trece singură mai departe, după rezultat
  dezvaluita    boolean not null default false,       -- întrebarea `loc` e judecată
  pauza_la      timestamptz,                          -- pauză din clipa asta (null = fără pauză)
  pauza_viu     timestamptz,                          -- ultimul semn de viață al celui care a pus pauza
  incuiata      boolean not null default false,       -- nu mai intră nimeni nou
  nr_ultim      smallint not null default 1,          -- ultimul număr dat unui jucător
  sare          uuid not null default gen_random_uuid(),  -- pentru ordinea variantelor; nu iese din bază
  itemi         jsonb not null default '[]'::jsonb,   -- SECRET: id-urile rundei, în ordine
  arata         jsonb not null default '[]'::jsonb,   -- ce se vede la fiecare întrebare (fără chei, vezi mai jos)
  dezvaluiri    jsonb not null default '[]'::jsonb,   -- verdictele, pe rând, după judecare
  folosite      jsonb not null default '[]'::jsonb,   -- SECRET: id-urile rundelor de dinainte, să nu se repete
  versiune      bigint not null default 1,
  creata_la     timestamptz not null default now(),
  expira        timestamptz not null default now() + interval '45 minutes',
  inchisa_la    timestamptz,
  -- ce vede pagina nu poate purta id-uri ori chei: cu un id, flash_raspuns/verb_raspuns ar spune răspunsul
  constraint camere_arata_curat check (not jsonb_path_exists(arata,
    'lax $.** ? (exists (@.id) || exists (@.nr) || exists (@.corect) || exists (@.raspunsuri) || exists (@.explicatie) || exists (@.f) || exists (@.v))'))
);
comment on table public.camere is 'Camerele „Cu colegii” (0156). itemi, arata, dezvaluiri și folosite se golesc la închidere.';
create unique index if not exists camere_cod_deschis on public.camere (cod) where inchisa_la is null;
create index if not exists camere_cod_inchis on public.camere (cod, inchisa_la);
create index if not exists camere_gazda_la on public.camere (gazda, creata_la desc);
create index if not exists camere_de_inchis on public.camere (expira) where inchisa_la is null;

-- Cine e în cameră. `nr` e mânerul din cameră: pagina nu vede niciodată user_id-ul altuia.
create table if not exists public.camere_jucatori (
  camera     uuid not null references public.camere (id) on delete cascade,
  nr         smallint not null check (nr between 1 and 999),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  nume       text not null check (char_length(nume) between 1 and 40),
  culoare    text not null default '#7c3aed' check (culoare ~ '^#[0-9a-fA-F]{6}$'),
  gazda      boolean not null default false,
  joaca      boolean not null default true,          -- gazda de la tablă doar conduce
  profesor   boolean not null default false,         -- contul profesorului: în afara clasamentului și a numărătorilor
  intrat_la  timestamptz not null default now(),
  vazut_la   timestamptz not null default now(),     -- ultimul semn de viață (scris cel mult o dată la 10 s)
  plecat     boolean not null default false,
  scos       boolean not null default false,
  puncte     integer not null default 0 check (puncte >= 0),
  bune       smallint not null default 0,
  timp       integer not null default 0,             -- milisecundele răspunsurilor bune (la egalitate)
  raspunsuri jsonb not null default '{}'::jsonb,     -- {"<loc>": {"a": varianta, "ms": .., "k": ce a apăsat, "bun": .., "p": ..}}
  primary key (camera, nr),
  unique (camera, user_id)
);
create index if not exists camere_jucatori_eu on public.camere_jucatori (user_id);

-- Soneria: singura tabelă publicată în timp real. N-are nimic de citit, doar „s-a schimbat ceva”.
create table if not exists public.camere_semnal (
  camera   uuid primary key references public.camere (id) on delete cascade,
  versiune bigint not null default 1,
  la       timestamptz not null default now()
);

-- Codurile greșite ale fiecărui cont, din ultimele 24 de ore (cel mult 20 de momente).
create table if not exists public.camere_paza (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  gresite timestamptz[] not null default '{}'
);

-- Istoricul: o rundă întreagă, cu cel puțin doi elevi. Fără recompense.
create table if not exists public.camere_rezultate (
  camera    uuid not null,                           -- fără cheie străină: rămâne și dacă gazda își închide contul
  runda     smallint not null,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  joc       text not null,
  setari    jsonb not null,
  nume      text not null,
  locul     smallint not null,
  jucatori  smallint not null,
  puncte    integer not null,
  bune      smallint not null,
  intrebari smallint not null,
  la        timestamptz not null default now(),
  primary key (camera, runda, user_id)
);
create index if not exists camere_rezultate_eu on public.camere_rezultate (user_id, la desc);

alter table public.camere enable row level security;
alter table public.camere_jucatori enable row level security;
alter table public.camere_semnal enable row level security;
alter table public.camere_paza enable row level security;
alter table public.camere_rezultate enable row level security;
revoke all on public.camere, public.camere_jucatori, public.camere_semnal, public.camere_paza, public.camere_rezultate
  from public, anon, authenticated;
grant select on public.camere_semnal, public.camere_rezultate to authenticated;  -- restul, numai prin funcții

-- ---------------------------------------------------------
-- 2. Ajutoarele mici
-- ---------------------------------------------------------

-- Cine cheamă: numai un cont adevărat (nici nelogat, nici sesiune anonimă).
create or replace function public._camera_eu()
returns uuid
language plpgsql stable
set search_path = public
as $$
declare
  v uuid := auth.uid();
begin
  if v is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'camera:cont' using errcode = '42501';
  end if;
  return v;
end $$;

-- E în camera asta (și nu l-au scos)? O cere politica soneriei, deci rulează ca proprietar.
create or replace function public._camera_e_membru(p_camera uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.camere_jucatori j
                  where j.camera = p_camera and j.user_id = auth.uid() and not j.scos);
$$;

-- Culoarea din profil, dacă e una curată; altfel violetul site-ului.
create or replace function public._camera_culoare(p_user uuid)
returns text
language sql stable
set search_path = public
as $$
  select coalesce((select p.avatar_color from public.profiles p
                    where p.id = p_user and p.avatar_color ~ '^#[0-9a-fA-F]{6}$'), '#7c3aed');
$$;

-- Numele scurt din cameră: „Ana M.”; „Profesor” pentru profesor; „ 2”, „ 3” dacă se repetă.
create or replace function public._camera_nume(p_user uuid, p_camera uuid)
returns text
language plpgsql stable
set search_path = public
as $$
declare
  p      record;
  v_baza text;
  v_nume text;
  v_k    integer := 1;
begin
  select x.role, x.first_name, x.last_name, x.display_name into p from public.profiles x where x.id = p_user;
  if p.role = 'admin' then
    v_baza := 'Profesor';
  else
    v_baza := left(coalesce(nullif(btrim(p.first_name), ''),
                            nullif(split_part(btrim(coalesce(p.display_name, '')), ' ', 1), ''), 'Membru'), 20);
    if nullif(btrim(p.last_name), '') is not null then
      v_baza := v_baza || ' ' || upper(left(btrim(p.last_name), 1)) || '.';
    elsif nullif(btrim(p.first_name), '') is null
          and nullif(split_part(btrim(coalesce(p.display_name, '')), ' ', 2), '') is not null then
      v_baza := v_baza || ' ' || upper(left(split_part(btrim(p.display_name), ' ', 2), 1)) || '.';
    end if;
  end if;
  v_nume := v_baza;
  while exists (select 1 from public.camere_jucatori j where j.camera = p_camera and j.nume = v_nume) loop
    v_k := v_k + 1;
    v_nume := v_baza || ' ' || v_k;
  end loop;
  return v_nume;
end $$;

-- Setările curate ale unei camere. Ce lipsește primește valoarea obișnuită; ce e greșit oprește, tot cu
-- „camera:setari”: și un număr ori un da/nu care nu se poate citi, nu doar unul din afara listei.
create or replace function public._camera_setari(p_joc text, p jsonb)
returns jsonb
language plpgsql stable
set search_path = public
as $$
declare
  v_p    jsonb := case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end;
  v_tema text := nullif(btrim(coalesce(v_p ->> 'tema', '')), '');
  v_pas  text := coalesce(v_p ->> 'pas', 'singur');
  v_sec  integer;
  v_min  boolean;
  v_niv  integer;
  v_cate integer;
begin
  if coalesce(v_p ->> 'secunde', '0') !~ '^[0-9]{1,3}$' or coalesce(v_p ->> 'nivel', '0') !~ '^[0-9]{1,3}$'
     or coalesce(v_p ->> 'cate', '0') !~ '^[0-9]{1,3}$' or coalesce(v_p ->> 'minus', 'true') not in ('true', 'false')
     or v_pas not in ('singur', 'gazda') then
    raise exception 'camera:setari' using errcode = '22023';
  end if;
  v_sec  := coalesce((v_p ->> 'secunde')::int, case when p_joc = 'verbgame' then 15 else 30 end);
  v_min  := coalesce((v_p ->> 'minus')::boolean, true);
  v_niv  := coalesce((v_p ->> 'nivel')::int, 2);
  v_cate := coalesce((v_p ->> 'cate')::int, 10);
  if p_joc = 'flashgame' then
    if v_sec not in (20, 30, 45)
       or (v_tema is not null
           and v_tema not in ('gramatica', 'literatura', 'narativ', 'liric', 'dramatic', 'texte', 'nonliterar', 'redactare')
           and not (v_tema ~ '^text:[a-z0-9-]{2,40}$'
                    and exists (select 1 from public.flash_texte t where t.slug = substr(v_tema, 6) and t.activ))) then
      raise exception 'camera:setari' using errcode = '22023';
    end if;
    return jsonb_build_object('tema', v_tema, 'secunde', v_sec, 'minus', v_min, 'pas', v_pas, 'cate', 10, 'speciale', 2);
  elsif p_joc = 'verbgame' then
    if v_sec not in (10, 15, 20) or v_niv not between 1 and 4 or v_cate not in (10, 20)
       or (v_tema is not null and v_tema not in ('indicativ', 'trecut', 'personale', 'nepersonale')) then
      raise exception 'camera:setari' using errcode = '22023';
    end if;
    if v_tema = 'nepersonale' and v_niv = 4 then
      v_niv := 3;  -- modurile nepersonale n-au persoană (ca `cuBifa` din joc-verb.js)
    end if;
    return jsonb_build_object('tema', v_tema, 'nivel', v_niv, 'secunde', v_sec, 'minus', v_min, 'pas', v_pas, 'cate', v_cate);
  end if;
  raise exception 'camera:joc' using errcode = '22023';
end $$;

-- Un cod nou, la întâmplare, fără părtinire (eșantionare cu respingere). Se cheamă sub blocarea `camere:coduri`.
create or replace function public._camera_cod_nou()
returns integer
language plpgsql volatile
set search_path = public
as $$
declare
  v_b   bytea;
  v_x   integer;
  v_cod integer;
  v_s   text;
begin
  for v_incercare in 1 .. 200 loop
    v_b := uuid_send(gen_random_uuid());
    v_x := (get_byte(v_b, 0) << 16) | (get_byte(v_b, 1) << 8) | get_byte(v_b, 2);  -- 0 .. 16.777.215
    continue when v_x >= 16740000;                                                   -- 186 · 90.000: restul ar strâmba
    v_cod := 10000 + v_x % 90000;
    v_s := v_cod::text;
    continue when replace(v_s, left(v_s, 1), '') = ''                              -- 11111, 22222 …
               or strpos('0123456789', v_s) > 0 or strpos('9876543210', v_s) > 0;  -- 12345, 98765 …
    continue when exists (select 1 from public.camere x where x.cod = v_cod and x.inchisa_la is null);
    continue when v_incercare <= 40
              and exists (select 1 from public.camere x where x.cod = v_cod and x.inchisa_la > now() - interval '24 hours');
    return v_cod;
  end loop;
  raise exception 'camera:fara_cod' using errcode = 'P0001';
end $$;

-- Ordinea variantelor pentru un ecran: aceeași la fiecare cerere, alta de la un jucător la altul.
-- p_cine: numărul jucătorului ori „tabla”. Întoarce indicii canonici, în ordinea de pe ecran.
create or replace function public._camera_ordine(p_sare uuid, p_loc integer, p_cine text, p_n integer)
returns integer[]
language sql immutable
set search_path = public
as $$
  select coalesce(array_agg(k order by md5(p_sare::text || ':' || p_loc::text || ':' || p_cine || ':' || k::text), k), '{}'::integer[])
    from generate_series(0, greatest(p_n, 0) - 1) as k;
$$;

-- Câte secunde are o întrebare.
create or replace function public._camera_secunde(p_joc text, p_setari jsonb, p_q jsonb)
returns integer
language sql immutable
set search_path = public
as $$
  select case
    when p_joc = 'flashgame' then
      case when coalesce((p_q ->> 'special')::boolean, false)
           then least(90, (round((s.baza * 1.5) / 5.0) * 5)::int)
           else s.baza end
    else s.baza + case when coalesce((p_q ->> 'aur')::boolean, false) then 5 else 0 end
                + case when (p_setari ->> 'nivel')::int = 4 then 5 else 0 end
  end
  from (select (p_setari ->> 'secunde')::int
               + case when p_joc = 'flashgame' and p_q ->> 'tip' = 'completare' then 15 else 0 end as baza) as s;
$$;

-- Punctele unui răspuns (secțiunea 7 din proiect).
create or replace function public._camera_puncte(p_bun boolean, p_ms integer, p_secunde integer, p_dublu boolean, p_minus boolean)
returns integer
language sql immutable
set search_path = public
as $$
  select case
    when p_bun is null then 0
    when p_bun then (50 + round(50 * greatest(0.0, least(1.0,
                       1 - greatest(0, coalesce(p_ms, 0) - 1000)::numeric / greatest(1000, p_secunde * 1000 - 1000)))))::int
                    * case when p_dublu then 2 else 1 end
    when p_minus then -10
    else 0 end;
$$;

-- S-a schimbat ceva: versiunea crește, iar soneria sună.
create or replace function public._camera_ating(p_camera uuid)
returns bigint
language plpgsql volatile
set search_path = public
as $$
declare
  v bigint;
begin
  update public.camere set versiune = versiune + 1 where id = p_camera returning versiune into v;
  insert into public.camere_semnal (camera, versiune, la) values (p_camera, v, now())
  on conflict (camera) do update set versiune = excluded.versiune, la = excluded.la;
  return v;
end $$;

-- Închiderea: camera rămâne, secretele ei se golesc, codul se eliberează.
create or replace function public._camera_inchide(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
begin
  update public.camere
     set faza = 'inchisa', inchisa_la = now(),
         itemi = '[]'::jsonb, arata = '[]'::jsonb, dezvaluiri = '[]'::jsonb, folosite = '[]'::jsonb,
         deschisa_la = null, termen = null, urmatoarea_la = null, pauza_la = null, pauza_viu = null
   where id = p_camera and inchisa_la is null;
  if found then
    update public.camere_jucatori set raspunsuri = '{}'::jsonb where camera = p_camera and raspunsuri <> '{}'::jsonb;
    perform public._camera_ating(p_camera);
  end if;
end $$;

-- Au răspuns toți cei care joacă și sunt pe pagină (văzuți în ultimele 30 de secunde)?
create or replace function public._camera_toti(p_camera uuid, p_loc integer)
returns boolean
language sql stable
set search_path = public
as $$
  select count(*) > 0 and count(*) filter (where not (j.raspunsuri ? p_loc::text)) = 0
    from public.camere_jucatori j
   where j.camera = p_camera and j.joaca and not j.plecat and not j.scos
     and j.vazut_la > now() - interval '30 seconds';
$$;

-- Câți au răspuns la întrebarea de acum și câți sunt pe pagină.
create or replace function public._camera_numaratoare(p_camera uuid, p_loc integer)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
           'raspunsuri', count(*) filter (where x.joaca and x.raspunsuri ? p_loc::text),
           'activi', count(*) filter (where x.joaca and x.vazut_la > now() - interval '30 seconds'))
    from public.camere_jucatori x
   where x.camera = p_camera and not x.scos and not x.plecat;
$$;

-- Verbul de aur: forma aleasă (text) → căsuța, preferând-o pe cea bună (exact ca verb_raspuns din 0147).
create or replace function public._camera_verb_celula(p_f integer, p_text text)
returns integer
language sql stable
set search_path = public
as $$
  select w from public.verb_forme f join public.verb_verbe x on x.id = f.verb cross join generate_series(1, 75) w
   where f.id = p_f % 100000 and public._verb_text(public._verb_aratat(x.forme, f.cod, p_f), w, true) = p_text
   order by (w = f.cod) desc, w limit 1;
$$;

-- ---------------------------------------------------------
-- 3. Runda: alcătuirea, judecarea, mersul
-- ---------------------------------------------------------

-- Alcătuiește runda din setări: itemi (secret), arata (ce se vede), sare nouă.
create or replace function public._camera_construieste(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
declare
  c       public.camere;
  v_lista jsonb;
  v_el    jsonb;
  v_ar    jsonb;
  v_itemi jsonb := '[]'::jsonb;
  v_arata jsonb := '[]'::jsonb;
  v_fol   jsonb;
begin
  select * into c from public.camere where id = p_camera;
  if c.joc = 'flashgame' then
    -- p_texte = false: la temele amestecate, o rundă cu ceas nu primește întrebări de text (ca flash_porneste, 0155);
    -- temele „texte” și „text:…” le aduc oricum. `folosite` merge de la cea mai veche la cea mai nouă.
    v_lista := public._flash_alege(c.setari ->> 'tema',
                 coalesce((select array_agg(u.x::uuid order by u.k) from jsonb_array_elements_text(c.folosite) with ordinality as u(x, k)),
                          '{}'::uuid[]),
                 coalesce((c.setari ->> 'speciale')::int, 2), false);
    for v_el in select t.el from jsonb_array_elements(v_lista) with ordinality as t(el, nr_el) order by t.nr_el loop
      v_itemi := v_itemi || jsonb_build_array(jsonb_build_object('id', v_el -> 'id', 'tip', v_el -> 'tip', 'special', v_el -> 'special'));
      v_arata := v_arata || jsonb_build_array(jsonb_build_object(
                   'tip', v_el -> 'tip', 'domeniu', v_el -> 'domeniu', 'tema', v_el -> 'tema', 'text', v_el -> 'text',
                   'special', v_el -> 'special', 'enunt', v_el -> 'enunt', 'variante', v_el -> 'variante',
                   'secunde', public._camera_secunde('flashgame', c.setari, v_el)));
    end loop;
    v_fol := c.folosite || coalesce((select jsonb_agg(t.el -> 'id' order by t.k) from jsonb_array_elements(v_itemi) with ordinality as t(el, k)),
                                    '[]'::jsonb);
  else
    v_lista := public._verb_runda(c.setari ->> 'tema', (c.setari ->> 'nivel')::int,
                 coalesce((select array_agg(u.x::int order by u.k) from jsonb_array_elements_text(c.folosite) with ordinality as u(x, k)),
                          '{}'::integer[]),
                 '{}'::integer[]);
    for v_el in select t.el from jsonb_array_elements(v_lista) with ordinality as t(el, nr_el)
                 where t.nr_el <= (c.setari ->> 'cate')::int order by t.nr_el loop
      v_ar := public._verb_de_aratat(jsonb_build_array(v_el)) -> 0;
      continue when v_ar is null;
      v_itemi := v_itemi || jsonb_build_array(jsonb_build_object('f', v_el -> 'f', 'v', v_el -> 'v', 'a', v_el ? 'a'));
      v_ar := v_ar - 'id' - 'revenit';
      v_arata := v_arata || jsonb_build_array(v_ar || jsonb_build_object('secunde', public._camera_secunde('verbgame', c.setari, v_ar)));
    end loop;
    v_fol := c.folosite || coalesce((select jsonb_agg((t.el ->> 'f')::int % 100000 order by t.k)
                                       from jsonb_array_elements(v_itemi) with ordinality as t(el, k)), '[]'::jsonb);
  end if;
  if jsonb_array_length(v_fol) > 600 then   -- ținem minte numai ultimele 600
    v_fol := (select jsonb_agg(t.el order by t.nr_el) from jsonb_array_elements(v_fol) with ordinality as t(el, nr_el)
               where t.nr_el > jsonb_array_length(v_fol) - 600);
  end if;
  update public.camere
     set itemi = v_itemi, arata = v_arata, n = jsonb_array_length(v_itemi), dezvaluiri = '[]'::jsonb,
         folosite = v_fol, sare = gen_random_uuid(), loc = 0, dezvaluita = false
   where id = p_camera;
end $$;

-- Judecă întrebarea de acum, pentru toți odată. Se cheamă numai sub blocarea exclusivă a camerei.
create or replace function public._camera_judeca(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
declare
  c       public.camere;
  q       jsonb;
  v_ar    jsonb;
  d       jsonb;
  r       record;
  v_cod   integer;
  v_bune  boolean[] := '{}';
  v_bun   boolean;
  v_dublu boolean;
  v_minus boolean;
  v_p     integer;
  v_x     integer := 0;   -- câte răspunsuri se numără (fără profesor)
  v_y     integer := 0;   -- dintre ele, câte bune
begin
  select * into c from public.camere where id = p_camera;
  if not found or c.faza <> 'joc' or c.dezvaluita or c.loc < 1 then return; end if;
  q := c.itemi -> (c.loc - 1);
  v_ar := c.arata -> (c.loc - 1);
  d := case when c.joc = 'flashgame' then public._flash_verdict((q ->> 'id')::uuid, '')
            else public._verb_verdict((q ->> 'f')::int, coalesce((q ->> 'a')::boolean, false), null) end;
  if d is null then
    -- întrebarea nu mai e în bancă: anulată, nimeni nu primește nimic
    update public.camere
       set dezvaluita = true, dezvaluiri = dezvaluiri || '[{"anulata": true}]'::jsonb,
           urmatoarea_la = now() + interval '3 seconds'
     where id = p_camera;
    perform public._camera_ating(p_camera);
    return;
  end if;

  if c.joc = 'flashgame' then
    v_dublu := coalesce((q ->> 'special')::boolean, false);
    v_minus := coalesce((c.setari ->> 'minus')::boolean, true) and q ->> 'tip' <> 'completare' and not v_dublu;
    if q ->> 'tip' <> 'completare' then
      for v_i in 0 .. jsonb_array_length(v_ar -> 'variante') - 1 loop
        v_bune := v_bune || (v_i = (d ->> 'varianta')::int);
      end loop;
    end if;
    d := jsonb_build_object('bun_la', case when q ->> 'tip' <> 'completare' then (d ->> 'varianta')::int end,
                            'raspuns', d -> 'raspuns', 'explicatie', d -> 'explicatie');
  else
    v_cod := (d ->> 'cod')::int;
    v_dublu := coalesce((q ->> 'a')::boolean, false);
    v_minus := coalesce((c.setari ->> 'minus')::boolean, true) and not v_dublu;
    for v_i in 0 .. jsonb_array_length(v_ar -> 'variante') - 1 loop
      v_bune := v_bune || case when v_dublu then public._camera_verb_celula((q ->> 'f')::int, v_ar -> 'variante' ->> v_i) = v_cod
                               else (q -> 'v' ->> v_i)::int = v_cod end;
    end loop;
    d := jsonb_build_object('bun_la', array_position(v_bune, true) - 1,
                            'cod', d -> 'cod', 'forma', d -> 'forma', 'infinitiv', d -> 'infinitiv',
                            'conjugare', d -> 'conjugare', 'rand', d -> 'rand');
  end if;

  for r in select x.nr, x.profesor, x.raspunsuri -> c.loc::text as ras
             from public.camere_jucatori x
            where x.camera = p_camera and x.raspunsuri ? c.loc::text loop
    if c.joc = 'flashgame' and q ->> 'tip' = 'completare' then
      v_bun := coalesce((public._flash_verdict((q ->> 'id')::uuid, r.ras ->> 'a') ->> 'bun')::boolean, false);
    else
      v_bun := coalesce(v_bune[(r.ras ->> 'a')::int + 1], false);
    end if;
    v_p := public._camera_puncte(v_bun, (r.ras ->> 'ms')::int, (v_ar ->> 'secunde')::int, v_dublu, v_minus);
    update public.camere_jucatori
       set puncte = greatest(0, puncte + v_p),
           bune = bune + v_bun::int,
           timp = timp + case when v_bun then (r.ras ->> 'ms')::int else 0 end,
           raspunsuri = jsonb_set(raspunsuri, array[c.loc::text],
                          r.ras || jsonb_build_object('bun', v_bun, 'p', greatest(0, puncte + v_p) - puncte))
     where camera = p_camera and nr = r.nr;
    if not r.profesor then
      v_x := v_x + 1;
      v_y := v_y + v_bun::int;
    end if;
  end loop;

  -- cât de grea e întrebarea, pentru tabelul profesorului: o singură scriere, adunată (numai crește)
  if v_x > 0 then
    if c.joc = 'flashgame' then
      update public.flash_intrebari set jucate = jucate + v_x, corecte = corecte + v_y where id = (q ->> 'id')::uuid;
    else
      update public.verb_forme set jucate = jucate + v_x, corecte = corecte + v_y where id = (q ->> 'f')::int % 100000;
    end if;
  end if;

  update public.camere
     set dezvaluita = true,
         dezvaluiri = dezvaluiri || jsonb_build_array(d),
         urmatoarea_la = now() + case when setari ->> 'pas' = 'gazda' then interval '5 minutes'
                                      when joc = 'verbgame' then interval '7 seconds'
                                      else interval '10 seconds' end
   where id = p_camera;
  perform public._camera_ating(p_camera);
end $$;

-- Pauza se termină: ceasurile se mută cu cât a ținut pauza.
create or replace function public._camera_continua(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
declare
  v_cat interval;
begin
  select now() - x.pauza_la into v_cat from public.camere x where x.id = p_camera and x.pauza_la is not null;
  if v_cat is null then return; end if;
  update public.camere
     set deschisa_la = deschisa_la + v_cat, termen = termen + v_cat, urmatoarea_la = urmatoarea_la + v_cat,
         pauza_la = null, pauza_viu = null,
         expira = least(creata_la + interval '4 hours', expira + v_cat)
   where id = p_camera;
  perform public._camera_ating(p_camera);
end $$;

-- Podiumul: runda s-a încheiat. Istoricul primește runda numai dacă e întreagă și au jucat cel puțin doi elevi.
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
  perform public._camera_ating(p_camera);
end $$;

-- Următoarea întrebare (cu 3 secunde de numărătoare), ori podiumul după ultima.
create or replace function public._camera_urmatoarea(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
declare
  c   public.camere;
  v_l integer;
begin
  select * into c from public.camere where id = p_camera;
  if c.loc >= c.n then
    perform public._camera_podium(p_camera);
    return;
  end if;
  v_l := (c.arata -> c.loc ->> 'secunde')::int;   -- arata[loc] e întrebarea loc + 1
  update public.camere
     set loc = loc + 1, dezvaluita = false,
         deschisa_la = now() + interval '3 seconds',
         termen = now() + interval '3 seconds' + v_l * interval '1 second',
         urmatoarea_la = null
   where id = p_camera;
  perform public._camera_ating(p_camera);
end $$;

-- E ceva de făcut acum în camera asta? (fără blocare: doar se uită)
create or replace function public._camera_e_de_facut(c public.camere)
returns boolean
language plpgsql stable
set search_path = public
as $$
begin
  if c.id is null or c.inchisa_la is not null then return false; end if;
  if c.expira <= now() then return true; end if;
  if c.pauza_la is not null then
    return c.pauza_viu < now() - interval '60 seconds' or c.pauza_la < now() - interval '15 minutes';
  end if;
  if c.faza <> 'joc' then return false; end if;
  if not c.dezvaluita then
    return coalesce(now() > c.termen + interval '1 second', false) or public._camera_toti(c.id, c.loc);
  end if;
  return coalesce(now() >= c.urmatoarea_la, false)
      or (c.setari ->> 'pas' = 'gazda'
          and not exists (select 1 from public.camere_jucatori g
                           where g.camera = c.id and g.gazda and g.vazut_la > now() - interval '60 seconds'));
end $$;

-- Face ce era de făcut (cel mult 4 pași). Se cheamă numai sub blocarea exclusivă a camerei.
create or replace function public._camera_mers(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
declare
  c public.camere;
begin
  for v_pas in 1 .. 4 loop
    select * into c from public.camere where id = p_camera;
    exit when not found or not coalesce(public._camera_e_de_facut(c), false);
    if c.expira <= now() then
      perform public._camera_inchide(p_camera);
      exit;
    elsif c.pauza_la is not null then
      perform public._camera_continua(p_camera);
    elsif not c.dezvaluita then
      perform public._camera_judeca(p_camera);
    else
      perform public._camera_urmatoarea(p_camera);
    end if;
  end loop;
end $$;

-- O întrebare, cum o vede un ecran: variantele în ordinea lui, răspunsul lui, rezultatul (dacă e judecată).
create or replace function public._camera_pas(c public.camere, p_loc integer, p_cine text, p_r jsonb, p_cu_rezultat boolean)
returns jsonb
language plpgsql stable
set search_path = public
as $$
declare
  q      jsonb := c.arata -> (p_loc - 1);
  d      jsonb := c.dezvaluiri -> (p_loc - 1);
  v_ord  integer[];
  v_iese jsonb;
begin
  if q is null then return null; end if;
  if jsonb_typeof(q -> 'variante') = 'array' and jsonb_array_length(q -> 'variante') > 0 then
    v_ord := public._camera_ordine(c.sare, p_loc, p_cine, jsonb_array_length(q -> 'variante'));
    q := jsonb_set(q, '{variante}', (select jsonb_agg(q -> 'variante' -> u.k order by u.i)
                                       from unnest(v_ord) with ordinality as u(k, i)));
  end if;
  v_iese := jsonb_build_object('loc', p_loc, 'intrebare', q, 'ales', p_r -> 'k');
  if p_cu_rezultat and d is not null then
    v_iese := v_iese || jsonb_build_object('rezultat', (d - 'bun_la') || jsonb_build_object(
      'bun_la', case when v_ord is not null and d ->> 'bun_la' is not null
                     then array_position(v_ord, (d ->> 'bun_la')::int) - 1 end,
      'bun', (p_r ->> 'bun')::boolean,
      'puncte', (p_r ->> 'p')::int,
      'cati', case when p_cine = 'tabla' and v_ord is not null then
                (select jsonb_agg((select count(*) from public.camere_jucatori x
                                    where x.camera = c.id and x.raspunsuri -> p_loc::text ->> 'a' = u.k::text) order by u.i)
                   from unnest(v_ord) with ordinality as u(k, i)) end));
  end if;
  return v_iese;
end $$;

-- Starea întreagă a camerei, pentru jucătorul p_nr.
create or replace function public._camera_vedere(p_camera uuid, p_nr smallint)
returns jsonb
language plpgsql stable
set search_path = public
as $$
declare
  c       public.camere;
  j       public.camere_jucatori;
  v_sef   boolean;
  v_cine  text;
  v_faza  text;
  v_iese  jsonb;
  v_top   jsonb;
  v_cati  integer;
  v_locul integer;
begin
  select * into c from public.camere where id = p_camera;
  select * into j from public.camere_jucatori where camera = p_camera and nr = p_nr;
  v_sef := j.gazda or j.profesor;
  v_cine := case when j.gazda and not j.joaca then 'tabla' else j.nr::text end;
  v_faza := case when c.inchisa_la is not null then 'inchisa'
                 when c.faza <> 'joc' then c.faza
                 when c.pauza_la is not null then 'pauza'
                 when now() < c.deschisa_la then 'numaratoare'
                 when not c.dezvaluita then 'intrebare'
                 else 'rezultate' end;
  v_iese := jsonb_build_object(
      'membru', true, 'v', c.versiune, 'acum', now(), 'camera', c.id, 'cod', c.cod, 'joc', c.joc,
      'faza', v_faza, 'runda', c.runda, 'setari', c.setari, 'incuiata', c.incuiata,
      'loc', c.loc, 'n', c.n, 'deschisa_la', c.deschisa_la, 'termen', c.termen, 'urmatoarea_la', c.urmatoarea_la,
      'tabla', v_cine = 'tabla',
      'eu', jsonb_build_object('nr', j.nr, 'nume', j.nume, 'culoare', j.culoare, 'gazda', j.gazda, 'joaca', j.joaca,
                               'profesor', j.profesor, 'plecat', j.plecat, 'puncte', j.puncte, 'bune', j.bune))
    || public._camera_numaratoare(p_camera, c.loc);
  if v_faza = 'inchisa' then return v_iese; end if;

  if c.faza in ('asteapta', 'podium') or v_sef then
    v_iese := v_iese || jsonb_build_object('jucatori', (
      select coalesce(jsonb_agg(jsonb_build_object('nr', x.nr, 'nume', x.nume, 'culoare', x.culoare, 'gazda', x.gazda,
                                                   'joaca', x.joaca, 'activ', x.vazut_la > now() - interval '30 seconds')
                                order by x.nr), '[]'::jsonb)
        from public.camere_jucatori x where x.camera = p_camera and not x.scos and not x.plecat));
  end if;
  if v_sef then
    v_iese := v_iese || jsonb_build_object('scosi', (
      select coalesce(jsonb_agg(jsonb_build_object('nr', x.nr, 'nume', x.nume) order by x.nr), '[]'::jsonb)
        from public.camere_jucatori x where x.camera = p_camera and x.scos));
  end if;

  -- întrebarea vine cu cel mult 3 secunde înainte; pagina o arată exact la deschisa_la
  if v_faza in ('numaratoare', 'intrebare', 'rezultate') and now() >= c.deschisa_la - interval '3 seconds' then
    v_iese := v_iese || jsonb_build_object('pas', public._camera_pas(c, c.loc, v_cine, j.raspunsuri -> c.loc::text, c.dezvaluita));
  end if;

  if v_faza in ('rezultate', 'podium') then
    select coalesce(jsonb_agg(jsonb_build_object('nr', z.nr, 'nume', z.nume, 'culoare', z.culoare, 'puncte', z.puncte,
                                                 'bune', z.bune, 'locul', z.locul) order by z.locul, z.nr)
                      filter (where z.locul <= 5), '[]'::jsonb),
           count(*), max(z.locul) filter (where z.nr = j.nr)
      into v_top, v_cati, v_locul
      from (select x.nr, x.nume, x.culoare, x.puncte, x.bune,
                   rank() over (order by x.puncte desc, x.bune desc, x.timp asc) as locul
              from public.camere_jucatori x
             where x.camera = p_camera and x.joaca and not x.scos and not x.profesor) z;
    v_iese := v_iese || jsonb_build_object('clasament', v_top, 'in_clasament', v_cati,
      'locul_meu', case when v_locul is not null and (v_cati <= 4 or v_locul <= greatest(10, ceil(v_cati / 2.0))) then v_locul end);
  end if;
  return v_iese;
end $$;

-- ---------------------------------------------------------
-- 4. Ce cheamă pagina
-- ---------------------------------------------------------

-- Fă o cameră. Dacă ai deja una deschisă: {ok:false, motiv:'are', …}, iar cu p_noua = true se închide cea veche.
-- Blocările, mereu în aceeași ordine: gazda, camerele ei (cu așteptare), camerele uitate ale altora (pg_try, fără
-- așteptare), apoi codurile. Cine ține o cameră străină nu mai așteaptă după nicio cameră, deci două gazde care fac
-- camere deodată nu se pot încurca una pe alta.
create or replace function public.camera_creeaza(p_joc text, p_setari jsonb default '{}'::jsonb,
                                                 p_joaca boolean default true, p_noua boolean default false)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu     uuid := public._camera_eu();
  v_admin  boolean := public.is_admin_user();
  v_setari jsonb;
  v_veche  public.camere;
  v_id     uuid;
  v_cod    integer;
  v_ora    integer;
  v_zi     integer;
begin
  if coalesce(p_joc, '') not in ('flashgame', 'verbgame') then
    raise exception 'camera:joc' using errcode = '22023';
  end if;
  v_setari := public._camera_setari(p_joc, coalesce(p_setari, '{}'::jsonb));
  perform pg_advisory_xact_lock(hashtextextended('camera-gazda:' || v_eu, 0));

  select * into v_veche from public.camere x
   where x.gazda = v_eu and x.inchisa_la is null and x.expira > now() order by x.creata_la desc limit 1;
  if found and not coalesce(p_noua, false) then
    return jsonb_build_object('ok', false, 'motiv', 'are', 'camera', v_veche.id, 'cod', v_veche.cod,
                              'joc', v_veche.joc, 'faza', v_veche.faza);
  end if;
  if not v_admin then
    select count(*) filter (where x.creata_la > now() - interval '1 hour'), count(*)
      into v_ora, v_zi
      from public.camere x where x.gazda = v_eu and x.creata_la > now() - interval '24 hours';
    if v_ora >= 10 or v_zi >= 30 then
      return jsonb_build_object('ok', false, 'motiv', 'prea_multe');
    end if;
  end if;
  for v_id in select x.id from public.camere x where x.gazda = v_eu and x.inchisa_la is null loop
    perform pg_advisory_xact_lock(hashtextextended('camera:' || v_id, 0));
    perform public._camera_inchide(v_id);
  end loop;

  -- camerele uitate deschise se închid acum (cel mult 50, numai cele pe care nu le folosește nimeni în clipa asta)
  for v_id in select x.id from public.camere x where x.inchisa_la is null and x.expira <= now() order by x.expira limit 50 loop
    if pg_try_advisory_xact_lock(hashtextextended('camera:' || v_id, 0)) then
      perform public._camera_inchide(v_id);
    end if;
  end loop;

  perform pg_advisory_xact_lock(hashtextextended('camere:coduri', 0));
  v_cod := public._camera_cod_nou();
  insert into public.camere (cod, joc, gazda, setari) values (v_cod, p_joc, v_eu, v_setari) returning id into v_id;
  insert into public.camere_jucatori (camera, nr, user_id, nume, culoare, gazda, joaca, profesor)
  values (v_id, 1, v_eu, public._camera_nume(v_eu, v_id), public._camera_culoare(v_eu), true, coalesce(p_joaca, true), v_admin);
  insert into public.camere_semnal (camera, versiune) values (v_id, 1) on conflict (camera) do nothing;
  return jsonb_build_object('ok', true, 'camera', v_id, 'cod', v_cod, 'joc', p_joc, 'setari', v_setari, 'nr', 1);
end $$;

-- Intră cu un cod. Răspunsuri: ok | forma | nu_e (+ramase) | asteapta (+secunde) | inchisa | incuiata | scos | plina.
create or replace function public.camera_intra(p_cod text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu      uuid := public._camera_eu();
  v_cod     integer;
  v_gresite timestamptz[];
  v_zece    integer;
  c         public.camere;
  j         public.camere_jucatori;
  v_nr      smallint;
begin
  if coalesce(btrim(p_cod), '') !~ '^[1-9][0-9]{4}$' then
    return jsonb_build_object('ok', false, 'motiv', 'forma');
  end if;
  v_cod := btrim(p_cod)::int;

  -- o cameră în care ești deja nu trece prin pază (îi știi codul)
  select x.* into c from public.camere x join public.camere_jucatori m on m.camera = x.id and m.user_id = v_eu
   where x.cod = v_cod and x.inchisa_la is null and x.expira > now();
  if not found then
    insert into public.camere_paza (user_id) values (v_eu) on conflict (user_id) do nothing;
    select array(select g from unnest(p.gresite) as g where g > now() - interval '24 hours' order by g)
      into v_gresite
      from public.camere_paza p where p.user_id = v_eu
       for update;
    v_zece := (select count(*) from unnest(v_gresite) as g where g > now() - interval '10 minutes');
    if v_zece >= 6 then
      return jsonb_build_object('ok', false, 'motiv', 'asteapta', 'secunde',
        ceil(extract(epoch from ((select min(g) from unnest(v_gresite) as g where g > now() - interval '10 minutes')
                                 + interval '10 minutes' - now())))::int);
    end if;
    if cardinality(v_gresite) >= 20 then
      return jsonb_build_object('ok', false, 'motiv', 'asteapta', 'secunde',
        ceil(extract(epoch from (v_gresite[cardinality(v_gresite) - 19] + interval '24 hours' - now())))::int);
    end if;
    select * into c from public.camere x where x.cod = v_cod and x.inchisa_la is null and x.expira > now();
    if not found then
      if exists (select 1 from public.camere x where x.cod = v_cod
                   and (x.inchisa_la > now() - interval '1 hour' or (x.inchisa_la is null and x.expira <= now()))) then
        return jsonb_build_object('ok', false, 'motiv', 'inchisa');   -- nu se socotește greșeală
      end if;
      v_gresite := v_gresite || now();
      update public.camere_paza set gresite = v_gresite[greatest(1, cardinality(v_gresite) - 19):] where user_id = v_eu;
      return jsonb_build_object('ok', false, 'motiv', 'nu_e',
                                'ramase', greatest(0, least(5 - v_zece, 20 - cardinality(v_gresite))));
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('camera:' || c.id, 0));
  select * into c from public.camere where id = c.id;
  if c.inchisa_la is not null or c.expira <= now() then
    return jsonb_build_object('ok', false, 'motiv', 'inchisa');
  end if;
  select * into j from public.camere_jucatori where camera = c.id and user_id = v_eu;
  if found then
    if j.scos then return jsonb_build_object('ok', false, 'motiv', 'scos'); end if;
    if j.plecat then
      update public.camere_jucatori set plecat = false, vazut_la = now() where camera = c.id and nr = j.nr;
      perform public._camera_ating(c.id);
    end if;
    return jsonb_build_object('ok', true, 'camera', c.id, 'nr', j.nr, 'joc', c.joc);
  end if;
  if c.incuiata then
    return jsonb_build_object('ok', false, 'motiv', 'incuiata');
  end if;
  -- cel mult 60 deodată; iar numerele din cameră se opresc la 999 (atâtea intrări noi nu are nicio oră)
  if c.nr_ultim >= 999
     or (select count(*) from public.camere_jucatori x where x.camera = c.id and not x.scos and not x.plecat) >= 60 then
    return jsonb_build_object('ok', false, 'motiv', 'plina');
  end if;
  v_nr := c.nr_ultim + 1;
  update public.camere
     set nr_ultim = v_nr,
         expira = case when faza = 'asteapta'
                       then least(creata_la + interval '4 hours', greatest(expira, now() + interval '45 minutes'))
                       else expira end
   where id = c.id;
  insert into public.camere_jucatori (camera, nr, user_id, nume, culoare, profesor)
  values (c.id, v_nr, v_eu, public._camera_nume(v_eu, c.id), public._camera_culoare(v_eu), public.is_admin_user());
  perform public._camera_ating(c.id);
  return jsonb_build_object('ok', true, 'camera', c.id, 'nr', v_nr, 'joc', c.joc);
end $$;

-- Ce e acum în cameră. p_stiu = versiunea pe care o are pagina: dacă e aceeași, răspunsul e scurt.
create or replace function public.camera_stare(p_camera uuid, p_stiu bigint default 0)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu uuid := public._camera_eu();
  c    public.camere;
  j    public.camere_jucatori;
begin
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu;
  if not found then return jsonb_build_object('membru', false); end if;
  if j.scos then return jsonb_build_object('membru', false, 'scos', true); end if;
  select * into c from public.camere where id = p_camera;
  if public._camera_e_de_facut(c)
     or ((j.gazda or j.profesor) and c.pauza_la is not null and c.pauza_viu < now() - interval '5 seconds') then
    perform pg_advisory_xact_lock(hashtextextended('camera:' || p_camera, 0));
    perform public._camera_mers(p_camera);
    if j.gazda or j.profesor then   -- împrumutul pauzei ține cât e gazda pe pagină
      update public.camere set pauza_viu = now() where id = p_camera and pauza_la is not null;
    end if;
    select * into c from public.camere where id = p_camera;
  end if;
  if j.vazut_la < now() - interval '10 seconds' then
    update public.camere_jucatori set vazut_la = now() where camera = p_camera and nr = j.nr;
  end if;
  if p_stiu = c.versiune then
    return jsonb_build_object('membru', true, 'v', c.versiune, 'acum', now()) || public._camera_numaratoare(p_camera, c.loc);
  end if;
  return public._camera_vedere(p_camera, j.nr);
end $$;

-- Un răspuns: p_ales = poziția apăsată pe ecranul tău (0, 1, 2, 3) ori cuvântul scris (completare).
-- Întoarce numai dacă a fost primit, nu dacă e bun.
create or replace function public.camera_raspunde(p_camera uuid, p_loc integer, p_ales text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu uuid := public._camera_eu();
  c    public.camere;
  j    public.camere_jucatori;
  q    jsonb;
  v_n  integer;
  v_a  text;
  v_k  text;
  v_ms integer;
begin
  perform pg_advisory_xact_lock_shared(hashtextextended('camera:' || p_camera, 0));
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu;
  if not found or j.scos or j.plecat or not j.joaca then
    return jsonb_build_object('primit', false, 'motiv', 'nu_joci');
  end if;
  select * into c from public.camere where id = p_camera;
  if c.inchisa_la is not null or c.faza <> 'joc' or c.loc is distinct from p_loc or c.dezvaluita then
    return jsonb_build_object('primit', false, 'motiv', 'tarziu');
  end if;
  -- în pauză ceasul stă: răspunsul primește „pauza”, chiar dacă termenul dinaintea pauzei a trecut
  if c.pauza_la is not null then return jsonb_build_object('primit', false, 'motiv', 'pauza'); end if;
  if now() > c.termen + interval '1 second' then return jsonb_build_object('primit', false, 'motiv', 'tarziu'); end if;
  if now() < c.deschisa_la then return jsonb_build_object('primit', false, 'motiv', 'devreme'); end if;
  q := c.arata -> (p_loc - 1);
  if jsonb_typeof(q -> 'variante') = 'array' and jsonb_array_length(q -> 'variante') > 0 then
    v_n := jsonb_array_length(q -> 'variante');
    if coalesce(p_ales, '') !~ '^[0-9]$' or p_ales::int >= v_n then
      return jsonb_build_object('primit', false, 'motiv', 'gol');
    end if;
    v_a := (public._camera_ordine(c.sare, p_loc, j.nr::text, v_n))[p_ales::int + 1]::text;   -- poziția ta → varianta
    v_k := p_ales;
  else
    v_a := left(btrim(coalesce(p_ales, '')), 40);
    if v_a = '' then return jsonb_build_object('primit', false, 'motiv', 'gol'); end if;
    v_k := v_a;
  end if;
  v_ms := greatest(0, floor(extract(epoch from (now() - c.deschisa_la)) * 1000))::int;
  update public.camere_jucatori
     set raspunsuri = raspunsuri || jsonb_build_object(p_loc::text, jsonb_build_object('a', v_a, 'ms', v_ms, 'k', v_k)),
         vazut_la = now()
   where camera = p_camera and nr = j.nr and not (raspunsuri ? p_loc::text);
  if not found then
    return jsonb_build_object('primit', false, 'motiv', 'deja',
      'ales', (select x.raspunsuri -> p_loc::text -> 'k' from public.camere_jucatori x where x.camera = p_camera and x.nr = j.nr));
  end if;
  return jsonb_build_object('primit', true, 'ales', v_k, 'toti', public._camera_toti(p_camera, p_loc));
end $$;

-- Comenzile. Oricine: plec. Gazda ori profesorul: restul (vezi proiectul, secțiunea 5).
create or replace function public.camera_comanda(p_camera uuid, p_ce text, p_cu jsonb default '{}'::jsonb)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu  uuid := public._camera_eu();
  c     public.camere;
  j     public.camere_jucatori;
  t     public.camere_jucatori;
  v_sef boolean;
  v_joc boolean;   -- gazda joacă și ea: nu grăbește întrebarea și nu scoate pe nimeni în rundă
  v_l   integer;
  v_cu  jsonb := case when jsonb_typeof(p_cu) = 'object' then p_cu else '{}'::jsonb end;
begin
  perform pg_advisory_xact_lock(hashtextextended('camera:' || p_camera, 0));
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu;
  if not found or j.scos then
    raise exception 'camera:nu_esti' using errcode = '42501';
  end if;
  perform public._camera_mers(p_camera);
  select * into c from public.camere where id = p_camera;
  if c.inchisa_la is not null then
    return jsonb_build_object('ok', false, 'motiv', 'inchisa');
  end if;

  if p_ce = 'plec' then
    if j.gazda then
      perform public._camera_inchide(p_camera);   -- gazda care pleacă închide camera
    else
      update public.camere_jucatori set plecat = true where camera = p_camera and nr = j.nr;
      perform public._camera_ating(p_camera);
    end if;
    return jsonb_build_object('ok', true);
  end if;

  v_sef := j.gazda or j.profesor;
  v_joc := j.joaca and not j.profesor;
  if not v_sef then
    raise exception 'camera:nu_poti' using errcode = '42501';
  end if;

  if p_ce = 'porneste' then
    if c.faza <> 'asteapta' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    if not exists (select 1 from public.camere_jucatori x where x.camera = p_camera and x.joaca and not x.scos and not x.plecat) then
      return jsonb_build_object('ok', false, 'motiv', 'gol');
    end if;
    perform public._camera_construieste(p_camera);
    select * into c from public.camere where id = p_camera;
    if c.n = 0 then return jsonb_build_object('ok', false, 'motiv', 'fara_intrebari'); end if;
    v_l := (c.arata -> 0 ->> 'secunde')::int;
    update public.camere
       set faza = 'joc', loc = 1, dezvaluita = false, intreaga = true,
           deschisa_la = now() + interval '5 seconds',
           termen = now() + interval '5 seconds' + v_l * interval '1 second',
           urmatoarea_la = null,
           expira = least(creata_la + interval '4 hours', now() + interval '2 hours')
     where id = p_camera;
    update public.camere_jucatori set puncte = 0, bune = 0, timp = 0, raspunsuri = '{}'::jsonb where camera = p_camera;
  elsif p_ce = 'arata' then
    if c.faza <> 'joc' or c.dezvaluita or c.pauza_la is not null or now() < c.deschisa_la then
      return jsonb_build_object('ok', false, 'motiv', 'faza');
    end if;
    if v_joc then return jsonb_build_object('ok', false, 'motiv', 'joci'); end if;
    perform public._camera_judeca(p_camera);
  elsif p_ce = 'mai_departe' then
    if c.faza <> 'joc' or not c.dezvaluita or c.pauza_la is not null then
      return jsonb_build_object('ok', false, 'motiv', 'faza');
    end if;
    perform public._camera_urmatoarea(p_camera);
  elsif p_ce = 'pauza' then
    if c.faza <> 'joc' or c.pauza_la is not null then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    update public.camere set pauza_la = now(), pauza_viu = now() where id = p_camera;
  elsif p_ce = 'continua' then
    if c.pauza_la is null then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    perform public._camera_continua(p_camera);
  elsif p_ce in ('incuie', 'descuie') then
    update public.camere set incuiata = (p_ce = 'incuie') where id = p_camera;
  elsif p_ce in ('scoate', 'primeste') then
    if coalesce(v_cu ->> 'nr', '') !~ '^[0-9]{1,3}$' then
      return jsonb_build_object('ok', false, 'motiv', 'nu');
    end if;
    select * into t from public.camere_jucatori where camera = p_camera and nr = (v_cu ->> 'nr')::smallint;
    if not found or t.gazda or t.nr = j.nr or (t.profesor and not j.profesor) then
      return jsonb_build_object('ok', false, 'motiv', 'nu');
    end if;
    if p_ce = 'scoate' and c.faza = 'joc' and v_joc then
      return jsonb_build_object('ok', false, 'motiv', 'joci');
    end if;
    -- primit înapoi: intră din nou cu codul, când vrea
    update public.camere_jucatori set scos = (p_ce = 'scoate'), plecat = (p_ce = 'primeste') where camera = p_camera and nr = t.nr;
  elsif p_ce in ('setari', 'joc') then
    if c.faza <> 'asteapta' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    if p_ce = 'joc' then
      if coalesce(v_cu ->> 'joc', '') not in ('flashgame', 'verbgame') then
        raise exception 'camera:joc' using errcode = '22023';
      end if;
      update public.camere
         set joc = v_cu ->> 'joc', setari = public._camera_setari(v_cu ->> 'joc', coalesce(v_cu -> 'setari', '{}'::jsonb)),
             folosite = '[]'::jsonb
       where id = p_camera;
    elsif v_cu ? 'setari' then
      update public.camere set setari = public._camera_setari(c.joc, v_cu -> 'setari') where id = p_camera;
    end if;
    if v_cu ->> 'joaca' in ('true', 'false') and j.gazda then
      update public.camere_jucatori set joaca = (v_cu ->> 'joaca')::boolean where camera = p_camera and nr = j.nr;
    end if;
  elsif p_ce = 'iar' then
    if c.faza <> 'podium' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    update public.camere
       set faza = 'asteapta', runda = runda + 1, loc = 0, n = 0, dezvaluita = false, intreaga = true,
           itemi = '[]'::jsonb, arata = '[]'::jsonb, dezvaluiri = '[]'::jsonb,
           deschisa_la = null, termen = null, urmatoarea_la = null,
           expira = least(creata_la + interval '4 hours', now() + interval '45 minutes')
     where id = p_camera;
    update public.camere_jucatori set puncte = 0, bune = 0, timp = 0, raspunsuri = '{}'::jsonb where camera = p_camera;
  elsif p_ce = 'termina' then
    if c.faza <> 'joc' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    update public.camere set intreaga = false, pauza_la = null, pauza_viu = null where id = p_camera;
    perform public._camera_podium(p_camera);
  elsif p_ce = 'inchide' then
    perform public._camera_inchide(p_camera);
    return jsonb_build_object('ok', true);
  else
    raise exception 'camera:comanda' using errcode = '22023';
  end if;
  perform public._camera_ating(p_camera);
  return jsonb_build_object('ok', true);
end $$;

-- La podium: întrebările rundei, cu răspunsul tău, cel corect și explicația.
create or replace function public.camera_recapitulare(p_camera uuid)
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_eu   uuid := public._camera_eu();
  c      public.camere;
  j      public.camere_jucatori;
  v_cine text;
begin
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu and not scos;
  if not found then raise exception 'camera:nu_esti' using errcode = '42501'; end if;
  select * into c from public.camere where id = p_camera;
  if c.faza <> 'podium' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
  v_cine := case when j.gazda and not j.joaca then 'tabla' else j.nr::text end;
  return jsonb_build_object('ok', true, 'joc', c.joc, 'runda', c.runda, 'pasi', coalesce((
    select jsonb_agg(public._camera_pas(c, g, v_cine, j.raspunsuri -> g::text, true) order by g)
      from generate_series(1, jsonb_array_length(c.dezvaluiri)) as g), '[]'::jsonb));
end $$;

-- Semnalează o greșeală la o întrebare deja judecată. Pagina nu vede id-ul: îl pune baza.
create or replace function public.camera_semnaleaza(p_camera uuid, p_loc integer, p_motiv text)
returns boolean
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu  uuid := public._camera_eu();
  c     public.camere;
  j     public.camere_jucatori;
  q     jsonb;
  v_ras text;
begin
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu and not scos;
  if not found then raise exception 'camera:nu_esti' using errcode = '42501'; end if;
  if btrim(coalesce(p_motiv, '')) = '' then return false; end if;
  if (select count(*) from public.forum_reports r
       where r.reporter_id = v_eu and r.created_at > now() - interval '10 minutes') >= 5 then
    return false;
  end if;
  select * into c from public.camere where id = p_camera;
  -- o întrebare anulată nu mai e în bancă: n-are ce semnala
  if c.inchisa_la is not null or p_loc is null or p_loc < 1 or p_loc > jsonb_array_length(c.dezvaluiri)
     or coalesce(c.dezvaluiri -> (p_loc - 1) ? 'anulata', false) then
    return false;
  end if;
  q := c.itemi -> (p_loc - 1);
  v_ras := j.raspunsuri -> p_loc::text ->> 'a';
  if jsonb_typeof(c.arata -> (p_loc - 1) -> 'variante') = 'array' and v_ras ~ '^[0-9]$' then
    v_ras := c.arata -> (p_loc - 1) -> 'variante' ->> v_ras::int;   -- textul variantei, pentru profesor
  end if;
  if c.joc = 'flashgame' then
    perform public.flash_semnaleaza((q ->> 'id')::uuid, left(btrim(p_motiv), 400), v_ras);
  else
    perform public.verb_semnaleaza((q ->> 'f')::int, left(btrim(p_motiv), 400), v_ras);
  end if;
  return true;
end $$;

-- ---------------------------------------------------------
-- 5. Politicile, drepturile, timpul real
-- ---------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'camere_semnal'
                  and policyname = 'camere_semnal_membri') then
    create policy camere_semnal_membri on public.camere_semnal
      for select to authenticated using (public._camera_e_membru(camera));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'camere_rezultate'
                  and policyname = 'camere_rezultate_citire') then
    create policy camere_rezultate_citire on public.camere_rezultate
      for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin_user()));
  end if;
end $$;

-- Ajutoarele nu se cheamă din afară (în afară de _camera_e_membru, pe care o cere politica soneriei).
do $$
declare
  f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace s on s.oid = p.pronamespace
            where s.nspname = 'public' and p.proname like '\_camera\_%' and p.proname <> '_camera_e_membru' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
revoke all on function public._camera_e_membru(uuid) from public, anon;
grant execute on function public._camera_e_membru(uuid) to authenticated;

revoke all on function public.camera_creeaza(text, jsonb, boolean, boolean) from public, anon;
revoke all on function public.camera_intra(text) from public, anon;
revoke all on function public.camera_stare(uuid, bigint) from public, anon;
revoke all on function public.camera_raspunde(uuid, integer, text) from public, anon;
revoke all on function public.camera_comanda(uuid, text, jsonb) from public, anon;
revoke all on function public.camera_recapitulare(uuid) from public, anon;
revoke all on function public.camera_semnaleaza(uuid, integer, text) from public, anon;
grant execute on function public.camera_creeaza(text, jsonb, boolean, boolean) to authenticated;
grant execute on function public.camera_intra(text) to authenticated;
grant execute on function public.camera_stare(uuid, bigint) to authenticated;
grant execute on function public.camera_raspunde(uuid, integer, text) to authenticated;
grant execute on function public.camera_comanda(uuid, text, jsonb) to authenticated;
grant execute on function public.camera_recapitulare(uuid) to authenticated;
grant execute on function public.camera_semnaleaza(uuid, integer, text) to authenticated;

-- Soneria în timp real (ca blocul din 0121): se poate rula de două ori.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                      and schemaname = 'public' and tablename = 'camere_semnal') then
    execute 'alter publication supabase_realtime add table public.camere_semnal';
  end if;
end $$;

-- ---------------------------------------------------------
-- 6. PAZA: dacă ceva nu e cum trebuie, migrarea se oprește și nu rămâne nimic
-- ---------------------------------------------------------
do $$
declare
  t      text;
  v_anon oid := (select oid from pg_roles where rolname = 'anon');
  v_auth oid := (select oid from pg_roles where rolname = 'authenticated');
begin
  foreach t in array array['camere', 'camere_jucatori', 'camere_semnal', 'camere_paza', 'camere_rezultate'] loop
    if not (select c.relrowsecurity from pg_class c where c.oid = ('public.' || t)::regclass) then
      raise exception 'PAZA 0156: % e fără RLS', t;
    end if;
    if exists (select 1 from pg_class c, aclexplode(c.relacl) a
                where c.oid = ('public.' || t)::regclass and a.grantee in (0::oid, v_anon)) then
      raise exception 'PAZA 0156: anon ori public are drepturi pe %', t;
    end if;
    if exists (select 1 from pg_class c, aclexplode(c.relacl) a
                where c.oid = ('public.' || t)::regclass and a.grantee = v_auth
                  and (t not in ('camere_semnal', 'camere_rezultate') or a.privilege_type <> 'SELECT')) then
      raise exception 'PAZA 0156: authenticated are pe % mai mult decât citirea', t;
    end if;
  end loop;
  if (select array_agg(a.attname::text order by a.attnum) from pg_attribute a
       where a.attrelid = 'public.camere_semnal'::regclass and a.attnum > 0 and not a.attisdropped)
     is distinct from array['camera', 'versiune', 'la'] then
    raise exception 'PAZA 0156: camere_semnal se publică, deci are voie numai cu camera, versiune, la';
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.camere'::regclass and conname = 'camere_arata_curat') then
    raise exception 'PAZA 0156: lipsește camere_arata_curat';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
              where s.nspname = 'public' and p.proname like 'camera\_%'
                and (not p.prosecdef or not coalesce(p.proconfig @> array['search_path=public'], false)
                     or has_function_privilege('anon', p.oid, 'execute')
                     or not has_function_privilege('authenticated', p.oid, 'execute'))) then
    raise exception 'PAZA 0156: o funcție camera_* nu e definer cu search_path, ori are alte drepturi';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
              where s.nspname = 'public' and p.proname like '\_camera\_%' and p.proname <> '_camera_e_membru'
                and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))) then
    raise exception 'PAZA 0156: un ajutor _camera_* se poate chema din afară';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
              where s.nspname = 'public' and p.proname like '\_camera\_%'
                and not coalesce(p.proconfig @> array['search_path=public'], false)) then
    raise exception 'PAZA 0156: un ajutor _camera_* e fără search_path';
  end if;
  if not (select p.prosecdef from pg_proc p where p.oid = 'public._camera_e_membru(uuid)'::regprocedure)
     or has_function_privilege('anon', 'public._camera_e_membru(uuid)', 'execute') then
    raise exception 'PAZA 0156: _camera_e_membru trebuie să fie definer și închisă pentru anon';
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime'
                    and schemaname = 'public' and tablename = 'camere_semnal') then
      raise exception 'PAZA 0156: camere_semnal nu e în supabase_realtime';
    end if;
    if exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public'
                and tablename in ('camere', 'camere_jucatori', 'camere_paza', 'camere_rezultate')) then
      raise exception 'PAZA 0156: o tabelă cu secrete e publicată';
    end if;
  end if;
end $$;
