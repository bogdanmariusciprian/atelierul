-- =========================================================
-- Migrarea 0138: LĂCĂȚELELE COLOANELOR DIN CATALOG.
--
-- Pe 15 dec. 2026 profesorul a cerut ca unele coloane (evaluări) din catalog
-- (/comunitate/catalog/) să poată fi încuiate „cu un lăcățel”, ca să nu le
-- schimbe ori să nu le șteargă din greșeală: alt cod decât parola
-- catalogului, de 6 cifre, cu primele două cifre arătate în Setări.
--
-- - Coloana are lacăt când evaluarea ei are "lacat": true în
--   catalog_note.date; ține de catalog, deci se vede pe orice dispozitiv.
-- - Codul stă doar ca hash bcrypt, în catalog_lacate_cod, cu primele două
--   cifre alături (`inceput`). Nici pagina, nici altcineva nu citește
--   tabelul: doar funcțiile de mai jos.
-- - Cu codul bun, coloanele alese se deschid în sesiunea din cont (acel
--   browser), pentru cel mult 12 ore. Pagina le socotește închise la fiecare
--   deschidere ori reîncărcare și le închide la cerere. Ce s-a pornit
--   înainte de închidere mai are 2 minute să ajungă în cont.
-- - Triggerul catalog_note_lacate oprește orice schimbare a unei coloane cu
--   lacătul închis: titlul, data, felul, punctajul, punctele clasei,
--   observațiile cu semn ale evaluării, notele (cu tot ce e în spatele lor)
--   și lacătul însuși. Rămân libere: starea „În catalog”, bulinele de
--   observații, îngroșarea notelor, etichetele colorate și lățimea coloanei.
--   Elevii unei clase cu o asemenea coloană nu se pot scoate din catalog;
--   numele lor, băiat/fată și observațiile lor se schimbă ca înainte.
-- - Codul greșit de 5 ori în 15 minute: încă 15 minute nu se mai încearcă.
-- Fără cod pus, triggerul nu oprește nimic. Migrarea doar adaugă (tabele,
-- funcții, trigger); se poate rula de mai multe ori.
-- Cuprins în română, nume în engleză (unde sunt).
-- =========================================================

create table if not exists public.catalog_lacate_cod (
  id        int primary key default 1 check (id = 1),
  hash      text,
  inceput   text check (inceput is null or inceput ~ '^[0-9]{2}$'),
  schimbat  timestamptz not null default now()
);

create table if not exists public.catalog_lacate_incercari (
  id          bigint generated always as identity primary key,
  utilizator  uuid        not null,
  la          timestamptz not null default now(),
  reusita     boolean     not null
);
create index if not exists catalog_lacate_incercari_cine on public.catalog_lacate_incercari (utilizator, la desc);

create table if not exists public.catalog_coloane_deschise (
  sesiune     uuid        not null,
  ev          text        not null,
  utilizator  uuid        not null,
  facut       timestamptz not null default now(),
  pana_la     timestamptz not null,
  primary key (sesiune, ev)
);

alter table public.catalog_lacate_cod enable row level security;
alter table public.catalog_lacate_incercari enable row level security;
alter table public.catalog_coloane_deschise enable row level security;
revoke all on public.catalog_lacate_cod, public.catalog_lacate_incercari, public.catalog_coloane_deschise from public, anon, authenticated;

