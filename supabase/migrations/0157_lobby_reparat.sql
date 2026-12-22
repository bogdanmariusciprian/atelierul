-- =========================================================
-- 0157_lobby_reparat.sql · „Cu colegii”: cinci reparații la 0156, după o citire cu ochi de adversar.
--
-- 1. Gazda care joacă nu scoate și nu primește pe nimeni cât ține runda (faza „joc”), ca la 2.17 și 5.5
--    din proiect; „primeste” îl aduce înapoi numai pe cel scos cu adevărat, altfel {ok:false, motiv:'nu'}.
-- 2. Gazda care joacă pune pauză numai când nu e nicio întrebare deschisă: pe rezultat ori înainte ca
--    întrebarea să plece spre telefoane. Altfel ar avea timp de gândire fără capăt, cu toate punctele vitezei.
--    Profesorul și gazda de la tablă pun pauză oricând, ca până acum.
-- 3. La „Aștept să apăs eu «Mai departe»”, cu gazda plecată de pe pagină de 60 s, rezultatul tot stă cât
--    stă de obicei (10 s la FlashGame, 7 s la VerbGame); abia apoi camera merge singură. Până acum sărea peste el.
-- 4. camera_comanda și camera_raspunde văd întâi cine cheamă (și dacă se cunoaște comanda), abia apoi iau
--    blocarea camerei și fac trecerile: un străin ori un jucător scos nu mai ajunge la ea. La fel camera_intra,
--    pentru cel scos, pentru camera încuiată ori plină și pentru cine e deja înăuntru. Plecarea și revenirea
--    unui jucător sună soneria cel mult o dată la 10 s pentru același om (versiunea crește oricum).
-- 5. Profesorul adevărat (is_admin_user, ținut minte la intrare) se recunoaște: „profesor” (da/nu) la fiecare
--    jucător din jucatori, clasament și scosi; un elev cu prenumele „Profesor” (ori „Profesoara”, „Prof.” …)
--    nu mai primește numele acesta.
--
-- Numai funcții (create or replace) și drepturile lor; tabelele rămân cum sunt. Se poate rula de două ori.
-- Proiectul: Diverse/LOBBY-PROIECT.md (cu erata din 22 dec. 2026).
-- =========================================================

comment on column public.camere_jucatori.intrat_la is
  'Ultima intrare în cameră (și revenirea după „plec”). De la 0157: plecarea ori revenirea la mai puțin de 10 s după ea nu mai sună soneria.';

-- ---------------------------------------------------------
-- 1. Numele și profesorul
-- ---------------------------------------------------------

-- E un titlu de profesor într-un nume? („Profesor”, „profesoară”, „Prof.”, „Profu” …; „Profira” nu e.)
create or replace function public._camera_titlu(p text)
returns boolean
language sql immutable
set search_path = public
as $$
  select coalesce(bool_or(regexp_replace(lower(translate(w, 'Ăă', 'aa')), '[^a-z]', '', 'g')
                            ~ '^prof(u|ul|a|esor|esorul|esori|esorii|esoara|esoarea|esoare|esoarele)?$'), false)
    from regexp_split_to_table(coalesce(p, ''), '\s+') as w;
$$;

-- Numele scurt din cameră: „Ana M.”; „Profesor” numai pentru profesor; „ 2”, „ 3” dacă se repetă.
-- De la 0157: un prenume (ori primul cuvânt din numele afișat) cu un titlu de profesor se socotește gol, deci
-- se trece la regula următoare (numele afișat, apoi „Membru”). Restul regulilor rămân cum erau.
create or replace function public._camera_nume(p_user uuid, p_camera uuid)
returns text
language plpgsql stable
set search_path = public
as $$
declare
  p       record;
  v_pren  text;
  v_afis1 text;
  v_afis2 text;
  v_baza  text;
  v_nume  text;
  v_k     integer := 1;
