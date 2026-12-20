-- =========================================================
-- Migrarea 0150: POVESTEA IMAGINILOR din album. La „Vezi-o mare”, imaginea vine cu ce se vede în ea
-- și cu ce înseamnă pentru un elev: fiecare metaforă, legată de un loc din imagine.
--
-- `poveste` = { "spune": ce se vede,
--               "repere": [{ "ce", "inseamna", "text", "x", "y" }],   -- x, y: procente din imagine
--               "gand": de ținut minte }
--
-- Elevul o primește ca pe titlu, abia când are toate piesele (puzzle_mele). O scrie profesorul, din
-- „Imaginile albumului”, iar textele stau numai în bază: depozitul site-ului e public și le-ar spune
-- dinainte. La profesor vine singură: puzzle_tabel dă tot rândul.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

alter table public.puzzle_imagini add column if not exists poveste jsonb;
comment on column public.puzzle_imagini.poveste is 'Ce se vede și ce înseamnă pentru un elev: { spune, repere: [{ ce, inseamna, text, x, y }], gand }.';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'puzzle_poveste_forma' and conrelid = 'public.puzzle_imagini'::regclass) then
    alter table public.puzzle_imagini add constraint puzzle_poveste_forma check (
      poveste is null
      or (jsonb_typeof(poveste) = 'object' and jsonb_typeof(coalesce(poveste -> 'repere', '[]'::jsonb)) = 'array' and char_length(poveste::text) <= 12000));
  end if;
end $$;

-- Albumul elevului: ca la 0149, cu povestea imaginilor terminate.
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
               'poveste', case when a.are = a.cate then a.poveste end,
               'gata', case when a.are = a.cate then a.ultima end,
               'piese', coalesce(a.piese, '[]'::jsonb)) order by a.intai nulls last, a.ordine, a.id)
        from a
       where a.are > 0
          or (a.id = (select b.id from a b where b.are = 0 order by b.ordine, b.id limit 1)
              and not exists (select 1 from a b where b.are between 1 and b.cate - 1))), '[]'::jsonb));
$$;
revoke all on function public.puzzle_mele() from public, anon;
grant execute on function public.puzzle_mele() to authenticated;
