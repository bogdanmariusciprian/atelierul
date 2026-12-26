-- =========================================================
-- 0178 · BIFELE „LUCRAT”, VĂZUTE DE PROFESOR ÎN FIȘA ELEVULUI
--
-- Cererea lui Marius (26 decembrie 2026): la fișa elevului de la meditații să se vadă itemii pe care i-a
-- bifat ca lucrați la Admitere Drept (bifa e de la 0175).
--
-- Politicile de pe `tests_ticks` rămân cum erau: fiecare elev își vede numai bifele lui. Profesorul le
-- citește numai prin funcția asta, câte un elev odată.
--
-- Întoarce UN RÂND DE SUBIECT, nu unul de item: Supabase dă cel mult 1000 de rânduri odată, iar cu încă
-- șaptesprezece subiecte în joc itemii ar trece de atât, tăcut.
--   items: numerele itemilor publicați · ticks: { "numărul itemului": când a fost bifat }
-- Nu atinge niciun rând. Se poate rula de mai multe ori.
-- =========================================================

create or replace function public.admin_pupil_ticks(p_user uuid, p_exam text)
returns table (year integer, session text, items integer[], ticks jsonb)
language plpgsql stable security definer set search_path to 'public'
as $$
begin
  if not public.is_admin_user() then
    raise exception 'admin only';
  end if;
  return query
    select i.year, i.session,
           array_agg(i.item_no order by i.item_no),
           coalesce(jsonb_object_agg(i.item_no, t.created_at) filter (where t.item_id is not null), '{}'::jsonb)
    from public.tests_items i
    left join public.tests_ticks t on t.item_id = i.id and t.user_id = p_user
    where i.exam = p_exam and i.published and i.item_no is not null
    group by i.year, i.session
    order by i.year desc, i.session;
end;
$$;
comment on function public.admin_pupil_ticks(uuid, text) is
  'Pentru fișa elevului din tablou: subiectele publicate ale unui examen, cu itemii bifați „Lucrat” de el și când. Numai profesorul.';
revoke all on function public.admin_pupil_ticks(uuid, text) from public, anon;
grant execute on function public.admin_pupil_ticks(uuid, text) to authenticated;
