-- =========================================================
-- Migrarea 0149: ALBUMUL. Puzzle-ul nu mai e o pagină aparte: se deschide din fiecare joc, iar
-- piesele se așază singure la locul lor.
--
-- 1. CÂTE PIESE ADUCE O RUNDĂ FĂRĂ GREȘEALĂ: după cât de grea a fost. VerbGame: Ușor 1, Mediu 2,
-- Greu 3. FlashGame: fără cronometru 1, cu 45 de secunde 2, cu 25 de secunde 3. Dacă imaginea de
-- acum se umple, restul pieselor merg la următoarea. (_puzzle_cate, _puzzle_da)
--
-- 2. IMAGINEA NU SE POATE VEDEA ÎNAINTE DE ULTIMA PIESĂ, nici căutată cu dinadinsul. Fiecare
-- piesă e un fișier separat, tăiat în browserul profesorului când adaugă imaginea:
--     <numele fișierului>/<coloane>x<rânduri>/<piesa>
-- Elevul poate descărca numai bucățile pieselor lui, iar fișierul întreg și titlul, abia când le
-- are pe toate. `taiata` spune dacă bucățile sunt gata. (puzzle_am_piesa, puzzle_mele)
--
-- 3. `asezata` înseamnă acum „a văzut-o căzând în album”. Pagina le arată o singură dată pe cele
-- noi, chiar dacă elevul a închis jocul înainte să le vadă. (puzzle_vazute)
--
-- `runda` e unică, deci o poartă numai prima piesă a rundei; celelalte au aceeași `primita`.
-- puzzle_din_runda și puzzle_asaza rămân numai pentru paginile deschise dinainte.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

alter table public.puzzle_imagini add column if not exists taiata boolean not null default false;
comment on column public.puzzle_imagini.taiata is 'Bucățile pieselor sunt în galeată, pentru grila de acum.';

create or replace function public._puzzle_dosar(i public.puzzle_imagini)
returns text
language sql immutable
set search_path = public
as $$ select split_part(i.fisier, '.', 1) || '/' || i.coloane || 'x' || i.randuri $$;
revoke all on function public._puzzle_dosar(public.puzzle_imagini) from public, anon, authenticated;

create or replace function public._puzzle_cate(p_joc text, p_nivel integer, p_ceas integer)
returns integer
language sql immutable
set search_path = public
as $$
  select case p_joc
           when 'verbgame' then least(3, greatest(1, coalesce(p_nivel, 1)))
           when 'flashgame' then case when coalesce(p_ceas, 0) = 0 then 1 when p_ceas <= 25 then 3 else 2 end
           else 1 end;
$$;
revoke all on function public._puzzle_cate(text, integer, integer) from public, anon, authenticated;

create or replace function public._puzzle_da()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  i public.puzzle_imagini;
begin
  -- două runde terminate deodată, în două file, nu primesc aceleași piese
  perform pg_advisory_xact_lock(hashtextextended('puzzle:' || new.user_id, 0));
  for k in 1 .. public._puzzle_cate(new.joc, new.nivel, new.ceas) loop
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

-- Albumul elevului: imaginile începute, în ordinea în care au venit, iar dacă n-are niciuna
-- neterminată, și următoarea, goală. `piese`: [numărul, a văzut-o?].
create or replace function public.puzzle_mele()
returns jsonb
language sql stable security definer
set search_path = public
as $$
  with a as (
    select i.*, public._puzzle_dosar(i) as dosar, i.coloane * i.randuri as cate, x.piese, x.are, x.intai, x.ultima
      from public.puzzle_imagini i
     cross join lateral (
       select jsonb_agg(jsonb_build_array(p.piesa, (p.asezata is not null)::int) order by p.primita, p.piesa) as piese,
              count(*) as are, min(p.primita) as intai, max(p.primita) as ultima
         from public.puzzle_piese p
        where p.imagine = i.id and p.user_id = auth.uid()) x
     where i.activ or x.are > 0
  )
  select jsonb_build_object(
    'total', (select count(*) from a),
    'lista', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'col', a.coloane, 'rand', a.randuri, 'l', a.latime, 'h', a.inaltime,
               'dosar', case when a.taiata then a.dosar end,
               'fisier', case when a.are = a.cate then a.fisier end,
               'titlu', case when a.are = a.cate then a.titlu end,
               'gata', case when a.are = a.cate then a.ultima end,
               'piese', coalesce(a.piese, '[]'::jsonb)) order by a.intai nulls last, a.ordine, a.id)
        from a
       where a.are > 0
          or (a.id = (select b.id from a b where b.are = 0 order by b.ordine, b.id limit 1)
              and not exists (select 1 from a b where b.are between 1 and b.cate - 1))), '[]'::jsonb));
