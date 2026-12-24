-- =========================================================
-- 0168: „Cu colegii” merge singură mai departe, în 5 secunde; eticheta întrebării nu mai dă răspunsul de gol.
--
-- 1. După ce au răspuns toți (ori s-a terminat timpul), rezultatul stă 2 secunde, apoi vin cele 3 de pregătire: în total 5
--    până la întrebarea următoare. Până acum, 10 (VerbGame: 7) și 3. După ultima întrebare, podiumul vine tot la 5 secunde.
--    „Aștept să apăs eu” nu mai e: setarea `pas` rămâne mereu „singur”. Cine vrea să explice pune „Pauză”.
-- 2. În numărătoare și în pauza pusă pe rezultat, starea are și `trecut`: întrebarea dinainte, cu rezultatul ei (ca `pas`
--    din faza „rezultate”) și clasamentul. Ecranele întreabă baza la 1,5 s, deci cele 2 secunde ar scăpa unora; așa,
--    rezultatul se vede pe toate, toate cele 5 secunde.
-- 3. `opera`, la fiecare întrebare FlashGame: „„Moara cu noroc”, de Ioan Slavici”, în locul temei, care putea spune
--    răspunsul („Ghiță și Lică își măsoară puterile”). Titlul ori autorul lipsește când e chiar ce se întreabă; dacă lipsesc
--    amândouă, pagina scrie numai domeniul. `tema` se trimite în continuare: din ea se face socoteala de la sfârșitul rundei.
--
-- Se adaugă câmpuri și se schimbă timpi; la date se scurtează numai așteptarea camerelor oprite chiar acum pe rezultat, cu
-- „Aștept să apăs eu”. O pagină veche merge și ea. Restul fiecărei funcții e cel dinainte, neschimbat. Se poate rula de două ori.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Titlul și autorul, dacă nu dau răspunsul de gol
-- ---------------------------------------------------------

-- Ce spune răspunsul nu se scrie. Titlul lipsește când răspunsul îl cuprinde ori are un cuvânt din el, în orice formă („un
-- baltag” sub „Baltagul”, „o tânără laponă” sub „Riga Crypto și lapona Enigel”: aceleași prime cinci litere), când o variantă
-- e chiar titlul, iar la intrus, orice variantă; numai dacă enunțul nu-l spunea deja. Autorul, la fel. Rămâne partea care nu
-- spune nimic: „„Moromeții”” la „Autorul romanului este Marin ___.”, „Mihail Sadoveanu” la „un baltag”. NULL: numai domeniul.
-- La întrebările fără operă: '' când răspunsul e chiar în numele domeniului („Critică literară” la „Studii ___” ori la
-- „Convorbiri ___”); atunci nu se scrie nicio etichetă (joc-flash-eticheta.js).
create or replace function public._flash_opera(p_id uuid)
returns text
language sql stable
set search_path = public
as $$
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
  select case when q.slug is null then case when s.domeniul then '' end
              when not s.titlul and not s.autorul then '„' || q.titlu || '”' || coalesce(', de ' || q.autor, '')
              when q.tip = 'intrus' then null
              when not s.titlul then '„' || q.titlu || '”'
              when not s.autorul and not s.titluri then q.autor end
    from q, s;
$$;

-- ---------------------------------------------------------
-- 2. Întrebările alese, cu `opera`; ca la 0164 și 0156
-- ---------------------------------------------------------

create or replace function public._flash_alege(p_domeniu text, p_vazute uuid[], p_speciale integer, p_texte boolean)
 returns jsonb
 language plpgsql
 set search_path to 'public'
as $function$
declare
  v_toate boolean := p_domeniu is null;                    -- toate, la clasa a 8-a
  v_liceu boolean := coalesce(p_domeniu = 'liceu', false); -- toate, la clasa a 12-a (0160)
  v_text  text := case when p_domeniu like 'text:%' then substr(p_domeniu, 6) end;  -- un singur text
  v_texte boolean := coalesce(p_domeniu = 'texte', false);                          -- din toate textele (gimnaziu)
  v_x     integer := 1 + floor(random() * 2)::int;   -- 1 ori 2: completări din gramatică, la „toate”
  v_iese  jsonb;