begin
  select x.role, x.first_name, x.last_name, x.display_name into p from public.profiles x where x.id = p_user;
  if p.role = 'admin' then
    v_baza := 'Profesor';
  else
    v_pren  := nullif(btrim(p.first_name), '');
    v_afis1 := nullif(split_part(btrim(coalesce(p.display_name, '')), ' ', 1), '');
    v_afis2 := nullif(split_part(btrim(coalesce(p.display_name, '')), ' ', 2), '');
    if public._camera_titlu(v_pren) then v_pren := null; end if;
    if public._camera_titlu(v_afis1) then v_afis1 := null; end if;
    v_baza := left(coalesce(v_pren, v_afis1, 'Membru'), 20);
    if nullif(btrim(p.last_name), '') is not null then
      v_baza := v_baza || ' ' || upper(left(btrim(p.last_name), 1)) || '.';
    elsif v_pren is null and v_afis2 is not null then
      v_baza := v_baza || ' ' || upper(left(v_afis2, 1)) || '.';
    end if;
  end if;
  v_nume := v_baza;
  while exists (select 1 from public.camere_jucatori j where j.camera = p_camera and j.nume = v_nume) loop
    v_k := v_k + 1;
    v_nume := v_baza || ' ' || v_k;
  end loop;
  return v_nume;
end $$;

-- Starea întreagă a camerei, pentru jucătorul p_nr.
-- De la 0157: „profesor” la fiecare jucător din jucatori, clasament și scosi (contul profesorului, văzut la intrare
-- cu is_admin_user), ca pagina să-i pună semnul; numele singur nu mai spune cine e profesorul.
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

  if c.faza in ('asteapta', 'podium') or v_sef then
    v_iese := v_iese || jsonb_build_object('jucatori', (
      select coalesce(jsonb_agg(jsonb_build_object('nr', x.nr, 'nume', x.nume, 'culoare', x.culoare, 'gazda', x.gazda,
                                                   'joaca', x.joaca, 'profesor', x.profesor,
                                                   'activ', x.vazut_la > now() - interval '30 seconds')
                                order by x.nr), '[]'::jsonb)
        from public.camere_jucatori x where x.camera = p_camera and not x.scos and not x.plecat));
  end if;
  if v_sef then
    v_iese := v_iese || jsonb_build_object('scosi', (
      select coalesce(jsonb_agg(jsonb_build_object('nr', x.nr, 'nume', x.nume, 'profesor', x.profesor) order by x.nr), '[]'::jsonb)
        from public.camere_jucatori x where x.camera = p_camera and x.scos));
  end if;

  -- întrebarea vine cu cel mult 3 secunde înainte; pagina o arată exact la deschisa_la
  if v_faza in ('numaratoare', 'intrebare', 'rezultate') and now() >= c.deschisa_la - interval '3 seconds' then
    v_iese := v_iese || jsonb_build_object('pas', public._camera_pas(c, c.loc, v_cine, j.raspunsuri -> c.loc::text, c.dezvaluita));
  end if;

  if v_faza in ('rezultate', 'podium') then
    select coalesce(jsonb_agg(jsonb_build_object('nr', z.nr, 'nume', z.nume, 'culoare', z.culoare, 'profesor', z.profesor,
                                                 'puncte', z.puncte, 'bune', z.bune, 'locul', z.locul) order by z.locul, z.nr)
                      filter (where z.locul <= 5), '[]'::jsonb),
           count(*), max(z.locul) filter (where z.nr = j.nr)
      into v_top, v_cati, v_locul
      from (select x.nr, x.nume, x.culoare, x.profesor, x.puncte, x.bune,
                   rank() over (order by x.puncte desc, x.bune desc, x.timp asc) as locul
              from public.camere_jucatori x
             where x.camera = p_camera and x.joaca and not x.scos and not x.profesor) z;
    v_iese := v_iese || jsonb_build_object('clasament', v_top, 'in_clasament', v_cati,
      'locul_meu', case when v_locul is not null and (v_cati <= 4 or v_locul <= greatest(10, ceil(v_cati / 2.0))) then v_locul end);
  end if;
  return v_iese;
end $$;

-- ---------------------------------------------------------
-- 2. Ceasul rezultatului la „Aștept să apăs eu”
-- ---------------------------------------------------------

