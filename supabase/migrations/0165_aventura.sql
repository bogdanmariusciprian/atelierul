-- =========================================================
-- 0165_aventura.sql · Aventura: galaxia timpurilor (VerbGame) și orașul fără curent (FlashGame). Faza 0: baza.
--
-- Tabele închise (RLS fără politici), scrise numai de funcțiile de aici, după judecare. Oaspeții primesc bilete
-- cifrate cu o cheie făcută în bază la aplicare (nu e în git); funcțiile lor nu scriu nimic. Judecata vine din
-- funcțiile de până acum (_verb_*, _flash_*); potrivirile formelor se socotesc o dată (aventura_forme).
-- Faza 0: nimic nu se poate chema din pagină; drepturile vin cu migrarea mică a fazei 1.
-- Triggerele de pe verb_forme, verb_verbe și flash_intrebari pornesc numai la coloanele lor (nu la jucate și
-- corecte) și nu opresc niciodată o schimbare a profesorului: o greșeală a lor devine un avertisment.
-- Orașul are clasa lui (`clasa`, azi 8): întrebările de liceu (0160) nu intră în clădirile gimnaziului, iar un oraș
-- al clasei a 12-a se poate adăuga mai târziu numai cu rânduri noi în registru (cheile și regulile îl primesc deja).
-- Se aplică după 0164_opere_liceu (ultima aplicată, 23 dec.). Casele textelor sunt ale gimnaziului: operele de liceu
-- legate de texte în 0164 au clasa 12 și nu intră în registru, nici în numărătoarea lui.
-- Fără comenzi de ștergere: if not exists, create or replace, on conflict. Proiectul: Diverse/verbgame/AVENTURA-PROIECT.md.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Tabelele fără conturi: cheia și faza, registrul clădirilor, formele și seturile socotite dinainte
-- ---------------------------------------------------------
create table if not exists public.aventura_taina (
  id     smallint primary key check (id = 1),
  cheie  text not null default encode(extensions.gen_random_bytes(32), 'hex'),  -- cheia biletelor; nu iese din funcții
  faza   smallint not null default 0 check (faza between 0 and 6),             -- ce e pe site; o urcă migrările mici
  facuta timestamptz not null default now()
);
insert into public.aventura_taina (id) values (1) on conflict (id) do nothing;

-- Registrul clădirilor: codurile nu se schimbă, stelele stau pe cod (și pe clasa orașului). x- e numai al
-- transformatoarelor. Un text șters din flash_texte lasă casa fără temă și fără text: nu se mai vede (nu oprește ștergerea).
create table if not exists public.aventura_cladiri (
  clasa     smallint not null default 8 check (clasa between 5 and 12),   -- orașul; întrebările lui au aceeași clasă
  cod       text not null check (cod ~ '^[a-wyz]-[a-z0-9-]{2,40}$'),
  cartier   text not null check (cartier ~ '^[a-z][a-z0-9-]{1,30}$'),
  loc       smallint not null check (loc between 1 and 99),
  nume      text,                                   -- la casele textelor, null: titlul vine din flash_texte
  tema      text,                                   -- clădirile pe temă
  text_id   text unique references public.flash_texte (slug) on update cascade on delete set null,
  activ     boolean not null default true,
  intrebari integer not null default 0,             -- obișnuite (fără speciale) și active; ținute la zi (secțiunea 12)
  check (tema is null or text_id is null),
  primary key (clasa, cod),
  unique (clasa, tema),
  unique (clasa, cartier, loc)
);

-- Formele, socotite o dată (4b). Un rând pe forma care se poate arăta; a doua scriere a căsuței: id + 100000.
create table if not exists public.aventura_forme (
  id      integer primary key,
  verb    smallint not null,
  cod     smallint not null,
  grup    smallint not null,
  pers    smallint not null,                        -- 0 la nepersonale
  activ   boolean not null,                         -- forma și verbul sunt în joc
  normal  boolean not null,                         -- stă în celula capsulei ei (nu 69, 70): poate fi cea bună la un pas obișnuit
  masca   integer not null,                         -- pas obișnuit: bitul g = capsula g, la persoana formei, e greșită de-adevăratelea
  masca_i integer not null,                         -- pas întors: bitul g = forma din celula (g, pers) e greșită de-adevăratelea
  clase   smallint[] not null                       -- pas întors: clase[g] = primul timp scris la fel, fără „!”; 0 = gol
);
create index if not exists aventura_forme_grup on public.aventura_forme (grup, pers) where activ;
create index if not exists aventura_forme_verb on public.aventura_forme (verb);

-- Seturile de capsule care se pot folosi la un pas obișnuit (planeta t, n capsule, de un singur fel, fiecare
-- capsulă poate fi cea bună). Ponderea = produsul ponderilor vecinilor din set; 0 = nefolosit.
create table if not exists public.aventura_seturi (
  t       smallint not null,
  n       smallint not null,
  s       smallint[] not null,
  pondere real not null,
  primary key (t, n, s)
);

alter table public.aventura_taina   enable row level security;
alter table public.aventura_cladiri enable row level security;
alter table public.aventura_forme   enable row level security;
alter table public.aventura_seturi  enable row level security;
revoke all on table public.aventura_taina, public.aventura_cladiri, public.aventura_forme, public.aventura_seturi
  from public, anon, authenticated;

-- ---------------------------------------------------------
-- 2. Registrul clădirilor orașului clasei a 8-a, cu temele de azi; numărătoarea întrebărilor vine la sfârșit
-- ---------------------------------------------------------
insert into public.aventura_cladiri (cod, cartier, loc, nume, tema, text_id) values
  ('g-fonetica',       'gramatica',  1, 'Fonetica', 'Fonetica', null),
  ('g-vocabularul',    'gramatica',  2, 'Vocabularul', 'Vocabularul', null),
  ('g-substantivul',   'gramatica',  3, 'Substantivul și articolul', 'Substantivul și articolul', null),
  ('g-adjectivul',     'gramatica',  4, 'Adjectivul', 'Adjectivul', null),
  ('g-pronumele',      'gramatica',  5, 'Pronumele', 'Pronumele', null),
  ('g-numeralul',      'gramatica',  6, 'Numeralul', 'Numeralul', null),
  ('g-verbul',         'gramatica',  7, 'Verbul', 'Verbul', null),
  ('g-adverbul',       'gramatica',  8, 'Adverbul', 'Adverbul', null),
  ('g-legaturi',       'gramatica',  9, 'Prepoziția, conjuncția, interjecția', 'Prepoziția, conjuncția, interjecția', null),
  ('g-propozitia',     'gramatica', 10, 'Sintaxa propoziției', 'Sintaxa propoziției', null),
  ('g-fraza',          'gramatica', 11, 'Sintaxa frazei', 'Sintaxa frazei', null),
  ('g-ortografia',     'gramatica', 12, 'Ortografie și punctuație', 'Ortografie și punctuație', null),
  ('n-actiune',        'povestiri',  1, 'Textul narativ: acțiune, timp și spațiu', 'Textul narativ: acțiune, timp și spațiu', null),
  ('n-expunere',       'povestiri',  2, 'Textul narativ: moduri de expunere și specii', 'Textul narativ: moduri de expunere și specii', null),
  ('n-personaje',      'povestiri',  3, 'Textul narativ: personaje', 'Textul narativ: personaje', null),
  ('n-narator',        'povestiri',  4, 'Textul narativ: trăsături și narator', 'Textul narativ: trăsături și narator', null),
  ('t-prietenul-meu',  'povestiri',  5, null, null, 'prietenul-meu'),
  ('t-paianjen',       'povestiri',  6, null, null, 'paianjen'),
  ('t-oracolul',       'povestiri',  7, null, null, 'oracolul'),
  ('t-cum-e-lumea',    'povestiri',  8, null, null, 'cum-e-lumea'),
  ('t-doua-loturi',    'povestiri',  9, null, null, 'doua-loturi'),
  ('t-popa-tanda',     'povestiri', 10, null, null, 'popa-tanda'),
  ('l-figuri',         'poezie',     1, 'Textul liric: figuri de stil', 'Textul liric: figuri de stil', null),
  ('l-imagini',        'poezie',     2, 'Textul liric: imagini artistice și specii', 'Textul liric: imagini artistice și specii', null),
  ('l-eul',            'poezie',     3, 'Textul liric: trăsături și eul liric', 'Textul liric: trăsături și eul liric', null),
  ('l-versificatie',   'poezie',     4, 'Textul liric: versificație', 'Textul liric: versificație', null),
  ('t-lacul',          'poezie',     5, null, null, 'lacul'),
  ('t-am-legat',       'poezie',     6, null, null, 'am-legat'),
  ('t-intr-un-lac',    'poezie',     7, null, null, 'intr-un-lac'),
  ('t-izvorul-noptii', 'poezie',     8, null, null, 'izvorul-noptii'),
  ('t-controverse',    'poezie',     9, null, null, 'controverse'),
  ('d-personaje',      'teatru',     1, 'Textul dramatic: personaje, conflict și comic', 'Textul dramatic: personaje, conflict și comic', null),
  ('d-specii',         'teatru',     2, 'Textul dramatic: specii și spectacol', 'Textul dramatic: specii și spectacol', null),
  ('d-structura',      'teatru',     3, 'Textul dramatic: trăsături și structură', 'Textul dramatic: trăsături și structură', null),
  ('t-fereastra',      'teatru',     4, null, null, 'fereastra'),
  ('t-take-ianke-cadar', 'teatru',   5, null, null, 'take-ianke-cadar'),
  ('s-nonliterar',     'scris',      1, 'Textul nonliterar', 'Textul nonliterar', null),
  ('s-caracterizarea', 'scris',      2, 'Caracterizarea personajului', 'Caracterizarea personajului', null),
  ('s-compunerea',     'scris',      3, 'Compunerea imaginativă', 'Compunerea imaginativă', null),
  ('s-rezumatul',      'scris',      4, 'Rezumatul', 'Rezumatul', null),
  ('s-argumentativ',   'scris',      5, 'Textul argumentativ', 'Textul argumentativ', null),
  ('s-vorbirea',       'scris',      6, 'Vorbirea directă și indirectă', 'Vorbirea directă și indirectă', null)
on conflict (clasa, cod) do nothing;

-- ---------------------------------------------------------
-- 3. Ajutoarele: cine ești, faza, biletele, celulele, vecinii
-- ---------------------------------------------------------
-- Numai un cont adevărat; profesorul merge pe drumul oaspetelui (nimic nu se numără, nimic nu se ține).
create or replace function public._aventura_eu()
returns uuid language plpgsql stable set search_path = public as $$
declare v uuid := auth.uid();
begin
  if v is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'aventura:cont' using errcode = '42501';
  end if;
  if public.is_admin_user() then
    raise exception 'aventura:profesor' using errcode = '42501';
  end if;
  return v;
end $$;

-- Faza de pe site (0–6). Probele o pun pe 6 în blocul lor, care se anulează.
create or replace function public._aventura_faza()
returns integer language sql stable set search_path = public as $$
  select coalesce((select t.faza from public.aventura_taina t where t.id = 1), 0)::int;
$$;

-- Clasa orașului unui joc: „flashgame” e orașul clasei a 8-a. Un oraș al clasei a 12-a ar fi alt joc („flashgame12”,
-- cheile și regulile tabelelor îl primesc deja) și ar veni cu rândurile lui în registru; la VerbGame, null.
create or replace function public._aventura_clasa(p_joc text)
returns integer language sql immutable set search_path = public as $$
  select case p_joc when 'flashgame' then 8 end;
$$;

-- Un bilet: p (pasul), d (drumul), g (o greșeală), după cheia „b”. Altă sare la fiecare cifrare.
create or replace function public._aventura_bilet(p jsonb)
returns text language sql volatile set search_path = public as $$
  select translate(encode(extensions.pgp_sym_encrypt(p::text, t.cheie, 'cipher-algo=aes128, compress-algo=0, s2k-mode=1'),
                          'base64'), E'\n', '')
    from public.aventura_taina t where t.id = 1;
$$;

-- Biletul înapoi; stricat, inventat, expirat ori de alt fel: aventura:bilet. Numai base64 curat (fără spații) și numai
-- cu capul pus de _aventura_bilet (AES-128, S2K 1 cu SHA-1): un bilet făcut în altă parte, cu un S2K care cere
-- milioane de pași, se refuză înainte de decriptare, deci un bilet costă cel mult cât unul de-al nostru.
create or replace function public._aventura_din_bilet(p_bilet text, p_fel text)
returns jsonb language plpgsql stable set search_path = public as $$
declare v jsonb; v_b bytea;
begin
  if p_bilet is null or length(p_bilet) > (case when p_fel = 'd' then 6000 else 800 end)
     or length(p_bilet) % 4 <> 0 or p_bilet !~ '^[A-Za-z0-9+/]+={0,2}$' then
    raise exception 'aventura:bilet' using errcode = '22023';
  end if;
  begin
    v_b := decode(p_bilet, 'base64');
    if substr(v_b, 1, 6) <> '\xc30c04070102'::bytea then
      raise exception 'cap';
    end if;
    select extensions.pgp_sym_decrypt(v_b, t.cheie)::jsonb into v
      from public.aventura_taina t where t.id = 1;
  exception when others then
    raise exception 'aventura:bilet' using errcode = '22023';
  end;
  if v is null or jsonb_typeof(v) <> 'object' or v ->> 'b' is distinct from p_fel
     or coalesce((v ->> 'e')::bigint, 0) < extract(epoch from now()) then
    raise exception 'aventura:bilet' using errcode = '22023';
  end if;
  return v;
