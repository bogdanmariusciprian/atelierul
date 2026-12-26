
-- =========================================================
-- 0173: povestea din album ține de JOCUL în care e elevul, nu de clasa lui.
--
-- La 0172, baza ghicea nivelul: din „Clasa” din profil ori din FlashGame-ul jucat mai des. De acum îl
-- spune pagina jocului: FlashGame de liceu, povestea de liceu; FlashGame de gimnaziu ori VerbGame, cea de
-- gimnaziu. Același elev le poate vedea pe amândouă, după jocul din care deschide albumul.
--
-- puzzle_mele(p_liceu): fără nimic, gimnaziu. Restul e ca la 0172: povestea vine tot abia când sunt toate
-- piesele, iar dacă lipsește cea cerută, vine cealaltă. Funcțiile care ghiceau nivelul nu mai sunt folosite.
--
-- Se poate rula de mai multe ori. Nu atinge nicio imagine, nicio piesă și nicio poveste.
-- =========================================================

drop function if exists public.puzzle_mele(); -- altfel ar rămâne două cu același nume
drop function if exists public._elev_liceu(uuid);
drop function if exists public._clasa_de_liceu(text);

create or replace function public.puzzle_mele(p_liceu boolean default false)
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
               'poveste', case when a.are < a.cate then null
                               when p_liceu then coalesce(a.poveste_liceu, a.poveste)
                               else coalesce(a.poveste, a.poveste_liceu) end,
               'gata', case when a.are = a.cate then a.ultima end,
               'piese', coalesce(a.piese, '[]'::jsonb)) order by a.intai nulls last, a.ordine, a.id)
        from a
       where a.are > 0
          or (a.id = (select b.id from a b where b.are = 0 order by public._puzzle_loc(auth.uid(), b.id), b.id limit 1)
              and not exists (select 1 from a b where b.are between 1 and b.cate - 1))), '[]'::jsonb));
$$;
revoke all on function public.puzzle_mele(boolean) from public, anon;
grant execute on function public.puzzle_mele(boolean) to authenticated;

notify pgrst, 'reload schema';
