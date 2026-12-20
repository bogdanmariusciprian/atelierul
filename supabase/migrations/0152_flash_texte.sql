-- =========================================================
-- Migrarea 0152: TEXTELE STUDIATE la clasă, în FlashGame.
--
-- Elevul citește întâi o prezentare scurtă a textului, apoi joacă o rundă numai despre el:
--   flash_texte               – textele: titlul, autorul, clasa, genul și prezentarea, scrisă de noi;
--   flash_intrebari.text_id   – despre ce text e întrebarea (gol la celelalte); `tema` ei e titlul;
--   flash_porneste            – primește și tema „text:oracolul” (un singur text) ori „texte” (din toate).
--
-- ÎN RUNDELE OBIȘNUITE, întrebările despre texte apar numai fără cronometru, fiindcă jocul îl lasă pe
-- elev să citească prezentarea înainte să răspundă. La alegere, toate textele împreună cântăresc cât o
-- singură temă: altfel, jumătate din runda de la „Narativ” ar fi fost despre ele. Tot cât una cântăresc,
-- la „toate”, și cele cinci teme de redactare. Întrebările speciale se aleg acum la fel, pe teme.
--
-- Se poate rula de mai multe ori. Nu șterge nimic.
-- =========================================================

create table if not exists public.flash_texte (
  slug        text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  titlu       text not null check (btrim(titlu) <> ''),
  autor       text not null default '',
  clasa       smallint not null check (clasa between 5 and 8),
  gen         text not null check (gen in ('narativ', 'liric', 'dramatic')),
  prezentare  text not null default '',
  ordine      smallint not null default 0,
  activ       boolean not null default true,
  updated_at  timestamptz not null default now()
);
comment on table public.flash_texte is 'FlashGame: textele studiate la clasă, cu prezentarea de citit înaintea rundei.';
comment on column public.flash_texte.prezentare is 'Paragrafe, câte unul pe rând; rândul care începe cu ## e un subtitlu.';
alter table public.flash_texte enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'flash_texte' and policyname = 'flash_texte_profesor') then
    create policy flash_texte_profesor on public.flash_texte for all to authenticated
      using ((select public.is_admin_user())) with check ((select public.is_admin_user()));
  end if;
end $$;
revoke all on public.flash_texte from public, anon, authenticated;
grant select, insert, update on public.flash_texte to authenticated; -- adică profesorului: îl alege politica

alter table public.flash_intrebari
  add column if not exists text_id text references public.flash_texte (slug) on update cascade on delete set null;
comment on column public.flash_intrebari.text_id is 'Textul studiat despre care e întrebarea; gol la celelalte.';
create index if not exists flash_intrebari_text on public.flash_intrebari (text_id) where text_id is not null;

-- Titlul schimbat de profesor se schimbă și ca temă a întrebărilor.
create or replace function public._flash_text_schimbat()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  if new.titlu is distinct from old.titlu then
    update public.flash_intrebari set tema = new.titlu where text_id = new.slug;
  end if;
  return new;
end $$;
revoke all on function public._flash_text_schimbat() from public, anon, authenticated;
create or replace trigger flash_text_schimbat before update on public.flash_texte
  for each row execute function public._flash_text_schimbat();

-- ---------------------------------------------------------
-- CE VEDE ELEVUL: lista textelor, cu câte întrebări are fiecare, și, la cerere, o prezentare.
-- ---------------------------------------------------------
create or replace function public.flash_textele()
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'slug', t.slug, 'titlu', t.titlu, 'autor', t.autor, 'clasa', t.clasa, 'gen', t.gen, 'intrebari', n.cate)
           order by t.clasa, t.ordine, t.titlu), '[]'::jsonb)
    from public.flash_texte t
   cross join lateral (select count(*) as cate from public.flash_intrebari q where q.text_id = t.slug and q.activ) n
   where t.activ and btrim(t.prezentare) <> '' and n.cate > 0;
$$;
revoke all on function public.flash_textele() from public;
grant execute on function public.flash_textele() to anon, authenticated;