end $$;

-- Celula unei capsule: timpul g la persoana p a formei (0 = fără persoană). Imperativul: 67 ori 68, niciodată 69, 70.
create or replace function public._aventura_celula(p_g integer, p_p integer)
returns integer language sql immutable set search_path = public as $$
  select case when p_g <= 11 then (p_g - 1) * 6 + case when p_p between 1 and 6 then p_p else 3 end
              when p_g = 12 then case when p_p in (4, 5, 6) then 68 else 67 end
              else 58 + p_g end;
$$;

-- Capsulele sunt de același fel cu planeta: timpurile de celălalt fel, de scos din vecini.
create or replace function public._aventura_alt_fel(p_t integer)
returns integer[] language sql immutable set search_path = public as $$
  select case when p_t >= 13 then array[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] else array[13, 14, 15, 16, 17] end;
$$;

-- Biții timpurilor din s, fără g: capsulele care trebuie să fie greșite când g e cea bună.
create or replace function public._aventura_biti(p_s integer[], p_g integer)
returns integer language sql immutable set search_path = public as $$
  select coalesce(sum(distinct 1 << x), 0)::int from unnest(p_s) x where x is distinct from p_g;
$$;

-- Vecinii lui t, trași fără întoarcere, cu ponderi după locul din _verb_vecini (Efraimidis-Spirakis), fără p_fara.
create or replace function public._aventura_vecini(p_t integer, p_cate integer, p_fara integer[])
returns integer[] language sql volatile set search_path = public as $$
  select coalesce(array_agg(x.g order by x.k), '{}') from (
    select u.g, -ln(1 - random()) / (cardinality(v.vs) - u.i + 1) as k
      from (select public._verb_vecini(p_t) as vs) v
     cross join lateral unnest(v.vs) with ordinality as u(g, i)
     where u.g <> all (coalesce(p_fara, '{}'))
     order by 2 limit greatest(p_cate, 0)) x;
$$;

-- Amprenta formelor și a verbelor: dacă s-a schimbat ceva cât se umplea aventura_forme, se socotește din nou.
create or replace function public._aventura_amprenta()
returns text language sql stable set search_path = public as $$
  select md5(coalesce((select string_agg(f.id || ':' || f.verb || ':' || f.cod || ':' || f.activ, ',' order by f.id)
                         from public.verb_forme f), '')
             || '|' || coalesce((select string_agg(v.id || ':' || v.activ || ':' || v.forme::text || ':' || coalesce(v.exceptii::text, ''),
                                                   ',' order by v.id) from public.verb_verbe v), ''));
$$;

-- ---------------------------------------------------------
-- 4. Formele, socotite o dată, cu _verb_gresite (aceeași judecată ca în runda obișnuită)
-- ---------------------------------------------------------
-- Toate formele unui verb (și cele scoase din joc). Ce nu mai e se stinge (activ = false); nu se șterge nimic.
create or replace function public._aventura_forme_calc(p_verb integer)
returns void language plpgsql volatile set search_path = public as $$
begin
  update public.aventura_forme set activ = false where verb = p_verb and activ;
  insert into public.aventura_forme as a (id, verb, cod, grup, pers, activ, normal, masca, masca_i, clase)
  with c as (                            -- c.cel[g] = celula timpului g la persoana p
    select z.p, array(select public._aventura_celula(g, z.p) from generate_series(1, 17) g order by g) as cel
      from generate_series(0, 6) z(p)),
  k as (                                 -- k.clase[g] = primul timp scris la fel cu g, la persoana p; 0 = gol
    select c.p, array(select coalesce((select min(h) from generate_series(1, 17) h
                                        where split_part(replace(v.forme[c.cel[h]], '!', ''), '|', 1)
                                            = split_part(replace(v.forme[c.cel[g]], '!', ''), '|', 1)), 0)
                        from generate_series(1, 17) g order by g)::smallint[] as clase
      from c cross join public.verb_verbe v where v.id = p_verb),
  f as (
    select f.id, f.cod, f.grup, f.activ and v.activ as activ, v.forme, v.exceptii, x.id as xid,
           case when f.cod <= 66 then (f.cod - 1) % 6 + 1 when f.cod in (67, 69) then 2 when f.cod in (68, 70) then 5 else 0 end as p
      from public.verb_forme f join public.verb_verbe v on v.id = f.verb
     cross join lateral (select f.id union all select f.id + 100000 where position('|' in v.forme[f.cod]) > 0) x(id)
     where f.verb = p_verb)
  select f.xid, p_verb, f.cod, f.grup, f.p, f.activ, c.cel[f.grup] = f.cod,
         (select coalesce(sum(distinct 1 << y.grup), 0)::int
            from public._verb_gresite(public._verb_aratat(f.forme, f.cod, f.xid), f.exceptii, f.cod, false) y
           where y.grup <> f.grup and y.cod = c.cel[y.grup]),
         (select coalesce(sum(distinct 1 << y.grup), 0)::int
            from public._verb_gresite(f.forme, f.exceptii, f.cod, true) y
           where y.grup <> f.grup and y.cod = c.cel[y.grup]),
         k.clase
    from f join c on c.p = f.p join k on k.p = f.p
  on conflict (id) do update
     set verb = excluded.verb, cod = excluded.cod, grup = excluded.grup, pers = excluded.pers, activ = excluded.activ,
         normal = excluded.normal, masca = excluded.masca, masca_i = excluded.masca_i, clase = excluded.clase;
end $$;

-- Setul s se poate folosi: fiecare capsulă poate fi cea bună cu o formă rămasă, din celula ei.
-- p_verbe: verbe deja folosite; p_forme: forme deja folosite (monștrii); p_verb: numai verbele acestea (monștrii).
create or replace function public._aventura_set_bun(p_s integer[], p_verbe integer[], p_forme integer[], p_verb integer[])
returns boolean language sql stable set search_path = public as $$
  select not exists (
    select 1 from unnest(p_s) g
     cross join lateral (select coalesce(sum(1 << x), 0)::int as m from unnest(p_s) x where x <> g) b
     where not exists (
       select 1 from public.aventura_forme a
        where a.activ and a.normal and a.grup = g
          and (p_verb is null or a.verb = any (p_verb))
          and a.verb <> all (coalesce(p_verbe, '{}'))
          and a.id % 100000 <> all (coalesce(p_forme, '{}'))
          and a.masca & b.m = b.m));
$$;

-- Seturile care se pot folosi, pe fiecare planetă și n: timpul planetei și n - 1 vecini de același fel, păstrate
-- numai dacă trec fără nicio restricție de verbe. Nu se șterge nimic: un set căzut primește ponderea 0.
create or replace function public._aventura_seturi_calc()
returns void language plpgsql volatile set search_path = public as $$
declare v_t integer; v_n integer; v_m integer; v_vs integer[]; v_w integer[]; v_c integer[];
begin
  update public.aventura_seturi set pondere = 0 where pondere <> 0;
  for v_t in 1..17 loop
    continue when v_t = 12;                        -- planeta imperativului: numai pași întorși
    select array_agg(u.g order by u.i), array_agg((cardinality(z.vs) - u.i + 1)::int order by u.i) into v_vs, v_w
      from (select public._verb_vecini(v_t) as vs) z cross join lateral unnest(z.vs) with ordinality as u(g, i)
     where u.g <> all (public._aventura_alt_fel(v_t));
    for v_n in 2..4 loop
      for v_m in 1 .. (1 << cardinality(v_vs)) - 1 loop
        v_c := array(select v_vs[i] from generate_series(1, cardinality(v_vs)) i where v_m & (1 << (i - 1)) <> 0);
        continue when cardinality(v_c) <> v_n - 1 or not public._aventura_set_bun(array[v_t] || v_c, '{}', '{}', null);
        insert into public.aventura_seturi as a (t, n, s, pondere)
        values (v_t, v_n, array[v_t] || v_c,
                (select exp(sum(ln(v_w[i]))) from generate_series(1, cardinality(v_vs)) i where v_m & (1 << (i - 1)) <> 0))
        on conflict on constraint aventura_seturi_pkey do update set pondere = excluded.pondere;
      end loop;
    end loop;
  end loop;
end $$;

-- Prima umplere: amprenta întâi, ca o schimbare făcută între timp să fie prinsă la sfârșit (secțiunea 12).
select set_config('aventura.amprenta', public._aventura_amprenta(), true);
select public._aventura_forme_calc(v.id) from public.verb_verbe v;
select public._aventura_seturi_calc();

-- ---------------------------------------------------------
-- 5. Compunerea, la VerbGame
-- ---------------------------------------------------------
-- Pasul obișnuit cu setul s: capsula bună cu șanse egale, apoi forma, din celula ei: întâi una de recapitulat,
-- apoi una nevăzută, apoi oricare. {f, w, i: false, x}; x = formă de recapitulat.
create or replace function public._aventura_pas_din_set(p_s integer[], p_verbe integer[], p_forme integer[], p_verb integer[],
                                                         p_vazute integer[], p_gresite integer[])
returns jsonb language plpgsql volatile set search_path = public as $$
declare
  v_c integer := p_s[1 + floor(random() * cardinality(p_s))::int];
  v_m integer := public._aventura_biti(p_s, v_c);
  v_r record;
begin
  select a.id, a.pers, (a.id % 100000) in (select unnest(p_gresite)) as recap into v_r
    from public.aventura_forme a
   where a.activ and a.normal and a.grup = v_c
     and (p_verb is null or a.verb = any (p_verb))
     and a.verb <> all (coalesce(p_verbe, '{}'))
     and a.id % 100000 <> all (coalesce(p_forme, '{}'))
     and a.masca & v_m = v_m
   order by 3 desc, (a.id % 100000) in (select unnest(p_vazute)), random()
   limit 1;
  if not found then
    return null;
  end if;
  return jsonb_build_object('f', v_r.id, 'i', false, 'x', v_r.recap,
    'w', (select jsonb_agg(public._aventura_celula(g, v_r.pers) order by random()) from unnest(p_s) g));
end $$;

-- Un pas obișnuit pe planeta t, cu n capsule (ori cu cele mai multe pe care planeta le poate avea: la nepersonale,
-- 3). Seturile, în ordinea trasă după pondere; primul care trece și cu verbele deja folosite.
create or replace function public._aventura_verb_pas(p_t integer, p_n integer, p_verbe integer[],
                                                     p_vazute integer[], p_gresite integer[])
returns jsonb language plpgsql volatile set search_path = public as $$
declare v_r record; v_n integer;
begin
  select max(a.n) into v_n from public.aventura_seturi a where a.t = p_t and a.n <= p_n and a.pondere > 0;
  for v_r in select a.s::int[] as s from public.aventura_seturi a
              where a.t = p_t and a.n = v_n and a.pondere > 0
              order by -ln(1 - random()) / a.pondere loop
    if public._aventura_set_bun(v_r.s, p_verbe, '{}', null) then
      return public._aventura_pas_din_set(v_r.s, p_verbe, '{}', null, p_vazute, p_gresite);
    end if;
  end loop;
  return null;
end $$;