-- O notă, fără ce rămâne liber sub lacăt: starea „În catalog” (cat,
-- catInainte), bulina fixată (obsFix) și îngroșarea (stil). La „Mai multe
-- note”, la fel la fiecare notă din listă, luate după id (ordinea lor din
-- listă nu contează).
create or replace function public.catalog_nota_sub_lacat(p_n jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select case
    when p_n is null or jsonb_typeof(p_n) <> 'object' then p_n
    else (p_n - array['cat', 'catInainte', 'obsFix', 'stil'])
      || case when jsonb_typeof(p_n -> 'lista') = 'array' then jsonb_build_object('lista', (
           select coalesce(jsonb_agg(case when jsonb_typeof(x) = 'object' then x - array['cat', 'catInainte', 'stil'] else x end
                                     order by x ->> 'id'), '[]'::jsonb)
             from jsonb_array_elements(p_n -> 'lista') x))
         else '{}'::jsonb end
  end;
$$;

-- Coloana p_ev din clasa p_cl, cum trebuie să rămână cât are lacătul închis:
-- evaluarea (fără bulinele la vedere, etichete și lățime) și notele ei
-- nevide, pe elevi.
create or replace function public.catalog_coloana_sub_lacat(p_cl jsonb, p_ev text)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select jsonb_build_object(
    'ev', (select e - array['obsVizibile', 'et', 'lat', 'rup']
             from jsonb_array_elements(case when jsonb_typeof(p_cl -> 'evaluari') = 'array' then p_cl -> 'evaluari' else '[]'::jsonb end) e
            where jsonb_typeof(e) = 'object' and e ->> 'id' = p_ev
            limit 1),
    'note', (select coalesce(jsonb_object_agg(t.k, t.n), '{}'::jsonb)
               from (select j.k, public.catalog_nota_sub_lacat(j.v) as n
                       from jsonb_each(case when jsonb_typeof(p_cl -> 'note' -> p_ev) = 'object' then p_cl -> 'note' -> p_ev else '{}'::jsonb end) as j(k, v)) t
              where t.n is not null and t.n not in ('{}'::jsonb, 'null'::jsonb)));
$$;

-- Coloana e deschisă cu codul în sesiunea din cont a cererii (cu 2 minute
-- de grație după ora ei, pentru o salvare pornită înainte).
create or replace function public.catalog_coloana_e_deschisa(p_ev text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.catalog_coloane_deschise d
     where d.sesiune = public.catalog_sesiune()
       and d.utilizator = auth.uid()
       and d.ev = p_ev
       and d.pana_la + interval '2 minutes' > now());
$$;

-- Paza: o schimbare a catalogului venită din pagină nu trece dacă atinge o
-- coloană cu lacătul închis ori scoate un elev dintr-o clasă cu asemenea
-- coloană. Eroarea poartă hint = 'catalog_coloana_blocata' și, în detail,
-- coloanele de deschis (id-uri despărțite prin virgulă).
create or replace function public.catalog_note_lacate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cl      jsonb;
  v_nou     jsonb;
  v_ev      jsonb;
  v_id      text;
  v_inchise text[];
begin
  if coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;
  if new.date is not distinct from old.date then
    return new;
  end if;
  if not exists (select 1 from public.catalog_lacate_cod where id = 1 and hash is not null) then
    return new;
  end if;
  for v_cl in
    select c from jsonb_array_elements(case when jsonb_typeof(old.date -> 'clase') = 'array' then old.date -> 'clase' else '[]'::jsonb end) c
  loop
    v_inchise := '{}';
    v_nou := null;
    for v_ev in
      select e from jsonb_array_elements(case when jsonb_typeof(v_cl -> 'evaluari') = 'array' then v_cl -> 'evaluari' else '[]'::jsonb end) e
       where jsonb_typeof(e) = 'object' and e -> 'lacat' = 'true'::jsonb
    loop
      v_id := v_ev ->> 'id';
      if public.catalog_coloana_e_deschisa(v_id) then
        continue;
      end if;
      v_inchise := v_inchise || v_id;
      if v_nou is null then
        select c into v_nou
          from jsonb_array_elements(case when jsonb_typeof(new.date -> 'clase') = 'array' then new.date -> 'clase' else '[]'::jsonb end) c
         where c ->> 'id' = v_cl ->> 'id'
         limit 1;
      end if;
      if v_nou is null
         or public.catalog_coloana_sub_lacat(v_nou, v_id) is distinct from public.catalog_coloana_sub_lacat(v_cl, v_id) then
        raise exception 'Coloana „%” are lacăt: nu se schimbă fără codul lacătelor.', coalesce(v_ev ->> 'titlu', v_id)
          using errcode = 'P0001', hint = 'catalog_coloana_blocata', detail = v_id;
      end if;
    end loop;
    if cardinality(v_inchise) > 0 then
      perform 1
         from jsonb_array_elements(case when jsonb_typeof(v_cl -> 'elevi') = 'array' then v_cl -> 'elevi' else '[]'::jsonb end) s
        where not exists (
          select 1 from jsonb_array_elements(case when jsonb_typeof(v_nou -> 'elevi') = 'array' then v_nou -> 'elevi' else '[]'::jsonb end) t
           where t ->> 'id' = s ->> 'id');
      if found then
        raise exception 'În clasa % sunt coloane cu lacăt: elevii ei nu se scot din catalog fără codul lacătelor.', coalesce(v_cl ->> 'nume', '')
          using errcode = 'P0001', hint = 'catalog_coloana_blocata', detail = array_to_string(v_inchise, ',');
      end if;
    end if;
  end loop;
  return new;
end;
$$;

create or replace trigger catalog_note_lacate
  before update on public.catalog_note
  for each row execute function public.catalog_note_lacate();

-- Verifică codul, cu limita de încercări; ține minte încercarea.
-- {ok} ori {ok:false, motiv:'gresit', ramase} ori {ok:false, motiv:'asteapta',
-- asteapta (secunde)} ori {ok:false, motiv:'fara'} (nu e pus niciun cod).
create or replace function public.catalog_lacate_verifica(p_cod text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions
as $$
declare
  v_cine    uuid := auth.uid();
  v_hash    text;
  v_din     timestamptz;
  v_gresite timestamptz[];
begin
  select hash into v_hash from public.catalog_lacate_cod where id = 1;
  if v_hash is null then
    return jsonb_build_object('ok', false, 'motiv', 'fara');
  end if;
  select greatest(now() - interval '15 minutes', coalesce(max(la), '-infinity'))
    into v_din
    from public.catalog_lacate_incercari where utilizator = v_cine and reusita;
  select array_agg(la order by la desc) into v_gresite
    from (select la from public.catalog_lacate_incercari
           where utilizator = v_cine and not reusita and la > v_din
           order by la desc limit 5) x;
  if coalesce(array_length(v_gresite, 1), 0) >= 5 then
    return jsonb_build_object('ok', false, 'motiv', 'asteapta',
      'asteapta', ceil(extract(epoch from (v_gresite[5] + interval '15 minutes' - now())))::int);
  end if;
  if coalesce(p_cod, '') ~ '^[0-9]{6}$' and crypt(p_cod, v_hash) = v_hash then
    insert into public.catalog_lacate_incercari (utilizator, la, reusita) values (v_cine, clock_timestamp(), true);
    return jsonb_build_object('ok', true);
  end if;
  insert into public.catalog_lacate_incercari (utilizator, la, reusita) values (v_cine, clock_timestamp(), false);
  return jsonb_build_object('ok', false, 'motiv', 'gresit',
    'ramase', greatest(0, 4 - coalesce(array_length(v_gresite, 1), 0)));
end;
$$;

-- Dovada pentru schimbarea ori scoaterea codului: codul de acum ('cod') ori,
-- pentru un cod uitat, parola catalogului ('parola'; fără parolă pusă,
-- ajunge contul profesorului).
create or replace function public.catalog_lacate_dovada(p_veche text, p_fel text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if p_fel = 'parola' then
    return public.catalog_parola_verifica(p_veche);
  end if;
  return public.catalog_lacate_verifica(p_veche);
end;
$$;

-- Cum stau lacătele: e pus codul? cu ce cifre începe? ce coloane sunt
-- deschise acum în această sesiune și câte secunde mai au?
create or replace function public.catalog_lacate_stare()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v public.catalog_lacate_cod;
begin
  if not public.is_admin_user() then
    raise exception 'Catalogul e doar al profesorului.';
  end if;
  select * into v from public.catalog_lacate_cod where id = 1;
  return jsonb_build_object(
    'are', v.hash is not null,
    'inceput', case when v.hash is not null then v.inceput end,
    'schimbat', v.schimbat,
    'deschise', coalesce((
      select jsonb_object_agg(d.ev, floor(extract(epoch from (d.pana_la - now())))::int)
        from public.catalog_coloane_deschise d
       where d.sesiune = public.catalog_sesiune() and d.utilizator = auth.uid() and d.pana_la > now()), '{}'::jsonb));
end;
$$;

-- Pune ori schimbă codul (6 cifre). Dacă e pus unul, cere dovada (codul de
-- acum ori, la p_fel = 'parola', parola catalogului). Nu poate fi chiar
-- parola catalogului.
create or replace function public.catalog_lacate_pune(p_veche text, p_cod text, p_fel text default 'cod')
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions
as $$
declare
  v     jsonb;
  v_par text;
begin
  if not public.is_admin_user() then
    raise exception 'Doar profesorul pune codul lacătelor.';
  end if;
  if coalesce(p_cod, '') !~ '^[0-9]{6}$' then
    return jsonb_build_object('ok', false, 'motiv', 'cifre');
  end if;
  if exists (select 1 from public.catalog_lacate_cod where id = 1 and hash is not null) then
    v := public.catalog_lacate_dovada(p_veche, p_fel);
    if not coalesce((v ->> 'ok')::boolean, false) then
      return v;
    end if;
  end if;
  select hash into v_par from public.catalog_parola where id = 1;
  if v_par is not null and crypt(p_cod, v_par) = v_par then
    return jsonb_build_object('ok', false, 'motiv', 'la_fel');
  end if;
  insert into public.catalog_lacate_cod (id, hash, inceput, schimbat)
    values (1, crypt(p_cod, gen_salt('bf', 10)), left(p_cod, 2), now())
    on conflict (id) do update set hash = excluded.hash, inceput = excluded.inceput, schimbat = now();
  return jsonb_build_object('ok', true, 'are', true, 'inceput', left(p_cod, 2));
end;
$$;

-- Scoate codul (cu dovada): de acum coloanele nu mai au lacăt (pagina scoate
-- semnul din date), iar coloanele deschise se închid.
create or replace function public.catalog_lacate_scoate(p_veche text, p_fel text default 'cod')
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v jsonb;
begin
  if not public.is_admin_user() then
    raise exception 'Doar profesorul scoate codul lacătelor.';
  end if;
  if not exists (select 1 from public.catalog_lacate_cod where id = 1 and hash is not null) then
    return jsonb_build_object('ok', true, 'are', false);
  end if;
  v := public.catalog_lacate_dovada(p_veche, p_fel);
  if not coalesce((v ->> 'ok')::boolean, false) then
    return v;
  end if;
  update public.catalog_lacate_cod set hash = null, inceput = null, schimbat = now() where id = 1;
  update public.catalog_coloane_deschise set pana_la = least(pana_la, now()) where pana_la > now();
  return jsonb_build_object('ok', true, 'are', false);
end;
$$;

-- Codul bun deschide coloanele p_evs în această sesiune, pentru 12 ore.
create or replace function public.catalog_coloane_deschide(p_evs text[], p_cod text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v     jsonb;
  v_ses uuid := public.catalog_sesiune();
begin
  if not public.is_admin_user() then
    raise exception 'Catalogul e doar al profesorului.';
  end if;
  if v_ses is null then
    raise exception 'Sesiunea din cont nu se poate recunoaște; intră din nou în cont.';
  end if;
  if coalesce(cardinality(p_evs), 0) = 0 or cardinality(p_evs) > 500 then
    return jsonb_build_object('ok', false, 'motiv', 'coloane');
  end if;
  v := public.catalog_lacate_verifica(p_cod);
  if not coalesce((v ->> 'ok')::boolean, false) then
    return v;
  end if;
  insert into public.catalog_coloane_deschise (sesiune, ev, utilizator, facut, pana_la)
    select distinct v_ses, x, auth.uid(), now(), now() + interval '12 hours'
      from unnest(p_evs) as x
     where x is not null and x <> ''
    on conflict (sesiune, ev) do update
      set utilizator = excluded.utilizator, facut = excluded.facut, pana_la = excluded.pana_la;
  return jsonb_build_object('ok', true, 'secunde', 43200);
end;
$$;

-- Închide în această sesiune coloanele p_evs (fără listă: toate).
create or replace function public.catalog_coloane_inchide(p_evs text[] default null)
returns void
language sql
volatile
security definer
set search_path = public
as $$
  update public.catalog_coloane_deschise set pana_la = least(pana_la, now())
   where sesiune = public.catalog_sesiune()
     and utilizator = auth.uid()
     and public.is_admin_user()
     and pana_la > now()
     and (p_evs is null or ev = any(p_evs));
$$;

revoke all on function public.catalog_nota_sub_lacat(jsonb) from public, anon;
revoke all on function public.catalog_coloana_sub_lacat(jsonb, text) from public, anon;
revoke all on function public.catalog_coloana_e_deschisa(text) from public, anon, authenticated;
revoke all on function public.catalog_note_lacate() from public, anon, authenticated;
revoke all on function public.catalog_lacate_verifica(text) from public, anon, authenticated;
revoke all on function public.catalog_lacate_dovada(text, text) from public, anon, authenticated;
revoke all on function public.catalog_lacate_stare() from public, anon;
revoke all on function public.catalog_lacate_pune(text, text, text) from public, anon;
revoke all on function public.catalog_lacate_scoate(text, text) from public, anon;
revoke all on function public.catalog_coloane_deschide(text[], text) from public, anon;
revoke all on function public.catalog_coloane_inchide(text[]) from public, anon;
grant execute on function public.catalog_lacate_stare() to authenticated;
grant execute on function public.catalog_lacate_pune(text, text, text) to authenticated;
grant execute on function public.catalog_lacate_scoate(text, text) to authenticated;
grant execute on function public.catalog_coloane_deschide(text[], text) to authenticated;
grant execute on function public.catalog_coloane_inchide(text[]) to authenticated;

notify pgrst, 'reload schema';
