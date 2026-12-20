-- =========================================================
-- Migrarea 0148: PUZZLE-UL. O rundă rezolvată fără nicio greșeală aduce o piesă.
--
-- CUM SE DĂ O PIESĂ. Când o rundă se încheie cu toate răspunsurile corecte, la orice joc care
-- se salvează în jocuri_runde, un declanșator alege la întâmplare una dintre piesele care îi
-- mai lipsesc elevului din puzzle-ul la care lucrează. Pagina nu cere și nu trimite nimic: nu
-- are cum să-și dea singură o piesă. O rundă dă cel mult o piesă (runda e unică).
--
-- ORDINEA. Toți elevii primesc imaginile în aceeași ordine. Se trece la următoarea abia când
-- din cea de acum s-au strâns toate piesele. O imagine scoasă din joc nu mai începe la nimeni,
-- dar cine a început-o o duce la capăt.
--
-- CE VEDE ELEVUL: piesele lui; titlul unei imagini, numai după ce a așezat-o toată; fișierul
-- imaginii, numai dacă are măcar o piesă din ea. Profesorul vede tot.
--
-- IMAGINILE stau într-un loc privat (Storage, galeata „puzzle”), nu în depozitul site-ului, care
-- e public: sunt desene ale unor autori. Le urcă profesorul, din „Imaginile puzzle-ului”.
--
-- TĂIETURA nu se ține în bază: iese mereu aceeași din numărul imaginii și din câte coloane și
-- rânduri are (puzzle-piese.js). De aceea grila nu se mai schimbă după ce s-a dat o piesă.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

create table if not exists public.puzzle_imagini (
  id        integer generated always as identity primary key,
  titlu     text not null check (char_length(btrim(titlu)) between 1 and 80),
  fisier    text not null unique,          -- numele din galeata „puzzle”
  latime    smallint not null check (latime between 100 and 6000),
  inaltime  smallint not null check (inaltime between 100 and 6000),
  coloane   smallint not null check (coloane between 2 and 10),
  randuri   smallint not null check (randuri between 2 and 12),
  ordine    integer not null default 1000,
  activ     boolean not null default true,
  creata    timestamptz not null default now(),
  constraint puzzle_cate_piese check (coloane * randuri between 12 and 48)
);
comment on table public.puzzle_imagini is 'Puzzle-urile de la Jocuri: imaginea, în câte piese se taie și în ce ordine vin.';

create table if not exists public.puzzle_piese (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  imagine  integer not null references public.puzzle_imagini (id),  -- o imagine din care s-au dat piese nu se poate șterge
  piesa    smallint not null check (piesa >= 0),                    -- de la 0, pe rânduri
  runda    uuid unique references public.jocuri_runde (id) on delete set null,
  primita  timestamptz not null default now(),
  asezata  timestamptz,                                             -- null = încă în tavă
  primary key (user_id, imagine, piesa)
);
create index if not exists puzzle_piese_imagine on public.puzzle_piese (imagine);
comment on table public.puzzle_piese is 'Piesele de puzzle câștigate. Le scrie numai serverul.';