-- Un pas întors (de aur; și toată planeta imperativului): se dă timpul, se alege forma. Capsulele: același verb,
-- aceeași persoană, scrise diferit fără „!”, greșite de-adevăratelea. {f, w, i: true}
create or replace function public._aventura_verb_invers(p_t integer, p_n integer, p_verbe integer[], p_vazute integer[])
returns jsonb language plpgsql volatile set search_path = public as $$
declare v_s integer[]; v_c integer; v_p integer; v_m integer; v_cod integer; v_id integer; v_k integer;
begin
  for v_k in 1..30 loop
    if p_t = 12 then                               -- imperativul o dată din două, persoana a II-a
      v_c := case when random() < 0.5 then 12 else (array[1, 8, 10])[1 + floor(random() * 3)::int] end;
      v_p := case when random() < 0.5 then 2 else 5 end;
      v_s := array(select distinct x from unnest(array[12, v_c]) x);
      v_s := v_s || array(select x from unnest(array[1, 8, 10]) x where x <> all (v_s)
                           order by random() limit p_n - cardinality(v_s));
    else                                           -- de același fel cu planeta și fără imperativ
      v_s := array[p_t] || public._aventura_vecini(p_t, p_n - 1, public._aventura_alt_fel(p_t) || 12);
      continue when cardinality(v_s) < p_n;
      v_c := v_s[1 + floor(random() * cardinality(v_s))::int];
      v_p := case when p_t >= 13 then 0 else 1 + floor(random() * 6)::int end;
    end if;
    v_m := public._aventura_biti(v_s, v_c);
    v_cod := public._aventura_celula(v_c, v_p);
    select a.id into v_id
      from public.aventura_forme a
     where a.activ and a.id < 100000 and a.grup = v_c and a.pers = v_p and a.cod = v_cod
       and a.verb <> all (coalesce(p_verbe, '{}'))
       and a.masca_i & v_m = v_m
       and (select count(distinct a.clase[g]) from unnest(v_s) g where a.clase[g] > 0) = cardinality(v_s)
     order by a.id in (select unnest(p_vazute)), random()
     limit 1;
    continue when v_id is null;
    return jsonb_build_object('f', v_id, 'i', true,
      'w', (select jsonb_agg(public._aventura_celula(g, v_p) order by random()) from unnest(v_s) g));
  end loop;
  return null;
end $$;

-- Un zbor: 12 pași, 12 verbe diferite; 5 și 10 întorși; pe planeta imperativului, toți. Cel mult 3 de recapitulat.
create or replace function public._aventura_verb_zbor(p_t integer, p_treapta integer, p_vazute integer[], p_gresite integer[])
returns jsonb language plpgsql volatile set search_path = public as $$
declare
  v_n integer := 5 - p_treapta;                    -- 4, 3, 2 capsule
  v_itemi jsonb := '[]'; v_q jsonb; v_k integer; v_verbe integer[] := '{}'; v_recap integer := 0;
begin
  for v_k in 1..12 loop
    v_q := case when p_t = 12 or v_k in (5, 10)
                then public._aventura_verb_invers(p_t, v_n, v_verbe, p_vazute)
                else public._aventura_verb_pas(p_t, v_n, v_verbe, p_vazute, case when v_recap < 3 then p_gresite else '{}' end) end;
    if v_q is null then
      return null;
    end if;
    v_recap := v_recap + coalesce((v_q ->> 'x')::boolean, false)::int;
    v_verbe := v_verbe || (select a.verb::int from public.aventura_forme a where a.id = (v_q ->> 'f')::int);
    v_itemi := v_itemi || jsonb_build_array(v_q);
  end loop;
  return v_itemi;
end $$;

-- Hidra (m4): cererile la persoana a II-a din rândurile active ale verbelor „face”, „duce”, „zice” (imperativ,
-- indicativ prezent, conjunctiv prezent, condițional prezent), fără cele scrise ca imperativul. Capetele pe rând,
-- mereu în aceeași ordine; cererile fiecăruia, în ordine trasă. Capsulele: imperativul și încă trei forme la aceeași
-- persoană (1, 8, 10; unde două s-ar scrie la fel, 2 ori 6), verificate ca la pasul întors.
create or replace function public._aventura_hidra()
returns jsonb language plpgsql volatile set search_path = public as $$
declare v_itemi jsonb := '[]'; v_r record; v_s integer[]; v_g integer; v_m integer;
begin
  for v_r in
    select a.id, a.grup::int as grup, a.pers::int as pers, a.clase, a.masca_i
      from (select v.id as verb, u.k from unnest(array['face', 'duce', 'zice']) with ordinality as u(inf, k)
              join public.verb_verbe v on v.infinitiv = u.inf and v.activ) c
      join lateral (select a2.*, row_number() over (order by random()) as rnd
                      from public.aventura_forme a2
                     where a2.verb = c.verb and a2.activ and a2.id < 100000 and a2.cod in (2, 5, 44, 47, 56, 59, 67, 68)
                       and (a2.grup = 12 or a2.clase[a2.grup] <> a2.clase[12])) a on true
     order by a.rnd, c.k
  loop
    v_s := array[12] || case when v_r.grup <> 12 then array[v_r.grup] else '{}'::int[] end;
    foreach v_g in array array[1, 8, 10, 2, 6] loop
      exit when cardinality(v_s) = 4;
      continue when v_g = any (v_s) or v_r.clase[v_g] = 0
                 or v_r.clase[v_g] = any (array(select v_r.clase[y] from unnest(v_s) y));
      v_s := v_s || v_g;
    end loop;
    v_m := public._aventura_biti(v_s, v_r.grup);
    continue when cardinality(v_s) < 4 or v_r.masca_i & v_m <> v_m;
    v_itemi := v_itemi || jsonb_build_array(jsonb_build_object('f', v_r.id, 'i', true,
                 'w', (select jsonb_agg(public._aventura_celula(g, v_r.pers) order by random()) from unnest(v_s) g)));
    exit when jsonb_array_length(v_itemi) = 12;
  end loop;
  return v_itemi;
end $$;

-- Monștrii: cel mult 12 forme ale verbului lor, mereu 4 capsule; o formă nu se repetă în întâlnire, iar un timp fără
-- forme rămase iese din tragere. m1 „A fi”: 4 din timpurile indicativului. m2 „A avea”, m3 „A vrea”: conjunctivul
-- (ori condiționalul) întreg, plus 2 vecini cu persoană, fără imperativ. m5 „A ști”: un timp din cele 16, cu 3 vecini
-- de același fel; un timp nepersonal dă un pas întors, cu 4 capsule nepersonale. Monștrii nu țin ce s-a văzut.
create or replace function public._aventura_verb_monstru(p_m text)
returns jsonb language plpgsql volatile set search_path = public as $$
declare
  v_verb integer; v_itemi jsonb := '[]'; v_forme integer[] := '{}'; v_q jsonb; v_s integer[]; v_av integer[];
  v_t integer; v_c integer; v_id integer; v_m integer; v_k integer; v_i integer;
begin
  if p_m = 'm4' then
    return public._aventura_hidra();
  end if;
  select v.id into v_verb from public.verb_verbe v
   where v.activ and v.infinitiv = case p_m when 'm1' then 'fi' when 'm2' then 'avea' when 'm3' then 'vrea' when 'm5' then 'ști' end;
  if v_verb is null then
    return null;
  end if;
  for v_k in 1..12 loop
    v_q := null;
    v_av := array(select distinct a.grup::int from public.aventura_forme a
                   where a.verb = v_verb and a.activ and a.normal and a.id % 100000 <> all (v_forme));
    for v_i in 1..20 loop
      if p_m = 'm1' then
        v_s := array(select g from unnest(v_av) g where g <= 7 order by random() limit 4);
      elsif p_m in ('m2', 'm3') then
        v_t := case p_m when 'm2' then 8 else 10 end;
        -- după 10 încercări căzute, numai unul dintre cele două timpuri, cu 3 vecini: formele rămase ale unuia pot să nu
        -- mai treacă alături de celălalt (la m3, după trei pași pe condiționalul perfect), iar întâlnirea s-ar opri devreme
        v_s := array(select g from unnest(array[v_t, v_t + 1]) g where g = any (v_av)
                      order by random() limit case when v_i > 10 then 1 else 2 end);
        v_s := v_s || array(select z.g from (select distinct x as g from unnest(public._verb_vecini(v_t) || public._verb_vecini(v_t + 1)) x) z
                             where z.g <= 11 and z.g not in (v_t, v_t + 1) and z.g = any (v_av)
                             order by random() limit 4 - cardinality(v_s));
      else
        v_t := (select g from unnest(v_av) g where g <> 12 order by random() limit 1);
        exit when v_t is null;
        if v_t >= 13 then                          -- pas întors: capsulele nepersonale n-au nevoie de forme rămase
          v_s := array[v_t] || public._aventura_vecini(v_t, 3, public._aventura_alt_fel(v_t) || 12);
          continue when cardinality(v_s) < 4;
          v_c := (select g from unnest(v_s) g where g = any (v_av) order by random() limit 1);
          v_m := public._aventura_biti(v_s, v_c);
          select a.id into v_id from public.aventura_forme a
           where a.verb = v_verb and a.activ and a.id < 100000 and a.grup = v_c and a.cod = 58 + v_c
             and a.id <> all (v_forme) and a.masca_i & v_m = v_m
             and (select count(distinct a.clase[g]) from unnest(v_s) g where a.clase[g] > 0) = 4;
          continue when v_id is null;
          v_q := jsonb_build_object('f', v_id, 'i', true, 'w', (select jsonb_agg(58 + g order by random()) from unnest(v_s) g));
          exit;
        end if;
        -- pas obișnuit: fiecare capsulă trebuie să poată fi cea bună, deci numai timpuri cu forme rămase
        v_s := array[v_t] || public._aventura_vecini(v_t, 3, public._aventura_alt_fel(v_t) || 12
                                                       || array(select g from generate_series(1, 17) g where g <> all (v_av)));
      end if;
      continue when cardinality(v_s) < 4 or not public._aventura_set_bun(v_s, '{}', v_forme, array[v_verb]);
      v_q := public._aventura_pas_din_set(v_s, '{}', v_forme, array[v_verb], '{}', '{}');
      exit when v_q is not null;
    end loop;
    exit when v_q is null;
    v_itemi := v_itemi || jsonb_build_array(v_q - 'x');
    v_forme := v_forme || ((v_q ->> 'f')::int % 100000);
  end loop;
  return v_itemi;
end $$;

-- ---------------------------------------------------------
-- 6. Compunerea, la FlashGame
-- ---------------------------------------------------------
-- O întrebare: {q} la completare, {q, o} la grilă și intrus (o[k] = indicele din bază arătat pe locul k, tras aici).
create or replace function public._aventura_flash_item(p_id uuid, p_nv integer)
returns jsonb language sql volatile set search_path = public as $$
  select case when coalesce(p_nv, 0) < 2 then jsonb_build_object('q', p_id)
              else jsonb_build_object('q', p_id, 'o', (select jsonb_agg(k order by random()) from generate_series(0, p_nv - 1) k)) end;
$$;

-- O vizită: 10 întrebări din clădire (numai de la clasa orașului), fără speciale, nevăzute întâi: 4 grilă, 3 completare,
-- 3 intrus; ce lipsește, din grilă, apoi din rest. Casa unui text scos din joc nu dă nimic (ca la _flash_alege).
create or replace function public._aventura_flash_vizita(p_clasa integer, p_cod text, p_vazute uuid[])
returns jsonb language plpgsql volatile set search_path = public as $$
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
     where v_text is null and i.tema = v_tema and i.text_id is null and i.clasa = p_clasa and i.activ and not i.special
    union all
    select i.id, i.tip, jsonb_array_length(i.variante) from public.flash_intrebari i
     where v_text is not null and i.text_id = v_text and i.clasa = p_clasa and i.activ and not i.special),
  r as (
    select b.*, row_number() over (partition by b.tip order by b.id = any (coalesce(p_vazute, '{}')), random()) as rang from b)
  select jsonb_agg(public._aventura_flash_item(x.id, x.nv) order by random()) into v
    from (select * from r order by (r.rang <= case r.tip when 'grila' then 4 else 3 end) desc, (r.tip = 'grila') desc, r.rang
           limit 10) x;
  return v;
end $$;

-- Baronul (x-<cartier>): cel mult 12 întrebări din clădirile care se văd ale cartierului, cel mult 2 din aceeași
-- clădire (la Teatru, cu 5 clădiri, 10), întâi câte una din fiecare clădire. Uzina: 15, câte 3 din fiecare cartier,
-- cel mult una pe clădire. Fără speciale, numai de la clasa orașului; nu țin ce s-a văzut.
create or replace function public._aventura_flash_baron(p_clasa integer, p_loc text)
returns jsonb language plpgsql volatile set search_path = public as $$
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
           where c.text_id is null and i.tema = c.tema and i.text_id is null and i.clasa = c.clasa and i.activ and not i.special
          union all
          select i.id, jsonb_array_length(i.variante) from public.flash_intrebari i
           where c.text_id is not null and i.text_id = c.text_id and i.clasa = c.clasa and i.activ and not i.special) u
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
             where c.text_id is null and i.tema = c.tema and i.text_id is null and i.clasa = c.clasa and i.activ and not i.special
            union all
            select i.id, jsonb_array_length(i.variante) from public.flash_intrebari i
             where c.text_id is not null and i.text_id = c.text_id and i.clasa = c.clasa and i.activ and not i.special) u
           order by random() limit 2) x)
    select jsonb_agg(public._aventura_flash_item(z.id, z.nv) order by random()) into v
      from (select * from q order by q.r, random() limit 12) z;
  end if;
  return v;
end $$;