begin
  with vz as (
    select u.id, min(u.loc) as loc from unnest(p_vazute) with ordinality as u(id, loc) group by u.id
  ), c as (
    select q.id, q.tip, q.special,
           case when v_texte or v_text is not null then q.tema
                when q.text_id is not null and q.clasa = 8 then '#texte'
                when v_toate and q.domeniu = 'redactare' then '#redactare'
                else q.tema end as tema,
           case when not v_toate then '' when q.domeniu = 'gramatica' then 'g' else 'l' end as grup,
           coalesce(vz.loc, 0) as vazut, random() as r
      from public.flash_intrebari q
      left join public.flash_texte x on x.slug = q.text_id
      left join vz on vz.id = q.id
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
  ), o as (
    select t.*, row_number() over (partition by t.tip, t.grup
                                   order by (t.vazut > 0), t.pe_tema, t.vazut, t.r) as loc,
           case
             when not v_toate then case t.tip when 'grila' then 4 else 3 end
             when t.tip = 'grila' then 2
             when (t.tip = 'completare') = (t.grup = 'g') then v_x
             else 3 - v_x
           end as cota
      from t
  ), zece as (
    -- dacă dintr-un fel nu sunt destule (profesorul a oprit multe), se umple cu altele
    select id from o order by (loc <= cota) desc, (vazut > 0), vazut, r limit 10
  ), st as (
    select c.*, row_number() over (partition by c.tema order by (c.vazut > 0), c.vazut, c.r) as pe_tema
      from c where c.special
  ), s as (
    select st.*, row_number() over (partition by st.grup order by (st.vazut > 0), st.pe_tema, st.vazut, st.r) as loc
      from st
  ), sp as (
    select id from s order by loc, (vazut > 0), vazut, r limit greatest(coalesce(p_speciale, 0), 0)
  ), alese as (
    select id, false as special, row_number() over (order by random()) + 0.0 as loc from zece
    union all
    select x.id, true, x.k * 4 - 0.5 + floor(random() * 3)
      from (select sp.id, row_number() over (order by random()) as k from sp) x
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', q.id, 'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'text', q.text_id, 'special', a.special,
           'opera', public._flash_opera(q.id), 'enunt', q.enunt, 'variante', q.variante) order by a.loc), '[]'::jsonb)
    into v_iese
    from alese a join public.flash_intrebari q on q.id = a.id;
  return v_iese;
end $function$;