-- E ceva de făcut acum în camera asta? (fără blocare: doar se uită)
-- De la 0157: la „Aștept să apăs eu” (pas = gazda), urmatoarea_la e la 5 minute după judecare (vezi _camera_judeca),
-- mutată cu pauzele. Dacă gazda n-a mai fost pe pagină de 60 s, camera merge singură, dar abia după ce rezultatul a
-- stat cât stă de obicei: 10 s la FlashGame, 7 s la VerbGame. O întrebare anulată merge singură după 3 s, ca înainte.
create or replace function public._camera_e_de_facut(c public.camere)
returns boolean
language plpgsql stable
set search_path = public
as $$
begin
  if c.id is null or c.inchisa_la is not null then return false; end if;
  if c.expira <= now() then return true; end if;
  if c.pauza_la is not null then
    return c.pauza_viu < now() - interval '60 seconds' or c.pauza_la < now() - interval '15 minutes';
  end if;
  if c.faza <> 'joc' then return false; end if;
  if not c.dezvaluita then
    return coalesce(now() > c.termen + interval '1 second', false) or public._camera_toti(c.id, c.loc);
  end if;
  return coalesce(now() >= c.urmatoarea_la, false)
      or (c.setari ->> 'pas' = 'gazda'
          and not coalesce(c.dezvaluiri -> (c.loc - 1) ? 'anulata', false)
          and coalesce(now() >= c.urmatoarea_la - interval '5 minutes'
                                + case when c.joc = 'verbgame' then interval '7 seconds' else interval '10 seconds' end, false)
          and not exists (select 1 from public.camere_jucatori g
                           where g.camera = c.id and g.gazda and g.vazut_la > now() - interval '60 seconds'));
end $$;

-- ---------------------------------------------------------
-- 3. Ce cheamă pagina: întâi cine cheamă, apoi blocarea
-- ---------------------------------------------------------

