-- 0179: „Adevărat sau fals” la FlashGame. Aplicată pe 27 dec. 2026.
-- Felul nou, `adevarat`: variantele sunt mereu ["Adevărat","Fals"], în ordinea aceasta; `corect` = 0 ori 1.
-- Runda de zece: 3 grile, 2 completări, 2 intruși, 3 „adevărat sau fals” (până vin întrebările, locurile se umplu cu celelalte).
alter table public.flash_intrebari drop constraint flash_intrebari_tip_check;
alter table public.flash_intrebari add constraint flash_intrebari_tip_check
  check (tip in ('grila', 'completare', 'intrus', 'adevarat'));
alter table public.flash_intrebari drop constraint flash_intrebari_forma;
alter table public.flash_intrebari add constraint flash_intrebari_forma check (
  case tip
    when 'completare' then cardinality(raspunsuri) > 0 and variante is null and corect is null and position('___' in enunt) > 0
    when 'adevarat' then variante = '["Adevărat", "Fals"]'::jsonb and corect is not null and corect in (0, 1) and cardinality(raspunsuri) = 0
    else jsonb_typeof(variante) = 'array' and jsonb_array_length(variante) = 4
         and corect is not null and corect between 0 and 3 and cardinality(raspunsuri) = 0
  end);

CREATE OR REPLACE FUNCTION public._flash_alege(p_domeniu text, p_vazute uuid[], p_speciale integer, p_texte boolean, p_reiau uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_toate boolean := p_domeniu is null;                    -- toate, la clasa a 8-a
  v_liceu boolean := coalesce(p_domeniu = 'liceu', false); -- toate, la clasa a 12-a (0160)
  v_text  text := case when p_domeniu like 'text:%' then substr(p_domeniu, 6) end;  -- un singur text
  v_texte boolean := coalesce(p_domeniu = 'texte', false);                          -- din toate textele (gimnaziu)
  v_x     integer := 1 + floor(random() * 2)::int;   -- 1 ori 2: grile din gramatică, la „toate” (0179)
  v_iese  jsonb;
begin
  with vz as (
    select u.id, min(u.loc) as loc from unnest(p_vazute) with ordinality as u(id, loc) group by u.id
  ), rr as (
    select u.id, min(u.loc) as loc from unnest(p_reiau) with ordinality as u(id, loc) group by u.id
  ), c as (
    select q.id, q.tip, q.special,
           case when v_texte or v_text is not null then q.tema
                when q.text_id is not null and q.clasa = 8 then '#texte'
                when v_toate and q.domeniu = 'redactare' then '#redactare'
                else q.tema end as tema,
           case when not v_toate then '' when q.domeniu = 'gramatica' then 'g' else 'l' end as grup,
           coalesce(vz.loc, 0) as vazut, random() as r, rr.loc as reia
      from public.flash_intrebari q
      left join public.flash_texte x on x.slug = q.text_id
      left join vz on vz.id = q.id
      left join rr on rr.id = q.id
     where q.activ and coalesce(x.activ, true)
       and case when v_text is not null then q.text_id = v_text
                when v_texte then q.text_id is not null and q.clasa = 8
                when v_liceu then q.clasa = 12
                else (p_texte or q.text_id is null or q.clasa = 12)
                     and ((v_toate and q.clasa = 8) or q.domeniu = p_domeniu
                          or (p_domeniu = 'literatura' and q.domeniu in ('narativ', 'liric', 'dramatic')))
           end
  ), t as (
    select c.*, row_number() over (partition by c.tip, c.tema
                                   order by (c.vazut > 0), c.vazut, c.r) as pe_tema
      from c where not c.special
  ), o0 as (
    select t.*,
           case
             when not v_toate then case when t.tip in ('grila', 'adevarat') then 3 else 2 end
             when t.tip in ('completare', 'intrus') then 1
             when (t.tip = 'grila') = (t.grup = 'g') then v_x
             else 3 - v_x
           end as cota
      from t
  ), rv as (   -- cele care revin: întâi câte încap la felul lor, apoi primele trei
    select x.id from (select o0.id, o0.reia, o0.cota, row_number() over (partition by o0.tip, o0.grup order by o0.reia) as k
                        from o0 where o0.reia is not null) x
     where x.k <= x.cota order by x.reia limit 3
  ), o as (
    select o0.*, row_number() over (partition by o0.tip, o0.grup
                                    order by (rv.id is not null) desc, (o0.vazut > 0), o0.pe_tema, o0.vazut, o0.r) as loc
      from o0 left join rv on rv.id = o0.id
  ), zece as (
    -- dacă dintr-un fel nu sunt destule (profesorul a oprit multe), se umple cu altele
    select id from o order by (loc <= cota) desc, (vazut > 0), vazut, r limit 10
  ), st as (
    select c.*, row_number() over (partition by c.tema order by (c.vazut > 0), c.vazut, c.r) as pe_tema
      from c where c.special
  ), s as (
    select st.*, row_number() over (partition by st.grup order by (st.vazut > 0), st.pe_tema, st.vazut, st.r) as loc,
           st.reia is not null and row_number() over (order by st.reia nulls last) = 1 as revine
      from st
  ), sp as (
    select id from s order by revine desc, loc, (vazut > 0), vazut, r limit greatest(coalesce(p_speciale, 0), 0)
  ), alese as (
    select id, false as special, row_number() over (order by random()) + 0.0 as loc from zece
    union all
    select x.id, true, x.k * 4 - 0.5 + floor(random() * 3)
      from (select sp.id, row_number() over (order by random()) as k from sp) x
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', q.id, 'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'text', q.text_id, 'special', a.special,
           'opera', public._flash_opera(q.id), 'enunt', q.enunt, 'variante', q.variante)
           || case when q.id = any (p_reiau) then '{"revenit": true}'::jsonb else '{}'::jsonb end order by a.loc), '[]'::jsonb)
    into v_iese
    from alese a join public.flash_intrebari q on q.id = a.id;
  return v_iese;
