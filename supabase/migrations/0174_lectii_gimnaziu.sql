-- =========================================================
-- 0174 · LECȚIILE DE GIMNAZIU: domeniul „Sintaxa propoziției” și nivelurile din carusel
--
-- Cererea lui Marius (25 decembrie 2026): 83 de lecții noi, fiecare cu un carusel de zece niveluri a câte
-- zece întrebări („Level 1 = rezolvat! Continuă cu Level 2!”).
--
-- 1. Domeniul nou, `sintaxa-propozitiei`, intră în regula lecțiilor propuse de elevi (ca la 0102).
-- 2. `learn_lesson_levels`: ce niveluri a rezolvat fiecare elev și câte întrebări i-au ieșit din prima,
--    ca să-și regăsească progresul pe orice dispozitiv. NU se dau puncte pentru ele.
--
-- Nu atinge niciun rând existent. Se poate rula de mai multe ori.
-- =========================================================

alter table public.learn_lesson_proposals drop constraint if exists learn_lesson_proposals_domain_check;
alter table public.learn_lesson_proposals add constraint learn_lesson_proposals_domain_check check (domain in
  ('morfologie','vocabular','fonetica','sintaxa-propozitiei','sintaxa-frazei','redactare','lectura','literatura-liceu'));

create table if not exists public.learn_lesson_levels (
  user_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]{3,80}$'),
  nivel smallint not null check (nivel between 1 and 10),
  din_prima smallint not null check (din_prima between 0 and 10),
  rezolvat timestamptz not null default now(),
  primary key (user_id, slug, nivel)
);
alter table public.learn_lesson_levels enable row level security;
revoke all on table public.learn_lesson_levels from anon, authenticated;
grant select on table public.learn_lesson_levels to authenticated;

drop policy if exists learn_lesson_levels_ale_mele on public.learn_lesson_levels;
create policy learn_lesson_levels_ale_mele on public.learn_lesson_levels for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin_user()));

/* Un nivel rezolvat: rămâne cel mai bun rezultat. Scrie numai rândul celui conectat. */
create or replace function public.salveaza_nivel_lectie(p_slug text, p_nivel integer, p_din_prima integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'neautentificat'; end if;
  insert into public.learn_lesson_levels as l (user_id, slug, nivel, din_prima)
  values (auth.uid(), p_slug, p_nivel::smallint, p_din_prima::smallint)
  on conflict (user_id, slug, nivel) do update
    set din_prima = greatest(l.din_prima, excluded.din_prima), rezolvat = now()
    where excluded.din_prima > l.din_prima;
end $$;
revoke all on function public.salveaza_nivel_lectie(text, integer, integer) from public, anon;
grant execute on function public.salveaza_nivel_lectie(text, integer, integer) to authenticated;

-- ---------- PAZA ---------- (totul se desface pe loc)
do $$
declare autor uuid; altul uuid; n integer;
begin
  select id into autor from public.profiles order by id limit 1;
  select id into altul from public.profiles order by id desc limit 1;
  if autor is null then raise notice '0174: niciun cont, proba se sare'; return; end if;
  begin
    insert into public.learn_lesson_proposals (author_id, title, domain, pages)
    values (autor, 'proba 0174', 'sintaxa-propozitiei', '[{"name": "Proba", "body": "proba 0174"}]'::jsonb);
    perform set_config('request.jwt.claims', json_build_object('sub', autor, 'role', 'authenticated')::text, true);
    perform public.salveaza_nivel_lectie('proba-0174', 1, 6);
    perform public.salveaza_nivel_lectie('proba-0174', 1, 9);
    perform public.salveaza_nivel_lectie('proba-0174', 1, 3);
    select din_prima into n from public.learn_lesson_levels where user_id = autor and slug = 'proba-0174' and nivel = 1;
    if n is distinct from 9 then raise exception '0174: trebuia să rămână 9, a rămas %', n; end if;
    begin
      perform public.salveaza_nivel_lectie('proba-0174', 11, 3);
      raise exception '0174: a primit nivelul 11';
    exception when check_violation then null; end;
    set local role authenticated;
    select count(*) into n from public.learn_lesson_levels where slug = 'proba-0174';
    if n <> 1 then raise exception '0174: elevul nu-și vede nivelul (%)', n; end if;
    begin
      insert into public.learn_lesson_levels (user_id, slug, nivel, din_prima) values (autor, 'proba-0174', 2, 10);
      raise exception '0174: s-a putut scrie direct în tabel';
    exception when insufficient_privilege then null; end;
    reset role;
    raise exception using errcode = 'P0174', message = 'desfac proba';
  exception when sqlstate 'P0174' then null;
  end;
  if exists (select 1 from public.learn_lesson_levels where slug = 'proba-0174') then raise exception '0174: proba a lăsat urme'; end if;
end $$;

notify pgrst, 'reload schema';
