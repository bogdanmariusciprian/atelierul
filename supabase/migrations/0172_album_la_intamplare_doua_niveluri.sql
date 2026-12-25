-- =========================================================
-- 0172: albumul cu piese: imaginile vin LA ÎNTÂMPLARE, iar povestea, pe NIVELUL elevului.
--
-- 1. La întâmplare. Până acum toți elevii primeau imaginile în aceeași ordine. De acum fiecare are
--    ordinea lui: numărul elevului și al imaginii, amestecate (md5), dau mereu același rezultat, deci
--    imaginea următoare nu se schimbă de la o rundă la alta. Cea începută se termină întâi, ca până
--    acum. Nu se mută și nu se șterge nicio piesă.
--
-- 2. Două povești. `poveste` rămâne cea de gimnaziu, `poveste_liceu` e varianta mai adâncă, cu aceeași
--    formă. Elevul o primește pe a lui, tot abia când are toate piesele; dacă lipsește, pe cealaltă.
--
-- 3. Cine e la liceu (_elev_liceu): întâi după „Clasa” din profil; dacă e goală, după ultimele lui
--    runde de FlashGame (întrebări de clasa a XII-a ori de clasa a VIII-a). Altfel, gimnaziu.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

alter table public.puzzle_imagini add column if not exists poveste_liceu jsonb;
comment on column public.puzzle_imagini.poveste is 'Povestea pentru gimnaziu: { spune, repere: [{ ce, inseamna, text, x, y }], gand }.';
comment on column public.puzzle_imagini.poveste_liceu is 'Povestea pentru liceu, aceeași formă.';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'puzzle_poveste_liceu_forma' and conrelid = 'public.puzzle_imagini'::regclass) then
    alter table public.puzzle_imagini add constraint puzzle_poveste_liceu_forma check (
      poveste_liceu is null
      or (jsonb_typeof(poveste_liceu) = 'object' and jsonb_typeof(coalesce(poveste_liceu -> 'repere', '[]'::jsonb)) = 'array' and char_length(poveste_liceu::text) <= 12000));
  end if;
end $$;

-- ---------- la ce nivel e elevul ----------

-- „Clasa” din profil e scrisă de elev, cum vrea el: „clasa a X-a B”, „9 C”, „XI”, „liceu”.
create or replace function public._clasa_de_liceu(p_clasa text)
returns boolean
language sql immutable
set search_path = public
as $$
  select case
    when c ~ '(^|[^0-9])(9|1[0-3])([^0-9]|$)' or c ~ '(^|[^a-z])(ix|x|xi|xii|xiii)[a-h]?([^a-z]|$)' then true
    when c ~ '(^|[^0-9])[5-8]([^0-9]|$)' or c ~ '(^|[^a-z])(v|vi|vii|viii)[a-h]?([^a-z]|$)' then false
    when c ~ 'lice|student|facult|absolvent' then true
    when c ~ 'gimnaz' then false
  end from (select lower(coalesce(p_clasa, '')) as c) x;
$$;

create or replace function public._elev_liceu(p_elev uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce(
    (select public._clasa_de_liceu(f.grade) from public.profiles f where f.id = p_elev),
    (select avg((q.clasa >= 9)::int) > 0.5
       from (select r.intrebari[1] as intai from public.jocuri_runde r
              where r.user_id = p_elev and r.joc = 'flashgame'
              order by r.inceputa desc limit 20) u
       join public.flash_intrebari q on q.id = u.intai),
    false);
$$;
revoke all on function public._clasa_de_liceu(text) from public, anon, authenticated;
revoke all on function public._elev_liceu(uuid) from public, anon, authenticated;

-- ---------- locul unei imagini neîncepute în ordinea unui elev ----------

create or replace function public._puzzle_loc(p_elev uuid, p_imagine integer)
returns text
language sql immutable
set search_path = public
as $$ select md5(p_elev::text || ':' || p_imagine::text) $$;
revoke all on function public._puzzle_loc(uuid, integer) from public, anon, authenticated;

-- ---------- piesele de după o rundă: ca la 0155, cu imaginea nouă luată la întâmplare ----------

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
     order by (n.are = 0), public._puzzle_loc(new.user_id, x.id), x.id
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

-- ---------- albumul elevului: ca la 0150, cu ordinea lui și cu povestea nivelului lui ----------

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
  ), n as (select public._elev_liceu(auth.uid()) as liceu)
  select jsonb_build_object(
    'total', (select count(*) from a),
    'lista', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'col', a.coloane, 'rand', a.randuri, 'l', a.latime, 'h', a.inaltime,
               'dosar', case when a.taiata then a.dosar end,
               'fisier', case when a.are = a.cate then a.fisier end,
               'titlu', case when a.are = a.cate then a.titlu end,
               'poveste', case when a.are < a.cate then null
                               when n.liceu then coalesce(a.poveste_liceu, a.poveste)
                               else coalesce(a.poveste, a.poveste_liceu) end,
               'gata', case when a.are = a.cate then a.ultima end,
               'piese', coalesce(a.piese, '[]'::jsonb)) order by a.intai nulls last, a.ordine, a.id)
        from a cross join n
       where a.are > 0
          or (a.id = (select b.id from a b where b.are = 0 order by public._puzzle_loc(auth.uid(), b.id), b.id limit 1)
              and not exists (select 1 from a b where b.are between 1 and b.cate - 1))), '[]'::jsonb));
$$;
revoke all on function public.puzzle_mele() from public, anon;
grant execute on function public.puzzle_mele() to authenticated;