end $function$;

CREATE OR REPLACE FUNCTION public._flash_da(p_runda uuid, p_id uuid, p_raspuns text, p_cu jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  r        public.jocuri_runde;
  v        jsonb;
  v_dat    jsonb;
  v_bun    boolean;
  v_ms     integer;
  v_z      integer := 0;
  v_loc    integer;
  v_acum   jsonb;
  v_puteri boolean := coalesce(p_cu -> 'puteri' = 'true'::jsonb, false);
  v_spec   boolean;
  v_scris  text := left(btrim(coalesce(p_raspuns, '')), 60);
  v_doua   boolean := false;
  v_sir    integer;
  v_noua   text;
  v_id     uuid := public._joc_descopera(p_id, public._joc_cheie('c'));
  v_expirat boolean := coalesce(p_cu -> 'expirat' = 'true'::jsonb, false);   -- a ieșit timpul: s-a trimis ce era scris
  v_tarziu boolean := false;
  v_sec    integer;
begin
  select * into r from public.jocuri_runde
   where id = p_runda and user_id = auth.uid() and joc = 'flashgame'
     for update;
  if found and p_id = any (r.intrebari) then v_id := p_id; end if;   -- o rundă începută înainte de 0169
  if not found or v_id <> all (r.intrebari) then
    return jsonb_build_object('error', 'runda');
  end if;

  v_dat := r.raspunsuri -> v_id::text;
  if v_dat is null then
    v_loc  := array_position(r.intrebari, v_id);
    v_spec := v_id = any (r.speciale);
    v_sec  := case when v_spec then round(r.ceas * 0.16)::int * 10 else r.ceas end;
    v_tarziu := v_scris <> '' and public._joc_tarziu(r, v_loc, v_sec);
    if v_tarziu then p_raspuns := ''; v_scris := ''; end if;
    v := public._flash_verdict(v_id, p_raspuns);
    if v is null then
      return jsonb_build_object('error', 'not-available');
    end if;
    v_bun  := (v ->> 'bun')::boolean;
    v_acum := case when (r.puteri -> 'acum' ->> 'loc')::int = v_loc then r.puteri -> 'acum' end;

    if v_acum ? 'r1' then
      -- după scut: aceeași primă încercare, trimisă din nou, primește același răspuns; alta e a doua încercare
      if v_scris = v_acum ->> 'r1' then
        return jsonb_build_object('salvat', true, 'bun', false, 'scut', true, 'incearca', true, 'r', v_scris,
                                  'ales', v -> 'ales', 'puteri', public._joc_puteri(r.puteri));
      end if;
      v_doua := true;
    elsif v_puteri and not v_bun and not v_spec and v_scris <> '' and not v_expirat
          and (select x.tip from public.flash_intrebari x where x.id = v_id) <> 'adevarat'  -- din două, a doua încercare ar fi răspunsul (0179)
          and coalesce((r.puteri ->> 's')::int, 0) > 0 then
      -- scutul: nu se spune ce era; mai ai o încercare
      update public.jocuri_runde
         set puteri = puteri || jsonb_build_object('s', (puteri ->> 's')::int - 1,
                        'acum', coalesce(v_acum, jsonb_build_object('loc', v_loc)) || jsonb_build_object('r1', v_scris)),
             scutite = scutite + 1
       where id = r.id
      returning * into r;
      return jsonb_build_object('salvat', true, 'bun', false, 'scut', true, 'incearca', true, 'r', v_scris,
                                'ales', v -> 'ales', 'puteri', public._joc_puteri(r.puteri));
    end if;

    -- cât de grea e întrebarea, pentru tabelul profesorului (ca în flash_raspuns): o dată, la răspunsul care rămâne
    if not public.is_admin_user() then
      update public.flash_intrebari set jucate = jucate + 1, corecte = corecte + v_bun::int where id = v_id;
    end if;
    v_ms := public._joc_masurat(r, v_loc, public._joc_ms(p_cu));
    if v_bun and not v_doua and not v_expirat and coalesce((r.puteri ->> 'reluat')::int, 0) <> v_loc then
      v_z := public._joc_viteza(r.joc, r.ceas, v_spec, v_ms);
    end if;
    -- șirul: o greșeală la o întrebare specială nu-l rupe
    v_sir := case when v_bun then coalesce((r.puteri ->> 'sir')::int, 0) + 1
                  when v_spec then coalesce((r.puteri ->> 'sir')::int, 0) else 0 end;
    v_noua := case when v_puteri and v_bun then public._joc_putere_noua(r.joc, r.ceas, 4, v_sir) end;
    v_dat := jsonb_build_object('r', v_scris, 't', v -> 'ales', 'bun', v_bun, 'z', v_z)
             || jsonb_strip_nulls(jsonb_build_object('ms', v_ms, 'pj', v_acum -> 'j',
                  'pt', case when v_acum ? 't' then public._joc_inghetat(r, v_loc) end,
                  'ps', v_acum -> 'r1', 'pc', v_noua,
                  'tz', case when v_tarziu then true end, 'x', case when v_expirat then true end));
    update public.jocuri_runde
       set raspunsuri = raspunsuri || jsonb_build_object(v_id::text, v_dat),
           corecte    = corecte + (v_bun and not v_spec)::int,
           bonus      = bonus + case when v_bun and v_spec then 20 else 0 end,
           viteza     = viteza + v_z,
           puteri     = (puteri - 'acum') || jsonb_build_object('sir', v_sir)
                        || case when v_noua is null then '{}'::jsonb
                                else jsonb_build_object(v_noua, coalesce((puteri ->> v_noua)::int, 0) + 1) end,
           aratat     = null,
           aratata    = now(),
           terminata  = case when (select count(*) from jsonb_object_keys(r.raspunsuri)) + 1 >= cardinality(intrebari) then now() end
     where id = r.id
    returning * into r;
  else
    v := public._flash_verdict(v_id, v_dat ->> 'r') || jsonb_build_object('bun', v_dat -> 'bun');
  end if;

  return v || jsonb_build_object(
    'salvat', true,
    'r', v_dat ->> 'r',
    'z', coalesce((v_dat ->> 'z')::int, 0),
    'putere', v_dat -> 'pc',
    'scut', v_dat ? 'ps',
    'tarziu', v_dat ? 'tz',
    'puteri', public._joc_puteri(r.puteri),
    'final', case when r.terminata is not null then jsonb_build_object(
        'punctaj', r.punctaj, 'corecte', r.corecte, 'bonus', r.bonus, 'viteza', r.viteza, 'scutite', r.scutite,
        'rezervor', public._rezervor(r),
        'record', (select max(x.punctaj + x.bonus + x.viteza) from public.jocuri_runde x
                    where x.user_id = r.user_id and x.joc = r.joc and x.tema is not distinct from r.tema
                      and x.terminata is not null and x.id <> r.id)) end);
end $function$;

CREATE OR REPLACE FUNCTION public._flash_opera(p_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with q as (
    select q.tip, q.domeniu, q.raspunsuri, q.variante, q.corect, x.slug, btrim(x.titlu) as titlu, nullif(btrim(x.autor), '') as autor,
           ' ' || public._flash_curat(q.enunt) || ' ' as enunt,
           ' ' || public._flash_curat(x.titlu) || ' ' as t,
           ' ' || public._flash_curat(x.autor) || ' ' as a,
           ' ' || public._flash_curat(regexp_replace(x.autor, '^.* ', '')) || ' ' as n,
           ' ' || case q.domeniu when 'gramatica' then 'gramati' when 'nonliterar' then 'nonliterar' when 'redactare' then 'redact'
                                 when 'critica' then 'critic' when 'argumentativ' then 'argument' when 'corectare' then 'comunic'
                                 when 'narativ' then 'teori' when 'liric' then 'teori' when 'dramatic' then 'teori' when 'teorie' then 'teori' end as d
      from public.flash_intrebari q
      left join public.flash_texte x on x.slug = q.text_id
     where q.id = p_id
  ), v as (  -- răspunsurile primite, la completare; altfel, variantele (`bun`: cea corectă)
    select ' ' || public._flash_curat(r) || ' ' as v, true as bun from q, unnest(q.raspunsuri) r where q.tip = 'completare'
    union all
    select ' ' || public._flash_curat(z.r) || ' ', z.o - 1 = q.corect
      from q, jsonb_array_elements_text(q.variante) with ordinality z(r, o) where q.tip <> 'completare'
  ), s as (
    select coalesce(bool_or(strpos(q.enunt, q.t) = 0 and (v.v = q.t
                      or ((v.bun or q.tip = 'intrus') and (strpos(v.v, q.t) > 0 or (length(btrim(v.v)) >= 3 and strpos(q.t, btrim(v.v)) > 0)
                          or exists (select 1 from regexp_split_to_table(btrim(q.t), ' +') x(c), regexp_split_to_table(btrim(v.v), ' +') y(c)
                                      where length(x.c) >= 4 and length(y.c) >= 4 and left(x.c, 5) = left(y.c, 5)
                                        and x.c not in ('care', 'este', 'pentru', 'unui', 'unei')
                                        and strpos(q.enunt, ' ' || left(x.c, 5)) = 0))))), false) as titlul,
           coalesce(bool_or(strpos(q.enunt, q.n) = 0 and (v.v in (q.a, q.n)
                      or ((v.bun or q.tip = 'intrus') and (strpos(v.v, q.n) > 0 or (length(btrim(v.v)) >= 3 and strpos(q.a, btrim(v.v)) > 0))))), false) as autorul,
           coalesce(bool_or(q.tip = 'grila' and v.v = q.t), false) as titluri,  -- „Ce roman a scris…?”: autorul ar alege el varianta
           coalesce(bool_or(v.bun and ((strpos(v.v, q.d) > 0 and strpos(q.enunt, q.d) = 0)
                      or (q.tip = 'completare' and left(v.v, 8) = ' literar' and strpos(q.enunt, ' literar') = 0
                          and q.domeniu in ('critica', 'teorie', 'narativ', 'liric', 'dramatic', 'opere', 'interpretari')))), false) as domeniul
      from q cross join v
  )
  select case when q.tip = 'adevarat' then null   -- titlul ori autorul ar putea spune dacă afirmația e adevărată (0179)
              when q.slug is null then case when s.domeniul then '' end
              when not s.titlul and not s.autorul then '„' || q.titlu || '”' || coalesce(', de ' || q.autor, '')
              when q.tip = 'intrus' then null
              when not s.titlul then '„' || q.titlu || '”'
              when not s.autorul and not s.titluri then q.autor end
    from q, s;
$function$;

CREATE OR REPLACE FUNCTION public._camera_pas(c camere, p_loc integer, p_cine text, p_r jsonb, p_cu_rezultat boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare
  q      jsonb := c.arata -> (p_loc - 1);
  d      jsonb := c.dezvaluiri -> (p_loc - 1);
  v_ord  integer[];
  v_iese jsonb;
begin
  if q is null then return null; end if;
  if jsonb_typeof(q -> 'variante') = 'array' and jsonb_array_length(q -> 'variante') > 0 then
    v_ord := case when q ->> 'tip' = 'adevarat' then '{0,1}'::integer[]   -- „Adevărat” stă mereu întâi (0179)
                  else public._camera_ordine(c.sare, p_loc, p_cine, jsonb_array_length(q -> 'variante')) end;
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
end $function$;

CREATE OR REPLACE FUNCTION public.camera_raspunde(p_camera uuid, p_loc integer, p_ales text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    v_a := case when q ->> 'tip' = 'adevarat' then p_ales
                else (public._camera_ordine(c.sare, p_loc, j.nr::text, v_n))[p_ales::int + 1]::text end;   -- poziția ta → varianta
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
end $function$;

CREATE OR REPLACE FUNCTION public._aventura_flash_vizita(p_clasa integer, p_cod text, p_vazute uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare v_tema text; v_text text; v jsonb;
begin
  select c.tema, c.text_id into v_tema, v_text
    from public.aventura_cladiri c left join public.flash_texte t on t.slug = c.text_id
   where c.clasa = p_clasa and c.cod = p_cod and c.activ and (c.tema is not null or coalesce(t.activ, false));
  if not found then
    return null;
  end if;
  with b as (
    select i.id, i.tip, jsonb_array_length(i.variante) as nv from public.flash_intrebari i
     where v_text is null and i.tema = v_tema and i.text_id is null and i.clasa = p_clasa and i.activ and i.tip <> 'adevarat' and not i.special
    union all
    select i.id, i.tip, jsonb_array_length(i.variante) from public.flash_intrebari i
     where v_text is not null and i.text_id = v_text and i.clasa = p_clasa and i.activ and i.tip <> 'adevarat' and not i.special),
  r as (
    select b.*, row_number() over (partition by b.tip order by b.id = any (coalesce(p_vazute, '{}')), random()) as rang from b)
  select jsonb_agg(public._aventura_flash_item(x.id, x.nv) order by random()) into v
    from (select * from r order by (r.rang <= case r.tip when 'grila' then 4 else 3 end) desc, (r.tip = 'grila') desc, r.rang
           limit 10) x;
  return v;
end $function$;

CREATE OR REPLACE FUNCTION public._aventura_flash_baron(p_clasa integer, p_loc text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare v jsonb;
begin
  if p_loc = 'uzina' then
    with c as (
      select c.*, row_number() over (partition by c.cartier order by random()) as rc
        from public.aventura_cladiri c left join public.flash_texte t on t.slug = c.text_id
       where c.clasa = p_clasa and c.activ and (c.tema is not null or coalesce(t.activ, false)) and c.intrebari > 0)
    select jsonb_agg(public._aventura_flash_item(q.id, q.nv) order by random()) into v
      from c cross join lateral (
        select u.id, u.nv from (
          select i.id, jsonb_array_length(i.variante) as nv from public.flash_intrebari i
           where c.text_id is null and i.tema = c.tema and i.text_id is null and i.clasa = c.clasa and i.activ and i.tip <> 'adevarat' and not i.special
          union all
          select i.id, jsonb_array_length(i.variante) from public.flash_intrebari i
           where c.text_id is not null and i.text_id = c.text_id and i.clasa = c.clasa and i.activ and i.tip <> 'adevarat' and not i.special) u
         order by random() limit 1) q
     where c.rc <= 3;
  else
    with c as (
      select c.* from public.aventura_cladiri c left join public.flash_texte t on t.slug = c.text_id
       where c.clasa = p_clasa and c.cartier = substr(p_loc, 3) and c.activ and (c.tema is not null or coalesce(t.activ, false))
         and c.intrebari > 0),
    q as (
      select x.id, x.nv, row_number() over (partition by c.cod order by random()) as r
        from c cross join lateral (
          select u.id, u.nv from (
            select i.id, jsonb_array_length(i.variante) as nv from public.flash_intrebari i
             where c.text_id is null and i.tema = c.tema and i.text_id is null and i.clasa = c.clasa and i.activ and i.tip <> 'adevarat' and not i.special
            union all
            select i.id, jsonb_array_length(i.variante) from public.flash_intrebari i
             where c.text_id is not null and i.text_id = c.text_id and i.clasa = c.clasa and i.activ and i.tip <> 'adevarat' and not i.special) u
           order by random() limit 2) x)
    select jsonb_agg(public._aventura_flash_item(z.id, z.nv) order by random()) into v
      from (select * from q order by q.r, random() limit 12) z;
  end if;
  return v;
end $function$;
