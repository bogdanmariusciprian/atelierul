-- =========================================================
-- 0176 · EXPLICAȚII DE LA ELEVI ȘI LA ADMITERE DREPT, cu butonul lor
--
-- Cererea lui Marius (26 decembrie 2026): un buton plutitor ca la Câmpina (0087), dar pentru grilele de
-- la Drept.
--
-- Drepturile sunt DOUĂ, fiecare cu coloana lui: pornit la Câmpina nu înseamnă pornit și la Drept.
-- Regula rămâne în bază: elevul propune numai în numele lui, numai la itemi fără explicație, numai la
-- examenul la care e pornit. Coada, aprobarea și respingerea sunt cele de la 0087, neschimbate.
--
-- `poate_propune(uuid)` rămâne cum era: pe ea se sprijină și lecțiile propuse (0089).
-- Nu atinge niciun rând existent (toți elevii pornesc de la „oprit”). Se poate rula de mai multe ori.
-- =========================================================

alter table public.planner_pupils
  add column if not exists can_propose_drept boolean not null default false;
comment on column public.planner_pupils.can_propose_drept is
  'Elevul poate propune explicații la itemii de la Admitere Drept. Se aprinde și se stinge din butonul plutitor al profesorului.';

create or replace function public.poate_propune_la(p_user uuid, p_exam text)
returns boolean
language sql stable security definer set search_path to 'public'
as $$
  select exists (
    select 1 from public.planner_pupils p
    where p.user_id = p_user
      and case p_exam when 'admitere-drept' then p.can_propose_drept else p.can_propose end
  );
$$;
revoke all on function public.poate_propune_la(uuid, text) from public, anon;
grant execute on function public.poate_propune_la(uuid, text) to authenticated;

drop policy if exists tests_explanations_insert on public.tests_explanations;
create policy tests_explanations_insert on public.tests_explanations
  for insert with check (
    user_id = auth.uid()
    and public.poate_propune_la(auth.uid(), exam)
    and public.item_fara_explicatie(item_id)
    and status = 'in_asteptare'
  );