-- ---------------------------------------------------------
-- 7. Ce vede pagina; judecata; numărătorile
-- ---------------------------------------------------------
-- Fără id-uri, fără celule, fără răspunsuri, fără „!” (constrângerea aventura_arata_curat o păzește în cont).
-- p_cerinta (numai la zboruri): la un pas obișnuit, cerința scrisă de profesor (0159_verb_note), ca în runda obișnuită;
-- niciodată la un pas întors ori la monștri, unde ar putea arăta capsula bună.
create or replace function public._aventura_arata(p_itemi jsonb, p_cerinta boolean default false)
returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(
    case
      when e.q ? 'f' and not coalesce((e.q ->> 'i')::boolean, false) then jsonb_build_object('k', 'n',
        'forma', replace(public._verb_text(public._verb_aratat(v.forme, f.cod, (e.q ->> 'f')::int), f.cod,
                                           -- cu o capsulă de viitor anterior ori de condițional perfect pe ecran (grupele 7 și 11),
                                           -- pronumele e mereu feminin: un „el” ar spune că răspunsul nu e niciuna din ele
                                           public._verb_fem(f.id, f.cod, exists (select 1 from jsonb_array_elements_text(e.q -> 'w') y
                                                                                  where public._verb_grup(y::int) in (7, 11)))), '!', ''),
        'g', (select jsonb_agg(public._verb_grup(x::int) order by k)
                from jsonb_array_elements_text(e.q -> 'w') with ordinality t(x, k)),
        'revenit', coalesce((e.q ->> 'x')::boolean, false))
        || case when p_cerinta and f.cerinta is not null then jsonb_build_object('cerinta', f.cerinta) else '{}'::jsonb end
      when e.q ? 'f' then jsonb_build_object('k', 'i', 'cere', f.grup,
        'capsule', (select jsonb_agg(replace(public._verb_text(public._verb_aratat(v.forme, f.cod, (e.q ->> 'f')::int), x::int, true),
                                             '!', '') order by k)
                      from jsonb_array_elements_text(e.q -> 'w') with ordinality t(x, k)))
      else jsonb_build_object('k', i.tip, 'enunt', i.enunt)
           || case when e.q ? 'o' then jsonb_build_object('variante',
                (select jsonb_agg(i.variante -> (o::int) order by k) from jsonb_array_elements_text(e.q -> 'o') with ordinality t(o, k)))
              else '{}'::jsonb end
    end order by e.n), '[]'::jsonb)
    from jsonb_array_elements(p_itemi) with ordinality as e(q, n)
    left join public.verb_forme f on e.q ? 'f' and f.id = (e.q ->> 'f')::int % 100000
    left join public.verb_verbe v on v.id = f.verb
    left join public.flash_intrebari i on e.q ? 'q' and i.id = (e.q ->> 'q')::uuid;
$$;

-- Judecata, din funcțiile de până acum. p_raspuns = locul de pe ecran („0”…„3”) ori textul scris la completare.
-- Alt loc decât capsulele ori variantele („4”, „-1”, gol, null): aventura:raspuns.
create or replace function public._aventura_judeca(p_item jsonb, p_raspuns text)
returns jsonb language plpgsql stable set search_path = public as $$
declare v_poz integer; v jsonb; v_r text := btrim(coalesce(p_raspuns, ''));
begin
  if p_item ? 'f' or p_item ? 'o' then
    v_poz := case when v_r ~ '^[0-3]$' then v_r::int end;
    if v_poz is null or v_poz >= jsonb_array_length(coalesce(p_item -> 'w', p_item -> 'o')) then
      raise exception 'aventura:raspuns' using errcode = '22023';
    end if;
  end if;
  if p_item ? 'f' then
    v := public._verb_verdict((p_item ->> 'f')::int, coalesce((p_item ->> 'i')::boolean, false), (p_item -> 'w' ->> v_poz)::int);
    return v || jsonb_build_object('poz', v_poz, 'poz_buna',
      (select x.k - 1 from jsonb_array_elements_text(p_item -> 'w') with ordinality x(w, k) where x.w::int = (v ->> 'cod')::int));
  elsif p_item ? 'o' then
    v := public._flash_verdict((p_item ->> 'q')::uuid, p_item -> 'o' ->> v_poz);
    return (v - 'varianta') || jsonb_build_object('poz', v_poz, 'poz_buna',
      (select x.k - 1 from jsonb_array_elements_text(p_item -> 'o') with ordinality x(i, k) where x.i::int = (v ->> 'varianta')::int));
  end if;
  return public._flash_verdict((p_item ->> 'q')::uuid, left(v_r, 120)) - 'varianta';
end $$;

-- Numărătorile de dificultate: numai din funcțiile de cont; profesorul nu se numără.
create or replace function public._aventura_numara(p_item jsonb, p_bun boolean)
returns void language plpgsql volatile set search_path = public as $$
begin
  if public.is_admin_user() then
    return;
  end if;
  if p_item ? 'f' then
    perform public._verb_numara((p_item ->> 'f')::int, p_bun);
  else
    update public.flash_intrebari set jucate = jucate + 1, corecte = corecte + p_bun::int where id = (p_item ->> 'q')::uuid;
  end if;
end $$;

-- ---------------------------------------------------------
-- 8. Tabelele conturilor
-- ---------------------------------------------------------
-- joc: „verbgame”, „flashgame” (orașul clasei a 8-a) și, pentru alt oraș mai târziu, „flashgame” cu clasa lui
-- („flashgame12”); codurile de clădiri și de transformatoare au aceleași reguli ca în registru.
create table if not exists public.aventura_progres (
  eu        uuid not null references auth.users (id) on delete cascade,
  joc       text not null check (joc ~ '^(verbgame|flashgame([5-79]|1[0-2])?)$'),
  loc       text not null check (loc ~ '^(p(0[1-9]|1[0-7])|[a-wyz]-[a-z0-9-]{2,40})$'),
  stele     smallint not null default 0 check (stele between 0 and 3),
  lumini    integer not null default 0 check (lumini >= 0),   -- la FlashGame: răspunsurile bune de aici
  zboruri   integer not null default 0,
  forme     integer[] not null default '{}',      -- VerbGame: ultimele 300 de forme văzute aici
  gresite   integer[] not null default '{}',      -- VerbGame: cel mult 40 de forme de recapitulat
  intrebari uuid[] not null default '{}',         -- FlashGame: ultimele 60 de întrebări văzute aici
  schimbat  timestamptz not null default now(),
  primary key (eu, joc, loc)
);

create table if not exists public.aventura_trofee (
  eu        uuid not null references auth.users (id) on delete cascade,
  joc       text not null check (joc ~ '^(verbgame|flashgame([5-79]|1[0-2])?)$'),
  trofeu    text not null check (trofeu ~ '^(m[1-5]|x-[a-z][a-z0-9-]{1,30}|uzina)$'),
  castigat  timestamptz,                          -- null = încă nu
  incercari integer not null default 0,
  cel_mai   smallint not null default 0,          -- cel mai lung șir (monștri) ori cele mai multe becuri
  primary key (eu, joc, trofeu)
);

