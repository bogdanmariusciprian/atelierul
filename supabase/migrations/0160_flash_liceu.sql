-- =========================================================
-- 0160: FlashGame și la clasa a 12-a.
--
-- Același joc, aceleași funcții, alt raft: întrebările de liceu (21.213, aduse gata verificate) stau în
-- același tabel, cu `clasa` = 12. Domeniile lor sunt cele șapte dosare din care vin (opere, interpretări,
-- critică, teorie, Subiectul I A, text argumentativ, enunțuri de corectat), deosebite de ale gimnaziului,
-- așa că o rundă dintr-un domeniu își știe singură clasa. „Toate”: la clasa a 8-a rămâne tema goală (ca
-- până acum, numai întrebările clasei a 8-a), la clasa a 12-a e „liceu”. Nimic din ce era nu se schimbă:
-- întrebările de gimnaziu primesc clasa 8, cu numărătorile lor (jucate, corecte) neatinse.
--
-- Întrebările însele nu stau aici: le aduce baza cifrate (pg_net + pgcrypto), cu _flash_importa.
-- =========================================================

alter table public.flash_intrebari add column if not exists clasa smallint not null default 8;

-- Domeniul merge cu clasa lui: un domeniu de liceu nu poate ajunge, din greșeală, la gimnaziu.
alter table public.flash_intrebari drop constraint if exists flash_intrebari_domeniu_check;
alter table public.flash_intrebari add constraint flash_intrebari_domeniu_check check (
  (clasa = 8 and domeniu in ('gramatica', 'narativ', 'liric', 'dramatic', 'nonliterar', 'redactare'))
  or (clasa = 12 and domeniu in ('opere', 'interpretari', 'critica', 'teorie', 'subiect1a', 'argumentativ', 'corectare')));

create index if not exists flash_intrebari_clasa_domeniu on public.flash_intrebari (clasa, domeniu) where activ;

-- Importul primește și clasa (lipsă = 8, ca până acum).
create or replace function public._flash_importa(p_randuri jsonb)
 returns integer
 language plpgsql
 set search_path to 'public'
as $function$
declare v_n integer;
begin
  insert into public.flash_intrebari as f (nr, clasa, tip, domeniu, tema, text_id, enunt, variante, corect, raspunsuri, explicatie, special)
  select (r ->> 'nr')::int, coalesce((r ->> 'clasa')::smallint, 8), r ->> 'tip', r ->> 'domeniu', coalesce(r ->> 'tema', ''), nullif(r ->> 'text', ''), r ->> 'enunt',
         case when r ->> 'tip' = 'completare' then null else r -> 'variante' end,
         case when r ->> 'tip' = 'completare' then null else (r ->> 'corect')::smallint end,
         case when r ->> 'tip' = 'completare' then array(select jsonb_array_elements_text(r -> 'raspunsuri')) else '{}' end,
         coalesce(r ->> 'explicatie', ''), coalesce((r ->> 'special')::boolean, false)
    from jsonb_array_elements(p_randuri) r
  on conflict (nr) do update
     set clasa = excluded.clasa, tip = excluded.tip, domeniu = excluded.domeniu, tema = excluded.tema, text_id = excluded.text_id, enunt = excluded.enunt,
         variante = excluded.variante, corect = excluded.corect, raspunsuri = excluded.raspunsuri,
         explicatie = excluded.explicatie, special = excluded.special, updated_at = now()
   where (f.clasa, f.tip, f.domeniu, f.tema, f.text_id, f.enunt, f.variante, f.corect, f.raspunsuri, f.explicatie, f.special)
         is distinct from (excluded.clasa, excluded.tip, excluded.domeniu, excluded.tema, excluded.text_id, excluded.enunt, excluded.variante,
                           excluded.corect, excluded.raspunsuri, excluded.explicatie, excluded.special);
  get diagnostics v_n = row_count;
  return v_n;
end $function$;

-- Alegerea celor zece: aceeași, cu o singură deosebire, clasa. Tema goală = toate de la clasa a 8-a,
-- „liceu” = toate de la clasa a 12-a (cu aceeași socoteală ca la un singur domeniu: 4 grile, 3 completări,
-- 3 intruși, din cât mai multe teme).
create or replace function public._flash_alege(p_domeniu text, p_vazute uuid[], p_speciale integer, p_texte boolean)
 returns jsonb
 language plpgsql
 set search_path to 'public'
as $function$
declare
  v_toate boolean := p_domeniu is null;                    -- toate, la clasa a 8-a
  v_liceu boolean := coalesce(p_domeniu = 'liceu', false); -- toate, la clasa a 12-a (0160)
  v_text  text := case when p_domeniu like 'text:%' then substr(p_domeniu, 6) end;  -- un singur text
  v_texte boolean := coalesce(p_domeniu = 'texte', false);                          -- din toate textele
  v_x     integer := 1 + floor(random() * 2)::int;   -- 1 ori 2: completări din gramatică, la „toate”
  v_iese  jsonb;
begin
  with vz as (
    select u.id, min(u.loc) as loc from unnest(p_vazute) with ordinality as u(id, loc) group by u.id
  ), c as (
    select q.id, q.tip, q.special,
           case when v_texte or v_text is not null then q.tema
                when q.text_id is not null then '#texte'
                when v_toate and q.domeniu = 'redactare' then '#redactare'
                else q.tema end as tema,
           case when not v_toate then '' when q.domeniu = 'gramatica' then 'g' else 'l' end as grup,
           coalesce(vz.loc, 0) as vazut, random() as r
      from public.flash_intrebari q
      left join public.flash_texte x on x.slug = q.text_id
      left join vz on vz.id = q.id
     where q.activ and coalesce(x.activ, true)
       and case when v_text is not null then q.text_id = v_text
                when v_texte then q.text_id is not null
                when v_liceu then q.clasa = 12
                else (p_texte or q.text_id is null)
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
