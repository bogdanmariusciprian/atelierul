-- =========================================================
-- Migrarea 0142: FLASHGAME, primul joc de la Teste → Clasa a 8-a.
--
-- O rundă are 10 întrebări din gramatică și din teoria textului literar
-- (narativ, liric, dramatic), de trei feluri:
--   grila       – un răspuns corect din patru;
--   completare  – un singur cuvânt în locul lui „___”;
--   intrus      – trei variante se potrivesc cerinței, una nu: aceea se elimină.
--
-- CINSTIT PRIN CONSTRUCȚIE, ca la celelalte teste: runda pleacă spre browser
-- FĂRĂ răspunsuri (flash_runda), iar răspunsul corect și explicația vin abia
-- după ce elevul a ales (flash_raspuns), pentru întrebarea aceea și atât.
-- Tabelul îl citește și îl scrie numai profesorul.
--
-- ÎNTREBĂRILE NU SUNT AICI, dinadins: conțin răspunsurile, iar depozitul e
-- public. Cele 1000 au fost încărcate în bază pe 20 dec. 2026; sursa lor e la
-- profesor, în Diverse/flashgame/ (folder care nu se urcă).
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

create table if not exists public.flash_intrebari (
  id          uuid primary key default gen_random_uuid(),
  nr          integer not null unique,          -- numărul arătat profesorului și la semnalări
  tip         text not null check (tip in ('grila', 'completare', 'intrus')),
  domeniu     text not null check (domeniu in ('gramatica', 'narativ', 'liric', 'dramatic')),
  tema        text not null default '',          -- „Verbul”, „Textul liric: figuri de stil”
  enunt       text not null,                     -- {cuvânt} = subliniat; ___ = locul gol
  variante    jsonb,                             -- patru texte, la grilă și la intrus
  corect      smallint,                          -- 0–3: varianta corectă, respectiv intrusul
  raspunsuri  text[] not null default '{}',      -- la completare; primul e cel arătat
  explicatie  text not null default '',
  activ       boolean not null default true,
  jucate      integer not null default 0,        -- de câte ori a răspuns cineva (fără profesor)
  corecte     integer not null default 0,        -- de câte ori a nimerit
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint flash_intrebari_forma check (
    case when tip = 'completare'
      then cardinality(raspunsuri) > 0 and variante is null and corect is null
           and position('___' in enunt) > 0
      else jsonb_typeof(variante) = 'array' and jsonb_array_length(variante) = 4
           and corect is not null and corect between 0 and 3 and cardinality(raspunsuri) = 0
    end)
);
comment on table public.flash_intrebari is
  'Întrebările FlashGame (Teste → Clasa a 8-a). Conține răspunsurile: se citește numai prin flash_runda / flash_raspuns ori de profesor.';

create index if not exists flash_intrebari_alegere on public.flash_intrebari (domeniu, tip) where activ;

alter table public.flash_intrebari enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                   and tablename = 'flash_intrebari' and policyname = 'flash_intrebari_profesor') then
    create policy flash_intrebari_profesor on public.flash_intrebari
      for all using (public.is_admin_user()) with check (public.is_admin_user());
  end if;
end $$;
revoke all on public.flash_intrebari from anon, authenticated;
grant select, insert, update on public.flash_intrebari to authenticated;  -- politica lasă doar profesorul

-- ---------------------------------------------------------
-- Un răspuns scris de mână, adus la forma în care se compară: litere mici, fără
-- diacritice (nici cele cu sedilă), fără semne, cu cratima păstrată („s-a” nu e
-- „sa”). Pe telefon mulți scriu fără diacritice: răspunsul e bun, iar jocul le
-- arată forma corectă.
-- ---------------------------------------------------------
create or replace function public._flash_curat(p text)
returns text
language sql immutable
set search_path = public
as $$
  select btrim(regexp_replace(regexp_replace(regexp_replace(
           lower(translate(normalize(coalesce(p, ''), NFC),
                           'ĂÂÎȘŞȚŢăâîșşțţ‐‑–—−', 'AAISSTTaaisstt-----')),
           '\s*-\s*', '-', 'g'),
           '[^a-z0-9 -]', '', 'g'),
           '\s+', ' ', 'g'));