create table if not exists public.aventura_vizite (
  id         uuid primary key default gen_random_uuid(),
  eu         uuid not null references auth.users (id) on delete cascade,
  joc        text not null check (joc ~ '^(verbgame|flashgame([5-79]|1[0-2])?)$'),
  loc        text not null check (loc ~ '^(p(0[1-9]|1[0-7])|m[1-5]|[a-wyz]-[a-z0-9-]{2,40}|x-[a-z][a-z0-9-]{1,30}|uzina)$'),
  fel        text not null check (fel in ('zbor', 'monstru', 'vizita', 'baron', 'uzina')),
  treapta    smallint not null default 1 check (treapta between 1 and 3),
  itemi      jsonb not null default '[]',          -- SECRET: {f, w, i} ori {q, o}; la încheiere rămân numai f ori q, 24 de ore
  arata      jsonb not null default '[]',          -- ce vede pagina; gol după încheiere
  raspunsuri jsonb not null default '[]',          -- {b, r} pe pași; după încheiere numai {b}
  pas        smallint not null default 1,
  bune       smallint not null default 0,          -- bune din prima
  sir        smallint not null default 0,
  sir_max    smallint not null default 0,
  puteri     jsonb not null default '{}',          -- {j, t, s, acum: {pas, j: [ascunse], r1}}, ca jocuri_runde.puteri (0155)
  stare      text not null default 'merge' check (stare in ('merge', 'gata', 'lasat')),
  inceputa   timestamptz not null default now(),
  gata       timestamptz,
  ultimul    jsonb,                                -- ultimul verdict, cu „gata”, 24 de ore după încheiere
  constraint aventura_arata_curat check (not jsonb_path_exists(arata,
    'lax $.** ? (exists (@.id) || exists (@.nr) || exists (@.corect) || exists (@.raspunsuri) || exists (@.explicatie)
              || exists (@.f) || exists (@.v) || exists (@.w) || exists (@.q) || exists (@.o) || exists (@.cod))'))
);
create index if not exists aventura_vizite_eu on public.aventura_vizite (eu, joc, inceputa desc);
create index if not exists aventura_vizite_ora on public.aventura_vizite (eu, inceputa);       -- plafonul pe oră
-- O singură vizită deschisă pe cont și joc (aventura_pleaca o lasă pe cea veche, sub zăvorul contului).
create unique index if not exists aventura_vizite_deschisa on public.aventura_vizite (eu, joc) where stare = 'merge';
-- Plafonul semnalărilor (aventura_semnaleaza) numără în forum_reports după cine a semnalat și când.
create index if not exists forum_reports_reporter_ora on public.forum_reports (reporter_id, created_at);

alter table public.aventura_progres enable row level security;
alter table public.aventura_trofee  enable row level security;
alter table public.aventura_vizite  enable row level security;
revoke all on table public.aventura_progres, public.aventura_trofee, public.aventura_vizite from public, anon, authenticated;

-- ---------------------------------------------------------
-- 9. Locurile, deschiderile, încheierea
-- ---------------------------------------------------------
-- Felul locului, numai dintre cele ale fazei de pe site; altfel aventura:loc. O casă a unui text scos din joc (ori
-- șters): aventura:loc. Clădirile și cartierele sunt cele din registru, ale clasei orașului.
create or replace function public._aventura_fel(p_joc text, p_loc text)
returns text language plpgsql stable set search_path = public as $$
declare v_f integer := public._aventura_faza(); v_c integer := public._aventura_clasa(p_joc); v text;
begin
  if p_joc is null or p_joc not in ('verbgame', 'flashgame') then
    raise exception 'aventura:joc' using errcode = '22023';
  end if;
  v := case
    when p_joc = 'verbgame' and v_f >= 1 and p_loc ~ '^p(0[1-9]|1[0-7])$' then 'zbor'
    when p_joc = 'verbgame' and v_f >= 1 and p_loc ~ '^m[1-5]$' then 'monstru'
    when v_c is not null and v_f >= 2 and exists (
           select 1 from public.aventura_cladiri c left join public.flash_texte t on t.slug = c.text_id
            where c.clasa = v_c and c.cod = p_loc and c.activ and (c.tema is not null or coalesce(t.activ, false))) then 'vizita'
    when v_c is not null and v_f >= 5 and p_loc ~ '^x-' and exists (
           select 1 from public.aventura_cladiri c where c.clasa = v_c and 'x-' || c.cartier = p_loc) then 'baron'
    when v_c is not null and v_f >= 5 and p_loc = 'uzina' then 'uzina' end;
  if v is null then
    raise exception 'aventura:loc' using errcode = '22023';
  end if;
  return v;
end $$;

-- Ce e deschis: socotit din stele și trofee, niciodată ținut separat, numai în faza de pe site.
-- Galaxia: lumea întâi e deschisă; o lume se deschide cu o stea pe fiecare planetă a lumii dinainte ori cu monstrul ei
-- ori al celei dinainte îmblânzit; într-o lume deschisă, planeta întâi e deschisă, iar celelalte, cu o stea pe cea
-- dinainte ori cu monstrul lumii îmblânzit. Monștrii se pot provoca oricând. Orașul: clădirile care se văd; din faza 5,
-- transformatorul cartierului la jumătate din clădirile gata (cu cel puțin 10 întrebări) aprinse, Uzina la toate
-- transformatoarele cartierelor din registru (5, la clasa a 8-a).
create or replace function public._aventura_deschise(p_eu uuid, p_joc text)
returns text[] language sql stable set search_path = public as $$
  with fz as (select public._aventura_faza() as faza),
  p as (
    select format('p%s', lpad(g::text, 2, '0')) as loc, g,
           case when g <= 7 then 1 when g <= 9 then 2 when g <= 11 then 3 when g = 12 then 4 else 5 end as lume,
           coalesce(a.stele, 0) as stele
      from generate_series(1, 17) g
      left join public.aventura_progres a on a.eu = p_eu and a.joc = 'verbgame' and a.loc = format('p%s', lpad(g::text, 2, '0'))),
  m as (
    select x.lume, exists (select 1 from public.aventura_trofee t where t.eu = p_eu and t.joc = 'verbgame'
                                                              and t.trofeu = 'm' || x.lume and t.castigat is not null) as blanzit
      from generate_series(1, 5) x(lume)),
  l as (
    select m.lume, m.blanzit,
           m.lume = 1 or m.blanzit
           or coalesce((select bool_and(p.stele > 0) from p where p.lume = m.lume - 1), false)
           or coalesce((select m2.blanzit from m m2 where m2.lume = m.lume - 1), false) as deschisa
      from m),
  c as (
    select c.cod, c.cartier, coalesce(a.stele, 0) as stele, c.intrebari >= 10 as gata
      from public.aventura_cladiri c
      left join public.flash_texte t on t.slug = c.text_id
      left join public.aventura_progres a on a.eu = p_eu and a.joc = p_joc and a.loc = c.cod
     where c.clasa = public._aventura_clasa(p_joc) and c.activ and (c.tema is not null or coalesce(t.activ, false))),
  tr as (
    select t.trofeu from public.aventura_trofee t
     where t.eu = p_eu and t.joc = p_joc and t.trofeu like 'x-%' and t.castigat is not null)
  select case
    when p_joc = 'verbgame' and (select faza from fz) >= 1 then
      array(select p.loc from p join l on l.lume = p.lume
             where l.deschisa
               and (l.blanzit or p.g = (select min(p2.g) from p p2 where p2.lume = p.lume)
                    or coalesce((select p3.stele from p p3 where p3.g = p.g - 1 and p3.lume = p.lume), 0) > 0)
             order by p.g)
      || array['m1', 'm2', 'm3', 'm4', 'm5']
    when public._aventura_clasa(p_joc) is not null and (select faza from fz) >= 2 then
      array(select c.cod from c order by c.cartier, c.cod)
      || case when (select faza from fz) >= 5 then
           array(select 'x-' || c.cartier from c group by c.cartier
                  having count(*) filter (where c.gata) > 0
                     and 2 * count(*) filter (where c.gata and c.stele > 0) >= count(*) filter (where c.gata)
                  order by 1)
           || case when (select count(*) from tr)
                        >= (select count(distinct c2.cartier) from public.aventura_cladiri c2 where c2.clasa = public._aventura_clasa(p_joc))
                   then array['uzina'] else '{}'::text[] end
         else '{}'::text[] end
    else '{}'::text[] end;
$$;

-- Încheierea unei vizite: stelele (zbor: treapta, cu cel mult 2 greșeli, la Greu 1; vizită: 7, 9, 10 bune), progresul,
-- trofeul (monstru: 5 la rând; Baron: 8 becuri; Uzina: 10), ce s-a deschis acum. Vizita își golește secretul; rămân
-- 24 de ore numai f ori q (pentru semnalare) și, în aventura_raspunde, ultimul verdict.
create or replace function public._aventura_incheie(p_vizita uuid)
returns jsonb language plpgsql volatile set search_path = public as $$
declare
  z public.aventura_vizite;
  v_inainte text[]; v_dupa text[];
  v_cate integer; v_stele integer; v_vechi integer := 0; v_lum integer;
  v_rau integer[]; v_bine integer[]; v_ids integer[]; v_qs uuid[];
  v_castig boolean; v_era boolean := false; v_tr public.aventura_trofee;
begin
  select * into z from public.aventura_vizite where id = p_vizita;
  v_cate := jsonb_array_length(z.itemi);
  v_inainte := public._aventura_deschise(z.eu, z.joc);
  if z.fel in ('zbor', 'vizita') then
    v_stele := case when z.fel = 'zbor' then
                      case when v_cate - z.bune <= case when z.treapta = 3 then 1 else 2 end then z.treapta else 0 end
                    else case when z.bune >= 10 then 3 when z.bune >= 9 then 2 when z.bune >= 7 then 1 else 0 end end;
    select a.stele into v_vechi from public.aventura_progres a where a.eu = z.eu and a.joc = z.joc and a.loc = z.loc;
    v_vechi := coalesce(v_vechi, 0);
    if z.joc = 'verbgame' then
      select coalesce(array_agg((e.q ->> 'f')::int % 100000 order by e.k), '{}'),
             coalesce(array_agg((e.q ->> 'f')::int % 100000 order by e.k) filter (where not coalesce((r.x ->> 'b')::boolean, false)), '{}'),
             coalesce(array_agg((e.q ->> 'f')::int % 100000 order by e.k) filter (where coalesce((r.x ->> 'b')::boolean, false)), '{}')
        into v_ids, v_rau, v_bine
        from jsonb_array_elements(z.itemi) with ordinality e(q, k)
        left join jsonb_array_elements(z.raspunsuri) with ordinality r(x, k) on r.k = e.k;
      insert into public.aventura_progres as a (eu, joc, loc, stele, zboruri, forme, gresite)
      values (z.eu, z.joc, z.loc, v_stele, 1, v_ids[1:300], v_rau[1:40])
      on conflict (eu, joc, loc) do update
         set stele = greatest(a.stele, excluded.stele), zboruri = a.zboruri + 1, schimbat = now(),
             forme = (excluded.forme || array(select x from unnest(a.forme) x where x <> all (excluded.forme)))[1:300],
             gresite = (v_rau || array(select x from unnest(a.gresite) x where x <> all (v_rau) and x <> all (v_bine)))[1:40]
      returning a.lumini into v_lum;
    else
      v_qs := array(select (e.q ->> 'q')::uuid from jsonb_array_elements(z.itemi) with ordinality e(q, k) order by e.k);
      insert into public.aventura_progres as a (eu, joc, loc, stele, zboruri, intrebari)
      values (z.eu, z.joc, z.loc, v_stele, 1, v_qs)
      on conflict (eu, joc, loc) do update
         set stele = greatest(a.stele, excluded.stele), zboruri = a.zboruri + 1, schimbat = now(),
             intrebari = (excluded.intrebari || array(select x from unnest(a.intrebari) x where x <> all (excluded.intrebari)))[1:60]
      returning a.lumini into v_lum;
    end if;
  else
    v_castig := case z.fel when 'monstru' then z.sir_max >= 5 when 'baron' then z.bune >= 8 else z.bune >= 10 end;
    select t.castigat is not null into v_era from public.aventura_trofee t where t.eu = z.eu and t.joc = z.joc and t.trofeu = z.loc;
    insert into public.aventura_trofee as t (eu, joc, trofeu, castigat, incercari, cel_mai)
    values (z.eu, z.joc, z.loc, case when v_castig then now() end, 1, case when z.fel = 'monstru' then z.sir_max else z.bune end)
    on conflict (eu, joc, trofeu) do update
       set castigat = coalesce(t.castigat, excluded.castigat), incercari = t.incercari + 1, cel_mai = greatest(t.cel_mai, excluded.cel_mai)
    returning * into v_tr;
  end if;
  v_dupa := public._aventura_deschise(z.eu, z.joc);
  update public.aventura_vizite
     set stare = 'gata', gata = now(), arata = '[]',
         itemi = (select coalesce(jsonb_agg(case when e ? 'f' then jsonb_build_object('f', e -> 'f') else jsonb_build_object('q', e -> 'q') end
                                            order by k), '[]') from jsonb_array_elements(z.itemi) with ordinality x(e, k)),
         raspunsuri = (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('b', e -> 'b', 'a', e -> 'r' -> 'ales'))
                                                 order by k), '[]')
                         from jsonb_array_elements(z.raspunsuri) with ordinality x(e, k))
   where id = z.id;
  return jsonb_build_object('bune', z.bune, 'cate', v_cate, 'sir_max', z.sir_max,
    'stele', v_stele, 'stea_noua', coalesce(v_stele > v_vechi, false), 'lumini', v_lum,
    'deschise', to_jsonb(array(select x from unnest(v_dupa) x where x <> all (v_inainte))),
    'trofeu', case when v_tr.trofeu is not null then jsonb_build_object('trofeu', v_tr.trofeu, 'castigat', v_castig,
                'nou', v_castig and not coalesce(v_era, false), 'incercari', v_tr.incercari, 'cel_mai', v_tr.cel_mai) end);
end $$;

