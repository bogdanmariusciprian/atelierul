-- =========================================================
-- 0164: operele de liceu pe raftul FlashGame, ca „Textele studiate” de la gimnaziu.
--
-- Cele 29 de opere cu fișă de prezentare (scrise odată cu întrebările) devin texte, cu clasa în care se
-- studiază (9–12) și cu felul lor („critica” pentru studiile lui Maiorescu). Întrebările despre fiecare (din
-- „Conținutul operelor” și „Interpretări și semnificații”) i se leagă; cele care pun față în față mai multe
-- opere rămân nelegate. O operă apare pe raft abia când are prezentare (flash_textele, ca până acum);
-- prezentările se încarcă separat, în afara depozitului.
-- La liceu, întrebările despre o operă rămân și în domeniul lor (nu se ascund, ca la gimnaziu, din
-- rundele cu cronometru) și își păstrează tema (fișierul din care vin). „Texte studiate” (toate textele)
-- rămâne al gimnaziului.
-- =========================================================

alter table public.flash_texte drop constraint if exists flash_texte_clasa_check;
alter table public.flash_texte add constraint flash_texte_clasa_check check (clasa between 5 and 12);
alter table public.flash_texte drop constraint if exists flash_texte_gen_check;
alter table public.flash_texte add constraint flash_texte_gen_check check (gen in ('narativ', 'liric', 'dramatic', 'critica'));

-- Titlul schimbat al unui text devine tema întrebărilor lui numai la gimnaziu (la liceu, tema e fișierul).
create or replace function public._flash_text_schimbat()
 returns trigger
 language plpgsql
 set search_path to 'public'
as $function$
begin
  new.updated_at := now();
  if new.titlu is distinct from old.titlu then
    update public.flash_intrebari set tema = new.titlu where text_id = new.slug and clasa = 8;
  end if;
  return new;
end $function$;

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
           'enunt', q.enunt, 'variante', q.variante) order by a.loc), '[]'::jsonb)
    into v_iese
    from alese a join public.flash_intrebari q on q.id = a.id;
  return v_iese;
end $function$;

insert into public.flash_texte (slug, titlu, autor, clasa, gen, prezentare, ordine, activ) values
  ('povestea-lui-harap-alb', 'Povestea lui Harap-Alb', 'Ion Creangă', 10, 'narativ', '', 1, true),
  ('moara-cu-noroc', 'Moara cu noroc', 'Ioan Slavici', 10, 'narativ', '', 2, true),
  ('mara', 'Mara', 'Ioan Slavici', 12, 'narativ', '', 3, true),
  ('o-scrisoare-pierduta', 'O scrisoare pierdută', 'Ion Luca Caragiale', 11, 'dramatic', '', 4, true),
  ('ion', 'Ion', 'Liviu Rebreanu', 11, 'narativ', '', 5, true),
  ('padurea-spanzuratilor', 'Pădurea spânzuraților', 'Liviu Rebreanu', 12, 'narativ', '', 6, true),
  ('ultima-noapte', 'Ultima noapte de dragoste, întâia noapte de război', 'Camil Petrescu', 12, 'narativ', '', 7, true),
  ('patul-lui-procust', 'Patul lui Procust', 'Camil Petrescu', 12, 'narativ', '', 8, true),
  ('enigma-otiliei', 'Enigma Otiliei', 'George Călinescu', 12, 'narativ', '', 9, true),
  ('baltagul', 'Baltagul', 'Mihail Sadoveanu', 10, 'narativ', '', 10, true),
  ('morometii', 'Moromeții', 'Marin Preda', 12, 'narativ', '', 11, true),
  ('maitreyi', 'Maitreyi', 'Mircea Eliade', 12, 'narativ', '', 12, true),
  ('iona', 'Iona', 'Marin Sorescu', 12, 'dramatic', '', 13, true),
  ('luceafarul', 'Luceafărul', 'Mihai Eminescu', 12, 'liric', '', 14, true),
  ('floare-albastra', 'Floare albastră', 'Mihai Eminescu', 12, 'liric', '', 15, true),
  ('testament', 'Testament', 'Tudor Arghezi', 12, 'liric', '', 16, true),
  ('flori-de-mucigai', 'Flori de mucigai', 'Tudor Arghezi', 12, 'liric', '', 17, true),
  ('eu-nu-strivesc-corola', 'Eu nu strivesc corola de minuni a lumii', 'Lucian Blaga', 12, 'liric', '', 18, true),
  ('plumb', 'Plumb', 'George Bacovia', 12, 'liric', '', 19, true),
  ('lacustra', 'Lacustră', 'George Bacovia', 12, 'liric', '', 20, true),
  ('riga-crypto', 'Riga Crypto și lapona Enigel', 'Ion Barbu', 12, 'liric', '', 21, true),
  ('din-ceas-dedus', 'Din ceas, dedus...', 'Ion Barbu', 12, 'liric', '', 22, true),
  ('oul-dogmatic', 'Oul dogmatic', 'Ion Barbu', 12, 'liric', '', 23, true),
  ('leoaica-tanara', 'Leoaică tânără, iubirea', 'Nichita Stănescu', 12, 'liric', '', 24, true),
  ('lectia-despre-cub', 'Lecția despre cub', 'Nichita Stănescu', 12, 'liric', '', 25, true),
  ('emotie-de-toamna', 'Emoție de toamnă', 'Nichita Stănescu', 12, 'liric', '', 26, true),
  ('maiorescu-directia', 'În contra direcției de astăzi în cultura română', 'Titu Maiorescu', 12, 'critica', '', 27, true),
  ('maiorescu-poezia', 'O cercetare critică asupra poeziei române. Direcția nouă', 'Titu Maiorescu', 12, 'critica', '', 28, true),
  ('maiorescu-caragiale', 'Comediile d-lui I. L. Caragiale', 'Titu Maiorescu', 12, 'critica', '', 29, true)
