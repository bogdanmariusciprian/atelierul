-- =========================================================
-- 0121 · TABLA DE REDACTARE, CEA NOUĂ: „Ora cu elevul”
--
-- Cererea lui Marius (1 decembrie 2026): tabla aleasă și șlefuită local
-- (Diverse/tabla-redactare-modele/v01-simplu.html) trece pe site, în locul
-- tablei de până acum (0106–0112), pe care o găsea „foarte, foarte greoaie”.
--
-- CE SE SCHIMBĂ. Până acum era o singură tablă live, văzută de toți, din care
-- pagina profesorului copia lucrul în contul elevilor. Acum lucrul stă chiar
-- în LUCRARE (un rând în `learn_lessons_boards`, 0074), iar „ora” spune doar
-- ce lucrare e pe tablă și cine o vede:
--   · ora cu un elev de la meditații: o văd profesorul și elevul acela;
--   · ora cu toată clasa: o vede oricine intră ca Guest, logat ori nu;
--   · „Doar eu” (un model): o vede doar profesorul.
-- Elevul își scrie lucrările și singur, oricând, din contul lui.
--
-- 1. ORA: un rând pe tablă, în `redactare_ora`. Rândul nu se șterge niciodată
--    (Realtime nu poate filtra ștergerile după regula de citire); la încheiere
--    i se golește lucrarea, dar `elev` rămâne, ca elevul orei să afle pe loc că
--    ora s-a încheiat. Tot aici stau fișele lecției (Word ori PDF, găleata
--    `tabla-fise` din 0107 și 0118) și, pentru „Închidere fără salvare”, cum
--    era lucrarea la începutul orei (`inainte`) ori că e nouă (`noua`).
--    Citește: profesorul; elevul orei; oricine, cât e ora cu toată clasa.
--    Scrie: doar profesorul.
--
-- 2. LUCRAREA OREI CU CLASA se poate citi de oricine cât ține ora (altfel un
--    Guest n-ar vedea tabla). Celelalte reguli ale lui 0074 rămân: elevul umblă
--    doar la lucrările lui, profesorul le citește pe toate.
--
-- 3. SCRIEREA, FĂRĂ SĂ SE CALCE DOI OAMENI. La oră scriu deodată profesorul și
--    elevul, în aceeași lucrare. `redactare_scrie` pune lucrarea doar dacă nu
--    s-a schimbat între timp (numărul `rev` din ea): altfel întoarce lucrarea
--    de acum, iar pagina își pune din nou schimbările peste ea și mai încearcă.
--    Scrie stăpânul lucrării ori profesorul; nimeni altcineva.
--
-- 4. `redactare_sterge`: „Închidere fără salvare” la o lucrare începută chiar la
--    ora aceea, în contul unui elev. Doar profesorul, doar lucrările tablei.
--
-- 5. Realtime: `redactare_ora` și `learn_lessons_boards`, ca tabla să se schimbe
--    pe loc la amândoi. Realtime respectă regulile de citire de mai sus.
--
-- Ce rămâne neatins: `tabla_live`, `tabla_forme`, `scrie_enunt`,
-- `planner_pupils.can_board` (tabla de până acum). Pagina nouă nu le mai
-- folosește; se pot scoate mai târziu, într-o migrare a lor.
--
-- Se poate rula de mai multe ori.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Ora
-- ---------------------------------------------------------
create table if not exists public.redactare_ora (
  slug          text primary key check (slug ~ '^[a-z0-9-]{3,60}$'),
  lucrare_id    uuid references public.learn_lessons_boards (id) on delete set null,
  elev          uuid references public.profiles (id) on delete set null,
  clasa         boolean not null default false,
  treapta       int check (treapta is null or treapta between 1 and 60),
  scrie         boolean not null default false,
  inceput       timestamptz,
  noua          boolean not null default false,
  inainte       jsonb check (inainte is null or (jsonb_typeof(inainte) = 'object' and pg_column_size(inainte) <= 200000)),
  fise          jsonb not null default '[]'::jsonb
                check (jsonb_typeof(fise) = 'array' and pg_column_size(fise) <= 20000),
  actualizat_la timestamptz not null default now()
);