$$;
revoke all on function public._flash_curat(text) from public, anon, authenticated;

-- ---------------------------------------------------------
-- O RUNDĂ: 10 întrebări, fără răspunsuri.
--   Patru de grilă, trei de completare, trei cu intrus. La „toate”, jumătate din
--   gramatică și jumătate din textul literar.
--   p_domeniu: null = toate; 'gramatica', 'narativ', 'liric', 'dramatic' ori
--              'literatura' (cele trei la un loc).
--   p_vazute:  întrebările jucate de curând, de la cea mai veche la cea mai nouă
--              (le ține minte browserul). Vin întâi cele nejucate, apoi cele mai
--              demult văzute, deci nu se repetă până nu se termină.
--   Din fiecare temă se ia întâi câte una, ca runda să nu strângă cinci întrebări
--   despre verb.
-- ---------------------------------------------------------
create or replace function public.flash_runda(p_domeniu text default null, p_vazute uuid[] default '{}')
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_toate boolean := p_domeniu is null;
  v_x     integer := 1 + floor(random() * 2)::int;   -- 1 ori 2: completări din gramatică, la „toate”
  v_iese  jsonb;
begin
  with c as (
    select q.id, q.nr, q.tip, q.domeniu, q.tema, q.enunt, q.variante,
           case when q.domeniu = 'gramatica' then 'g' else 'l' end as grup,
           coalesce(array_position(p_vazute, q.id), 0) as vazut,
           random() as r
      from public.flash_intrebari q
     where q.activ
       and (v_toate or q.domeniu = p_domeniu
            or (p_domeniu = 'literatura' and q.domeniu <> 'gramatica'))
  ), t as (
    select c.*, row_number() over (partition by c.tip, c.tema
                                   order by (c.vazut > 0), c.vazut, c.r) as pe_tema
      from c
  ), o as (
    select t.*, row_number() over (partition by t.tip, case when v_toate then t.grup else '' end
                                   order by (t.vazut > 0), t.pe_tema, t.vazut, t.r) as loc,
           case
             when not v_toate then case t.tip when 'grila' then 4 else 3 end
             when t.tip = 'grila' then 2
             when (t.tip = 'completare') = (t.grup = 'g') then v_x
             else 3 - v_x
           end as cota
      from t
  ), alese as (
    -- dacă dintr-un fel nu sunt destule (profesorul a oprit multe), se umple cu altele
    select * from o order by (loc <= cota) desc, (vazut > 0), vazut, r limit 10
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', a.id, 'nr', a.nr, 'tip', a.tip, 'domeniu', a.domeniu, 'tema', a.tema,
           'enunt', a.enunt, 'variante', a.variante) order by random()), '[]'::jsonb)
    into v_iese
    from alese a;
  return v_iese;
end $$;
revoke all on function public.flash_runda(text, uuid[]) from public;
grant execute on function public.flash_runda(text, uuid[]) to anon, authenticated;

