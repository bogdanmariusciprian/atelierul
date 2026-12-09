-- =========================================================
-- PAROLA CATALOGULUI.
--
-- Pe 9 dec. 2026 profesorul a cerut o parolă pe catalog (/comunitate/catalog/),
-- pe care s-o pună el, ca admin, cerută din nou din 10 în 10 minute, ținută
-- în bază „ca să avem securitate”.
--
-- - Parola stă aici doar ca hash bcrypt (pgcrypto), niciodată în clar. Nici
--   pagina, nici altcineva nu citește tabelul: doar funcțiile de mai jos.
-- - Cu parola bună, sesiunea din cont (session_id din JWT, adică acel
--   browser) e deschisă `minute` minute (10, la început). Pe alt calculator,
--   ori în alt browser, se cere din nou.
-- - Cât sesiunea e închisă, baza nu dă și nu primește nimic din catalog_note
--   și catalog_note_copii, nici dacă ești în contul profesorului: politicile
--   cheamă catalog_deschis(), care spune limpede „închis cu parolă”.
-- - După ora de închidere mai sunt 2 minute în care o salvare pornită
--   înainte ajunge în cont; pagina se închide la ora ei.
-- - Parola greșită de 5 ori în 15 minute: încă 15 minute nu se mai încearcă.
-- Fără rând în catalog_parola, catalogul merge ca până acum, doar cu contul.
-- Cuprins în română, nume în engleză (unde sunt).
-- =========================================================

create table public.catalog_parola (
  id         int primary key default 1 check (id = 1),
  hash       text        not null,
  minute     int         not null default 10 check (minute between 1 and 240),
  schimbata  timestamptz not null default now()
);

create table public.catalog_deblocari (
  sesiune     uuid primary key,
  utilizator  uuid        not null references auth.users (id) on delete cascade,
  inchide_la  timestamptz not null,
  facut       timestamptz not null default now()
);

create table public.catalog_parola_incercari (
  id          bigint generated always as identity primary key,
  utilizator  uuid        not null,
  la          timestamptz not null default now(),
  reusita     boolean     not null
);
create index catalog_parola_incercari_cine on public.catalog_parola_incercari (utilizator, la desc);

alter table public.catalog_parola enable row level security;
alter table public.catalog_deblocari enable row level security;
alter table public.catalog_parola_incercari enable row level security;
revoke all on public.catalog_parola, public.catalog_deblocari, public.catalog_parola_incercari from public, anon, authenticated;

-- Sesiunea din cont a cererii (un browser, un dispozitiv).
create or replace function public.catalog_sesiune()
returns uuid
language sql
stable
set search_path = public
as $$
  select nullif(auth.jwt() ->> 'session_id', '')::uuid;
$$;

-- Pentru politici: adevărat dacă e adminul și catalogul e deschis în această
-- sesiune (ori nu are parolă); fals pentru ceilalți; eroare „închis cu parolă”
-- pentru admin, când trebuie parola, ca pagina să știe de ce nu primește nimic.
create or replace function public.catalog_deschis()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin_user() then
    return false;
  end if;
  if not exists (select 1 from public.catalog_parola) then
    return true;
  end if;
  if exists (
    select 1 from public.catalog_deblocari d
    where d.sesiune = public.catalog_sesiune()
      and d.utilizator = auth.uid()
      and d.inchide_la + interval '2 minutes' > now()
  ) then
    return true;
  end if;
  raise exception 'Catalogul e închis cu parolă.' using errcode = 'P0001', hint = 'catalog_blocat';
end;
$$;

drop policy "catalog note: adminul citeste" on public.catalog_note;
drop policy "catalog note: adminul scrie" on public.catalog_note;
drop policy "catalog note: adminul schimba" on public.catalog_note;
create policy "catalog note: adminul citeste, cu catalogul deschis"
  on public.catalog_note for select to authenticated
  using (public.catalog_deschis());
create policy "catalog note: adminul scrie, cu catalogul deschis"
  on public.catalog_note for insert to authenticated
  with check (public.catalog_deschis());
create policy "catalog note: adminul schimba, cu catalogul deschis"
  on public.catalog_note for update to authenticated
  using (public.catalog_deschis())
  with check (public.catalog_deschis());

drop policy "catalog copii: adminul citeste" on public.catalog_note_copii;
drop policy "catalog copii: adminul pune" on public.catalog_note_copii;
create policy "catalog copii: adminul citeste, cu catalogul deschis"
  on public.catalog_note_copii for select to authenticated
  using (public.catalog_deschis());