-- ---------------------------------------------------------
-- 10. Funcțiile paginii, cu cont (funcțiile de cont încep cu _aventura_eu: fără cont aventura:cont, profesorul
--     aventura:profesor) și harta, pentru oricine
-- ---------------------------------------------------------
-- Structura și, cu cont, drumul. La FlashGame harta nu numără nimic: citește registrul; numai profesorul primește
-- temele fără clădire ale clasei orașului, numărate pe loc. Locurile fazelor care n-au venit nu apar.
create or replace function public.aventura_harta(p_joc text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_faza  integer := public._aventura_faza();
  v_clasa integer := public._aventura_clasa(p_joc);
  v_eu    uuid := auth.uid();
  v_cont  boolean := auth.uid() is not null and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  v_prof  boolean;
  v_r     jsonb;
begin
  if p_joc is null or p_joc not in ('verbgame', 'flashgame') then
    raise exception 'aventura:joc' using errcode = '22023';
  end if;
  v_prof := v_cont and public.is_admin_user();
  v_r := jsonb_build_object('joc', p_joc, 'cont', v_cont, 'profesor', v_prof, 'faza', v_faza);
  if v_clasa is not null then
    v_r := v_r || jsonb_build_object('cladiri', case when v_faza < 2 then '[]'::jsonb else (
      select coalesce(jsonb_agg(jsonb_build_object('cod', c.cod, 'cartier', c.cartier, 'loc', c.loc,
               'nume', coalesce(c.nume, t.titlu), 'autor', t.autor, 'text', c.text_id, 'gata', c.intrebari >= 10)
               order by coalesce(array_position(array['gramatica', 'povestiri', 'poezie', 'teatru', 'scris'], c.cartier), 99),
                        c.cartier, c.loc), '[]'::jsonb)
        from public.aventura_cladiri c left join public.flash_texte t on t.slug = c.text_id
       where c.clasa = v_clasa and c.activ and (c.tema is not null or coalesce(t.activ, false))) end);
    if v_prof and v_faza >= 2 then
      v_r := v_r || jsonb_build_object('fara_cladire', (
        select coalesce(jsonb_agg(jsonb_build_object('tema', x.tema, 'intrebari', x.k) order by x.tema), '[]'::jsonb)
          from (select i.tema, count(*)::int as k from public.flash_intrebari i
                 where i.clasa = v_clasa and i.activ and not i.special
                   and case when i.text_id is null
                            then not exists (select 1 from public.aventura_cladiri c where c.clasa = v_clasa and c.tema = i.tema)
                            else not exists (select 1 from public.aventura_cladiri c where c.clasa = v_clasa and c.text_id = i.text_id) end
                 group by i.tema) x));
    end if;
  end if;
  if v_cont and not v_prof and v_faza >= (case p_joc when 'verbgame' then 1 else 2 end) then
    v_r := v_r || jsonb_build_object(
      'locuri', (select coalesce(jsonb_agg(jsonb_build_object('loc', a.loc, 'stele', a.stele, 'lumini', a.lumini) order by a.loc), '[]'::jsonb)
                   from public.aventura_progres a
                  where a.eu = v_eu and a.joc = p_joc
                    and (p_joc = 'verbgame' or exists (
                          select 1 from public.aventura_cladiri c left join public.flash_texte t on t.slug = c.text_id
                           where c.clasa = v_clasa and c.cod = a.loc and c.activ and (c.tema is not null or coalesce(t.activ, false))))),
      'deschise', to_jsonb(public._aventura_deschise(v_eu, p_joc)),
      'trofee', (select coalesce(jsonb_agg(jsonb_build_object('trofeu', t.trofeu, 'castigat', t.castigat, 'incercari', t.incercari,
                                                              'cel_mai', t.cel_mai) order by t.trofeu), '[]'::jsonb)
                   from public.aventura_trofee t where t.eu = v_eu and t.joc = p_joc and (p_joc = 'verbgame' or v_faza >= 5)),
      'neterminat', (select jsonb_build_object('vizita', z.id, 'loc', z.loc, 'fel', z.fel, 'treapta', z.treapta, 'pas', z.pas,
                                               'cate', jsonb_array_length(z.itemi))
                       from public.aventura_vizite z
                      where z.eu = v_eu and z.joc = p_joc and z.stare = 'merge' and z.inceputa > now() - interval '24 hours'
                      order by z.inceputa desc limit 1));
  end if;
  return v_r;
end $$;

-- O vizită nouă (zbor, întâlnire cu monstrul, vizită într-o clădire, rundă cu Baronul ori la Uzina). O vizită deschisă
-- din același joc se lasă; ce a rămas de la vizitele încheiate de peste 24 de ore se golește. Plecările aceluiași cont
-- trec una câte una (zăvorul contului, până la sfârșitul tranzacției): plafonul pe oră și „o singură vizită deschisă”
-- țin și când pagina trimite două plecări deodată.
create or replace function public.aventura_pleaca(p_joc text, p_loc text, p_treapta integer default 1)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_eu    uuid := public._aventura_eu();
  v_fel   text := public._aventura_fel(p_joc, p_loc);
  v_tr    integer := case when v_fel = 'zbor' then least(greatest(coalesce(p_treapta, 1), 1), 3) else 1 end;
  v_p     public.aventura_progres;
  v_itemi jsonb;
  v_arata jsonb;
  v_id    uuid;
begin
  perform pg_advisory_xact_lock(hashtext('aventura_pleaca'), hashtext(v_eu::text));
  if p_loc <> all (public._aventura_deschise(v_eu, p_joc)) then
    raise exception 'aventura:inchis' using errcode = '42501';
  end if;
  if (select count(*) from public.aventura_vizite z where z.eu = v_eu and z.inceputa > now() - interval '1 hour') >= 60 then
    raise exception 'aventura:prea_des' using errcode = '54000';
  end if;
  update public.aventura_vizite set stare = 'lasat', gata = now(), itemi = '[]', arata = '[]'
   where eu = v_eu and joc = p_joc and stare = 'merge';
  update public.aventura_vizite set ultimul = null, itemi = '[]'
   where eu = v_eu and stare = 'gata' and (ultimul is not null or itemi <> '[]') and gata < now() - interval '24 hours';
  select * into v_p from public.aventura_progres a where a.eu = v_eu and a.joc = p_joc and a.loc = p_loc;
  v_itemi := case v_fel
    when 'zbor'    then public._aventura_verb_zbor(substr(p_loc, 2)::int, v_tr, coalesce(v_p.forme, '{}'), coalesce(v_p.gresite, '{}'))
    when 'monstru' then public._aventura_verb_monstru(p_loc)
    when 'vizita'  then public._aventura_flash_vizita(public._aventura_clasa(p_joc), p_loc, coalesce(v_p.intrebari, '{}'))
    else public._aventura_flash_baron(public._aventura_clasa(p_joc), p_loc) end;
  if v_itemi is null or jsonb_array_length(v_itemi)
       < (case v_fel when 'zbor' then 12 when 'vizita' then 10 when 'monstru' then 5 when 'baron' then 8 else 10 end) then
    raise exception 'aventura:gol' using errcode = 'P0002';
  end if;
  v_arata := public._aventura_arata(v_itemi, v_fel = 'zbor');
  insert into public.aventura_vizite (eu, joc, loc, fel, treapta, itemi, arata)
  values (v_eu, p_joc, p_loc, v_fel, v_tr, v_itemi, v_arata)
  returning id into v_id;
  return jsonb_build_object('vizita', v_id, 'loc', p_loc, 'fel', v_fel, 'treapta', v_tr, 'pas', 1,
                            'cate', jsonb_array_length(v_itemi), 'pasi', v_arata);
end $$;

-- Reluarea, în 24 de ore: ca la plecare, plus verdictele de până acum și puterile (la pasul de acum, ce a ascuns
-- 50:50 și prima încercare de după scut, care e chiar răspunsul elevului).
create or replace function public.aventura_reia(p_vizita uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_eu uuid := public._aventura_eu(); z public.aventura_vizite; v_acum jsonb;
begin
  select * into z from public.aventura_vizite where id = p_vizita and eu = v_eu;
  if not found or z.stare <> 'merge' or z.inceputa < now() - interval '24 hours' then
    raise exception 'aventura:vizita' using errcode = 'P0002';
  end if;
  v_acum := case when (z.puteri -> 'acum' ->> 'pas')::int = z.pas then z.puteri -> 'acum' end;
  return jsonb_build_object('vizita', z.id, 'loc', z.loc, 'fel', z.fel, 'treapta', z.treapta, 'pas', z.pas,
    'cate', jsonb_array_length(z.itemi), 'pasi', z.arata,
    'raspunsuri', (select coalesce(jsonb_agg(x.e -> 'r' order by x.k), '[]'::jsonb)
                     from jsonb_array_elements(z.raspunsuri) with ordinality x(e, k)),
    'puteri', public._joc_puteri(z.puteri) || jsonb_build_object('acum', case when v_acum is not null then
                jsonb_strip_nulls(jsonb_build_object('pas', z.pas, 'ascunse', v_acum -> 'j', 'din_nou', v_acum ? 'r1', 'r1', v_acum -> 'r1')) end));
end $$;

-- Judecă un pas, numără (numai conturi), adaugă lumina, socotește șirul și puterile; la ultimul pas (ori când monstrul,
-- Baronul ori Uzina s-a hotărât) încheie vizita. Același pas, trimis din nou, primește același verdict, numărat o dată;
-- ultimul, cu aterizarea întreagă, 24 de ore. Scutul merge singur, numai la zbor și la vizită: la VerbGame ține șirul
-- (greșeala rămâne greșeală), la FlashGame dă a doua încercare, fără să spună răspunsul.
create or replace function public.aventura_raspunde(p_vizita uuid, p_pas integer, p_raspuns text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_eu    uuid := public._aventura_eu();
  z       public.aventura_vizite;
  v_q     jsonb;
  v_r     jsonb;
  v_acum  jsonb;
  v_scris text := left(btrim(coalesce(p_raspuns, '')), 120);
  v_bun   boolean;
  v_doua  boolean := false;
  v_scut  boolean := false;
  v_n     integer;
  v_put   text;
  v_lum   integer;
  v_cate  integer;
begin
  select * into z from public.aventura_vizite where id = p_vizita and eu = v_eu for update;
  if not found then
    raise exception 'aventura:vizita' using errcode = 'P0002';
  end if;
  if z.stare = 'gata' and p_pas = z.pas - 1 and z.ultimul is not null and z.gata > now() - interval '24 hours' then
    return z.ultimul;
  end if;
  if z.stare <> 'merge' or z.inceputa < now() - interval '24 hours' then
    raise exception 'aventura:vizita' using errcode = 'P0002';
  end if;
  if p_pas >= 1 and p_pas = z.pas - 1 then
    return z.raspunsuri -> (p_pas - 1) -> 'r';
  end if;
  if p_pas is distinct from z.pas then
    raise exception 'aventura:pas' using errcode = '22023';
  end if;
  v_cate := jsonb_array_length(z.itemi);
  v_q := z.itemi -> (p_pas - 1);
  v_r := public._aventura_judeca(v_q, p_raspuns);
  v_bun := coalesce((v_r ->> 'bun')::boolean, false);
  v_acum := case when (z.puteri -> 'acum' ->> 'pas')::int = p_pas then z.puteri -> 'acum' else jsonb_build_object('pas', p_pas) end;

  if v_acum ? 'r1' then
    if v_scris = v_acum ->> 'r1' then             -- aceeași primă încercare, trimisă din nou
      return jsonb_build_object('bun', false, 'din_nou', true);
    end if;
    v_doua := true;
  elsif not v_bun and z.fel in ('zbor', 'vizita') and v_scris <> '' and coalesce((z.puteri ->> 's')::int, 0) > 0 then
    if z.joc <> 'verbgame' then
      -- prima încercare se numără o dată, acum, și contează la stea; nu se spune ce era
      perform public._aventura_numara(v_q, false);
      update public.aventura_vizite
         set puteri = puteri || jsonb_build_object('s', (puteri ->> 's')::int - 1, 'acum', v_acum || jsonb_build_object('r1', v_scris))
       where id = z.id;
      return jsonb_build_object('bun', false, 'din_nou', true);
    end if;
    v_scut := true;
  end if;

  if not v_doua then
    perform public._aventura_numara(v_q, v_bun);
  end if;
  z.sir := case when v_bun then z.sir + 1 when v_scut then z.sir else 0 end;
  z.sir_max := greatest(z.sir_max, z.sir);
  z.bune := z.bune + (v_bun and not v_doua)::int;
  if v_bun and z.fel in ('zbor', 'vizita') then
    v_n := jsonb_array_length(coalesce(v_q -> 'w', v_q -> 'o', '[0, 0, 0, 0]'::jsonb));
    v_put := public._joc_putere_noua(z.joc, 0, v_n, z.sir);
  end if;
  if v_bun and not v_doua and z.fel in ('zbor', 'vizita') then
    insert into public.aventura_progres as a (eu, joc, loc, lumini) values (v_eu, z.joc, z.loc, 1)
    on conflict (eu, joc, loc) do update set lumini = a.lumini + 1, schimbat = now()
    returning a.lumini into v_lum;
  end if;
  v_r := v_r || jsonb_build_object('sir', z.sir, 'lumini', v_lum, 'putere', v_put, 'scut', v_scut, 'pas', p_pas + 1);
  update public.aventura_vizite
     set pas = p_pas + 1, bune = z.bune, sir = z.sir, sir_max = z.sir_max,
         puteri = (puteri - 'acum')
                  || case when v_scut then jsonb_build_object('s', (puteri ->> 's')::int - 1) else '{}'::jsonb end
                  || case when v_put is null then '{}'::jsonb
                          else jsonb_build_object(v_put, coalesce((puteri ->> v_put)::int, 0) + 1) end,
         raspunsuri = raspunsuri || jsonb_build_array(jsonb_build_object('b', v_bun and not v_doua, 'r', v_r))
   where id = z.id;
  if p_pas = v_cate
     or (z.fel = 'monstru' and (z.sir >= 5 or 5 - z.sir > v_cate - p_pas))
     or (z.fel = 'baron'   and (z.bune >= 8 or 8 - z.bune > v_cate - p_pas))
     or (z.fel = 'uzina'   and (z.bune >= 10 or 10 - z.bune > v_cate - p_pas)) then
    v_r := v_r || jsonb_build_object('gata', public._aventura_incheie(z.id));
    update public.aventura_vizite set ultimul = v_r where id = z.id;
  end if;
  return v_r;
end $$;

-- 50:50, după joc_putere (0155): numai pe pasul de acum, încă nejudecat, la zbor și la vizită, cu peste 2 locuri; a doua
-- chemare pe același pas întoarce aceleași locuri, fără să mai ia ceva. Scutul nu se cere: merge singur.
create or replace function public.aventura_putere(p_vizita uuid, p_pas integer, p_ce text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_eu   uuid := public._aventura_eu();
  z      public.aventura_vizite;
  v_q    jsonb;
  v_loc  jsonb;
  v_acum jsonb;
  v_bun  integer;
  v_r1   integer;
  v_asc  jsonb;
begin
  select * into z from public.aventura_vizite where id = p_vizita and eu = v_eu for update;
  if not found or z.stare <> 'merge' or z.inceputa < now() - interval '24 hours' then
    raise exception 'aventura:vizita' using errcode = 'P0002';
  end if;
  v_q := z.itemi -> (p_pas - 1);
  v_loc := coalesce(v_q -> 'w', v_q -> 'o');
  if p_ce is distinct from 'j' or z.fel not in ('zbor', 'vizita') or p_pas is distinct from z.pas
     or v_q is null or v_loc is null or jsonb_array_length(v_loc) < 3 then
    raise exception 'aventura:putere' using errcode = '22023';
  end if;
  v_acum := case when (z.puteri -> 'acum' ->> 'pas')::int = p_pas then z.puteri -> 'acum' else jsonb_build_object('pas', p_pas) end;
  if v_acum ? 'j' then
    return jsonb_build_object('ascunse', v_acum -> 'j', 'puteri', public._joc_puteri(z.puteri));
  end if;
  if coalesce((z.puteri ->> 'j')::int, 0) < 1 then
    raise exception 'aventura:putere' using errcode = '22023';
  end if;
  if v_q ? 'f' then
    select x.k - 1 into v_bun from jsonb_array_elements_text(v_loc) with ordinality x(c, k)
     where x.c::int = (select f.cod from public.verb_forme f where f.id = (v_q ->> 'f')::int % 100000);
  else
    select x.k - 1 into v_bun from jsonb_array_elements_text(v_loc) with ordinality x(i, k)
     where x.i::int = (select i.corect from public.flash_intrebari i where i.id = (v_q ->> 'q')::uuid);
    v_r1 := case when coalesce(v_acum ->> 'r1', '') ~ '^[0-3]$' then (v_acum ->> 'r1')::int end;
  end if;
  select coalesce(jsonb_agg(x.k), '[]'::jsonb) into v_asc from (
    select k from generate_series(0, jsonb_array_length(v_loc) - 1) k
     where k is distinct from v_bun and k is distinct from v_r1
     order by random() limit greatest(jsonb_array_length(v_loc) - 2 - (v_r1 is not null)::int, 0)) x;
  if jsonb_array_length(v_asc) = 0 then
    raise exception 'aventura:putere' using errcode = '22023';
  end if;
  update public.aventura_vizite
     set puteri = puteri || jsonb_build_object('j', (puteri ->> 'j')::int - 1, 'acum', v_acum || jsonb_build_object('j', v_asc))
   where id = z.id
  returning * into z;
  return jsonb_build_object('ascunse', v_asc, 'puteri', public._joc_puteri(z.puteri));
end $$;

-- Lasă vizita: fără stele, fără trofeu; luminile rămân. Întoarce dacă a lăsat-o acum.
create or replace function public.aventura_renunta(p_vizita uuid)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare v_eu uuid := public._aventura_eu();
begin
  update public.aventura_vizite set stare = 'lasat', gata = now(), itemi = '[]', arata = '[]'
   where id = p_vizita and eu = v_eu and stare = 'merge';
  return found;
end $$;

-- Semnalează un pas (vizita în curs ori încheiată de cel mult 24 de ore), cu id-ul din itemi, pe care pagina nu-l vede;
-- cel mult 5 semnalări în 10 minute pe cont. Fără cont nu se semnalează din aventură.
-- Numai pașii deja judecați (sub z.pas, care e mereu următorul pas nejudecat): semnalarea scrie în forum_reports
-- forma ori întrebarea (cu id-ul ei), pe care elevul le poate citi înapoi, deci pasul de pe ecran, încă nejudecat (ori
-- cu prima încercare de după scut), nu se semnalează: pagina ține semnalarea și o trimite imediat după verdict.
create or replace function public.aventura_semnaleaza(p_vizita uuid, p_pas integer, p_motiv text)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare v_eu uuid := public._aventura_eu(); z public.aventura_vizite; v_q jsonb; v_ales jsonb;
begin
  select * into z from public.aventura_vizite where id = p_vizita and eu = v_eu;
  if not found or z.stare = 'lasat' or coalesce(z.gata, z.inceputa) < now() - interval '24 hours'
     or z.inceputa < now() - interval '48 hours' then
    raise exception 'aventura:vizita' using errcode = 'P0002';
  end if;
  v_q := case when p_pas >= 1 and p_pas < z.pas then z.itemi -> (p_pas - 1) end;
  if v_q is null or p_pas >= z.pas or jsonb_array_length(z.raspunsuri) < p_pas then    -- numai pașii judecați
    raise exception 'aventura:pas' using errcode = '22023';
  end if;
  if (select count(*) from public.forum_reports r where r.reporter_id = v_eu and r.created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'aventura:prea_des' using errcode = '54000';
  end if;
  v_ales := coalesce(z.raspunsuri -> (p_pas - 1) -> 'r' -> 'ales', z.raspunsuri -> (p_pas - 1) -> 'a');
  if v_q ? 'f' then
    perform public.verb_semnaleaza((v_q ->> 'f')::int, p_motiv,
                                   case when jsonb_typeof(v_ales) = 'object' then v_ales ->> 'forma' else v_ales #>> '{}' end);
  else
    perform public.flash_semnaleaza((v_q ->> 'q')::uuid, p_motiv, v_ales #>> '{}');
  end if;
  return true;
end $$;

-- ---------------------------------------------------------
-- 11. Funcțiile oaspeților (nu scriu nimic; ieftine): bilete cifrate, nimic ținut pe server
-- ---------------------------------------------------------
-- Biletul de drum al unui loc, cu greșelile venite de la ultima plecare de acolo. Ce nu se poate citi (altă cheie,
-- alt loc, stricat) se ia drept gol, fără eroare. Din p_greseli se iau cel mult 12 bilete, oricâte dimensiuni ar avea
-- șirul (unnest le pune pe toate pe un rând; o felie [1:12] ar fi lăsat întreagă a doua dimensiune).
create or replace function public._aventura_drum(p_joc text, p_loc text, p_drum text, p_greseli text[])
returns jsonb language plpgsql stable set search_path = public as $$
declare v_d jsonb := '{}'; v_b jsonb; v_x text; v_g jsonb := '[]';
begin
  if p_drum is not null then
    begin
      v_d := public._aventura_din_bilet(p_drum, 'd');
      if v_d ->> 'j' is distinct from p_joc or v_d ->> 'l' is distinct from p_loc then
        v_d := '{}';
      end if;
    exception when others then
      v_d := '{}';
    end;
  end if;
  foreach v_x in array array(select x from unnest(p_greseli) x where x is not null limit 12) loop
    begin
      v_b := public._aventura_din_bilet(v_x, 'g');
      if v_b ->> 'j' = p_joc and v_b ->> 'l' = p_loc then
        v_g := v_g || jsonb_build_array(v_b -> 'x');
      end if;
    exception when others then
      null;
    end;
  end loop;
  return jsonb_build_object('v', coalesce(v_d -> 'v', '[]'), 'g', v_g || coalesce(v_d -> 'g', '[]'));
end $$;

-- Ca aventura_pleaca, fără vizită: fiecare pas vine cu biletul lui (24 de ore), iar la planete și clădiri, cu biletul de
-- drum nou (ce s-a văzut, cele noi întâi; de recapitulat, fără cele aduse acum). Niciun semn care să se repete.
create or replace function public.aventura_oaspete_pleaca(p_joc text, p_loc text, p_treapta integer default 1,
                                                          p_drum text default null, p_greseli text[] default '{}')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_fel   text := public._aventura_fel(p_joc, p_loc);
  v_tr    integer := case when v_fel = 'zbor' then least(greatest(coalesce(p_treapta, 1), 1), 3) else 1 end;
  v_d     jsonb := case when v_fel in ('zbor', 'vizita') then public._aventura_drum(p_joc, p_loc, p_drum, p_greseli) end;
  v_vaz   integer[];
  v_gre   integer[];
  v_e     bigint := extract(epoch from now() + interval '24 hours')::bigint;
  v_itemi jsonb;
  v_arata jsonb;
  v_noi   integer[];
begin
  v_vaz := array(select x::int from jsonb_array_elements_text(coalesce(v_d -> 'v', '[]')) x where x ~ '^[0-9]{1,6}$');
  v_gre := array(select z.x from (select x::int as x, min(k) as k
                                    from jsonb_array_elements_text(coalesce(v_d -> 'g', '[]')) with ordinality t(x, k)
                                   where x ~ '^[0-9]{1,6}$' group by 1) z order by z.k limit 40);
  v_itemi := case v_fel
    when 'zbor'    then public._aventura_verb_zbor(substr(p_loc, 2)::int, v_tr, v_vaz, v_gre)
    when 'monstru' then public._aventura_verb_monstru(p_loc)
    when 'vizita'  then public._aventura_flash_vizita(public._aventura_clasa(p_joc), p_loc,
                                                      array(select i.id from public.flash_intrebari i where i.nr = any (v_vaz)))
    else public._aventura_flash_baron(public._aventura_clasa(p_joc), p_loc) end;
  if v_itemi is null or jsonb_array_length(v_itemi)
       < (case v_fel when 'zbor' then 12 when 'vizita' then 10 when 'monstru' then 5 when 'baron' then 8 else 10 end) then
    raise exception 'aventura:gol' using errcode = 'P0002';
  end if;
  v_arata := public._aventura_arata(v_itemi, v_fel = 'zbor');
  v_noi := array(select case when e ? 'f' then (e ->> 'f')::int % 100000
                             else (select i.nr from public.flash_intrebari i where i.id = (e ->> 'q')::uuid) end
                   from jsonb_array_elements(v_itemi) e);
  return jsonb_build_object('loc', p_loc, 'fel', v_fel, 'treapta', v_tr, 'cate', jsonb_array_length(v_itemi),
    'expira', to_timestamp(v_e),
    'drum', case when v_d is not null then public._aventura_bilet(jsonb_build_object('b', 'd', 'j', p_joc, 'l', p_loc,
              'e', extract(epoch from now() + interval '180 days')::bigint,
              'v', to_jsonb((v_noi || array(select x from unnest(v_vaz) x where x <> all (v_noi)))[1 : case when p_joc = 'verbgame' then 300 else 60 end]),
              'g', to_jsonb(array(select x from unnest(v_gre) x where x <> all (v_noi))))) end,
    'pasi', (select jsonb_agg(a.e || jsonb_build_object('bilet', public._aventura_bilet(i.e || jsonb_build_object(
                     'b', 'p', 'j', p_joc, 'l', p_loc, 't', v_tr, 's', i.n, 'e', v_e))) order by i.n)
               from jsonb_array_elements(v_itemi) with ordinality i(e, n)
               join jsonb_array_elements(v_arata) with ordinality a(e, n) on a.n = i.n));
end $$;

-- Verdictul unui pas, ca la aventura_raspunde, fără șir, lumini și încheiere (le socotește pagina); la o greșeală pe o
-- planetă, și biletul greșelii (30 de zile), pentru „de recapitulat”.
create or replace function public.aventura_oaspete_raspunde(p_bilet text, p_raspuns text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_b jsonb := public._aventura_din_bilet(p_bilet, 'p'); v_r jsonb;
begin
  v_r := public._aventura_judeca(v_b, p_raspuns) || jsonb_build_object('pas', (v_b ->> 's')::int + 1);
  if not coalesce((v_r ->> 'bun')::boolean, false) and v_b ? 'f' and v_b ->> 'l' ~ '^p[0-9]' then
    v_r := v_r || jsonb_build_object('greseala', public._aventura_bilet(jsonb_build_object('b', 'g', 'j', v_b ->> 'j',
               'l', v_b ->> 'l', 'x', (v_b ->> 'f')::int % 100000, 'e', extract(epoch from now() + interval '30 days')::bigint)));
  end if;
  return v_r;
end $$;

-- 50:50 fără cont: aceleași locuri la orice chemare pentru același pas (md5 pe cheie și pe conținutul biletului, nu
-- random(); un bilet se primește numai scris curat, deci nu poate fi scris altfel). Fără p_fara, ascunde n - 2 locuri;
-- cu p_fara (locul primei încercări de după scut, deja stins de pagină), n - 3; niciodată locul bun, niciodată p_fara.
-- Un p_fara care e chiar locul bun nu vine de la o pagină cinstită (prima încercare era greșită): aventura:putere, ca
-- și un loc care nu e pe ecran ori un pas la care n-ar rămâne nimic de ascuns. Refuzul nu spune nimic nou: verdictul
-- oricărui loc îl dă oricum aventura_oaspete_raspunde (4.3). Numai la planete și clădiri, cu peste 2 locuri.
create or replace function public.aventura_oaspete_putere(p_bilet text, p_ce text, p_fara text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_b   jsonb := public._aventura_din_bilet(p_bilet, 'p');
  v_loc jsonb := coalesce(v_b -> 'w', v_b -> 'o');
  v_n   integer := coalesce(jsonb_array_length(coalesce(v_b -> 'w', v_b -> 'o')), 0);
  v_f   text := nullif(btrim(coalesce(p_fara, '')), '');
  v_bun integer;
  v_r1  integer;
  v_k   text;
  v_asc jsonb;
begin
  if p_ce is distinct from 'j' or coalesce(v_b ->> 'l', '') !~ '^(p[0-9]|[a-wyz]-)' or v_loc is null or v_n < 3
     or (v_f is not null and v_f !~ '^[0-3]$') then
    raise exception 'aventura:putere' using errcode = '22023';
  end if;
  v_r1 := v_f::int;
  if v_b ? 'f' then
    select x.k - 1 into v_bun from jsonb_array_elements_text(v_loc) with ordinality x(c, k)
     where x.c::int = (select f.cod from public.verb_forme f where f.id = (v_b ->> 'f')::int % 100000);
  else
    select x.k - 1 into v_bun from jsonb_array_elements_text(v_loc) with ordinality x(i, k)
     where x.i::int = (select i.corect from public.flash_intrebari i where i.id = (v_b ->> 'q')::uuid);
  end if;
  if v_r1 is not null and (v_r1 = v_bun or v_r1 >= v_n) then
    raise exception 'aventura:putere' using errcode = '22023';
  end if;
  select t.cheie into v_k from public.aventura_taina t where t.id = 1;
  select coalesce(jsonb_agg(x.k), '[]'::jsonb) into v_asc from (
    select k from generate_series(0, v_n - 1) k
     where k is distinct from v_bun and k is distinct from v_r1
     order by md5(v_k || ':j:' || v_b::text || ':' || k)
     limit greatest(v_n - 2 - (v_r1 is not null)::int, 0)) x;
  if jsonb_array_length(v_asc) = 0 then
    raise exception 'aventura:putere' using errcode = '22023';
  end if;
  return jsonb_build_object('ascunse', v_asc);
end $$;

-- Prima încercare cu scut, fără cont: numai bun ori nu, fără răspuns (ca flash_incearca).
create or replace function public.aventura_oaspete_incearca(p_bilet text, p_raspuns text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('bun', coalesce((public._aventura_judeca(public._aventura_din_bilet(p_bilet, 'p'), p_raspuns) ->> 'bun')::boolean, false));
$$;

-- ---------------------------------------------------------
-- 12. Triggerele de pe tabelele vii și numărătoarea registrului. Pornesc numai la coloanele lor (jucate și corecte nu
--     sunt printre ele), cu WHEN acolo unde se poate, iar o greșeală a lor nu oprește schimbarea profesorului.
--     Dreptul EXECUTE pe funcția unui trigger se cere la crearea lui, nu când pornește.
-- ---------------------------------------------------------
-- Câte întrebări obișnuite active are fiecare clădire (harta nu mai numără nimic), numai din clasa orașului ei; se
-- numără numai clasele care au oraș (azi 8), deci întrebările de liceu nu costă nimic aici. „materialized”: întrebările
-- se numără o singură dată, nu câte o dată pentru fiecare clădire (altfel, 140 ms la fiecare schimbare a profesorului).
create or replace function public._aventura_cladiri_numara()
returns void language sql volatile set search_path = public as $$
  with n as materialized (
    select i.clasa, i.text_id, case when i.text_id is null then i.tema end as tema, count(*)::int as k
      from public.flash_intrebari i
     where i.activ and not i.special and i.clasa in (select distinct c.clasa from public.aventura_cladiri c)
     group by 1, 2, 3),
  c2 as (
    select c.clasa, c.cod,
           coalesce((select sum(n.k) from n
                      where n.clasa = c.clasa
                        and ((c.text_id is null and n.text_id is null and n.tema = c.tema)
                             or (c.text_id is not null and n.text_id = c.text_id))), 0)::int as k
      from public.aventura_cladiri c)
  update public.aventura_cladiri c set intrebari = c2.k from c2
   where c2.clasa = c.clasa and c2.cod = c.cod and c.intrebari is distinct from c2.k;
$$;

create or replace function public._aventura_cladiri_schimbate()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public._aventura_cladiri_numara();
  exception when others then
    raise warning 'aventura: numărătoarea clădirilor a rămas cum era (%)', sqlerrm;
  end;
  return null;
end $$;

-- O temă mutată întreagă sub alt nume: registrul o urmează (în clasa ei). Triggerele AFTER ROW pornesc la sfârșitul
-- comenzii, deci văd tema veche golită numai după ce s-a mutat tot. Casele textelor stau pe text_id și nu se ating.
-- Întâi registrul (42 de rânduri, cu index pe clasă și temă): o temă fără clădire (toate cele de liceu) nu caută nimic.
create or replace function public._aventura_tema_mutata()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if btrim(new.tema) <> ''
       and exists (select 1 from public.aventura_cladiri c where c.clasa = new.clasa and c.tema = old.tema)
       and not exists (select 1 from public.flash_intrebari i
                        where i.tema = old.tema and i.clasa = new.clasa and i.text_id is null and i.activ and not i.special)
       and not exists (select 1 from public.aventura_cladiri c where c.clasa = new.clasa and c.tema = new.tema) then
      update public.aventura_cladiri set tema = new.tema, nume = new.tema where clasa = new.clasa and tema = old.tema;
    end if;
  exception when others then
    raise warning 'aventura: registrul n-a urmat tema (%)', sqlerrm;
  end;
  return null;
end $$;

-- Forme noi (o migrare care aduce verbe): o dată pe comandă, câte un calcul pe verb, apoi seturile.
create or replace function public._aventura_forme_noi()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public._aventura_forme_calc(n.verb) from (select distinct x.verb from noi x) n;
    perform public._aventura_seturi_calc();
  exception when others then
    raise warning 'aventura: formele noi n-au intrat în aventura_forme (%)', sqlerrm;
  end;
  return null;
end $$;

-- O formă ștearsă (azi nu șterge nimeni forme): rândurile ei din aventura_forme se sting, ca la o formă scoasă din joc.
create or replace function public._aventura_forme_sterse()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    update public.aventura_forme a set activ = false
     where a.activ and a.id in (select x.id from vechi x union all select x.id + 100000 from vechi x);
  exception when others then
    raise warning 'aventura: formele șterse au rămas aprinse în aventura_forme (%)', sqlerrm;
  end;
  return null;
end $$;

-- O formă scoasă din joc ori pusă înapoi se mută pe loc; mutată în altă căsuță ori la alt verb, se refac potrivirile.
-- grup nu e în listă: e o coloană generată din cod (GENERATED ALWAYS), deci se schimbă numai odată cu cod.
create or replace function public._aventura_forme_rand()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if new.cod = old.cod and new.verb = old.verb then
      update public.aventura_forme a set activ = new.activ and v.activ
        from public.verb_verbe v where v.id = new.verb and a.id in (new.id, new.id + 100000);
    else
      perform public._aventura_forme_calc(new.verb);
      if new.verb <> old.verb then
        perform public._aventura_forme_calc(old.verb);
      end if;
      perform public._aventura_seturi_calc();
    end if;
  exception when others then
    raise warning 'aventura: forma % n-a fost socotită din nou (%)', new.id, sqlerrm;
  end;
  return null;
end $$;

-- Un verb cu alte forme, alte excepții ori scos din joc: se refac potrivirile lui (cam 20 ms); seturile, o dată pe
-- comandă, după ultimul rând (semnul „aventura.seturi” spune că un rând chiar s-a schimbat).
create or replace function public._aventura_forme_verb()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public._aventura_forme_calc(new.id);
    perform set_config('aventura.seturi', 'da', true);
  exception when others then
    raise warning 'aventura: verbul % n-a fost socotit din nou (%)', new.id, sqlerrm;
  end;
  return null;
end $$;

create or replace function public._aventura_seturi_verbe()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('aventura.seturi', true), '') = 'da' then
    begin
      perform set_config('aventura.seturi', '', true);
      perform public._aventura_seturi_calc();
    exception when others then
      raise warning 'aventura: seturile au rămas cum erau (%)', sqlerrm;
    end;
  end if;
  return null;
end $$;

-- Vizita într-o clădire caută întrebările după clasă și temă; pe temă nu era niciun index.
create index if not exists flash_intrebari_tema on public.flash_intrebari (clasa, tema) where activ and not special;

create or replace trigger aventura_cladiri_numara
  after insert or update of activ, tema, text_id, special, clasa or delete on public.flash_intrebari
  for each statement execute function public._aventura_cladiri_schimbate();
create or replace trigger aventura_tema_mutata
  after update of tema on public.flash_intrebari
  for each row when (old.tema is distinct from new.tema and new.text_id is null and old.clasa = new.clasa)
  execute function public._aventura_tema_mutata();
create or replace trigger aventura_forme_noi
  after insert on public.verb_forme referencing new table as noi
  for each statement execute function public._aventura_forme_noi();
create or replace trigger aventura_forme_sterse
  after delete on public.verb_forme referencing old table as vechi
  for each statement execute function public._aventura_forme_sterse();
create or replace trigger aventura_forme_rand
  after update of activ, cod, verb on public.verb_forme
  for each row when (old.activ is distinct from new.activ or old.cod is distinct from new.cod or old.verb is distinct from new.verb)
  execute function public._aventura_forme_rand();
create or replace trigger aventura_forme_verb
  after update of forme, exceptii, activ on public.verb_verbe
  for each row when (old.forme is distinct from new.forme or old.exceptii is distinct from new.exceptii or old.activ is distinct from new.activ)
  execute function public._aventura_forme_verb();
create or replace trigger aventura_seturi_verbe
  after update of forme, exceptii, activ on public.verb_verbe
  for each statement execute function public._aventura_seturi_verbe();

-- Triggerele țin de acum totul la zi. Dacă formele ori verbele s-au schimbat cât se umplea aventura_forme, se socotește
-- din nou; numărătoarea registrului se face abia acum, cu triggerul pe loc.
do $$
begin
  if public._aventura_amprenta() is distinct from nullif(current_setting('aventura.amprenta', true), '') then
    perform public._aventura_forme_calc(v.id) from public.verb_verbe v;
    perform public._aventura_seturi_calc();
  end if;
end $$;
select public._aventura_cladiri_numara();

-- Statisticile tabelelor noi, ca planificatorul să le folosească indexurile de la început.
analyze public.aventura_taina, public.aventura_cladiri, public.aventura_forme, public.aventura_seturi,
        public.aventura_progres, public.aventura_trofee, public.aventura_vizite;

-- ---------------------------------------------------------
-- 13. Drepturile pe funcții: niciuna nu se poate chema din pagină în faza 0. Migrarea mică a fazei 1 dă
--     execute lui anon și authenticated pe aventura_harta și pe cele 4 aventura_oaspete_*, iar numai lui authenticated
--     pe aventura_pleaca, aventura_reia, aventura_raspunde, aventura_putere, aventura_renunta, aventura_semnaleaza.
-- ---------------------------------------------------------
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace s on s.oid = p.pronamespace
            where s.nspname = 'public' and (p.proname like '\_aventura\_%' or p.proname like 'aventura\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

-- ---------------------------------------------------------
-- 14. PAZA: dacă ceva e deschis, migrarea întreagă se anulează
-- ---------------------------------------------------------
do $paza$
declare
  v_rau  text;
  v_anon oid := (select oid from pg_roles where rolname = 'anon');
  v_auth oid := (select oid from pg_roles where rolname = 'authenticated');
begin
  -- tabelele: RLS, fără politici, fără niciun drept pentru public, anon, authenticated, nici pe tabel, nici pe o coloană
  select string_agg(c.relname, ', ') into v_rau
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'aventura\_%'
     and (not c.relrowsecurity
          or exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)
          or exists (select 1 from aclexplode(c.relacl) a where a.grantee in (0::oid, v_anon, v_auth))
          or exists (select 1 from pg_attribute a cross join lateral aclexplode(a.attacl) x
                      where a.attrelid = c.oid and a.attnum > 0 and x.grantee in (0::oid, v_anon, v_auth))
          or has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate, references, trigger')
          or has_table_privilege('authenticated', c.oid, 'select, insert, update, delete, truncate, references, trigger')
          or has_any_column_privilege('anon', c.oid, 'select, insert, update, references')
          or has_any_column_privilege('authenticated', c.oid, 'select, insert, update, references'));
  if v_rau is not null then
    raise exception 'PAZA 0165: tabele deschise: %', v_rau;
  end if;
  if (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'aventura\_%' and c.relrowsecurity) <> 7 then
    raise exception 'PAZA 0165: nu sunt cele șapte tabele închise';
  end if;

  select string_agg(p.proname, ', ') into v_rau
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and (p.proname like '\_aventura\_%' or p.proname like 'aventura\_%')
     and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'));
  if v_rau is not null then
    raise exception 'PAZA 0165: funcții care se pot chema înainte de faza 1: %', v_rau;
  end if;

  select string_agg(p.proname, ', ') into v_rau
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and (p.proname like '\_aventura\_%' or p.proname like 'aventura\_%')
     and not coalesce(p.proconfig @> array['search_path=public'], false);
  if v_rau is not null then
    raise exception 'PAZA 0165: funcții fără search_path: %', v_rau;
  end if;

  select string_agg(p.proname, ', ') into v_rau
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname like 'aventura\_%' and not p.prosecdef;
  if v_rau is not null then
    raise exception 'PAZA 0165: funcții ale paginii fără security definer: %', v_rau;
  end if;

  select string_agg(p.proname, ', ') into v_rau
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname like 'aventura\_oaspete\_%' and p.provolatile <> 's';
  if v_rau is not null then
    raise exception 'PAZA 0165: funcții de oaspete care ar putea scrie: %', v_rau;
  end if;
  if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname like 'aventura\_%') <> 11 then
    raise exception 'PAZA 0165: funcțiile paginii nu sunt cele 11 știute';
  end if;

  -- triggerele de pe tabelele vii: niciunul pe UPDATE fără listă de coloane (ar porni la jucate și corecte)
  select string_agg(c.relname || '.' || t.tgname, ', ') into v_rau
    from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_proc p on p.oid = t.tgfoid
   where not t.tgisinternal and p.proname like '\_aventura\_%'
     and ((t.tgtype & 16) <> 0 and cardinality(t.tgattr::int2[]) = 0
          or exists (select 1 from unnest(t.tgattr::int2[]) x join pg_attribute a on a.attrelid = t.tgrelid and a.attnum = x
                      where a.attname in ('jucate', 'corecte')));
  if v_rau is not null then
    raise exception 'PAZA 0165: triggere care ar porni la numărători: %', v_rau;
  end if;

  if not exists (select 1 from pg_constraint where conrelid = 'public.aventura_vizite'::regclass and conname = 'aventura_arata_curat') then
    raise exception 'PAZA 0165: lipsește aventura_arata_curat';
  end if;
  if not coalesce((select t.cheie ~ '^[0-9a-f]{64}$' from public.aventura_taina t where t.id = 1), false) then
    raise exception 'PAZA 0165: cheia biletelor lipsește ori nu e întreagă';
  end if;
end $paza$;