$$;
revoke all on function public.puzzle_mele() from public, anon;
grant execute on function public.puzzle_mele() to authenticated;

-- Elevul le-a văzut căzând în album: [[imaginea, piesa], …].
create or replace function public.puzzle_vazute(p_piese jsonb)
returns void
language sql volatile security definer
set search_path = public
as $$
  update public.puzzle_piese p set asezata = now()
    from jsonb_array_elements(case when jsonb_typeof(p_piese) = 'array' then p_piese else '[]'::jsonb end) x
   where p.user_id = auth.uid() and p.asezata is null and p.imagine = (x ->> 0)::int and p.piesa = (x ->> 1)::int;
$$;
revoke all on function public.puzzle_vazute(jsonb) from public, anon;
grant execute on function public.puzzle_vazute(jsonb) to authenticated;

-- Ce are voie elevul să descarce din galeată: bucata unei piese pe care o are, ori imaginea
-- întreagă, dacă le are pe toate. O întreabă politica „puzzle_citire” (0148).
create or replace function public.puzzle_am_piesa(p_fisier text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.puzzle_imagini i
     where case when strpos(p_fisier, '/') > 0
       then exists (select 1 from public.puzzle_piese p
                     where p.user_id = auth.uid() and p.imagine = i.id and p_fisier = public._puzzle_dosar(i) || '/' || p.piesa)
       else i.fisier = p_fisier
        and (select count(*) from public.puzzle_piese p where p.user_id = auth.uid() and p.imagine = i.id) = i.coloane * i.randuri end);
$$;
revoke all on function public.puzzle_am_piesa(text) from public, anon;
grant execute on function public.puzzle_am_piesa(text) to authenticated;

-- Tabelul profesorului: o imagine e strânsă când elevul are toate piesele ei.
create or replace function public.puzzle_tabel()
returns jsonb
language sql stable security definer
set search_path = public
as $$
  with e as (
    select p.user_id, p.imagine, count(*) as are, max(p.primita) as ultima, i.coloane * i.randuri as cate
      from public.puzzle_piese p join public.puzzle_imagini i on i.id = p.imagine
     group by p.user_id, p.imagine, i.coloane, i.randuri
  )
  select case when public.is_admin_user() then jsonb_build_object(
    'imagini', (select coalesce(jsonb_agg(to_jsonb(i) || jsonb_build_object(
                  'dosar', public._puzzle_dosar(i),
                  'lucreaza', (select count(*) from e where e.imagine = i.id and e.are < e.cate),
                  'gata', (select count(*) from e where e.imagine = i.id and e.are = e.cate)) order by i.ordine, i.id), '[]'::jsonb)
                  from public.puzzle_imagini i),
    'elevi', (select coalesce(jsonb_agg(x.r), '[]'::jsonb) from (
                select jsonb_build_object('id', e.user_id, 'nume', coalesce(nullif(btrim(concat_ws(' ', f.last_name, f.first_name)), ''), f.display_name),
                         'piese', sum(e.are), 'tava', 0, 'gata', count(*) filter (where e.are = e.cate), 'ultima', max(e.ultima),
                         'acum', (array_agg(jsonb_build_object('id', e.imagine, 'are', e.are, 'din', e.cate) order by e.ultima desc, e.are - e.cate))[1]) as r
                  from e join public.profiles f on f.id = e.user_id
                 group by e.user_id, f.last_name, f.first_name, f.display_name) x)) end;
$$;
revoke all on function public.puzzle_tabel() from public, anon;
grant execute on function public.puzzle_tabel() to authenticated;