comment on table public.redactare_ora is
  'Ora de pe tabla de redactare: lucrarea de pe tablă, cine o vede, treapta profesorului, fișele lecției (0121).';

alter table public.redactare_ora enable row level security;

revoke all on public.redactare_ora from anon, authenticated;
grant select on public.redactare_ora to anon, authenticated;
grant insert, update on public.redactare_ora to authenticated;

drop policy if exists redactare_ora_citire on public.redactare_ora;
create policy redactare_ora_citire on public.redactare_ora
  for select to anon, authenticated
  using (public.is_admin_user() or clasa or (elev is not null and elev = auth.uid()));

drop policy if exists redactare_ora_pune on public.redactare_ora;
create policy redactare_ora_pune on public.redactare_ora
  for insert to authenticated
  with check (public.is_admin_user());

drop policy if exists redactare_ora_schimba on public.redactare_ora;
create policy redactare_ora_schimba on public.redactare_ora
  for update to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

/* Rândul tablei, cu fișa de pe tabla veche, dacă era una. */
insert into public.redactare_ora (slug, fise)
select 'redactare-enunturi',
       coalesce((select jsonb_build_array(t.data -> 'fisa') from public.tabla_live t
                 where t.slug = 'redactare-enunturi' and jsonb_typeof(t.data -> 'fisa') = 'object'), '[]'::jsonb)
on conflict (slug) do nothing;

-- ---------------------------------------------------------
-- 2. Lucrarea orei cu clasa: o citește oricine, cât ține ora
-- ---------------------------------------------------------
grant select on public.learn_lessons_boards to anon;

drop policy if exists learn_lessons_boards_ora_clasa on public.learn_lessons_boards;
create policy learn_lessons_boards_ora_clasa on public.learn_lessons_boards
  for select to anon, authenticated
  using (exists (select 1 from public.redactare_ora o
                 where o.clasa and o.lucrare_id = learn_lessons_boards.id));

-- ---------------------------------------------------------
-- 3. Scrierea unei lucrări, fără să se calce doi oameni
-- ---------------------------------------------------------
/* Întoarce { stare: 'gata', rev } ori { stare: 'conflict', rev, data } (lucrarea
   de acum, peste care pagina își pune din nou schimbările), ori { stare:
   'inchis' | 'lipsa' | 'gresit' }. */
create or replace function public.redactare_scrie(p_id uuid, p_rev int, p_data jsonb)
returns jsonb
language plpgsql security definer set search_path to 'public'
as $$
declare
  r   record;
  rev int;
begin
  if auth.uid() is null then
    return jsonb_build_object('stare', 'inchis');
  end if;
  if p_id is null or p_rev is null or p_rev < 0
     or p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 200000 then
    return jsonb_build_object('stare', 'gresit');
  end if;

  select user_id, data into r from public.learn_lessons_boards
    where id = p_id and lesson_slug = 'lectura-redactare-enunturi'
    for update;
  if not found then
    return jsonb_build_object('stare', 'lipsa');
  end if;
  if r.user_id <> auth.uid() and not public.is_admin_user() then
    return jsonb_build_object('stare', 'inchis');
  end if;

  rev := case when jsonb_typeof(r.data -> 'rev') = 'number' then (r.data ->> 'rev')::int else 0 end;
  if rev <> p_rev then
    return jsonb_build_object('stare', 'conflict', 'rev', rev, 'data', r.data);
  end if;

  update public.learn_lessons_boards
     set data = p_data || jsonb_build_object('rev', rev + 1)
   where id = p_id;
  return jsonb_build_object('stare', 'gata', 'rev', rev + 1);
end;
$$;

revoke all on function public.redactare_scrie(uuid, int, jsonb) from public;
grant execute on function public.redactare_scrie(uuid, int, jsonb) to authenticated;

-- ---------------------------------------------------------
-- 4. „Închidere fără salvare”: lucrarea nouă a elevului dispare
-- ---------------------------------------------------------
create or replace function public.redactare_sterge(p_id uuid)
returns boolean
language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.is_admin_user() then
    raise exception 'numai profesorul șterge lucrări din contul elevilor' using errcode = '42501';
  end if;
  delete from public.learn_lessons_boards
   where id = p_id and lesson_slug = 'lectura-redactare-enunturi';
  return found;
