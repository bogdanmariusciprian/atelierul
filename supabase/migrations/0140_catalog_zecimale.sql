-- =========================================================
-- Migrarea 0140: ZECIMALELE COLOANEI, LIBERE SUB LACĂT.
--
-- Pe 16 dec. 2026, profesorul a cerut ca la anumite coloane de note să poată
-- alege el dacă notele se văd în tabel cu două zecimale (6,85; 7,00) ori
-- întregi (7). Alegerea stă în evaluare, la cheia „zec” (true ori false; fără
-- ea, tezele se văd cu zecimale, celelalte coloane întregi).
--
-- E doar felul în care se văd notele: în medie și în catalog intră tot nota
-- rotunjită. Ține deci de privit, ca lățimea coloanei, și rămâne liberă și la
-- o coloană cu lacătul închis.
--
-- - catalog_coloana_sub_lacat: din evaluare rămân libere bulinele la
--   vedere (obsVizibile), lățimea coloanei (lat, rup) și zecimalele (zec).
-- Doar înlocuiește funcția (create or replace); drepturile date în 0138
-- rămân. Se poate rula de mai multe ori.
-- =========================================================

-- Coloana p_ev din clasa p_cl, cum trebuie să rămână cât are lacătul închis:
-- evaluarea (fără bulinele la vedere, lățime și zecimale) și notele ei
-- nevide, pe elevi.
create or replace function public.catalog_coloana_sub_lacat(p_cl jsonb, p_ev text)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select jsonb_build_object(
    'ev', (select e - array['obsVizibile', 'lat', 'rup', 'zec']
             from jsonb_array_elements(case when jsonb_typeof(p_cl -> 'evaluari') = 'array' then p_cl -> 'evaluari' else '[]'::jsonb end) e
            where jsonb_typeof(e) = 'object' and e ->> 'id' = p_ev
            limit 1),
    'note', (select coalesce(jsonb_object_agg(t.k, t.n), '{}'::jsonb)
               from (select j.k, public.catalog_nota_sub_lacat(j.v) as n
                       from jsonb_each(case when jsonb_typeof(p_cl -> 'note' -> p_ev) = 'object' then p_cl -> 'note' -> p_ev else '{}'::jsonb end) as j(k, v)) t
              where t.n is not null and t.n not in ('{}'::jsonb, 'null'::jsonb)));
$$;

notify pgrst, 'reload schema';