create or replace function public._camera_construieste(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
declare
  c       public.camere;
  v_lista jsonb;
  v_el    jsonb;
  v_ar    jsonb;
  v_itemi jsonb := '[]'::jsonb;
  v_arata jsonb := '[]'::jsonb;
  v_fol   jsonb;
begin
  select * into c from public.camere where id = p_camera;
  if c.joc = 'flashgame' then
    -- p_texte = false: la temele amestecate, o rundă cu ceas nu primește întrebări de text (ca flash_porneste, 0155);
    -- temele „texte” și „text:…” le aduc oricum. `folosite` merge de la cea mai veche la cea mai nouă.
    v_lista := public._flash_alege(c.setari ->> 'tema',
                 coalesce((select array_agg(u.x::uuid order by u.k) from jsonb_array_elements_text(c.folosite) with ordinality as u(x, k)),
                          '{}'::uuid[]),
                 coalesce((c.setari ->> 'speciale')::int, 2), false);
    for v_el in select t.el from jsonb_array_elements(v_lista) with ordinality as t(el, nr_el) order by t.nr_el loop
      v_itemi := v_itemi || jsonb_build_array(jsonb_build_object('id', v_el -> 'id', 'tip', v_el -> 'tip', 'special', v_el -> 'special'));
      v_arata := v_arata || jsonb_build_array(jsonb_build_object(
                   'tip', v_el -> 'tip', 'domeniu', v_el -> 'domeniu', 'tema', v_el -> 'tema', 'text', v_el -> 'text',
                   'opera', v_el -> 'opera', 'special', v_el -> 'special', 'enunt', v_el -> 'enunt', 'variante', v_el -> 'variante',
                   'secunde', public._camera_secunde('flashgame', c.setari, v_el)));
    end loop;
    v_fol := c.folosite || coalesce((select jsonb_agg(t.el -> 'id' order by t.k) from jsonb_array_elements(v_itemi) with ordinality as t(el, k)),
                                    '[]'::jsonb);
  else
    v_lista := public._verb_runda(c.setari ->> 'tema', (c.setari ->> 'nivel')::int,
                 coalesce((select array_agg(u.x::int order by u.k) from jsonb_array_elements_text(c.folosite) with ordinality as u(x, k)),
                          '{}'::integer[]),
                 '{}'::integer[]);
    for v_el in select t.el from jsonb_array_elements(v_lista) with ordinality as t(el, nr_el)
                 where t.nr_el <= (c.setari ->> 'cate')::int order by t.nr_el loop
      v_ar := public._verb_de_aratat(jsonb_build_array(v_el)) -> 0;
      continue when v_ar is null;
      v_itemi := v_itemi || jsonb_build_array(jsonb_build_object('f', v_el -> 'f', 'v', v_el -> 'v', 'a', v_el ? 'a'));
      v_ar := v_ar - 'id' - 'revenit';
      v_arata := v_arata || jsonb_build_array(v_ar || jsonb_build_object('secunde', public._camera_secunde('verbgame', c.setari, v_ar)));
    end loop;
    v_fol := c.folosite || coalesce((select jsonb_agg((t.el ->> 'f')::int % 100000 order by t.k)
                                       from jsonb_array_elements(v_itemi) with ordinality as t(el, k)), '[]'::jsonb);
  end if;
  if jsonb_array_length(v_fol) > 600 then   -- ținem minte numai ultimele 600
    v_fol := (select jsonb_agg(t.el order by t.nr_el) from jsonb_array_elements(v_fol) with ordinality as t(el, nr_el)
               where t.nr_el > jsonb_array_length(v_fol) - 600);
  end if;
  update public.camere
     set itemi = v_itemi, arata = v_arata, n = jsonb_array_length(v_itemi), dezvaluiri = '[]'::jsonb,
         folosite = v_fol, sare = gen_random_uuid(), loc = 0, dezvaluita = false
   where id = p_camera;
end $$;

-- ---------------------------------------------------------
-- 3. Setările: camera merge mereu singură mai departe; ca la 0161
-- ---------------------------------------------------------

create or replace function public._camera_setari(p_joc text, p jsonb)
 returns jsonb
 language plpgsql
 stable
 set search_path to 'public'
as $function$
declare
  v_p    jsonb := case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end;
  v_tema text := nullif(btrim(coalesce(v_p ->> 'tema', '')), '');
  v_pas  text := coalesce(v_p ->> 'pas', 'singur');
  v_sec  integer;
  v_min  boolean;
  v_niv  integer;
  v_cate integer;
begin
  if coalesce(v_p ->> 'secunde', '0') !~ '^[0-9]{1,3}$' or coalesce(v_p ->> 'nivel', '0') !~ '^[0-9]{1,3}$'
     or coalesce(v_p ->> 'cate', '0') !~ '^[0-9]{1,3}$' or coalesce(v_p ->> 'minus', 'true') not in ('true', 'false')
     or v_pas not in ('singur', 'gazda') then
    raise exception 'camera:setari' using errcode = '22023';
  end if;
  v_sec  := coalesce((v_p ->> 'secunde')::int, case when p_joc = 'verbgame' then 15 else 30 end);
  v_min  := coalesce((v_p ->> 'minus')::boolean, true);
  v_pas  := 'singur';  -- 0168: camera merge mereu singură mai departe; „gazda” se primește numai de la o pagină veche
  v_niv  := coalesce((v_p ->> 'nivel')::int, 2);
  v_cate := coalesce((v_p ->> 'cate')::int, 10);
  if p_joc = 'flashgame' then
    if v_sec not in (20, 30, 45)
       or (v_tema is not null
           and v_tema not in ('gramatica', 'literatura', 'narativ', 'liric', 'dramatic', 'texte', 'nonliterar', 'redactare',
                              'liceu', 'opere', 'interpretari', 'critica', 'teorie', 'subiect1a', 'argumentativ', 'corectare')
           and not (v_tema ~ '^text:[a-z0-9-]{2,40}$'
                    and exists (select 1 from public.flash_texte t where t.slug = substr(v_tema, 6) and t.activ))) then
      raise exception 'camera:setari' using errcode = '22023';
    end if;
    return jsonb_build_object('tema', v_tema, 'secunde', v_sec, 'minus', v_min, 'pas', v_pas, 'cate', 10, 'speciale', 2);
  elsif p_joc = 'verbgame' then
    if v_sec not in (10, 15, 20) or v_niv not between 1 and 4 or v_cate not in (10, 20)
       or (v_tema is not null and v_tema not in ('indicativ', 'trecut', 'personale', 'nepersonale')) then
      raise exception 'camera:setari' using errcode = '22023';
    end if;
    if v_tema = 'nepersonale' and v_niv = 4 then
      v_niv := 3;  -- modurile nepersonale n-au persoană (ca `cuBifa` din joc-verb.js)
    end if;
    return jsonb_build_object('tema', v_tema, 'nivel', v_niv, 'secunde', v_sec, 'minus', v_min, 'pas', v_pas, 'cate', v_cate);
  end if;
  raise exception 'camera:joc' using errcode = '22023';
end $function$;

-- ---------------------------------------------------------
-- 4. Cele 5 secunde: 2 de rezultat și 3 de pregătire
-- ---------------------------------------------------------

-- Judecă întrebarea de acum, pentru toți odată. Se cheamă numai sub blocarea exclusivă a camerei.
create or replace function public._camera_judeca(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
declare
  c       public.camere;
  q       jsonb;
  v_ar    jsonb;
  d       jsonb;
  r       record;
  v_cod   integer;
  v_bune  boolean[] := '{}';
  v_bun   boolean;
  v_dublu boolean;
  v_minus boolean;
  v_p     integer;
  v_x     integer := 0;   -- câte răspunsuri se numără (fără profesor)
  v_y     integer := 0;   -- dintre ele, câte bune
begin
  select * into c from public.camere where id = p_camera;
  if not found or c.faza <> 'joc' or c.dezvaluita or c.loc < 1 then return; end if;
  q := c.itemi -> (c.loc - 1);
  v_ar := c.arata -> (c.loc - 1);
  d := case when c.joc = 'flashgame' then public._flash_verdict((q ->> 'id')::uuid, '')
            else public._verb_verdict((q ->> 'f')::int, coalesce((q ->> 'a')::boolean, false), null) end;
  if d is null then
    -- întrebarea nu mai e în bancă: anulată, nimeni nu primește nimic
    update public.camere
       set dezvaluita = true, dezvaluiri = dezvaluiri || '[{"anulata": true}]'::jsonb,
           urmatoarea_la = now() + case when loc < n then interval '2 seconds' else interval '5 seconds' end
     where id = p_camera;
    perform public._camera_ating(p_camera);
    return;
  end if;

  if c.joc = 'flashgame' then
    v_dublu := coalesce((q ->> 'special')::boolean, false);
    v_minus := coalesce((c.setari ->> 'minus')::boolean, true) and q ->> 'tip' <> 'completare' and not v_dublu;
    if q ->> 'tip' <> 'completare' then
      for v_i in 0 .. jsonb_array_length(v_ar -> 'variante') - 1 loop
        v_bune := v_bune || (v_i = (d ->> 'varianta')::int);
      end loop;
    end if;
    d := jsonb_build_object('bun_la', case when q ->> 'tip' <> 'completare' then (d ->> 'varianta')::int end,
                            'raspuns', d -> 'raspuns', 'explicatie', d -> 'explicatie');
  else
    v_cod := (d ->> 'cod')::int;
    v_dublu := coalesce((q ->> 'a')::boolean, false);
    v_minus := coalesce((c.setari ->> 'minus')::boolean, true) and not v_dublu;
    for v_i in 0 .. jsonb_array_length(v_ar -> 'variante') - 1 loop
      v_bune := v_bune || case when v_dublu then public._camera_verb_celula((q ->> 'f')::int, v_ar -> 'variante' ->> v_i) = v_cod
                               else (q -> 'v' ->> v_i)::int = v_cod end;
    end loop;
    d := jsonb_build_object('bun_la', array_position(v_bune, true) - 1,
                            'cod', d -> 'cod', 'forma', d -> 'forma', 'infinitiv', d -> 'infinitiv',
                            'conjugare', d -> 'conjugare', 'rand', d -> 'rand');
  end if;

  for r in select x.nr, x.profesor, x.raspunsuri -> c.loc::text as ras
             from public.camere_jucatori x
            where x.camera = p_camera and x.raspunsuri ? c.loc::text loop
    if c.joc = 'flashgame' and q ->> 'tip' = 'completare' then
      v_bun := coalesce((public._flash_verdict((q ->> 'id')::uuid, r.ras ->> 'a') ->> 'bun')::boolean, false);
    else
      v_bun := coalesce(v_bune[(r.ras ->> 'a')::int + 1], false);
    end if;
    v_p := public._camera_puncte(v_bun, (r.ras ->> 'ms')::int, (v_ar ->> 'secunde')::int, v_dublu, v_minus);
    update public.camere_jucatori
       set puncte = greatest(0, puncte + v_p),
           bune = bune + v_bun::int,
           timp = timp + case when v_bun then (r.ras ->> 'ms')::int else 0 end,
           raspunsuri = jsonb_set(raspunsuri, array[c.loc::text],
                          r.ras || jsonb_build_object('bun', v_bun, 'p', greatest(0, puncte + v_p) - puncte))
     where camera = p_camera and nr = r.nr;
    if not r.profesor then
      v_x := v_x + 1;
      v_y := v_y + v_bun::int;
    end if;
  end loop;

  -- cât de grea e întrebarea, pentru tabelul profesorului: o singură scriere, adunată (numai crește)
  if v_x > 0 then
    if c.joc = 'flashgame' then
      update public.flash_intrebari set jucate = jucate + v_x, corecte = corecte + v_y where id = (q ->> 'id')::uuid;
    else
      update public.verb_forme set jucate = jucate + v_x, corecte = corecte + v_y where id = (q ->> 'f')::int % 100000;
    end if;
  end if;

  update public.camere
     set dezvaluita = true,
         dezvaluiri = dezvaluiri || jsonb_build_array(d),
         urmatoarea_la = now() + case when loc < n then interval '2 seconds' else interval '5 seconds' end
   where id = p_camera;
  perform public._camera_ating(p_camera);
end $$;

-- Următoarea întrebare (cu 3 secunde de numărătoare), ori podiumul după ultima.
create or replace function public._camera_urmatoarea(p_camera uuid)
returns void
language plpgsql volatile
set search_path = public
as $$
declare
  c     public.camere;
  v_l   integer;
  v_des timestamptz;
begin
  select * into c from public.camere where id = p_camera;
  if c.loc >= c.n then
    perform public._camera_podium(p_camera);
    return;
  end if;
  v_l := (c.arata -> c.loc ->> 'secunde')::int;   -- arata[loc] e întrebarea loc + 1
  -- la timp (cineva a întrebat în prima secundă): 3 secunde de la momentul știut, ca numărătoarea de pe ecrane să nu
  -- sară înapoi; altfel (nimeni pe pagină, ori comanda „mai_departe” a unei pagini vechi), 3 secunde de acum
  v_des := case when now() between c.urmatoarea_la and c.urmatoarea_la + interval '1 second'
                then c.urmatoarea_la else now() end + interval '3 seconds';
  update public.camere
     set loc = loc + 1, dezvaluita = false,
         deschisa_la = v_des,
         termen = v_des + v_l * interval '1 second',
         urmatoarea_la = null
   where id = p_camera;
  perform public._camera_ating(p_camera);
end $$;

-- E ceva de făcut acum în camera asta? (fără blocare: doar se uită)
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
  return coalesce(now() >= c.urmatoarea_la, false);
end $$;

-- ---------------------------------------------------------
-- 5. Starea, cu `trecut`; ca la 0167
-- ---------------------------------------------------------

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
  v_tr    integer;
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

  -- rezultatul întrebării dinainte rămâne pe ecran și în numărătoare, și în pauza pusă pe el ori în numărătoare (nu și în
  -- pauza de la mijlocul unei întrebări deschise)
  v_tr := case when v_faza = 'numaratoare' then c.loc - 1
               when v_faza = 'pauza' and c.dezvaluita then c.loc
               when v_faza = 'pauza' and c.pauza_la < c.deschisa_la then c.loc - 1 end;
  if v_tr >= 1 then
    v_iese := v_iese || jsonb_build_object('trecut', public._camera_pas(c, v_tr, v_cine, j.raspunsuri -> v_tr::text, true));
  end if;

  -- cei de acum se socotesc de la deschiderea întrebării; la podium, de la începutul lui (camera ține încă 30 de minute
  -- de atunci: _camera_podium, 0156)
  v_pana := case when v_faza = 'podium' then c.expira - interval '30 minutes' else c.deschisa_la end;
  if v_faza in ('rezultate', 'podium') or v_tr >= 1 then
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

-- Camerele oprite chiar acum pe rezultat, cu „Aștept să apăs eu”: termenul lor era la cinci minute.
update public.camere
   set urmatoarea_la = coalesce(pauza_la, now()) + interval '2 seconds'
 where inchisa_la is null and faza = 'joc' and dezvaluita and setari ->> 'pas' = 'gazda'
   and urmatoarea_la > coalesce(pauza_la, now()) + interval '15 seconds';

-- Toate rămân numai ale bazei: pagina cheamă flash_runda, flash_porneste, camera_stare și camera_comanda, nu pe ele.
revoke all on function public._flash_opera(uuid) from public, anon, authenticated;
do $paza$
declare
  f regprocedure;
begin
  foreach f in array array['public._flash_opera(uuid)', 'public._flash_alege(text,uuid[],integer,boolean)',
                           'public._camera_construieste(uuid)', 'public._camera_setari(text,jsonb)', 'public._camera_judeca(uuid)',
                           'public._camera_urmatoarea(uuid)', 'public._camera_e_de_facut(public.camere)',
                           'public._camera_vedere(uuid,smallint)']::regprocedure[] loop
    if exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                where p.oid = f and a.privilege_type = 'EXECUTE' and a.grantee <> p.proowner) then
      raise exception 'PAZA 0168: % se poate chema din afara bazei', f;
    end if;
  end loop;
end $paza$;