on conflict (slug) do nothing;

update public.flash_intrebari set text_id = 'povestea-lui-harap-alb' where clasa = 12 and text_id is distinct from 'povestea-lui-harap-alb'
   and (nr between 25314 and 25763 or nr between 29564 and 29763);
update public.flash_intrebari set text_id = 'moara-cu-noroc' where clasa = 12 and text_id is distinct from 'moara-cu-noroc'
   and (nr between 23162 and 23611 or nr between 28664 and 28813);
update public.flash_intrebari set text_id = 'mara' where clasa = 12 and text_id is distinct from 'mara'
   and (nr between 22662 and 23161 or nr between 28564 and 28663);
update public.flash_intrebari set text_id = 'o-scrisoare-pierduta' where clasa = 12 and text_id is distinct from 'o-scrisoare-pierduta'
   and (nr between 24363 and 24863 or nr between 29014 and 29263);
update public.flash_intrebari set text_id = 'ion' where clasa = 12 and text_id is distinct from 'ion'
   and (nr between 21312 and 21861 or nr between 28014 and 28213);
update public.flash_intrebari set text_id = 'padurea-spanzuratilor' where clasa = 12 and text_id is distinct from 'padurea-spanzuratilor'
   and (nr between 25764 and 26263 or nr between 29764 and 29863);
update public.flash_intrebari set text_id = 'ultima-noapte' where clasa = 12 and text_id is distinct from 'ultima-noapte'
   and (nr between 26564 and 27063 or nr between 29914 and 30063);
update public.flash_intrebari set text_id = 'patul-lui-procust' where clasa = 12 and text_id is distinct from 'patul-lui-procust'
   and (nr between 24864 and 25263 or nr between 29264 and 29363);
update public.flash_intrebari set text_id = 'enigma-otiliei' where clasa = 12 and text_id is distinct from 'enigma-otiliei'
   and (nr between 20602 and 21161 or nr between 27864 and 28013);
update public.flash_intrebari set text_id = 'baltagul' where clasa = 12 and text_id is distinct from 'baltagul'
   and (nr between 20001 and 20501 or nr between 27064 and 27213);
update public.flash_intrebari set text_id = 'morometii' where clasa = 12 and text_id is distinct from 'morometii'
   and (nr between 23612 and 24362 or nr between 28814 and 29013);
update public.flash_intrebari set text_id = 'maitreyi' where clasa = 12 and text_id is distinct from 'maitreyi'
   and (nr between 22362 and 22661 or nr between 28464 and 28563);
update public.flash_intrebari set text_id = 'iona' where clasa = 12 and text_id is distinct from 'iona'
   and (nr between 21862 and 22111 or nr between 28214 and 28363);
update public.flash_intrebari set text_id = 'luceafarul' where clasa = 12 and text_id is distinct from 'luceafarul'
   and (nr between 22162 and 22361 or nr between 28364 and 28463);
update public.flash_intrebari set text_id = 'floare-albastra' where clasa = 12 and text_id is distinct from 'floare-albastra'
   and (nr between 21212 and 21261 or nr between 29364 and 29371 or nr between 29388 and 29391 or nr = 29396 or nr between 29399 and 29400 or nr = 29402 or nr = 29404 or nr = 29406 or nr = 29411 or nr = 29413);
update public.flash_intrebari set text_id = 'testament' where clasa = 12 and text_id is distinct from 'testament'
   and (nr between 26364 and 26413 or nr between 29373 and 29382 or nr between 29385 and 29387 or nr between 29392 and 29395 or nr between 29397 and 29398 or nr = 29401 or nr = 29403 or nr = 29405 or nr = 29407 or nr = 29410 or nr = 29412);