create or replace function public.flash_text(p_slug text)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object('slug', t.slug, 'titlu', t.titlu, 'autor', t.autor, 'clasa', t.clasa, 'gen', t.gen, 'prezentare', t.prezentare)
    from public.flash_texte t
   where t.slug = p_slug and t.activ;
$$;
revoke all on function public.flash_text(text) from public;
grant execute on function public.flash_text(text) to anon, authenticated;

-- ---------------------------------------------------------
-- ALEGEREA întrebărilor: ca la 0151, cu textele studiate. `p_texte`: au voie și ele într-o rundă obișnuită?
-- ---------------------------------------------------------
create or replace function public._flash_alege(p_domeniu text, p_vazute uuid[], p_speciale integer, p_texte boolean)
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  v_toate boolean := p_domeniu is null;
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
                else (p_texte or q.text_id is null)
                     and (v_toate or q.domeniu = p_domeniu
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
end $$;
revoke all on function public._flash_alege(text, uuid[], integer, boolean) from public, anon, authenticated;

-- Cea veche, cu trei valori, o mai cheamă flash_runda (paginile deschise dinainte): fără texte.
create or replace function public._flash_alege(p_domeniu text, p_vazute uuid[], p_speciale integer)
returns jsonb
language plpgsql volatile
set search_path = public
as $$ begin return public._flash_alege(p_domeniu, p_vazute, p_speciale, false); end $$;
revoke all on function public._flash_alege(text, uuid[], integer) from public, anon, authenticated;

-- ---------------------------------------------------------
-- PORNIREA: ca la 0151. Textele intră în rundele obișnuite numai fără cronometru și numai în pagina
-- nouă, cea care știe să arate prezentarea (ea cere și întrebări speciale).
-- ---------------------------------------------------------
create or replace function public._flash_incepe(p_tema text, p_vazute uuid[], p_ceas integer, p_speciale integer)
returns jsonb
language plpgsql volatile
set search_path = public
as $$
declare
  v_eu       uuid := auth.uid();
  v_ceas     smallint := least(greatest(coalesce(p_ceas, 0), 0), 600);
  v_texte    boolean := coalesce(p_speciale, 0) > 0 and v_ceas = 0;
  v_cont     uuid[];
  v_lista    jsonb;
  v_ids      uuid[];
  v_speciale uuid[];
  v_runda    uuid;
begin
  if v_eu is null or public.is_admin_user() then
    return jsonb_build_object('runda', null, 'intrebari', public._flash_alege(p_tema, coalesce(p_vazute, '{}'), p_speciale, v_texte));
  end if;

  select coalesce(array_agg(x.id order by x.ultima), '{}') into v_cont
    from (select k.id::uuid as id, max(r.inceputa) as ultima
            from public.jocuri_runde r
           cross join lateral jsonb_object_keys(r.raspunsuri) as k(id)
           where r.user_id = v_eu and r.joc = 'flashgame'
           group by k.id) x;

  v_lista := public._flash_alege(p_tema,
    array(select u.id from unnest(coalesce(p_vazute, '{}')) with ordinality as u(id, loc)
           where u.id not in (select y from unnest(v_cont) y) order by u.loc) || v_cont, p_speciale, v_texte);
  select array_agg((e.q ->> 'id')::uuid order by e.loc),
         coalesce(array_agg((e.q ->> 'id')::uuid order by e.loc) filter (where (e.q ->> 'special')::boolean), '{}')
    into v_ids, v_speciale
    from jsonb_array_elements(v_lista) with ordinality as e(q, loc);
  if v_ids is null or cardinality(v_ids) = cardinality(v_speciale) then
    return jsonb_build_object('runda', null, 'intrebari', v_lista);
  end if;

  update public.jocuri_runde
     set tema = p_tema, ceas = v_ceas, intrebari = v_ids, speciale = v_speciale, raspunsuri = '{}'::jsonb,
         total = cardinality(v_ids) - cardinality(v_speciale), corecte = 0, bonus = 0, inceputa = now()
   where id = (select r.id from public.jocuri_runde r
                where r.user_id = v_eu and r.joc = 'flashgame'
                  and r.terminata is null and r.inceputa < now() - interval '1 day'
                order by r.inceputa limit 1)
  returning id into v_runda;
  if v_runda is null then
    insert into public.jocuri_runde (user_id, joc, tema, ceas, intrebari, speciale, total)
    values (v_eu, 'flashgame', p_tema, v_ceas, v_ids, v_speciale, cardinality(v_ids) - cardinality(v_speciale))
    returning id into v_runda;
  end if;
  return jsonb_build_object('runda', v_runda, 'intrebari', v_lista);
end $$;
revoke all on function public._flash_incepe(text, uuid[], integer, integer) from public, anon, authenticated;

-- O rundă terminată, recitită: ca la 0151, cu textul studiat (de acolo se poate citi prezentarea).
create or replace function public.flash_revede(p_runda uuid)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_agg(jsonb_build_object(
           'nr', q.nr, 'tip', q.tip, 'domeniu', q.domeniu, 'tema', q.tema, 'text', q.text_id, 'enunt', q.enunt,
           'special', q.id = any (r.speciale),
           'raspuns', public._flash_verdict(q.id, '') ->> 'raspuns',
           'explicatie', q.explicatie,
           'bun', r.raspunsuri -> q.id::text -> 'bun',
           'ales', r.raspunsuri -> q.id::text ->> 't') order by e.loc)
    from public.jocuri_runde r
   cross join lateral unnest(r.intrebari) with ordinality as e(id, loc)
    join public.flash_intrebari q on q.id = e.id
   where r.id = p_runda and r.joc = 'flashgame' and r.terminata is not null
     and (r.user_id = auth.uid() or public.is_admin_user());
$$;
revoke all on function public.flash_revede(uuid) from public, anon;
grant execute on function public.flash_revede(uuid) to authenticated;

-- ---------------------------------------------------------
-- MAI MULTE ÎNTREBĂRI DEODATĂ: ca la 0151, cu `text`. Scrierea propriu-zisă e a lui _flash_importa, pe
-- care n-o poate chema nimeni din afară; flash_importa o cheamă după ce vede că e profesorul.
-- ---------------------------------------------------------
create or replace function public._flash_importa(p_randuri jsonb)
returns integer
language plpgsql volatile
set search_path = public
as $$
declare v_n integer;
begin
  insert into public.flash_intrebari as f (nr, tip, domeniu, tema, text_id, enunt, variante, corect, raspunsuri, explicatie, special)
  select (r ->> 'nr')::int, r ->> 'tip', r ->> 'domeniu', coalesce(r ->> 'tema', ''), nullif(r ->> 'text', ''), r ->> 'enunt',
         case when r ->> 'tip' = 'completare' then null else r -> 'variante' end,
         case when r ->> 'tip' = 'completare' then null else (r ->> 'corect')::smallint end,
         case when r ->> 'tip' = 'completare' then array(select jsonb_array_elements_text(r -> 'raspunsuri')) else '{}' end,
         coalesce(r ->> 'explicatie', ''), coalesce((r ->> 'special')::boolean, false)
    from jsonb_array_elements(p_randuri) r
  on conflict (nr) do update
     set tip = excluded.tip, domeniu = excluded.domeniu, tema = excluded.tema, text_id = excluded.text_id, enunt = excluded.enunt,
         variante = excluded.variante, corect = excluded.corect, raspunsuri = excluded.raspunsuri,
         explicatie = excluded.explicatie, special = excluded.special, updated_at = now()
   where (f.tip, f.domeniu, f.tema, f.text_id, f.enunt, f.variante, f.corect, f.raspunsuri, f.explicatie, f.special)
         is distinct from (excluded.tip, excluded.domeniu, excluded.tema, excluded.text_id, excluded.enunt, excluded.variante,
                           excluded.corect, excluded.raspunsuri, excluded.explicatie, excluded.special);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public._flash_importa(jsonb) from public, anon, authenticated;

create or replace function public.flash_importa(p_randuri jsonb)
returns integer
language plpgsql volatile security definer
set search_path = public
as $$
begin
  if not public.is_admin_user() then
    raise exception 'numai profesorul';
  end if;
  return public._flash_importa(p_randuri);
end $$;
revoke all on function public.flash_importa(jsonb) from public, anon;
grant execute on function public.flash_importa(jsonb) to authenticated;