end;
$$;

revoke all on function public.redactare_sterge(uuid) from public;
grant execute on function public.redactare_sterge(uuid) to authenticated;

-- ---------------------------------------------------------
-- 5. Realtime
-- ---------------------------------------------------------
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['redactare_ora', 'learn_lessons_boards'] loop
      if not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

-- ---------- PAZA ----------
do $$
declare f oid;
begin
  if not (select relrowsecurity from pg_class where oid = 'public.redactare_ora'::regclass) then
    raise exception '0121: RLS nu e pornit pe redactare_ora';
  end if;
  if (select count(*) from pg_policies where schemaname = 'public' and tablename = 'redactare_ora') <> 3 then
    raise exception '0121: redactare_ora trebuie să aibă exact trei reguli (citire, punere, schimbare)';
  end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'redactare_ora'
               and cmd in ('INSERT', 'UPDATE') and coalesce(with_check, qual) not like '%is_admin_user()%') then
    raise exception '0121: scrierea orei nu e păzită de is_admin_user()';
  end if;
  if has_table_privilege('anon', 'public.redactare_ora', 'INSERT')
     or has_table_privilege('anon', 'public.redactare_ora', 'UPDATE')
     or has_table_privilege('anon', 'public.redactare_ora', 'DELETE')
     or has_table_privilege('authenticated', 'public.redactare_ora', 'DELETE') then
    raise exception '0121: cineva în afară de profesor poate scrie ori șterge ora';
  end if;

  -- Vizitatorul nelogat doar citește lucrări, și doar pe cea a orei cu clasa.
  if has_table_privilege('anon', 'public.learn_lessons_boards', 'INSERT')
     or has_table_privilege('anon', 'public.learn_lessons_boards', 'UPDATE')
     or has_table_privilege('anon', 'public.learn_lessons_boards', 'DELETE') then
    raise exception '0121: vizitatorul nelogat poate scrie în lucrări';
  end if;
  if not exists (select 1 from pg_policies where tablename = 'learn_lessons_boards'
                   and policyname = 'learn_lessons_boards_ora_clasa' and cmd = 'SELECT'
                   and qual like '%clasa%' and qual like '%lucrare_id%') then
    raise exception '0121: lucrarea orei cu clasa nu e legată de oră';
  end if;
  -- Regulile lui 0074 rămân: profesorul doar citește direct lucrările elevilor.
  if exists (select 1 from pg_policies where tablename = 'learn_lessons_boards'
               and policyname = 'learn_lessons_boards_teacher_read' and cmd <> 'SELECT') then
    raise exception '0121: regula profesorului pe learn_lessons_boards nu mai e doar de citire';
  end if;

  foreach f in array array['public.redactare_scrie(uuid, int, jsonb)'::regprocedure,
                           'public.redactare_sterge(uuid)'::regprocedure] loop
    if not (select prosecdef from pg_proc where oid = f) then
      raise exception '0121: % trebuie să ruleze ca security definer', f;
    end if;
    if has_function_privilege('anon', f, 'EXECUTE') then
      raise exception '0121: vizitatorul nelogat poate chema %', f;
    end if;
  end loop;
  if position('is_admin_user()' in (select prosrc from pg_proc where oid = 'public.redactare_scrie(uuid, int, jsonb)'::regprocedure)) = 0
     or position('auth.uid()' in (select prosrc from pg_proc where oid = 'public.redactare_scrie(uuid, int, jsonb)'::regprocedure)) = 0 then
    raise exception '0121: redactare_scrie nu întreabă cine scrie';
  end if;
  if position('is_admin_user()' in (select prosrc from pg_proc where oid = 'public.redactare_sterge(uuid)'::regprocedure)) = 0 then
    raise exception '0121: redactare_sterge nu cere profesorul';
  end if;

  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and (select count(*) from pg_publication_tables where pubname = 'supabase_realtime'
            and tablename in ('redactare_ora', 'learn_lessons_boards')) <> 2 then
    raise exception '0121: ora ori lucrările nu sunt în Realtime';
  end if;
end $$;