-- Intră cu un cod. Răspunsuri: ok | forma | nu_e (+ramase) | asteapta (+secunde) | inchisa | incuiata | scos | plina.
-- De la 0157: cine e deja înăuntru, cine a fost scos și cine bate la o cameră încuiată ori plină primesc răspunsul
-- fără să aștepte după blocarea camerei; numai o intrare ori o revenire adevărată o ia (și verifică totul din nou).
create or replace function public.camera_intra(p_cod text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu      uuid := public._camera_eu();
  v_cod     integer;
  v_gresite timestamptz[];
  v_zece    integer;
  c         public.camere;
  j         public.camere_jucatori;
  v_nr      smallint;
begin
  if coalesce(btrim(p_cod), '') !~ '^[1-9][0-9]{4}$' then
    return jsonb_build_object('ok', false, 'motiv', 'forma');
  end if;
  v_cod := btrim(p_cod)::int;

  -- o cameră în care ești deja nu trece prin pază (îi știi codul)
  select x.* into c from public.camere x join public.camere_jucatori m on m.camera = x.id and m.user_id = v_eu
   where x.cod = v_cod and x.inchisa_la is null and x.expira > now();
  if found then
    -- cel scos nu mai atinge camera; cine e înăuntru și n-a plecat n-are nimic de schimbat
    select * into j from public.camere_jucatori where camera = c.id and user_id = v_eu;
    if j.scos then return jsonb_build_object('ok', false, 'motiv', 'scos'); end if;
    if not j.plecat then return jsonb_build_object('ok', true, 'camera', c.id, 'nr', j.nr, 'joc', c.joc); end if;
  else
    insert into public.camere_paza (user_id) values (v_eu) on conflict (user_id) do nothing;
    select array(select g from unnest(p.gresite) as g where g > now() - interval '24 hours' order by g)
      into v_gresite
      from public.camere_paza p where p.user_id = v_eu
       for update;
    v_zece := (select count(*) from unnest(v_gresite) as g where g > now() - interval '10 minutes');
    if v_zece >= 6 then
      return jsonb_build_object('ok', false, 'motiv', 'asteapta', 'secunde',
        ceil(extract(epoch from ((select min(g) from unnest(v_gresite) as g where g > now() - interval '10 minutes')
                                 + interval '10 minutes' - now())))::int);
    end if;
    if cardinality(v_gresite) >= 20 then
      return jsonb_build_object('ok', false, 'motiv', 'asteapta', 'secunde',
        ceil(extract(epoch from (v_gresite[cardinality(v_gresite) - 19] + interval '24 hours' - now())))::int);
    end if;
    select * into c from public.camere x where x.cod = v_cod and x.inchisa_la is null and x.expira > now();
    if not found then
      if exists (select 1 from public.camere x where x.cod = v_cod
                   and (x.inchisa_la > now() - interval '1 hour' or (x.inchisa_la is null and x.expira <= now()))) then
        return jsonb_build_object('ok', false, 'motiv', 'inchisa');   -- nu se socotește greșeală
      end if;
      v_gresite := v_gresite || now();
      update public.camere_paza set gresite = v_gresite[greatest(1, cardinality(v_gresite) - 19):] where user_id = v_eu;
      return jsonb_build_object('ok', false, 'motiv', 'nu_e',
                                'ramase', greatest(0, least(5 - v_zece, 20 - cardinality(v_gresite))));
    end if;
    -- într-o cameră încuiată ori plină nu intră nimeni nou, deci n-are de ce aștepta după ea
    if c.incuiata then
      return jsonb_build_object('ok', false, 'motiv', 'incuiata');
    end if;
    if c.nr_ultim >= 999
       or (select count(*) from public.camere_jucatori x where x.camera = c.id and not x.scos and not x.plecat) >= 60 then
      return jsonb_build_object('ok', false, 'motiv', 'plina');
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('camera:' || c.id, 0));
  select * into c from public.camere where id = c.id;
  if c.inchisa_la is not null or c.expira <= now() then
    return jsonb_build_object('ok', false, 'motiv', 'inchisa');
  end if;
  select * into j from public.camere_jucatori where camera = c.id and user_id = v_eu;
  if found then
    if j.scos then return jsonb_build_object('ok', false, 'motiv', 'scos'); end if;
    if j.plecat then
      update public.camere_jucatori set plecat = false, vazut_la = now(), intrat_la = now() where camera = c.id and nr = j.nr;
      if j.intrat_la < now() - interval '10 seconds' then
        perform public._camera_ating(c.id);
      else
        -- a mai intrat acum câteva secunde: versiunea crește, dar soneria nu sună iar (ca la „plec”)
        update public.camere set versiune = versiune + 1 where id = c.id;
      end if;
    end if;
    return jsonb_build_object('ok', true, 'camera', c.id, 'nr', j.nr, 'joc', c.joc);
  end if;
  if c.incuiata then
    return jsonb_build_object('ok', false, 'motiv', 'incuiata');
  end if;
  -- cel mult 60 deodată; iar numerele din cameră se opresc la 999 (atâtea intrări noi nu are nicio oră)
  if c.nr_ultim >= 999
     or (select count(*) from public.camere_jucatori x where x.camera = c.id and not x.scos and not x.plecat) >= 60 then
    return jsonb_build_object('ok', false, 'motiv', 'plina');
  end if;
  v_nr := c.nr_ultim + 1;
  update public.camere
     set nr_ultim = v_nr,
         expira = case when faza = 'asteapta'
                       then least(creata_la + interval '4 hours', greatest(expira, now() + interval '45 minutes'))
                       else expira end
   where id = c.id;
  insert into public.camere_jucatori (camera, nr, user_id, nume, culoare, profesor)
  values (c.id, v_nr, v_eu, public._camera_nume(v_eu, c.id), public._camera_culoare(v_eu), public.is_admin_user());
  perform public._camera_ating(c.id);
  return jsonb_build_object('ok', true, 'camera', c.id, 'nr', v_nr, 'joc', c.joc);
end $$;

-- Un răspuns: p_ales = poziția apăsată pe ecranul tău (0, 1, 2, 3) ori cuvântul scris (completare).
-- Întoarce numai dacă a fost primit, nu dacă e bun.
-- De la 0157: cine nu joacă în cameră (străin, scos, plecat) primește „nu_joci” fără să ia blocarea partajată.
create or replace function public.camera_raspunde(p_camera uuid, p_loc integer, p_ales text)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu uuid := public._camera_eu();
  c    public.camere;
  j    public.camere_jucatori;
  q    jsonb;
  v_n  integer;
  v_a  text;
  v_k  text;
  v_ms integer;
