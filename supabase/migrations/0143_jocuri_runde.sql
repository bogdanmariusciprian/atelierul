-- =========================================================
-- Migrarea 0143: PUNCTAJELE LA JOCURI, în contul elevului, rundă cu rundă.
--
-- Până acum recordul stătea numai în browserul elevului. De aici înainte fiecare
-- rundă terminată rămâne în cont: ce joc, din ce temă, câte corecte, punctajul,
-- când și cât a durat, plus ce a răspuns la fiecare întrebare.
--
-- PUNCTAJUL ÎL SCRIE SERVERUL, nu pagina. La pornire, serverul alege întrebările
-- și ține minte runda (flash_incepe); la fiecare răspuns, tot el hotărăște și
-- notează (flash_raspunde); la ultimul răspuns runda se încheie singură. Pagina nu
-- trimite niciodată un punctaj, deci nimeni nu-și poate pune unul.
--
-- CINE VEDE: elevul, rundele lui; profesorul, ale tuturor. Nimeni altcineva.
-- FĂRĂ CONT se joacă la fel ca înainte (flash_runda, flash_raspuns), dar nu se
-- salvează nimic. Rundele profesorului nu se salvează nici ele.
--
-- UN JOC NOU scrie tot în jocuri_runde, cu numele lui la `joc` și cu funcțiile lui
-- de pornire și de răspuns.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

create table if not exists public.jocuri_runde (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null,                       -- legătura cu profiles e la sfârșit
  joc         text not null,                       -- 'flashgame'
  tema        text,                                -- din ce s-a jucat; null = din toate
  ceas        smallint not null default 0 check (ceas between 0 and 600),  -- secunde de întrebare; 0 = fără
  intrebari   uuid[] not null,                     -- cele date de server, în ordinea din joc
  raspunsuri  jsonb not null default '{}'::jsonb,  -- { "<id>": { "r": trimis, "t": ce scria pe el, "bun": true } }
  total       smallint not null check (total > 0),
  corecte     smallint not null default 0,
  punctaj     smallint generated always as ((round(corecte * 100.0 / total))::smallint) stored,
  inceputa    timestamptz not null default now(),
  terminata   timestamptz,                         -- null = neterminată: nu se arată nicăieri
  constraint jocuri_runde_corecte check (corecte between 0 and total)
);
comment on table public.jocuri_runde is
  'Rundele jucate la jocuri (Teste → Clasa a 8-a → Jocuri), cu punctajul lor. Le scrie numai serverul, prin funcțiile jocului.';

create index if not exists jocuri_runde_ale_elevului on public.jocuri_runde (user_id, terminata desc);
create index if not exists jocuri_runde_terminate on public.jocuri_runde (terminata desc) where terminata is not null;

alter table public.jocuri_runde enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                   and tablename = 'jocuri_runde' and policyname = 'jocuri_runde_citire') then
    create policy jocuri_runde_citire on public.jocuri_runde
      for select using (user_id = (select auth.uid()) or (select public.is_admin_user()));
  end if;
end $$;
revoke all on public.jocuri_runde from anon, authenticated;
grant select on public.jocuri_runde to authenticated;   -- de scris, scriu doar funcțiile de mai jos

-- ---------------------------------------------------------
-- Verdictul unui răspuns, fără să numere și fără să scrie nimic. E partea care
-- hotărăște din flash_raspuns (0142), scoasă deoparte ca s-o folosească și runda
-- salvată. `ales` = ce a răspuns, ca text (varianta aleasă ori cuvântul scris).
-- ---------------------------------------------------------
create or replace function public._flash_verdict(p_id uuid, p_raspuns text)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
           'bun', case when q.tip = 'completare'
                    then public._flash_curat(p_raspuns) <> ''
                         and exists (select 1 from unnest(q.raspunsuri) x
                                      where public._flash_curat(x) = public._flash_curat(p_raspuns))
                    else btrim(coalesce(p_raspuns, '')) = q.corect::text end,
           'varianta', q.corect,
           'raspuns', case when q.tip = 'completare' then q.raspunsuri[1]
                           else q.variante ->> q.corect::int end,
           'explicatie', q.explicatie,
           'ales', case when q.tip = 'completare' then left(btrim(coalesce(p_raspuns, '')), 60)
                        when btrim(coalesce(p_raspuns, '')) ~ '^[0-3]$' then q.variante ->> btrim(p_raspuns)::int
                        else '' end)
    from public.flash_intrebari q
   where q.id = p_id;