alter table public.puzzle_imagini enable row level security;
alter table public.puzzle_piese enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and policyname = 'puzzle_imagini_profesor') then
    create policy puzzle_imagini_profesor on public.puzzle_imagini for all to authenticated
      using ((select public.is_admin_user())) with check ((select public.is_admin_user()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and policyname = 'puzzle_piese_citire') then
    create policy puzzle_piese_citire on public.puzzle_piese for select to authenticated
      using (user_id = (select auth.uid()) or (select public.is_admin_user()));
  end if;
end $$;
revoke all on public.puzzle_imagini, public.puzzle_piese from anon, authenticated;
grant select, insert, update, delete on public.puzzle_imagini to authenticated; -- politica lasă numai profesorul
grant select on public.puzzle_piese to authenticated;

-- ---------------------------------------------------------
-- Piesa, la sfârșitul unei runde fără greșeală.
-- ---------------------------------------------------------
create or replace function public._puzzle_da()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  i public.puzzle_imagini;
begin
  -- două runde terminate deodată, în două file, nu primesc aceeași piesă
  perform pg_advisory_xact_lock(hashtextextended('puzzle:' || new.user_id, 0));
  select x.* into i
    from public.puzzle_imagini x
   cross join lateral (select count(*) as are from public.puzzle_piese p where p.user_id = new.user_id and p.imagine = x.id) n
   where n.are < x.coloane * x.randuri and (x.activ or n.are > 0)
   order by (n.are = 0), x.ordine, x.id
   limit 1;
  if i.id is not null then
    insert into public.puzzle_piese (user_id, imagine, piesa, runda)
    select new.user_id, i.id, k, new.id
      from generate_series(0, i.coloane * i.randuri - 1) k
     where not exists (select 1 from public.puzzle_piese p where p.user_id = new.user_id and p.imagine = i.id and p.piesa = k)
     order by random()
     limit 1
    on conflict do nothing;
  end if;
  return null;
exception when others then
  raise warning 'puzzle: %', sqlerrm; -- fără piesă, dar răspunsul elevului rămâne scris
  return null;
end $$;
revoke all on function public._puzzle_da() from public, anon, authenticated;

create or replace trigger puzzle_da
  after update of terminata on public.jocuri_runde
  for each row when (old.terminata is null and new.terminata is not null and new.corecte = new.total)
  execute function public._puzzle_da();

-- Grila unei imagini din care s-au dat piese nu se mai schimbă: piesele ar avea altă formă.
create or replace function public._puzzle_grila()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.puzzle_piese where imagine = old.id) then
    raise exception 'din puzzle-ul acesta s-au dat deja piese';
  end if;
  return new;
end $$;
revoke all on function public._puzzle_grila() from public, anon, authenticated;
create or replace trigger puzzle_grila
  before update of coloane, randuri, fisier on public.puzzle_imagini
  for each row when ((old.coloane, old.randuri, old.fisier) is distinct from (new.coloane, new.randuri, new.fisier))
  execute function public._puzzle_grila();

-- ---------------------------------------------------------
-- Ce cere pagina elevului.
-- ---------------------------------------------------------

-- Puzzle-urile lui: cele începute, în ordinea în care au venit, iar dacă n-are niciunul
-- neterminat, și următorul, gol. `piese`: [numărul, așezată?], de la cea mai veche.
create or replace function public.puzzle_mele()
returns jsonb
language sql stable security definer
set search_path = public
as $$
  with a as (
    select i.*, i.coloane * i.randuri as cate, x.piese, x.are, x.puse, x.intai, x.ultima
      from public.puzzle_imagini i
     cross join lateral (
       select jsonb_agg(jsonb_build_array(p.piesa, (p.asezata is not null)::int) order by p.primita) as piese,
              count(*) as are, count(p.asezata) as puse, min(p.primita) as intai, max(p.asezata) as ultima
         from public.puzzle_piese p
        where p.imagine = i.id and p.user_id = auth.uid()) x
     where i.activ or x.are > 0
  )
  select jsonb_build_object(
    'total', (select count(*) from a),
    'lista', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'col', a.coloane, 'rand', a.randuri, 'l', a.latime, 'h', a.inaltime,
               'fisier', case when a.are > 0 then a.fisier end,
               'titlu', case when a.puse = a.cate then a.titlu end,
               'gata', case when a.puse = a.cate then a.ultima end,
               'piese', coalesce(a.piese, '[]'::jsonb)) order by a.intai nulls last, a.ordine, a.id)
        from a
       where a.are > 0
          or (a.id = (select b.id from a b where b.are = 0 order by b.ordine, b.id limit 1)
              and not exists (select 1 from a b where b.are between 1 and b.cate - 1))), '[]'::jsonb));
$$;
revoke all on function public.puzzle_mele() from public, anon;
grant execute on function public.puzzle_mele() to authenticated;

-- Piesa adusă de o rundă a lui. null = runda n-a fost fără greșeală; „toate” = le are pe toate.
create or replace function public.puzzle_din_runda(p_runda uuid)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select case when p.imagine is null then '{"toate": true}'::jsonb
              else jsonb_build_object('id', i.id, 'col', i.coloane, 'rand', i.randuri, 'l', i.latime, 'h', i.inaltime, 'fisier', i.fisier,
                     'piesa', p.piesa, 'din', i.coloane * i.randuri,
                     'are', (select count(*) from public.puzzle_piese x where x.user_id = p.user_id and x.imagine = p.imagine and x.primita <= p.primita),
                     'al', (select count(distinct x.imagine) from public.puzzle_piese x where x.user_id = p.user_id and x.primita <= p.primita)) end
    from public.jocuri_runde r
    left join public.puzzle_piese p on p.runda = r.id
    left join public.puzzle_imagini i on i.id = p.imagine
   where r.id = p_runda and r.user_id = auth.uid() and r.terminata is not null and r.corecte = r.total;