begin
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu;
  if not found or j.scos or j.plecat or not j.joaca then
    return jsonb_build_object('primit', false, 'motiv', 'nu_joci');
  end if;
  perform pg_advisory_xact_lock_shared(hashtextextended('camera:' || p_camera, 0));
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu;   -- din nou, sub blocare
  if not found or j.scos or j.plecat or not j.joaca then
    return jsonb_build_object('primit', false, 'motiv', 'nu_joci');
  end if;
  select * into c from public.camere where id = p_camera;
  if c.inchisa_la is not null or c.faza <> 'joc' or c.loc is distinct from p_loc or c.dezvaluita then
    return jsonb_build_object('primit', false, 'motiv', 'tarziu');
  end if;
  -- în pauză ceasul stă: răspunsul primește „pauza”, chiar dacă termenul dinaintea pauzei a trecut
  if c.pauza_la is not null then return jsonb_build_object('primit', false, 'motiv', 'pauza'); end if;
  if now() > c.termen + interval '1 second' then return jsonb_build_object('primit', false, 'motiv', 'tarziu'); end if;
  if now() < c.deschisa_la then return jsonb_build_object('primit', false, 'motiv', 'devreme'); end if;
  q := c.arata -> (p_loc - 1);
  if jsonb_typeof(q -> 'variante') = 'array' and jsonb_array_length(q -> 'variante') > 0 then
    v_n := jsonb_array_length(q -> 'variante');
    if coalesce(p_ales, '') !~ '^[0-9]$' or p_ales::int >= v_n then
      return jsonb_build_object('primit', false, 'motiv', 'gol');
    end if;
    v_a := (public._camera_ordine(c.sare, p_loc, j.nr::text, v_n))[p_ales::int + 1]::text;   -- poziția ta → varianta
    v_k := p_ales;
  else
    v_a := left(btrim(coalesce(p_ales, '')), 40);
    if v_a = '' then return jsonb_build_object('primit', false, 'motiv', 'gol'); end if;
    v_k := v_a;
  end if;
  v_ms := greatest(0, floor(extract(epoch from (now() - c.deschisa_la)) * 1000))::int;
  update public.camere_jucatori
     set raspunsuri = raspunsuri || jsonb_build_object(p_loc::text, jsonb_build_object('a', v_a, 'ms', v_ms, 'k', v_k)),
         vazut_la = now()
   where camera = p_camera and nr = j.nr and not (raspunsuri ? p_loc::text);
  if not found then
    return jsonb_build_object('primit', false, 'motiv', 'deja',
      'ales', (select x.raspunsuri -> p_loc::text -> 'k' from public.camere_jucatori x where x.camera = p_camera and x.nr = j.nr));
  end if;
  return jsonb_build_object('primit', true, 'ales', v_k, 'toti', public._camera_toti(p_camera, p_loc));
end $$;

-- Comenzile. Oricine: plec. Gazda ori profesorul: restul (vezi proiectul, secțiunea 5).
-- De la 0157: cine cheamă, ce cere și dacă are voie se văd întâi, fără blocare; abia apoi blocarea camerei și trecerile.
-- Gazda care joacă: nu scoate și nu primește pe nimeni în rundă, nu pune pauză cu o întrebare deschisă.
create or replace function public.camera_comanda(p_camera uuid, p_ce text, p_cu jsonb default '{}'::jsonb)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu  uuid := public._camera_eu();
  c     public.camere;
  j     public.camere_jucatori;
  t     public.camere_jucatori;
  v_sef boolean;
  v_joc boolean;   -- gazda joacă și ea: nu grăbește întrebarea, nu-și ia timp de gândire și nu scoate pe nimeni în rundă
  v_l   integer;
  v_cu  jsonb := case when jsonb_typeof(p_cu) = 'object' then p_cu else '{}'::jsonb end;
