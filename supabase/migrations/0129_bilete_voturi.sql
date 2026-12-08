-- =========================================================
-- Migrarea 0129: APRECIERI la citatul din colț și la „Știai că…”,
-- iar faptele din „Știai că…” trec și ele în bază.
--
-- CE VEDE FIECARE
--   · oricine: citatul și faptul de acum, cu câte aprecieri și disprecieri au;
--   · cine e în cont: 👍 / 👎, câte un vot pe citat ori fapt (al doilea clic
--     pe același buton îl retrage, clicul pe celălalt îl schimbă);
--   · profesorul (is_admin_user()): 👍 = îl păstrez (se ține minte: `pastrat`),
--     👎 = îl scot din bază și pun pe loc altul, ↻ = trec la următorul.
--     Cel scos se poate pune înapoi cu „Anulează” (bilet_admin 'readu').
--
-- PROGRAMUL („ce a stat pe bilet în fiecare tură”)
--   citatele: o tură la 4 ore (0, 4, 8, 12, 16, 20, ora României);
--   faptele: trei ture pe zi, de la 6:00, 14:00 și 19:00 (între 0 și 6 rămâne
--   cel de la 19:00 din ziua dinainte), ca până acum.
--   Când începe o tură, primul care deschide pagina îi dă citatul următor
--   (după `ordine`) celui din tura de dinainte; după ultimul se ia de la capăt.
--   Așa, un citat scos ori sărit nu strică ordinea celorlalte. La primul
--   „Știai că…” se pornește de unde ajunsese programul vechi, din pagină.
--
-- PAZA: tabelele de program și de voturi nu se scriu direct; totul trece prin
-- funcțiile de mai jos (security definer), care verifică cine cere.
-- Depinde de 0128 (citate). Se poate rula de mai multe ori.
-- =========================================================

alter table public.citate add column if not exists pastrat boolean not null default false;

