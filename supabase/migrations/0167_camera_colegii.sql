-- =========================================================
-- 0167: „Cu colegii”: se vede cine a răspuns deja, iar la sfârșit toți văd aceleași scoruri.
--
-- 1. `au_raspuns` (lângă `raspunsuri` și `activi`, și în răspunsul scurt): numerele celor care au răspuns la întrebarea de
--    acum, în ordinea în care au răspuns. Pagina le dă numele din `jucatori` și anunță „Laura T. a răspuns!”. Spune numai
--    CINE a răspuns, nu și ce ori dacă e bine: asta vine tot după judecare (`rezultat.cine`, 0166).
-- 2. `jucatori` vine de acum la toți, în toate fazele (până acum, în rundă, numai la gazdă și la profesor): fără el, un
--    telefon intrat ori reîncărcat în mijlocul rundei n-ar ști numele. Sunt aceleași date ca în sala de așteptare.
-- 3. `scoruri`, la podium: toți cei care au jucat, în ordinea punctelor, cu răspunsurile bune și locul. Până acum veneau
--    numai primii cinci, iar profesorul care juca nu se vedea deloc. El rămâne în afara clasamentului (n-are loc, nu
--    împinge pe nimeni mai jos), dar punctele lui se văd.
-- 4. Podiumul, locul și tabelul vorbesc de acum despre aceiași oameni: cine a răspuns măcar o dată ori a fost în cameră
--    în timpul jocului (cu 0 puncte, dacă n-a răspuns). Până acum se numărau și cei plecați înainte de start, care puteau
--    ajunge pe treapta a treia, și cei intrați abia la podium.
-- 5. `activi` îl numără și pe cel care a răspuns, apoi și-a stins ecranul: altfel „Au răspuns 2 din 2” s-ar scrie cât
--    un coleg încă se gândește. Judecarea întrebării (_camera_toti) are socoteala ei, neatinsă.
--
-- Numai se adaugă câmpuri: pagina veche nu le citește, deci merge și înainte, și după publicarea celei noi.
-- Restul funcțiilor e cel de la 0156 (_camera_numaratoare) și 0157 (_camera_vedere), neschimbat. Se poate rula de două ori.
-- =========================================================

-- Câți au răspuns la întrebarea de acum, cine (în ordinea răspunsurilor) și câți sunt pe pagină.
create or replace function public._camera_numaratoare(p_camera uuid, p_loc integer)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
           'raspunsuri', count(*) filter (where x.joaca and x.raspunsuri ? p_loc::text),
           'activi', count(*) filter (where x.joaca and (x.vazut_la > now() - interval '30 seconds' or x.raspunsuri ? p_loc::text)),
           'au_raspuns', coalesce(jsonb_agg(x.nr order by (x.raspunsuri -> p_loc::text ->> 'ms')::int, x.nr)
                                    filter (where x.joaca and x.raspunsuri ? p_loc::text), '[]'::jsonb))
    from public.camere_jucatori x
   where x.camera = p_camera and not x.scos and not x.plecat;
$$;

-- Starea întreagă a camerei, pentru jucătorul p_nr.
-- De la 0157: „profesor” la fiecare jucător din jucatori, clasament și scosi (contul profesorului, văzut la intrare
-- cu is_admin_user), ca pagina să-i pună semnul; numele singur nu mai spune cine e profesorul.
-- De la 0167: „jucatori” la toți, în toate fazele; „scoruri” la podium (toți cei care au jucat); în clasament, numai cei
-- care au jucat (v_pana: cine n-a răspuns deloc trebuie să fi intrat înainte de ea).
create or replace function public._camera_vedere(p_camera uuid, p_nr smallint)
returns jsonb
language plpgsql stable
set search_path = public
as $$
declare
  c       public.camere;
  j       public.camere_jucatori;
  v_sef   boolean;
  v_cine  text;
  v_faza  text;
  v_iese  jsonb;
  v_top   jsonb;
  v_cati  integer;
  v_locul integer;
  v_pana  timestamptz;