create policy "catalog copii: adminul pune, cu catalogul deschis"
  on public.catalog_note_copii for insert to authenticated
  with check (public.catalog_deschis());

-- Verifică parola, cu limita de încercări; ține minte încercarea.
-- {ok} ori {ok:false, motiv:'gresita', ramase} ori {ok:false, motiv:'asteapta', asteapta (secunde)}.
create or replace function public.catalog_parola_verifica(p_parola text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions
as $$
declare
  v_cine uuid := auth.uid();
  v_hash text;
  v_din timestamptz;
  v_gresite timestamptz[];
begin
  select hash into v_hash from public.catalog_parola where id = 1;
  if v_hash is null then
    return jsonb_build_object('ok', true);
  end if;
  delete from public.catalog_parola_incercari where la < now() - interval '2 days';
  select greatest(now() - interval '15 minutes', coalesce(max(la), '-infinity'))
    into v_din
    from public.catalog_parola_incercari where utilizator = v_cine and reusita;
  select array_agg(la order by la desc) into v_gresite
    from (select la from public.catalog_parola_incercari
          where utilizator = v_cine and not reusita and la > v_din
          order by la desc limit 5) x;
  if coalesce(array_length(v_gresite, 1), 0) >= 5 then
    return jsonb_build_object('ok', false, 'motiv', 'asteapta',
      'asteapta', ceil(extract(epoch from (v_gresite[5] + interval '15 minutes' - now())))::int);
  end if;
  if coalesce(p_parola, '') <> '' and crypt(p_parola, v_hash) = v_hash then
    insert into public.catalog_parola_incercari (utilizator, la, reusita) values (v_cine, clock_timestamp(), true);
    return jsonb_build_object('ok', true);
  end if;
  insert into public.catalog_parola_incercari (utilizator, la, reusita) values (v_cine, clock_timestamp(), false);
  return jsonb_build_object('ok', false, 'motiv', 'gresita',
    'ramase', greatest(0, 4 - coalesce(array_length(v_gresite, 1), 0)));
end;
$$;

-- Deschide catalogul în această sesiune, pentru `minute` minute de acum.
create or replace function public.catalog_deschide_sesiunea()
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_min int;
  v_ses uuid := public.catalog_sesiune();
begin
  select minute into v_min from public.catalog_parola where id = 1;
  if v_min is null then
    return jsonb_build_object('ok', true, 'are', false);
  end if;
  if v_ses is null then
    raise exception 'Sesiunea din cont nu se poate recunoaște; intră din nou în cont.';
  end if;
  delete from public.catalog_deblocari where inchide_la < now() - interval '1 day';
  insert into public.catalog_deblocari (sesiune, utilizator, inchide_la)
    values (v_ses, auth.uid(), now() + make_interval(mins => v_min))
    on conflict (sesiune) do update set utilizator = excluded.utilizator, inchide_la = excluded.inchide_la, facut = now();
  return jsonb_build_object('ok', true, 'are', true, 'minute', v_min, 'ramase', v_min * 60);
end;
$$;

-- Cum stă catalogul pentru sesiunea de acum: are parolă? cât mai e deschis?
create or replace function public.catalog_lacat()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_p public.catalog_parola;
  v_la timestamptz;
begin
  if not public.is_admin_user() then
    raise exception 'Catalogul e doar al profesorului.';
  end if;
  select * into v_p from public.catalog_parola where id = 1;
  if v_p.id is null then
    return jsonb_build_object('are', false);
  end if;
  select inchide_la into v_la from public.catalog_deblocari
    where sesiune = public.catalog_sesiune() and utilizator = auth.uid();
  return jsonb_build_object('are', true, 'minute', v_p.minute, 'schimbata', v_p.schimbata,
    'ramase', greatest(0, coalesce(floor(extract(epoch from (v_la - now()))), 0))::int);
end;
$$;

-- Parola scrisă pe ecranul catalogului.
create or replace function public.catalog_deschide(p_parola text)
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
    raise exception 'Catalogul e doar al profesorului.';
  end if;
  v := public.catalog_parola_verifica(p_parola);
  if not (v ->> 'ok')::boolean then
    return v;
  end if;
  return public.catalog_deschide_sesiunea();
end;
$$;

-- „Închide catalogul acum”: din acest moment cere parola (o salvare pornită
-- chiar înainte mai are cele 2 minute).
create or replace function public.catalog_inchide()
returns void
language sql
volatile
security definer
set search_path = public
as $$
  update public.catalog_deblocari set inchide_la = least(inchide_la, now())
  where sesiune = public.catalog_sesiune() and utilizator = auth.uid() and public.is_admin_user();
$$;

-- Pune ori schimbă parola. Dacă există una, trebuie scrisă întâi (p_veche).
-- Celelalte sesiuni deschise se închid; aceasta rămâne deschisă, de acum.
create or replace function public.catalog_parola_pune(p_veche text, p_noua text, p_minute int default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions
as $$
declare
  v jsonb;
  v_min int;
begin
  if not public.is_admin_user() then
    raise exception 'Doar profesorul pune parola catalogului.';
  end if;
  if char_length(coalesce(p_noua, '')) < 4 then
    return jsonb_build_object('ok', false, 'motiv', 'scurta');
  end if;
  if char_length(p_noua) > 200 then
    return jsonb_build_object('ok', false, 'motiv', 'lunga');
  end if;
  if p_minute is not null and (p_minute < 1 or p_minute > 240) then
    return jsonb_build_object('ok', false, 'motiv', 'minute');
  end if;
  v := public.catalog_parola_verifica(p_veche);
  if not (v ->> 'ok')::boolean then
    return v;
  end if;
  select minute into v_min from public.catalog_parola where id = 1;
  v_min := coalesce(p_minute, v_min, 10);
  insert into public.catalog_parola (id, hash, minute, schimbata)
    values (1, crypt(p_noua, gen_salt('bf', 10)), v_min, now())
    on conflict (id) do update set hash = excluded.hash, minute = excluded.minute, schimbata = now();
  delete from public.catalog_deblocari where sesiune is distinct from public.catalog_sesiune();
  return public.catalog_deschide_sesiunea();
end;
$$;

-- Scoate parola (cu parola de acum): catalogul se deschide iar doar cu contul.
create or replace function public.catalog_parola_scoate(p_veche text)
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
    raise exception 'Doar profesorul scoate parola catalogului.';
  end if;
  v := public.catalog_parola_verifica(p_veche);
  if not (v ->> 'ok')::boolean then
    return v;
  end if;
  delete from public.catalog_parola where id = 1;
  delete from public.catalog_deblocari;
  return jsonb_build_object('ok', true, 'are', false);
end;
$$;

-- După câte minute se cere din nou parola. Doar cu catalogul deschis în
-- această sesiune; ora de închidere de acum nu se mută mai târziu.
create or replace function public.catalog_parola_minute(p_minute int)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_la timestamptz;
begin
  if p_minute is null or p_minute < 1 or p_minute > 240 then
    return jsonb_build_object('ok', false, 'motiv', 'minute');
  end if;
  if not public.catalog_deschis() then
    raise exception 'Catalogul e doar al profesorului.';
  end if;
  update public.catalog_parola set minute = p_minute where id = 1;
  update public.catalog_deblocari set inchide_la = least(inchide_la, now() + make_interval(mins => p_minute))
    where sesiune = public.catalog_sesiune() and utilizator = auth.uid()
    returning inchide_la into v_la;
  return jsonb_build_object('ok', true, 'minute', p_minute,
    'ramase', greatest(0, coalesce(floor(extract(epoch from (v_la - now()))), 0))::int);
end;
$$;

revoke all on function public.catalog_sesiune() from public, anon;
revoke all on function public.catalog_parola_verifica(text) from public, anon, authenticated;
revoke all on function public.catalog_deschide_sesiunea() from public, anon, authenticated;
revoke all on function public.catalog_deschis() from public, anon;
revoke all on function public.catalog_lacat() from public, anon;
revoke all on function public.catalog_deschide(text) from public, anon;
revoke all on function public.catalog_inchide() from public, anon;
revoke all on function public.catalog_parola_pune(text, text, int) from public, anon;
revoke all on function public.catalog_parola_scoate(text) from public, anon;
revoke all on function public.catalog_parola_minute(int) from public, anon;
grant execute on function public.catalog_sesiune() to authenticated;
grant execute on function public.catalog_deschis() to authenticated;
grant execute on function public.catalog_lacat() to authenticated;
grant execute on function public.catalog_deschide(text) to authenticated;
grant execute on function public.catalog_inchide() to authenticated;
grant execute on function public.catalog_parola_pune(text, text, int) to authenticated;
grant execute on function public.catalog_parola_scoate(text) to authenticated;
grant execute on function public.catalog_parola_minute(int) to authenticated;