$$;
revoke all on function public.puzzle_din_runda(uuid) from public, anon;
grant execute on function public.puzzle_din_runda(uuid) to authenticated;

-- A pus piesa la locul ei. La ultima, se află și titlul.
create or replace function public.puzzle_asaza(p_imagine integer, p_piesa integer)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  i      public.puzzle_imagini;
  v_puse integer;
begin
  update public.puzzle_piese set asezata = now()
   where user_id = auth.uid() and imagine = p_imagine and piesa = p_piesa and asezata is null;
  select * into i from public.puzzle_imagini where id = p_imagine;
  select count(asezata) into v_puse from public.puzzle_piese where user_id = auth.uid() and imagine = p_imagine;
  return jsonb_build_object('puse', v_puse, 'gata', v_puse = i.coloane * i.randuri,
                            'titlu', case when v_puse = i.coloane * i.randuri then i.titlu end);
end $$;
revoke all on function public.puzzle_asaza(integer, integer) from public, anon;
grant execute on function public.puzzle_asaza(integer, integer) to authenticated;

-- ---------------------------------------------------------
-- Tabelul profesorului: imaginile, cu câți lucrează la ele, și elevii, cu ce au strâns.
-- ---------------------------------------------------------
create or replace function public.puzzle_tabel()
returns jsonb
language sql stable security definer
set search_path = public
as $$
  with e as (
    select p.user_id, p.imagine, count(*) as are, count(p.asezata) as puse, max(p.primita) as ultima, i.coloane * i.randuri as cate
      from public.puzzle_piese p join public.puzzle_imagini i on i.id = p.imagine
     group by p.user_id, p.imagine, i.coloane, i.randuri
  )
  select case when public.is_admin_user() then jsonb_build_object(
    'imagini', (select coalesce(jsonb_agg(to_jsonb(i) || jsonb_build_object(
                  'lucreaza', (select count(*) from e where e.imagine = i.id and e.puse < e.cate),
                  'gata', (select count(*) from e where e.imagine = i.id and e.puse = e.cate)) order by i.ordine, i.id), '[]'::jsonb)
                  from public.puzzle_imagini i),
    'elevi', (select coalesce(jsonb_agg(x.r), '[]'::jsonb) from (
                select jsonb_build_object('id', e.user_id, 'nume', coalesce(nullif(btrim(concat_ws(' ', f.last_name, f.first_name)), ''), f.display_name),
                         'piese', sum(e.are), 'tava', sum(e.are - e.puse), 'gata', count(*) filter (where e.puse = e.cate), 'ultima', max(e.ultima),
                         'acum', (array_agg(jsonb_build_object('id', e.imagine, 'are', e.are, 'din', e.cate) order by e.ultima desc))[1]) as r
                  from e join public.profiles f on f.id = e.user_id
                 group by e.user_id, f.last_name, f.first_name, f.display_name) x)) end;
$$;
revoke all on function public.puzzle_tabel() from public, anon;
grant execute on function public.puzzle_tabel() to authenticated;

-- ---------------------------------------------------------
-- Locul imaginilor: privat. Elevul citește numai imaginile din care are o piesă.
-- ---------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('puzzle', 'puzzle', false, 4194304, '{image/jpeg,image/png,image/webp}')
on conflict (id) do nothing;

create or replace function public.puzzle_am_piesa(p_fisier text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.puzzle_piese p join public.puzzle_imagini i on i.id = p.imagine
                  where i.fisier = p_fisier and p.user_id = auth.uid());
$$;
revoke all on function public.puzzle_am_piesa(text) from public, anon;
grant execute on function public.puzzle_am_piesa(text) to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'puzzle_citire') then
    create policy puzzle_citire on storage.objects for select to authenticated
      using (bucket_id = 'puzzle' and (public.is_admin_user() or public.puzzle_am_piesa(name)));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'puzzle_profesor') then
    create policy puzzle_profesor on storage.objects for all to authenticated
      using (bucket_id = 'puzzle' and public.is_admin_user()) with check (bucket_id = 'puzzle' and public.is_admin_user());
  end if;
end $$;