-- ---------------------------------------------------------
-- UN RĂSPUNS: serverul hotărăște și abia acum arată răspunsul corect și explicația.
--   p_raspuns: la grilă și la intrus, numărul variantei (0–3); la completare,
--              cuvântul scris. Gol = timpul a expirat: se socotește greșit.
-- ---------------------------------------------------------
create or replace function public.flash_raspuns(p_id uuid, p_raspuns text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  q     public.flash_intrebari;
  v_bun boolean := false;
begin
  select * into q from public.flash_intrebari where id = p_id;
  if not found then
    return jsonb_build_object('error', 'not-available');
  end if;

  if q.tip = 'completare' then
    v_bun := public._flash_curat(p_raspuns) <> ''
         and exists (select 1 from unnest(q.raspunsuri) x
                      where public._flash_curat(x) = public._flash_curat(p_raspuns));
  else
    v_bun := btrim(coalesce(p_raspuns, '')) = q.corect::text;
  end if;

  -- cât de grea e întrebarea, pentru tabelul profesorului; jocurile lui nu se numără
  if not public.is_admin_user() then
    update public.flash_intrebari
       set jucate = jucate + 1, corecte = corecte + (case when v_bun then 1 else 0 end)
     where id = p_id;
  end if;

  return jsonb_build_object(
    'bun',        v_bun,
    'varianta',   q.corect,
    'raspuns',    case when q.tip = 'completare' then q.raspunsuri[1]
                       else q.variante ->> q.corect::int end,
    'explicatie', q.explicatie);
end $$;
revoke all on function public.flash_raspuns(uuid, text) from public;
grant execute on function public.flash_raspuns(uuid, text) to anon, authenticated;

-- ---------------------------------------------------------
-- „SEMNALEAZĂ O GREȘEALĂ”: ajunge la Moderare, lângă celelalte semnalări. Merge
-- și pentru vizitatori, ca la itemii de test (report_test_item).
-- ---------------------------------------------------------
create or replace function public.flash_semnaleaza(p_id uuid, p_motiv text, p_raspuns text default null)
returns void
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_txt text := nullif(btrim(coalesce(p_motiv, '')), '');
  v_nr  integer;
begin
  if v_txt is null then
    raise exception 'explicatia e obligatorie';
  end if;
  select nr into v_nr from public.flash_intrebari where id = p_id;
  if v_nr is null then
    raise exception 'intrebare inexistenta';
  end if;
  insert into public.forum_reports (reporter_id, target_type, target_id, reason, meta)
  values (auth.uid(), 'exercise', p_id,
          left('FlashGame, întrebarea ' || v_nr || ': ' || v_txt, 500),
          jsonb_build_object('flash', v_nr, 'raspuns', nullif(left(btrim(coalesce(p_raspuns, '')), 120), '')));
end $$;
revoke all on function public.flash_semnaleaza(uuid, text, text) from public;
grant execute on function public.flash_semnaleaza(uuid, text, text) to anon, authenticated;

-- ---------------------------------------------------------
-- MAI MULTE ÎNTREBĂRI DEODATĂ, dintr-un JSON (nr, tip, domeniu, tema, enunt,
-- variante + corect ori raspunsuri, explicatie). Cele cu un număr existent se
-- înlocuiesc (rămân cifrele jucate/corecte), celelalte se adaugă. Numai profesorul.
-- Întoarce câte s-au scris ori s-au schimbat.
-- ---------------------------------------------------------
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
  insert into public.flash_intrebari as f (nr, tip, domeniu, tema, enunt, variante, corect, raspunsuri, explicatie)
  select (r ->> 'nr')::int, r ->> 'tip', r ->> 'domeniu', coalesce(r ->> 'tema', ''), r ->> 'enunt',
         case when r ->> 'tip' = 'completare' then null else r -> 'variante' end,
         case when r ->> 'tip' = 'completare' then null else (r ->> 'corect')::smallint end,
         case when r ->> 'tip' = 'completare' then array(select jsonb_array_elements_text(r -> 'raspunsuri')) else '{}' end,
         coalesce(r ->> 'explicatie', '')
    from jsonb_array_elements(p_randuri) r
  on conflict (nr) do update
     set tip = excluded.tip, domeniu = excluded.domeniu, tema = excluded.tema, enunt = excluded.enunt,
         variante = excluded.variante, corect = excluded.corect, raspunsuri = excluded.raspunsuri,
         explicatie = excluded.explicatie, updated_at = now()
   where (f.tip, f.domeniu, f.tema, f.enunt, f.variante, f.corect, f.raspunsuri, f.explicatie)
         is distinct from (excluded.tip, excluded.domeniu, excluded.tema, excluded.enunt, excluded.variante,
                           excluded.corect, excluded.raspunsuri, excluded.explicatie);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.flash_importa(jsonb) from public, anon;
grant execute on function public.flash_importa(jsonb) to authenticated;