begin
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu;
  if not found or j.scos then
    raise exception 'camera:nu_esti' using errcode = '42501';
  end if;
  if p_ce is null or p_ce not in ('plec', 'porneste', 'arata', 'mai_departe', 'pauza', 'continua', 'incuie', 'descuie',
                                  'scoate', 'primeste', 'setari', 'joc', 'iar', 'termina', 'inchide') then
    raise exception 'camera:comanda' using errcode = '22023';
  end if;
  if p_ce <> 'plec' and not (j.gazda or j.profesor) then
    raise exception 'camera:nu_poti' using errcode = '42501';
  end if;
  if p_ce = 'plec' and j.plecat and not j.gazda then
    return jsonb_build_object('ok', true);   -- a plecat deja: nimic de schimbat, nimic de sunat
  end if;

  perform pg_advisory_xact_lock(hashtextextended('camera:' || p_camera, 0));
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu;   -- din nou, sub blocare
  if not found or j.scos then
    raise exception 'camera:nu_esti' using errcode = '42501';
  end if;
  perform public._camera_mers(p_camera);
  select * into c from public.camere where id = p_camera;
  if c.inchisa_la is not null then
    return jsonb_build_object('ok', false, 'motiv', 'inchisa');
  end if;

  if p_ce = 'plec' then
    if j.gazda then
      perform public._camera_inchide(p_camera);   -- gazda care pleacă închide camera
    else
      update public.camere_jucatori set plecat = true where camera = p_camera and nr = j.nr and not plecat;
      if found then
        if j.intrat_la < now() - interval '10 seconds' then
          perform public._camera_ating(p_camera);
        else
          -- a intrat (ori a revenit) acum câteva secunde: versiunea crește, dar soneria nu sună iar
          update public.camere set versiune = versiune + 1 where id = p_camera;
        end if;
      end if;
    end if;
    return jsonb_build_object('ok', true);
  end if;

  v_sef := j.gazda or j.profesor;
  v_joc := j.joaca and not j.profesor;
  if not v_sef then
    raise exception 'camera:nu_poti' using errcode = '42501';
  end if;

  if p_ce = 'porneste' then
    if c.faza <> 'asteapta' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    if not exists (select 1 from public.camere_jucatori x where x.camera = p_camera and x.joaca and not x.scos and not x.plecat) then
      return jsonb_build_object('ok', false, 'motiv', 'gol');
    end if;
    perform public._camera_construieste(p_camera);
    select * into c from public.camere where id = p_camera;
    if c.n = 0 then return jsonb_build_object('ok', false, 'motiv', 'fara_intrebari'); end if;
    v_l := (c.arata -> 0 ->> 'secunde')::int;
    update public.camere
       set faza = 'joc', loc = 1, dezvaluita = false, intreaga = true,
           deschisa_la = now() + interval '5 seconds',
           termen = now() + interval '5 seconds' + v_l * interval '1 second',
           urmatoarea_la = null,
           expira = least(creata_la + interval '4 hours', now() + interval '2 hours')
     where id = p_camera;
    update public.camere_jucatori set puncte = 0, bune = 0, timp = 0, raspunsuri = '{}'::jsonb where camera = p_camera;
  elsif p_ce = 'arata' then
    if c.faza <> 'joc' or c.dezvaluita or c.pauza_la is not null or now() < c.deschisa_la then
      return jsonb_build_object('ok', false, 'motiv', 'faza');
    end if;
    if v_joc then return jsonb_build_object('ok', false, 'motiv', 'joci'); end if;
    perform public._camera_judeca(p_camera);
  elsif p_ce = 'mai_departe' then
    if c.faza <> 'joc' or not c.dezvaluita or c.pauza_la is not null then
      return jsonb_build_object('ok', false, 'motiv', 'faza');
    end if;
    perform public._camera_urmatoarea(p_camera);
  elsif p_ce = 'pauza' then
    if c.faza <> 'joc' or c.pauza_la is not null then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    -- gazda care joacă: numai cât nu e nicio întrebare deschisă, adică pe rezultat ori mai devreme de 3 s înainte de
    -- deschidere (întrebarea pleacă spre telefoane cu 3 s înainte); altfel ar gândi cât vrea, cu toate punctele vitezei
    if v_joc and not c.dezvaluita and coalesce(now() >= c.deschisa_la - interval '3 seconds', true) then
      return jsonb_build_object('ok', false, 'motiv', 'joci');
    end if;
    update public.camere set pauza_la = now(), pauza_viu = now() where id = p_camera;
  elsif p_ce = 'continua' then
    if c.pauza_la is null then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    perform public._camera_continua(p_camera);
  elsif p_ce in ('incuie', 'descuie') then
    update public.camere set incuiata = (p_ce = 'incuie') where id = p_camera;
  elsif p_ce in ('scoate', 'primeste') then
    if coalesce(v_cu ->> 'nr', '') !~ '^[0-9]{1,3}$' then
      return jsonb_build_object('ok', false, 'motiv', 'nu');
    end if;
    select * into t from public.camere_jucatori where camera = p_camera and nr = (v_cu ->> 'nr')::smallint;
    if not found or t.gazda or t.nr = j.nr or (t.profesor and not j.profesor) then
      return jsonb_build_object('ok', false, 'motiv', 'nu');
    end if;
    -- gazda care joacă nu scoate și nu primește pe nimeni cât ține runda (2.17 și 5.5)
    if c.faza = 'joc' and v_joc then
      return jsonb_build_object('ok', false, 'motiv', 'joci');
    end if;
    -- „primeste” îl aduce înapoi numai pe cel scos; pe cine e în cameră ori a plecat singur nu-l atinge
    if p_ce = 'primeste' and not t.scos then
      return jsonb_build_object('ok', false, 'motiv', 'nu');
    end if;
    -- primit înapoi: intră din nou cu codul, când vrea
    update public.camere_jucatori set scos = (p_ce = 'scoate'), plecat = (p_ce = 'primeste') where camera = p_camera and nr = t.nr;
  elsif p_ce in ('setari', 'joc') then
    if c.faza <> 'asteapta' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    if p_ce = 'joc' then
      if coalesce(v_cu ->> 'joc', '') not in ('flashgame', 'verbgame') then
        raise exception 'camera:joc' using errcode = '22023';
      end if;
      update public.camere
         set joc = v_cu ->> 'joc', setari = public._camera_setari(v_cu ->> 'joc', coalesce(v_cu -> 'setari', '{}'::jsonb)),
             folosite = '[]'::jsonb
       where id = p_camera;
    elsif v_cu ? 'setari' then
      update public.camere set setari = public._camera_setari(c.joc, v_cu -> 'setari') where id = p_camera;
    end if;
    if v_cu ->> 'joaca' in ('true', 'false') and j.gazda then
      update public.camere_jucatori set joaca = (v_cu ->> 'joaca')::boolean where camera = p_camera and nr = j.nr;
    end if;
  elsif p_ce = 'iar' then
    if c.faza <> 'podium' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    update public.camere
       set faza = 'asteapta', runda = runda + 1, loc = 0, n = 0, dezvaluita = false, intreaga = true,
           itemi = '[]'::jsonb, arata = '[]'::jsonb, dezvaluiri = '[]'::jsonb,
           deschisa_la = null, termen = null, urmatoarea_la = null,
           expira = least(creata_la + interval '4 hours', now() + interval '45 minutes')
     where id = p_camera;
    update public.camere_jucatori set puncte = 0, bune = 0, timp = 0, raspunsuri = '{}'::jsonb where camera = p_camera;
  elsif p_ce = 'termina' then
    if c.faza <> 'joc' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    update public.camere set intreaga = false, pauza_la = null, pauza_viu = null where id = p_camera;
    perform public._camera_podium(p_camera);
  elsif p_ce = 'inchide' then
    perform public._camera_inchide(p_camera);
    return jsonb_build_object('ok', true);
  else
    raise exception 'camera:comanda' using errcode = '22023';
  end if;
  perform public._camera_ating(p_camera);
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------
-- 4. Drepturile: create or replace le păstrează; ajutorul nou _camera_titlu se închide aici
-- ---------------------------------------------------------
do $$
declare
  f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace s on s.oid = p.pronamespace
            where s.nspname = 'public' and p.proname like '\_camera\_%' and p.proname <> '_camera_e_membru' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