$$;
revoke all on function public._flash_verdict(uuid, text) from public, anon, authenticated;

-- Aceeași funcție ca la 0142, cu verdictul luat de mai sus.
create or replace function public.flash_raspuns(p_id uuid, p_raspuns text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v jsonb := public._flash_verdict(p_id, p_raspuns);
begin
  if v is null then
    return jsonb_build_object('error', 'not-available');
  end if;
  -- cât de grea e întrebarea, pentru tabelul profesorului; jocurile lui nu se numără
  if not public.is_admin_user() then
    update public.flash_intrebari
       set jucate = jucate + 1, corecte = corecte + (v ->> 'bun')::boolean::int
     where id = p_id;
  end if;
  return v;
end $$;
revoke all on function public.flash_raspuns(uuid, text) from public;
grant execute on function public.flash_raspuns(uuid, text) to anon, authenticated;

-- ---------------------------------------------------------
-- PORNIREA unei runde care se salvează. Întoarce { runda, intrebari }: întrebările
-- vin ca din flash_runda, fără răspunsuri, iar `runda` e numărul sub care se scrie.
--   p_vazute: ce ține minte browserul. Pentru cine are cont, contează ce a jucat
--             contul, de pe orice dispozitiv; ce e doar în browser trece drept mai vechi.
--   O rundă lăsată neterminată de peste o zi nu mai e de niciun folos: locul ei se
--   refolosește, ca să nu se adune rânduri goale.
-- ---------------------------------------------------------
create or replace function public.flash_incepe(p_tema text default null, p_vazute uuid[] default '{}', p_ceas integer default 0)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu    uuid := auth.uid();
  v_ceas  smallint := least(greatest(coalesce(p_ceas, 0), 0), 600);
  v_cont  uuid[];
  v_lista jsonb;
  v_ids   uuid[];
  v_runda uuid;
begin
  if v_eu is null or public.is_admin_user() then
    return jsonb_build_object('runda', null, 'intrebari', public.flash_runda(p_tema, coalesce(p_vazute, '{}')));
  end if;

  select coalesce(array_agg(x.id order by x.ultima), '{}') into v_cont
    from (select k.id::uuid as id, max(r.inceputa) as ultima
            from public.jocuri_runde r
           cross join lateral jsonb_object_keys(r.raspunsuri) as k(id)
           where r.user_id = v_eu and r.joc = 'flashgame'
           group by k.id) x;

  v_lista := public.flash_runda(p_tema,
    array(select u.id from unnest(coalesce(p_vazute, '{}')) with ordinality as u(id, loc)
           where u.id <> all (v_cont) order by u.loc) || v_cont);
  select array_agg((e.q ->> 'id')::uuid order by e.loc) into v_ids
    from jsonb_array_elements(v_lista) with ordinality as e(q, loc);
  if v_ids is null then
    return jsonb_build_object('runda', null, 'intrebari', v_lista);
  end if;

  update public.jocuri_runde
     set tema = p_tema, ceas = v_ceas, intrebari = v_ids, raspunsuri = '{}'::jsonb,
         total = cardinality(v_ids), corecte = 0, inceputa = now()
   where id = (select r.id from public.jocuri_runde r
                where r.user_id = v_eu and r.joc = 'flashgame'
                  and r.terminata is null and r.inceputa < now() - interval '1 day'
                order by r.inceputa limit 1)
  returning id into v_runda;
  if v_runda is null then
    insert into public.jocuri_runde (user_id, joc, tema, ceas, intrebari, total)
    values (v_eu, 'flashgame', p_tema, v_ceas, v_ids, cardinality(v_ids))
    returning id into v_runda;
  end if;
  return jsonb_build_object('runda', v_runda, 'intrebari', v_lista);
end $$;
revoke all on function public.flash_incepe(text, uuid[], integer) from public, anon;
grant execute on function public.flash_incepe(text, uuid[], integer) to authenticated;

-- ---------------------------------------------------------
-- UN RĂSPUNS într-o rundă salvată. Întoarce verdictul (ca flash_raspuns), plus:
--   salvat  – s-a scris în rundă;
--   r       – răspunsul care s-a scris. Contează PRIMUL: dacă netul a înghițit
--             verdictul și pagina întreabă iar, vine verdictul primului răspuns;
--   final   – după ultima întrebare: punctajul, câte corecte și recordul de dinainte
--             la aceeași temă (null la prima rundă).
-- O rundă care nu e a ta ori o întrebare care nu e în ea: doar verdictul, nescris.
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
    v_dat := jsonb_build_object('r', left(btrim(coalesce(p_raspuns, '')), 60), 't', v -> 'ales', 'bun', v -> 'bun');
    update public.jocuri_runde
       set raspunsuri = raspunsuri || jsonb_build_object(p_id::text, v_dat),
           corecte    = corecte + (v ->> 'bun')::boolean::int,
           terminata  = case when (select count(*) from jsonb_object_keys(r.raspunsuri)) + 1 >= total then now() end
     where id = r.id
    returning * into r;
  else
    v := public._flash_verdict(p_id, v_dat ->> 'r') || jsonb_build_object('bun', v_dat -> 'bun');
  end if;

  return v || jsonb_build_object(
    'salvat', true,
    'r', v_dat ->> 'r',
    'final', case when r.terminata is not null then jsonb_build_object(
        'punctaj', r.punctaj, 'corecte', r.corecte,
        'record', (select max(x.punctaj) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.tema is not distinct from r.tema
                      and x.terminata is not null and x.id <> r.id)) end);
end $$;
revoke all on function public.flash_raspunde(uuid, uuid, text) from public, anon;
grant execute on function public.flash_raspunde(uuid, uuid, text) to authenticated;

-- ---------------------------------------------------------
-- O RUNDĂ TERMINATĂ, recitită: întrebările, ce a răspuns și răspunsurile corecte, cu
-- explicații. Elevul le-a văzut deja în joc, deci nu se află nimic în plus. O poate
-- citi numai cel care a jucat-o și profesorul.
-- ---------------------------------------------------------
create or replace function public.flash_revede(p_runda uuid)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_agg(jsonb_build_object(
           'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'enunt', q.enunt,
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

-- ---------------------------------------------------------
-- CE ARE ELEVUL LA FIECARE JOC, pe scurt:
--   { "flashgame": { "runde": 12, "medie": 78, "record": 100,
--                    "recorduri": { "toate": 90, "gramatica": 100 } } }
-- ---------------------------------------------------------
create or replace function public.jocurile_mele()
returns jsonb
language sql stable security invoker
set search_path = public
as $$
  select coalesce(jsonb_object_agg(j.joc, jsonb_build_object(
           'runde', j.runde, 'medie', j.medie, 'record', j.record, 'recorduri', j.recorduri)), '{}'::jsonb)
    from (select t.joc, sum(t.n) as runde, round(sum(t.s)::numeric / sum(t.n)) as medie,
                 max(t.r) as record, jsonb_object_agg(coalesce(t.tema, 'toate'), t.r) as recorduri
            from (select joc, tema, count(*) as n, sum(punctaj) as s, max(punctaj) as r
                    from public.jocuri_runde
                   where user_id = (select auth.uid()) and terminata is not null
                   group by joc, tema) t
           group by t.joc) j;
$$;
revoke all on function public.jocurile_mele() from public, anon;
grant execute on function public.jocurile_mele() to authenticated;

-- ---------------------------------------------------------
-- Legătura cu contul: când se șterge contul, pleacă și rundele lui.
-- ---------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'jocuri_runde_user_id_fkey') then
    alter table public.jocuri_runde
      add constraint jocuri_runde_user_id_fkey
      foreign key (user_id) references public.profiles (id) on delete cascade;
  end if;
end $$;