update public.flash_intrebari set text_id = 'flori-de-mucigai' where clasa = 12 and text_id is distinct from 'flori-de-mucigai'
   and (nr between 21262 and 21311 or nr = 29429 or nr = 29431 or nr between 29446 and 29447 or nr = 29459 or nr = 29463);
update public.flash_intrebari set text_id = 'eu-nu-strivesc-corola' where clasa = 12 and text_id is distinct from 'eu-nu-strivesc-corola'
   and (nr between 21162 and 21211 or nr between 29414 and 29418 or nr = 29432 or nr = 29434 or nr = 29436 or nr = 29439 or nr = 29445 or nr = 29450 or nr = 29456 or nr = 29460);
update public.flash_intrebari set text_id = 'plumb' where clasa = 12 and text_id is distinct from 'plumb'
   and (nr between 25265 and 25275 or nr between 25286 and 25293 or nr = 25297 or nr between 25299 and 25301 or nr = 25304 or nr between 25306 and 25307 or nr between 25311 and 25312 or nr between 29419 and 29422 or nr = 29433 or nr = 29435 or nr = 29440 or nr = 29457 or nr = 29462);
update public.flash_intrebari set text_id = 'lacustra' where clasa = 12 and text_id is distinct from 'lacustra'
   and (nr = 25264 or nr between 25276 and 25285 or nr between 25294 and 25296 or nr = 25298 or nr between 25302 and 25303 or nr = 25305 or nr between 25308 and 25310 or nr = 25313 or nr between 29423 and 29424 or nr = 29437 or nr = 29442 or nr = 29448 or nr = 29455);
update public.flash_intrebari set text_id = 'riga-crypto' where clasa = 12 and text_id is distinct from 'riga-crypto'
   and (nr between 26264 and 26363 or nr between 29464 and 29469 or nr = 29484 or nr between 29488 and 29490 or nr = 29498 or nr = 29504 or nr between 29511 and 29512);
update public.flash_intrebari set text_id = 'din-ceas-dedus' where clasa = 12 and text_id is distinct from 'din-ceas-dedus'
   and (nr between 20502 and 20506 or nr between 20508 and 20517 or nr between 20527 and 20531 or nr between 20537 and 20540 or nr between 20543 and 20544 or nr between 20547 and 20550 or nr = 29470 or nr = 29491);
update public.flash_intrebari set text_id = 'oul-dogmatic' where clasa = 12 and text_id is distinct from 'oul-dogmatic'
   and (nr = 20507 or nr between 20518 and 20526 or nr between 20532 and 20536 or nr between 20541 and 20542 or nr between 20545 and 20546 or nr = 20551 or nr = 29472 or nr = 29508);
update public.flash_intrebari set text_id = 'leoaica-tanara' where clasa = 12 and text_id is distinct from 'leoaica-tanara'
   and (nr between 22112 and 22124 or nr between 22137 and 22140 or nr between 22147 and 22148 or nr = 22150 or nr = 22152 or nr = 22154 or nr between 22156 and 22157 or nr = 22159 or nr = 29473 or nr = 29475 or nr = 29492);
update public.flash_intrebari set text_id = 'lectia-despre-cub' where clasa = 12 and text_id is distinct from 'lectia-despre-cub'
   and (nr between 22125 and 22136 or nr between 22141 and 22146 or nr = 22149 or nr = 22151 or nr = 22153 or nr = 22155 or nr = 22158 or nr between 22160 and 22161 or nr between 29476 and 29477 or nr = 29494 or nr = 29499 or nr between 29506 and 29507);
update public.flash_intrebari set text_id = 'emotie-de-toamna' where clasa = 12 and text_id is distinct from 'emotie-de-toamna'
   and (nr between 20552 and 20601 or nr = 29481 or nr = 29485 or nr = 29496 or nr = 29509);
update public.flash_intrebari set text_id = 'maiorescu-directia' where clasa = 12 and text_id is distinct from 'maiorescu-directia'
   and (nr between 26414 and 26463 or nr between 29869 and 29870 or nr between 29881 and 29884 or nr = 29892 or nr = 29895 or nr = 29904 or nr between 29909 and 29910 or nr = 29913);
update public.flash_intrebari set text_id = 'maiorescu-poezia' where clasa = 12 and text_id is distinct from 'maiorescu-poezia'
   and (nr between 26464 and 26513 or nr = 29868 or nr between 29875 and 29877 or nr between 29885 and 29886 or nr = 29894 or nr = 29900);
update public.flash_intrebari set text_id = 'maiorescu-caragiale' where clasa = 12 and text_id is distinct from 'maiorescu-caragiale'
   and (nr between 26514 and 26563 or nr = 29871 or nr = 29878 or nr between 29897 and 29898);