-- ---------------------------------------------------------
-- „Știai că…”
-- ---------------------------------------------------------
create table if not exists public.stiai_ca (
  id         bigint generated always as identity primary key,
  ordine     integer not null unique,
  text       text not null,
  sursa      text not null default '',
  link       text not null default '',
  activ      boolean not null default true,
  pastrat    boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.stiai_ca enable row level security;
drop policy if exists stiai_ca_citire on public.stiai_ca;
create policy stiai_ca_citire on public.stiai_ca for select using (true);
drop policy if exists stiai_ca_profesor on public.stiai_ca;
create policy stiai_ca_profesor on public.stiai_ca for all
  using (public.is_admin_user()) with check (public.is_admin_user());
grant select on public.stiai_ca to anon, authenticated;

-- faptele, în ordinea din src/shared/scripts/stiai-ca-data.js (doar dacă tabelul e gol:
-- cele scoase de profesor nu se pun înapoi la o nouă rulare)
insert into public.stiai_ca (ordine, text, sursa, link)
select * from (values
(1, '„pădure” vine din latinescul „padulem”, care însemna… mlaștină?', 'DEX', 'https://dexonline.ro/definitie/p%C4%83dure'),
(2, '„sat” vine din latinescul „fossatum”, adică șanț de apărare?', 'DEX', 'https://dexonline.ro/definitie/sat'),
(3, '„femeie” vine din latinescul „familia”?', 'DEX', 'https://dexonline.ro/definitie/femeie'),
(4, '„cuvânt” vine din latinescul „conventum”, adică adunare, înțelegere?', 'DEX', 'https://dexonline.ro/definitie/cuv%C3%A2nt'),
(5, '„a învăța” vine din latinescul „invitiare”, înrudit cu „vitium”, viciu?', 'DEX', 'https://dexonline.ro/definitie/%C3%AEnv%C4%83%C8%9Ba'),
(6, '„biserică” vine din „basilica”, pe când franceza și italiana au ales „ecclesia”: église, chiesa?', 'DEX', 'https://dexonline.ro/definitie/biseric%C4%83'),
(7, '„bătrân” vine din latinescul „veteranus”?', 'DEX', 'https://dexonline.ro/definitie/b%C4%83tr%C3%A2n'),
(8, '„pământ” vine din latinescul „pavimentum”, adică pardoseală?', 'DEX', 'https://dexonline.ro/definitie/p%C4%83m%C3%A2nt'),
(9, '„mire” vine din latinescul „miles”, adică soldat?', 'DEX', 'https://dexonline.ro/definitie/mire'),
(10, 'cel mai vechi text păstrat scris în română e scrisoarea lui Neacșu din Câmpulung, din 1521?', '', ''),
(11, 'până pe la mijlocul secolului al XIX-lea, româna s-a scris cu litere chirilice?', '', ''),
(12, 'litera „â” a revenit în scrierea românei abia în 1993, printr-o hotărâre a Academiei Române?', 'Academia Română', ''),
(13, '„ș” și „ț” românești au virgulă dedesubt, iar „ş” cu sedilă e o literă a limbii turce?', 'DOOM3', ''),
(14, 'româna a păstrat din latină vocativul: „Ioane!”, „Doamne!”, „prietene!”?', '', ''),
(15, 'româna pune articolul la sfârșitul cuvântului („lupul”), pe când franceza îl pune înainte („le loup”)?', '', ''),
(16, 'Ziua Limbii Române se sărbătorește pe 31 august?', 'Legea 53/2013', ''),
(17, 'Ziua Culturii Naționale, 15 ianuarie, e ziua în care s-a născut Eminescu?', 'Legea 238/2010', ''),
(18, '„Luceafărul” a apărut prima dată la Viena, în 1883, într-un almanah al studenților români?', '', ''),
(19, 'Eminescu se numea Eminovici, iar numele i l-a schimbat Iosif Vulcan, care i-a publicat prima poezie, în 1866?', 'revista „Familia”', ''),
(20, 'Eminescu și Creangă s-au cunoscut la Iași, în 1875, când Eminescu era revizor școlar, iar Creangă, învățător?', '', ''),
(21, 'Lucian Blaga n-a vorbit până pe la patru ani? Povestește chiar el, în „Hronicul și cântecul vârstelor”.', 'L. Blaga, „Hronicul…”', ''),
(22, 'poetul Ion Barbu era matematicianul Dan Barbilian? În geometrie există „spațiile Barbilian”.', '', ''),
(23, '„Pădurea spânzuraților” pornește de la povestea fratelui lui Rebreanu, Emil, executat în 1917?', '', ''),
(24, 'George Bacovia se numea, de fapt, George Vasiliu?', '', ''),
(25, 'Dicționarul Academiei (DLR), început în 1906, a fost terminat abia în 2010?', 'Academia Română', ''),
(26, '„abecedar” are în nume primele litere ale alfabetului: a, be, ce, de?', 'DEX', 'https://dexonline.ro/definitie/abecedar'),
(27, 'literele „k”, „q”, „w” și „y” apar în română doar în cuvinte și nume străine?', 'DOOM3', ''),
(28, '„fiii” are trei „i”: unul al rădăcinii, unul al pluralului și unul al articolului?', 'DOOM3', ''),
(29, '„Ciocoii vechi și noi” (1863), de Nicolae Filimon, e considerat primul roman realist românesc?', '', ''),
(30, 'zilele săptămânii poartă nume de zei romani: marți (Marte), miercuri (Mercur), joi (Jupiter), vineri (Venus)?', 'DEX', 'https://dexonline.ro/definitie/joi'),
(31, '„duminică” vine din latinescul „dominica”, adică ziua Domnului?', 'DEX', 'https://dexonline.ro/definitie/duminic%C4%83'),
(32, '„codru” vine din latinescul „quodrum”, o formă a lui „quadrum”, pătrat?', 'DEX', 'https://dexonline.ro/definitie/codru'),
(33, '„zăpadă” vine din slavă, dar „nea”, care înseamnă același lucru, vine din latinescul „nix, nivis”?', 'DEX', 'https://dexonline.ro/definitie/nea'),
(34, '„Luceafărul” lui Eminescu are 98 de strofe?', '', ''),
(35, 'Eminescu a fost, în tinerețe, sufleur într-o trupă de teatru care cutreiera țara?', '', ''),
(36, 'Creangă a scris și un abecedar: „Metodă nouă de scriere și cetire”, în 1868, împreună cu alți învățători?', '', ''),
(37, 'Caragiale a fost, pentru scurt timp, directorul Teatrului Național din București, în 1888?', '', ''),
(38, 'Nicolae Iorga a numit 1904 „anul Sadoveanu”, pentru că atunci tânărul scriitor a publicat patru cărți?', '', ''),
(39, 'Tudor Arghezi a fost, în tinerețe, călugăr la Mănăstirea Cernica?', '', ''),
(40, '„Enigma Otiliei” de G. Călinescu trebuia să se numească „Părinții Otiliei”, dar editorul a schimbat titlul?', '', ''),
(41, 'Nichita Stănescu a primit în 1975 Premiul Herder, unul dintre cele mai importante premii europene de literatură?', '', ''),
(42, '„sâmbătă” vine din latinescul „sambata”, înrudit cu „sabat”, ziua de odihnă a evreilor?', 'DEX', 'https://dexonline.ro/definitie/s%C3%A2mb%C4%83t%C4%83')
) v(ordine, text, sursa, link)
where not exists (select 1 from public.stiai_ca);

-- ---------------------------------------------------------
-- Programul și voturile
-- ---------------------------------------------------------
create table if not exists public.citate_program (
  tura     bigint primary key,
  citat_id bigint not null references public.citate (id) on delete cascade,
  pus_la   timestamptz not null default now()
);
create table if not exists public.stiai_ca_program (
  tura    bigint primary key,
  fapt_id bigint not null references public.stiai_ca (id) on delete cascade,
  pus_la  timestamptz not null default now()
);
create table if not exists public.citate_voturi (
  citat_id   bigint not null references public.citate (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  vot        smallint not null check (vot in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (citat_id, user_id)
);
create table if not exists public.stiai_ca_voturi (
  fapt_id    bigint not null references public.stiai_ca (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  vot        smallint not null check (vot in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (fapt_id, user_id)
);
alter table public.citate_program enable row level security;
alter table public.stiai_ca_program enable row level security;
alter table public.citate_voturi enable row level security;
alter table public.stiai_ca_voturi enable row level security;
drop policy if exists citate_program_profesor on public.citate_program;
create policy citate_program_profesor on public.citate_program for select using (public.is_admin_user());
drop policy if exists stiai_ca_program_profesor on public.stiai_ca_program;
create policy stiai_ca_program_profesor on public.stiai_ca_program for select using (public.is_admin_user());
drop policy if exists citate_voturi_ale_mele on public.citate_voturi;
create policy citate_voturi_ale_mele on public.citate_voturi for select
  using (user_id = auth.uid() or public.is_admin_user());
drop policy if exists stiai_ca_voturi_ale_mele on public.stiai_ca_voturi;
create policy stiai_ca_voturi_ale_mele on public.stiai_ca_voturi for select
  using (user_id = auth.uid() or public.is_admin_user());

-- funcția din 0128 nu mai e folosită
drop function if exists public.citatul_acum();

-- ---------------------------------------------------------
-- Numele tabelelor pentru un fel de bilet ('citat' ori 'stiai')
-- ---------------------------------------------------------
create or replace function public._bilet_tabele(p_tip text,
  out ti text, out tp text, out tv text, out col text)
language plpgsql immutable set search_path = public as $$
begin
  if p_tip = 'citat' then ti := 'citate'; col := 'citat_id';
  elsif p_tip = 'stiai' then ti := 'stiai_ca'; col := 'fapt_id';
  else raise exception 'Fel de bilet necunoscut: %', p_tip;
  end if;
  tp := ti || '_program'; tv := ti || '_voturi';
end $$;

-- tura de acum și ora la care se schimbă
create or replace function public._bilet_tura(p_tip text, out tura bigint, out schimba_la timestamptz)
language plpgsql stable set search_path = public as $$
declare
  l  timestamp := now() at time zone 'Europe/Bucharest';
  h  int := extract(hour from l)::int;
  zi int := l::date - date '2026-01-01';
  z  timestamp := date_trunc('day', l);
begin
  if p_tip = 'citat' then
    tura := zi * 6 + h / 4;
    schimba_la := (z + make_interval(hours => (h / 4 + 1) * 4)) at time zone 'Europe/Bucharest';
  elsif h < 6 then
    tura := (zi - 1) * 3 + 2; schimba_la := (z + interval '6 hours') at time zone 'Europe/Bucharest';
  elsif h < 14 then
    tura := zi * 3;           schimba_la := (z + interval '14 hours') at time zone 'Europe/Bucharest';
  elsif h < 19 then
    tura := zi * 3 + 1;       schimba_la := (z + interval '19 hours') at time zone 'Europe/Bucharest';
  else
    tura := zi * 3 + 2;       schimba_la := (z + interval '30 hours') at time zone 'Europe/Bucharest';
  end if;
end $$;

-- care urmează: după ordinea `p_dupa` (dacă e dată), altfel după cel din tura de dinainte
drop function if exists public._bilet_alege(text, bigint, bigint);
create or replace function public._bilet_alege(p_tip text, p_tura bigint, p_dupa int default null)
returns bigint
language plpgsql security definer set search_path = public as $$
declare t record; v_ord int := p_dupa; v_id bigint; n int;
begin
  select * into t from public._bilet_tabele(p_tip);
  if v_ord is null then
    execute format('select i.ordine from public.%I p join public.%I i on i.id = p.%I
                    where p.tura < $1 order by p.tura desc limit 1', t.tp, t.ti, t.col)
      into v_ord using p_tura;
  end if;
  if v_ord is not null then
    execute format('select id from public.%I where activ and ordine > $1 order by ordine limit 1', t.ti)
      into v_id using v_ord;
    if v_id is null then
      execute format('select id from public.%I where activ order by ordine limit 1', t.ti) into v_id;
    end if;
    return v_id;
  end if;
  -- nimic pus până acum: de unde ajunsese programul vechi (al „Știai că…”, din pagină)
  execute format('select count(*) from public.%I where activ', t.ti) into n;
  if n = 0 then return null; end if;
  execute format('select id from public.%I where activ order by ordine offset $1 limit 1', t.ti)
    into v_id using (((p_tura + case when p_tip = 'stiai' then 61362 else 0 end) % n) + n) % n;
  return v_id;
end $$;

-- biletul, cu voturile lui
create or replace function public._bilet_json(p_tip text, p_id bigint, p_schimba_la timestamptz)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare t record; r jsonb; sus int; jos int; meu smallint;
begin
  select * into t from public._bilet_tabele(p_tip);
  execute format('select to_jsonb(i) - ''created_at'' - ''activ'' from public.%I i where id = $1', t.ti)
    into r using p_id;
  if r is null then return null; end if;
  execute format('select count(*) filter (where vot = 1), count(*) filter (where vot = -1),
                         max(vot) filter (where user_id = auth.uid())
                  from public.%I where %I = $1', t.tv, t.col)
    into sus, jos, meu using p_id;
  return r || jsonb_build_object('tip', p_tip, 'schimba_la', p_schimba_la,
                                 'sus', sus, 'jos', jos, 'votul_meu', meu);
end $$;

-- ---------------------------------------------------------
-- Ce e acum pe bilet (oricine)
-- ---------------------------------------------------------
create or replace function public.bilet_acum(p_tip text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare t record; tu record; v_id bigint;
begin
  select * into t from public._bilet_tabele(p_tip);
  select * into tu from public._bilet_tura(p_tip);
  execute format('select %I from public.%I where tura = $1', t.col, t.tp) into v_id using tu.tura;
  if v_id is null then
    -- doi care deschid pagina deodată nu pun două bilete diferite în aceeași tură
    perform pg_advisory_xact_lock(hashtext('bilet:' || p_tip));
    execute format('select %I from public.%I where tura = $1', t.col, t.tp) into v_id using tu.tura;
    if v_id is null then
      v_id := public._bilet_alege(p_tip, tu.tura);
      if v_id is null then return null; end if;
      execute format('insert into public.%I (tura, %I) values ($1, $2)', t.tp, t.col) using tu.tura, v_id;
    end if;
  end if;
  return public._bilet_json(p_tip, v_id, tu.schimba_la);
end $$;

-- ---------------------------------------------------------
-- Votul (cine e în cont): același buton a doua oară îl retrage
-- ---------------------------------------------------------
create or replace function public.voteaza_bilet(p_tip text, p_id bigint, p_vot smallint)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare t record; v_vechi smallint;
begin
  if auth.uid() is null then raise exception 'Intră în cont ca să votezi.' using errcode = '28000'; end if;
  if p_vot not in (-1, 1) then raise exception 'Vot greșit.'; end if;
  select * into t from public._bilet_tabele(p_tip);
  execute format('select vot from public.%I where %I = $1 and user_id = auth.uid()', t.tv, t.col)
    into v_vechi using p_id;
  if v_vechi = p_vot then
    execute format('delete from public.%I where %I = $1 and user_id = auth.uid()', t.tv, t.col) using p_id;
  else
    execute format('insert into public.%I (%I, user_id, vot) values ($1, auth.uid(), $2)
                    on conflict (%I, user_id) do update set vot = excluded.vot, created_at = now()',
                   t.tv, t.col, t.col) using p_id, p_vot;
  end if;
  return public._bilet_json(p_tip, p_id, (select schimba_la from public._bilet_tura(p_tip)));
end $$;

-- ---------------------------------------------------------
-- Profesorul: 'pastreaza' (👍, a doua oară îl desface), 'scoate' (👎: îl șterge
-- și pune pe loc altul), 'urmatorul' (↻), 'readu' (Anulează după „scoate”,
-- cu rândul șters în p_rand)
-- ---------------------------------------------------------
create or replace function public.bilet_admin(p_tip text, p_act text, p_id bigint, p_rand jsonb default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare t record; tu record; v_scos jsonb; v_id bigint; v_nou bigint; v_ord int; r jsonb;
begin
  if not public.is_admin_user() then raise exception 'Doar profesorul.' using errcode = '42501'; end if;
  select * into t from public._bilet_tabele(p_tip);
  select * into tu from public._bilet_tura(p_tip);
  perform pg_advisory_xact_lock(hashtext('bilet:' || p_tip));

  if p_act = 'pastreaza' then
    execute format('update public.%I set pastrat = not pastrat where id = $1', t.ti) using p_id;
    return public._bilet_json(p_tip, p_id, tu.schimba_la);

  elsif p_act = 'scoate' then
    execute format('select to_jsonb(i) from public.%I i where id = $1', t.ti) into v_scos using p_id;
    execute format('select %I from public.%I where tura = $1', t.col, t.tp) into v_id using tu.tura;
    execute format('delete from public.%I where id = $1', t.ti) using p_id;   -- programul și voturile pleacă odată cu el
    -- era cel de acum: îi ia locul cel de după el
    if v_id = p_id and v_scos is not null then
      v_nou := public._bilet_alege(p_tip, tu.tura, (v_scos ->> 'ordine')::int);
      if v_nou is not null then
        execute format('insert into public.%I (tura, %I) values ($1, $2)
                        on conflict (tura) do update set %I = excluded.%I, pus_la = now()',
                       t.tp, t.col, t.col, t.col) using tu.tura, v_nou;
      end if;
    end if;
    r := public.bilet_acum(p_tip);
    return coalesce(r, '{}'::jsonb) || jsonb_build_object('scos', v_scos);

  elsif p_act = 'urmatorul' then
    execute format('select %I from public.%I where tura = $1', t.col, t.tp) into v_id using tu.tura;
    execute format('select ordine from public.%I where id = $1', t.ti) into v_ord using coalesce(v_id, p_id);
    v_nou := public._bilet_alege(p_tip, tu.tura, v_ord);
    if v_nou is null then return public.bilet_acum(p_tip); end if;
    execute format('insert into public.%I (tura, %I) values ($1, $2)
                    on conflict (tura) do update set %I = excluded.%I, pus_la = now()',
                   t.tp, t.col, t.col, t.col) using tu.tura, v_nou;
    return public._bilet_json(p_tip, v_nou, tu.schimba_la);

  elsif p_act = 'readu' then
    if p_rand is null then raise exception 'Lipsește rândul de pus înapoi.'; end if;
    execute format('insert into public.%I overriding system value
                    select * from jsonb_populate_record(null::public.%I, $1)
                    on conflict do nothing', t.ti, t.ti) using p_rand;
    v_id := (p_rand ->> 'id')::bigint;
    execute format('insert into public.%I (tura, %I) values ($1, $2)
                    on conflict (tura) do update set %I = excluded.%I, pus_la = now()',
                   t.tp, t.col, t.col, t.col) using tu.tura, v_id;
    return public._bilet_json(p_tip, v_id, tu.schimba_la);
  end if;
  raise exception 'Acțiune necunoscută: %', p_act;
end $$;

revoke all on function public._bilet_tabele(text) from public, anon, authenticated;
revoke all on function public._bilet_tura(text) from public, anon, authenticated;
revoke all on function public._bilet_alege(text, bigint, int) from public, anon, authenticated;
revoke all on function public._bilet_json(text, bigint, timestamptz) from public, anon, authenticated;
revoke all on function public.bilet_acum(text) from public;
revoke all on function public.voteaza_bilet(text, bigint, smallint) from public, anon;
revoke all on function public.bilet_admin(text, text, bigint, jsonb) from public, anon;
grant execute on function public.bilet_acum(text) to anon, authenticated;
grant execute on function public.voteaza_bilet(text, bigint, smallint) to authenticated;
grant execute on function public.bilet_admin(text, text, bigint, jsonb) to authenticated;

-- Cinci citate nu încap în colțul bannerului nici pe două rânduri, cu literă mică
-- (prea lungi împreună cu autorul ori cu un autor foarte lung): rămân în bază, dar
-- nu se pun pe site.
update public.citate set activ = false where ordine in (214, 268, 476, 627, 731);
