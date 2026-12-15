-- =========================================================
-- Migrarea 0133: parola catalogului se cere după N minute FĂRĂ ACTIVITATE,
-- nu la N minute după ce ai scris-o (cerut pe 15 dec. 2026: „după 10 min de
-- inactivitate să ceară parola; dacă sunt activ, termenul se resetează”).
--
-- - Cât lucrezi în catalog (taste, clicuri, rotița ori mausul mișcat, cu pagina
--   pe ecran), pagina anunță baza cel mult o dată la 15 secunde, prin
--   catalog_activ(), iar ora de închidere a sesiunii se mută la acum + N minute.
--   Fila în spate ori ascunsă nu anunță nimic: se socotește inactivitate.
-- - Se prelungește doar o sesiune încă deschisă (ori trecută de ora ei de cel
--   mult 30 de secunde, cât poate întârzia un răspuns). Una închisă cu mâna
--   („Închide catalogul acum”, coloana `inchis`) nu se mai deschide fără parolă.
-- - `minute` (Setări → „Cere parola din nou după”) înseamnă de acum minute fără
--   activitate; schimbat, se socotește din clipa aceea.
-- - Rămâne tot ce era în 0130: parola la fiecare deschidere ori reîncărcare a
--   paginii, cele 2 minute în care o salvare pornită înainte încă ajunge în
--   cont, limita de încercări greșite.
-- Depinde de 0130. Se poate rula de mai multe ori.
-- =========================================================

alter table public.catalog_deblocari add column if not exists inchis boolean not null default false;

-- Deschide catalogul în această sesiune (după parola bună), pentru `minute` minute de acum.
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
  insert into public.catalog_deblocari (sesiune, utilizator, inchide_la, inchis)
    values (v_ses, auth.uid(), now() + make_interval(mins => v_min), false)
    on conflict (sesiune) do update
      set utilizator = excluded.utilizator, inchide_la = excluded.inchide_la, inchis = false, facut = now();
  return jsonb_build_object('ok', true, 'are', true, 'minute', v_min, 'ramase', v_min * 60);
end;
$$;

-- „Închide catalogul acum”: din acest moment cere parola (o salvare pornită
-- chiar înainte mai are cele 2 minute), iar lucrul de după nu-l mai prelungește.
create or replace function public.catalog_inchide()
returns void
language sql
volatile
security definer
set search_path = public
as $$
  update public.catalog_deblocari set inchide_la = least(inchide_la, now()), inchis = true
  where sesiune = public.catalog_sesiune() and utilizator = auth.uid() and public.is_admin_user();
$$;

-- Lucrezi în catalog: ora de închidere a sesiunii se mută la acum + `minute`.
-- {are:false} fără parolă; altfel {are:true, minute, ramase (secunde)}; ramase 0
-- înseamnă că sesiunea s-a închis între timp și pagina trebuie să ceară parola.
create or replace function public.catalog_activ()
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_min int;
  v_la  timestamptz;
begin
  if not public.is_admin_user() then
    raise exception 'Catalogul e doar al profesorului.';
  end if;
  select minute into v_min from public.catalog_parola where id = 1;
  if v_min is null then
    return jsonb_build_object('are', false);
  end if;
  update public.catalog_deblocari
     set inchide_la = greatest(inchide_la, now() + make_interval(mins => v_min))
   where sesiune = public.catalog_sesiune()
     and utilizator = auth.uid()
     and not inchis
     and inchide_la + interval '30 seconds' > now()
  returning inchide_la into v_la;
  return jsonb_build_object('are', true, 'minute', v_min,
    'ramase', greatest(0, coalesce(floor(extract(epoch from (v_la - now()))), 0))::int);
end;
$$;

-- După câte minute fără activitate se cere din nou parola. Doar cu catalogul
-- deschis în această sesiune; tocmai ai lucrat în el, deci se socotește de acum.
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
  update public.catalog_deblocari set inchide_la = now() + make_interval(mins => p_minute)
    where sesiune = public.catalog_sesiune() and utilizator = auth.uid()
      and not inchis and inchide_la + interval '30 seconds' > now()
    returning inchide_la into v_la;
  return jsonb_build_object('ok', true, 'minute', p_minute,
    'ramase', greatest(0, coalesce(floor(extract(epoch from (v_la - now()))), 0))::int);
end;
$$;

-- Ales pe 15 dec. 2026: 10 minute fără activitate (până acum, 20 de minute de la parolă).
update public.catalog_parola set minute = 10 where id = 1;

revoke all on function public.catalog_activ() from public, anon;
grant execute on function public.catalog_activ() to authenticated;

notify pgrst, 'reload schema';