revoke all on function public.camera_intra(text) from public, anon;
revoke all on function public.camera_raspunde(uuid, integer, text) from public, anon;
revoke all on function public.camera_comanda(uuid, text, jsonb) from public, anon;
grant execute on function public.camera_intra(text) to authenticated;
grant execute on function public.camera_raspunde(uuid, integer, text) to authenticated;
grant execute on function public.camera_comanda(uuid, text, jsonb) to authenticated;

-- ---------------------------------------------------------
-- 5. PAZA: dacă ceva nu e cum trebuie, migrarea se oprește și nu rămâne nimic
-- ---------------------------------------------------------
do $$
declare
  c      public.camere;
  v_src  text;
begin
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
              where s.nspname = 'public' and p.proname like 'camera\_%'
                and (not p.prosecdef or not coalesce(p.proconfig @> array['search_path=public'], false)
                     or has_function_privilege('anon', p.oid, 'execute')
                     or not has_function_privilege('authenticated', p.oid, 'execute'))) then
    raise exception 'PAZA 0157: o funcție camera_* nu e definer cu search_path, ori are alte drepturi';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
              where s.nspname = 'public' and p.proname like '\_camera\_%' and p.proname <> '_camera_e_membru'
                and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))) then
    raise exception 'PAZA 0157: un ajutor _camera_* se poate chema din afară';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
              where s.nspname = 'public' and p.proname like '\_camera\_%'
                and not coalesce(p.proconfig @> array['search_path=public'], false)) then
    raise exception 'PAZA 0157: un ajutor _camera_* e fără search_path';
  end if;

  -- titlul profesorului e numai al profesorului
  if not public._camera_titlu('Profesor') or not public._camera_titlu('profesoară') or not public._camera_titlu('PROF.')
     or not public._camera_titlu('Ana Profesor') or public._camera_titlu('Profira') or public._camera_titlu('Ana')
     or public._camera_titlu(null) then
    raise exception 'PAZA 0157: _camera_titlu nu recunoaște bine titlul de profesor';
  end if;

  -- „Aștept să apăs eu”, fără gazdă pe pagină (camera închipuită n-are pe nimeni): rezultatul stă 10 s, ori 7 s
  c.id := gen_random_uuid(); c.faza := 'joc'; c.dezvaluita := true; c.loc := 1; c.joc := 'flashgame';
  c.setari := '{"pas": "gazda"}'::jsonb; c.dezvaluiri := '[{}]'::jsonb; c.expira := now() + interval '1 hour';
  c.urmatoarea_la := now() + interval '5 minutes' - interval '9 seconds';
  if public._camera_e_de_facut(c) then raise exception 'PAZA 0157: rezultatul FlashGame trece înainte de 10 s'; end if;
  c.urmatoarea_la := now() + interval '5 minutes' - interval '10 seconds';
  if not public._camera_e_de_facut(c) then raise exception 'PAZA 0157: fără gazdă, FlashGame nu merge singur după 10 s'; end if;
  c.joc := 'verbgame'; c.urmatoarea_la := now() + interval '5 minutes' - interval '6 seconds';
  if public._camera_e_de_facut(c) then raise exception 'PAZA 0157: rezultatul VerbGame trece înainte de 7 s'; end if;
  c.urmatoarea_la := now() + interval '5 minutes' - interval '7 seconds';
  if not public._camera_e_de_facut(c) then raise exception 'PAZA 0157: fără gazdă, VerbGame nu merge singur după 7 s'; end if;
  c.dezvaluiri := '[{"anulata": true}]'::jsonb; c.urmatoarea_la := now() + interval '2 seconds';
  if public._camera_e_de_facut(c) then raise exception 'PAZA 0157: o întrebare anulată trece înainte de 3 s'; end if;

  -- întâi cine cheamă, abia apoi blocarea camerei
  v_src := (select p.prosrc from pg_proc p where p.oid = 'public.camera_comanda(uuid, text, jsonb)'::regprocedure);
  if not (position('camera:nu_esti' in v_src) < position('pg_advisory_xact_lock(' in v_src)
          and position('camera:comanda' in v_src) < position('pg_advisory_xact_lock(' in v_src)
          and position('camera:nu_poti' in v_src) < position('pg_advisory_xact_lock(' in v_src)
          and position('pg_advisory_xact_lock(' in v_src) < position('_camera_mers(' in v_src)) then
    raise exception 'PAZA 0157: camera_comanda ia blocarea înainte să vadă cine cheamă';
  end if;
  v_src := (select p.prosrc from pg_proc p where p.oid = 'public.camera_raspunde(uuid, integer, text)'::regprocedure);
  if not (position('nu_joci' in v_src) < position('pg_advisory_xact_lock_shared(' in v_src)) then
    raise exception 'PAZA 0157: camera_raspunde ia blocarea înainte să vadă cine răspunde';
  end if;
  v_src := (select p.prosrc from pg_proc p where p.oid = 'public.camera_intra(text)'::regprocedure);
  if not (position('''scos''' in v_src) < position('pg_advisory_xact_lock(' in v_src)) then
    raise exception 'PAZA 0157: camera_intra ia blocarea și pentru cel scos';
  end if;
end $$;