begin
  select * into c from public.camere where id = p_camera;
  select * into j from public.camere_jucatori where camera = p_camera and nr = p_nr;
  v_sef := j.gazda or j.profesor;
  v_cine := case when j.gazda and not j.joaca then 'tabla' else j.nr::text end;
  v_faza := case when c.inchisa_la is not null then 'inchisa'
                 when c.faza <> 'joc' then c.faza
                 when c.pauza_la is not null then 'pauza'
                 when now() < c.deschisa_la then 'numaratoare'
                 when not c.dezvaluita then 'intrebare'
                 else 'rezultate' end;
  v_iese := jsonb_build_object(
      'membru', true, 'v', c.versiune, 'acum', now(), 'camera', c.id, 'cod', c.cod, 'joc', c.joc,
      'faza', v_faza, 'runda', c.runda, 'setari', c.setari, 'incuiata', c.incuiata,
      'loc', c.loc, 'n', c.n, 'deschisa_la', c.deschisa_la, 'termen', c.termen, 'urmatoarea_la', c.urmatoarea_la,
      'tabla', v_cine = 'tabla',
      'eu', jsonb_build_object('nr', j.nr, 'nume', j.nume, 'culoare', j.culoare, 'gazda', j.gazda, 'joaca', j.joaca,
                               'profesor', j.profesor, 'plecat', j.plecat, 'puncte', j.puncte, 'bune', j.bune))
    || public._camera_numaratoare(p_camera, c.loc);
  if v_faza = 'inchisa' then return v_iese; end if;

  v_iese := v_iese || jsonb_build_object('jucatori', (
    select coalesce(jsonb_agg(jsonb_build_object('nr', x.nr, 'nume', x.nume, 'culoare', x.culoare, 'gazda', x.gazda,
                                                 'joaca', x.joaca, 'profesor', x.profesor,
                                                 'activ', x.vazut_la > now() - interval '30 seconds')
                              order by x.nr), '[]'::jsonb)
      from public.camere_jucatori x where x.camera = p_camera and not x.scos and not x.plecat));
  if v_sef then
    v_iese := v_iese || jsonb_build_object('scosi', (
      select coalesce(jsonb_agg(jsonb_build_object('nr', x.nr, 'nume', x.nume, 'profesor', x.profesor) order by x.nr), '[]'::jsonb)
        from public.camere_jucatori x where x.camera = p_camera and x.scos));
  end if;

  -- întrebarea vine cu cel mult 3 secunde înainte; pagina o arată exact la deschisa_la
  if v_faza in ('numaratoare', 'intrebare', 'rezultate') and now() >= c.deschisa_la - interval '3 seconds' then
    v_iese := v_iese || jsonb_build_object('pas', public._camera_pas(c, c.loc, v_cine, j.raspunsuri -> c.loc::text, c.dezvaluita));
  end if;

  -- cei de acum se socotesc de la deschiderea întrebării; la podium, de la începutul lui (camera ține încă 30 de minute
  -- de atunci: _camera_podium, 0156)
  v_pana := case when v_faza = 'podium' then c.expira - interval '30 minutes' else c.deschisa_la end;
  if v_faza in ('rezultate', 'podium') then
    select coalesce(jsonb_agg(jsonb_build_object('nr', z.nr, 'nume', z.nume, 'culoare', z.culoare, 'profesor', z.profesor,
                                                 'puncte', z.puncte, 'bune', z.bune, 'locul', z.locul) order by z.locul, z.nr)
                      filter (where z.locul <= 5), '[]'::jsonb),
           count(*), max(z.locul) filter (where z.nr = j.nr)
      into v_top, v_cati, v_locul
      from (select x.nr, x.nume, x.culoare, x.profesor, x.puncte, x.bune,
                   rank() over (order by x.puncte desc, x.bune desc, x.timp asc) as locul
              from public.camere_jucatori x
             where x.camera = p_camera and x.joaca and not x.scos and not x.profesor
               and (x.raspunsuri <> '{}'::jsonb or (not x.plecat and x.intrat_la < v_pana))) z;
    v_iese := v_iese || jsonb_build_object('clasament', v_top, 'in_clasament', v_cati,
      'locul_meu', case when v_locul is not null and (v_cati <= 4 or v_locul <= greatest(10, ceil(v_cati / 2.0))) then v_locul end);
  end if;
  if v_faza = 'podium' then
    v_iese := v_iese || jsonb_build_object('scoruri', (
      select coalesce(jsonb_agg(jsonb_build_object('nr', z.nr, 'nume', z.nume, 'culoare', z.culoare, 'profesor', z.profesor,
                                                   'puncte', z.puncte, 'bune', z.bune,
                                                   'locul', case when not z.profesor then z.locul end)
                                order by z.puncte desc, z.bune desc, z.timp, z.nr), '[]'::jsonb)
        from (select x.nr, x.nume, x.culoare, x.profesor, x.puncte, x.bune, x.timp,
                     rank() over (partition by x.profesor order by x.puncte desc, x.bune desc, x.timp asc) as locul
                from public.camere_jucatori x
               where x.camera = p_camera and x.joaca and not x.scos
                 and (x.raspunsuri <> '{}'::jsonb or (not x.plecat and x.intrat_la < v_pana))) z));
  end if;
  return v_iese;
end $$;

-- Amândouă rămân numai ale bazei: le cheamă camera_stare, niciodată pagina.
do $paza$
begin
  if exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
              where p.oid in ('public._camera_numaratoare(uuid,integer)'::regprocedure, 'public._camera_vedere(uuid,smallint)'::regprocedure)
                and a.privilege_type = 'EXECUTE' and a.grantee <> p.proowner) then
    raise exception 'PAZA 0167: o funcție a camerei se poate chema din afara bazei';
  end if;
end $paza$;
