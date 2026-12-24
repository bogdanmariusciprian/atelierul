-- =========================================================
-- 0166: „Cu colegii”: la rezultat se vede ce a răspuns fiecare.
--
-- Până acum rezultatul spunea numai răspunsul meu și, pe tablă, câți au ales fiecare variantă. De aici înainte are și
-- `cine`: pentru fiecare jucător, numele și culoarea (cele din cameră), semnul de profesor, `la` (poziția variantei alese,
-- în ordinea ecranului care întreabă; null la completare ori dacă n-a răspuns) și `bun` (null dacă n-a răspuns).
--
-- Vine numai cât se arată rezultatul întrebării (faza „joc”), după judecare: înainte de termen, nimeni nu vede ce au
-- ales ceilalți. Nu intră în recapitularea de la sfârșit. La completare nu se trimite cuvântul scris de fiecare, doar dacă
-- a fost bun: un cuvânt scris de un elev n-ajunge pe ecranele celorlalți. Cine a fost scos nu apare; cine a plecat
-- apare numai dacă răspunsese.
--
-- Numai se adaugă un câmp: pagina veche nu-l citește, deci merge și înainte, și după publicarea celei noi.
-- Restul funcției e cel de la 0156, neschimbat.
-- =========================================================
create or replace function public._camera_pas(c public.camere, p_loc integer, p_cine text, p_r jsonb, p_cu_rezultat boolean)
returns jsonb
language plpgsql stable
set search_path = public
as $$
declare
  q      jsonb := c.arata -> (p_loc - 1);
  d      jsonb := c.dezvaluiri -> (p_loc - 1);
  v_ord  integer[];
  v_iese jsonb;
begin
  if q is null then return null; end if;
  if jsonb_typeof(q -> 'variante') = 'array' and jsonb_array_length(q -> 'variante') > 0 then
    v_ord := public._camera_ordine(c.sare, p_loc, p_cine, jsonb_array_length(q -> 'variante'));
    q := jsonb_set(q, '{variante}', (select jsonb_agg(q -> 'variante' -> u.k order by u.i)
                                       from unnest(v_ord) with ordinality as u(k, i)));
  end if;
  v_iese := jsonb_build_object('loc', p_loc, 'intrebare', q, 'ales', p_r -> 'k');
  if p_cu_rezultat and d is not null then
    v_iese := v_iese || jsonb_build_object('rezultat', (d - 'bun_la') || jsonb_build_object(
      'bun_la', case when v_ord is not null and d ->> 'bun_la' is not null
                     then array_position(v_ord, (d ->> 'bun_la')::int) - 1 end,
      'bun', (p_r ->> 'bun')::boolean,
      'puncte', (p_r ->> 'p')::int,
      'cati', case when p_cine = 'tabla' and v_ord is not null then
                (select jsonb_agg((select count(*) from public.camere_jucatori x
                                    where x.camera = c.id and x.raspunsuri -> p_loc::text ->> 'a' = u.k::text) order by u.i)
                   from unnest(v_ord) with ordinality as u(k, i)) end));
    if c.faza = 'joc' and not coalesce((d ->> 'anulata')::boolean, false) then
      v_iese := jsonb_set(v_iese, '{rezultat,cine}', (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'nr', x.nr, 'nume', x.nume, 'culoare', x.culoare, 'profesor', x.profesor,
                 'la', case when v_ord is not null and x.raspunsuri ? p_loc::text
                            then array_position(v_ord, (x.raspunsuri -> p_loc::text ->> 'a')::int) - 1 end,
                 'bun', (x.raspunsuri -> p_loc::text ->> 'bun')::boolean) order by x.nr), '[]'::jsonb)
          from public.camere_jucatori x
         where x.camera = c.id and not x.scos and (x.raspunsuri ? p_loc::text or (x.joaca and not x.plecat))));
    end if;
  end if;
  return v_iese;
end $$;

-- Funcția rămâne numai a bazei: o cheamă camera_stare și camera_recapitulare, niciodată pagina.
do $paza$
begin
  if exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
              where p.oid = 'public._camera_pas(public.camere,integer,text,jsonb,boolean)'::regprocedure
                and a.privilege_type = 'EXECUTE' and a.grantee <> p.proowner) then
    raise exception 'PAZA 0166: _camera_pas se poate chema din afara bazei';
  end if;
end $paza$;
