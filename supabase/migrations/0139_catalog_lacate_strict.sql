-- =========================================================
-- Migrarea 0139: LACĂTUL COLOANELOR, MAI STRICT.
--
-- Pe 15 dec. 2026, după prima probă a lacătelor (0138), profesorul a cerut
-- ca sub lacăt să nu se poată face absolut nicio schimbare fără cod:
-- „pentru orice modificare, să-mi ceară codul meu de 6 cifre... altfel, nu
-- se aplică modificarea”. Până acum rămâneau libere starea „În catalog”,
-- etichetele colorate și îngroșarea notelor; de acum se păzesc și ele.
--
-- - catalog_nota_sub_lacat: din notă rămâne liberă doar bulina de
--   observații fixată (obsFix), care ține de privit, nu de note. La
--   „Mai multe note”, notele din listă se păzesc întregi (luate după id).
-- - catalog_coloana_sub_lacat: din evaluare rămân libere doar bulinele la
--   vedere (obsVizibile) și lățimea coloanei (lat, rup).
-- - catalog_coloane_deschide: codul deschide coloanele în această sesiune
--   pentru 30 de minute, nu 12 ore. Pagina le închide oricum după prima
--   schimbare; cele 30 de minute sunt doar plasa de siguranță.
-- Doar înlocuiește funcții (create or replace); drepturile date în 0138
-- rămân. Se poate rula de mai multe ori.
-- =========================================================

-- O notă, fără ce rămâne liber sub lacăt: doar bulina fixată (obsFix). La
-- „Mai multe note”, fiecare notă din listă întreagă, luate după id (ordinea
-- lor din listă nu contează).
create or replace function public.catalog_nota_sub_lacat(p_n jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select case
    when p_n is null or jsonb_typeof(p_n) <> 'object' then p_n
    else (p_n - 'obsFix')
      || case when jsonb_typeof(p_n -> 'lista') = 'array' then jsonb_build_object('lista', (
           select coalesce(jsonb_agg(x order by x ->> 'id'), '[]'::jsonb)
             from jsonb_array_elements(p_n -> 'lista') x))
         else '{}'::jsonb end
  end;
$$;

-- Coloana p_ev din clasa p_cl, cum trebuie să rămână cât are lacătul închis:
-- evaluarea (fără bulinele la vedere și lățime) și notele ei nevide, pe elevi.
create or replace function public.catalog_coloana_sub_lacat(p_cl jsonb, p_ev text)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select jsonb_build_object(
    'ev', (select e - array['obsVizibile', 'lat', 'rup']
             from jsonb_array_elements(case when jsonb_typeof(p_cl -> 'evaluari') = 'array' then p_cl -> 'evaluari' else '[]'::jsonb end) e
            where jsonb_typeof(e) = 'object' and e ->> 'id' = p_ev
            limit 1),
    'note', (select coalesce(jsonb_object_agg(t.k, t.n), '{}'::jsonb)
               from (select j.k, public.catalog_nota_sub_lacat(j.v) as n
                       from jsonb_each(case when jsonb_typeof(p_cl -> 'note' -> p_ev) = 'object' then p_cl -> 'note' -> p_ev else '{}'::jsonb end) as j(k, v)) t
              where t.n is not null and t.n not in ('{}'::jsonb, 'null'::jsonb)));
$$;

-- Codul bun deschide coloanele p_evs în această sesiune, pentru 30 de minute.
create or replace function public.catalog_coloane_deschide(p_evs text[], p_cod text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v     jsonb;
  v_ses uuid := public.catalog_sesiune();
begin
  if not public.is_admin_user() then
    raise exception 'Catalogul e doar al profesorului.';
  end if;
  if v_ses is null then
    raise exception 'Sesiunea din cont nu se poate recunoaște; intră din nou în cont.';
  end if;
  if coalesce(cardinality(p_evs), 0) = 0 or cardinality(p_evs) > 500 then
    return jsonb_build_object('ok', false, 'motiv', 'coloane');
  end if;
  v := public.catalog_lacate_verifica(p_cod);
  if not coalesce((v ->> 'ok')::boolean, false) then
    return v;
  end if;
  insert into public.catalog_coloane_deschise (sesiune, ev, utilizator, facut, pana_la)
    select distinct v_ses, x, auth.uid(), now(), now() + interval '30 minutes'
      from unnest(p_evs) as x
     where x is not null and x <> ''
    on conflict (sesiune, ev) do update
      set utilizator = excluded.utilizator, facut = excluded.facut, pana_la = excluded.pana_la;
  return jsonb_build_object('ok', true, 'secunde', 1800);
end;
$$;

notify pgrst, 'reload schema';
