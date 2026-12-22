-- =========================================================
-- 0159_verb_note.sql · VerbGame: notele profesorului la o formă (cerința și explicația).
--
-- De ce: la o formă semnalată (Moderare → „deschide verbul”), profesorul putea doar s-o scoată din joc
-- ori s-o pună la loc. Acum îi poate și completa cerința ori scrie o explicație. De pildă, la „a naște”,
-- cele două imperative: „Naști tu!” și „Tu naște-mă” (Iona).
--
-- Pe fiecare rând din verb_forme, două texte, amândouă de ales:
--   • CERINȚA, cel mult 200 de semne: o completare a cerinței, arătată SUB FORMĂ, CÂT SE RĂSPUNDE
--     (de pildă: ca în „Tu naște-mă”). La verbul de aur nu pleacă deloc spre pagină: acolo forma e chiar
--     răspunsul, iar cerința l-ar putea da.
--   • EXPLICAȚIA, cel mult 1000 de semne, arătată NUMAI DUPĂ VERDICT: în verdict și în recapitulare.
--     Nu pleacă niciodată odată cu întrebarea: nici în rundă, nici la 50:50, nici în camere.
-- Spațiile și rândurile goale de la capete se taie; ce rămâne gol devine null (fără notă). Rândurile
-- dinăuntru rămân. Forma a doua dintr-o căsuță dublă (id peste 100000) are nota rândului id % 100000.
--
-- Unde ajung notele:
--   • _verb_de_aratat (ce primește pagina la începutul rundei: fără cont, cu cont și în camerele
--     „Cu colegii”): „cerinta”, numai la formele obișnuite și numai dacă e scrisă.
--   • _verb_verdict (verb_raspuns, verb_da și recapitularea verb_revede): „cerinta” și „explicatie”,
--     numai dacă sunt scrise. Verdictul vine abia după răspuns.
--   • verb_tabel (pagina profesorului): la formele care au o notă, [5] cerința și [6] explicația.
-- Profesorul scrie direct în tabel, ca la bifa „în joc”: authenticated primește update numai pe cele
-- două coloane, iar politica verb_forme_profesor (0144) lasă numai profesorul. Un declanșator le curăță.
--
-- NU SE ATING numărătorile jucate și corecte: nimic de aici nu le scrie, iar declanșatorul pornește numai
-- când se scriu cerinta ori explicatie (ori la un rând nou), nu și la răspunsuri (_verb_numara, camerele).
-- Rămân neatinse și _verb_runda, 50:50 (verb_jumatate, joc_putere) și funcțiile camerelor (_camera_*).
--
-- Numai coloane noi (add column if not exists), margini păzite, create or replace, revoke și grant.
-- Fără drop, fără delete. Se poate rula de mai multe ori.
-- =========================================================

-- ---------------------------------------------------------
-- 1. Cele două coloane, cu marginile lor
-- ---------------------------------------------------------
alter table public.verb_forme add column if not exists cerinta text;
alter table public.verb_forme add column if not exists explicatie text;
comment on column public.verb_forme.cerinta is
  'VerbGame (0159): completarea cerinței, scrisă de profesor. Se vede sub formă cât se răspunde, niciodată la verbul de aur. Cel mult 200 de semne; null = fără.';
comment on column public.verb_forme.explicatie is
  'VerbGame (0159): explicația profesorului. Se vede numai după verdict (verdictul și recapitularea). Cel mult 1000 de semne; null = fără.';

do $$
begin
  if not exists (select 1 from pg_constraint
                  where conrelid = 'public.verb_forme'::regclass and conname = 'verb_forme_cerinta_marime') then
    alter table public.verb_forme add constraint verb_forme_cerinta_marime
      check (cerinta is null or (char_length(cerinta) between 1 and 200 and cerinta = btrim(cerinta, E' \t\r\n')));
  end if;
  if not exists (select 1 from pg_constraint
                  where conrelid = 'public.verb_forme'::regclass and conname = 'verb_forme_explicatie_marime') then
    alter table public.verb_forme add constraint verb_forme_explicatie_marime
      check (explicatie is null or (char_length(explicatie) between 1 and 1000 and explicatie = btrim(explicatie, E' \t\r\n')));
  end if;
end $$;

-- ---------------------------------------------------------
-- 2. Curățenia: spațiile și rândurile goale de la capete pleacă, gol = null, \r\n devine \n.
--    Pornește numai când se scrie cerinta ori explicatie (ori la un rând nou), deci nu și la numărători.
-- ---------------------------------------------------------
create or replace function public._verb_nota_curata()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.cerinta := nullif(btrim(regexp_replace(new.cerinta, E'\r\n?', E'\n', 'g'), E' \t\r\n\u00a0'), '');
  new.explicatie := nullif(btrim(regexp_replace(new.explicatie, E'\r\n?', E'\n', 'g'), E' \t\r\n\u00a0'), '');
  return new;
end $$;
revoke all on function public._verb_nota_curata() from public, anon, authenticated;

create or replace trigger verb_forme_nota
  before insert or update of cerinta, explicatie on public.verb_forme
  for each row execute function public._verb_nota_curata();

-- ---------------------------------------------------------
-- 3. Profesorul scrie notele direct în tabel, ca bifa „în joc” (0144): update numai pe cele două coloane;
--    politica verb_forme_profesor lasă numai profesorul. jucate și corecte rămân fără update din afară.
-- ---------------------------------------------------------
grant update (cerinta, explicatie) on public.verb_forme to authenticated;

-- ---------------------------------------------------------
-- 4. Ce primește pagina dintr-o rundă (verb_runda, verb_incepe, _camera_construieste): cerința, numai la
--    formele obișnuite. Corpul e cel din 0147, cu un singur adaos. Explicația nu e aici și nu trebuie să fie.
-- ---------------------------------------------------------
create or replace function public._verb_de_aratat(p_runda jsonb)
returns jsonb
language sql stable
set search_path = public
as $$
  select coalesce(jsonb_agg(
           jsonb_build_object('id', e.id, 'aur', e.q ? 'a', 'revenit', e.q ? 'x')
           || case when e.q ? 'a' then jsonb_build_object('cod', f.cod, 'variante',
                     (select jsonb_agg(public._verb_text(public._verb_aratat(v.forme, f.cod, e.id), x.w::int, true) order by x.loc)
                        from jsonb_array_elements_text(e.q -> 'v') with ordinality as x(w, loc)))
                   else jsonb_build_object('forma', public._verb_text(public._verb_aratat(v.forme, f.cod, e.id), f.cod, public._verb_fem(f.id, f.cod, false)),
                     'variante', e.q -> 'v')
                     || case when f.cerinta is not null then jsonb_build_object('cerinta', f.cerinta) else '{}'::jsonb end end
           order by e.loc), '[]'::jsonb)
    from (select x.q, x.loc, (x.q ->> 'f')::int as id from jsonb_array_elements(p_runda) with ordinality as x(q, loc)) e
    join public.verb_forme f on f.id = e.id % 100000
    join public.verb_verbe v on v.id = f.verb;
$$;
revoke all on function public._verb_de_aratat(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------
-- 5. Verdictul (verb_raspuns, verb_da, recapitularea verb_revede): și notele, numai dacă sunt scrise.
--    Corpul e cel din 0147, cu un singur adaos. Camerele își aleg singure ce arată din el (_camera_judeca).
-- ---------------------------------------------------------
create or replace function public._verb_verdict(p_id integer, p_aur boolean, p_ales integer)
returns jsonb
language sql stable
set search_path = public
as $$
  select jsonb_build_object(
           'bun', f.cod is not distinct from p_ales::smallint,
           'cod', f.cod,
           'forma', public._verb_text(a.forme, f.cod, public._verb_fem(f.id, f.cod, p_aur)),
           'infinitiv', v.infinitiv, 'conjugare', v.conjugare,
           'rand', (select jsonb_agg(replace(x, '|', ' / ') order by i)
                      from unnest(case when f.grup <= 11 then v.forme[(f.grup - 1) * 6 + 1 : f.grup * 6]
                                 when f.grup = 12 then v.forme[67:70] else v.forme[71:75] end) with ordinality as u(x, i)),
           'ales', case when v.forme[p_ales] is not null then jsonb_build_object(
                     'cod', p_ales, 'forma', public._verb_text(a.forme, p_ales, public._verb_fem(f.id, p_ales, p_aur))) end)
         || jsonb_strip_nulls(jsonb_build_object('cerinta', f.cerinta, 'explicatie', f.explicatie))
    from public.verb_forme f join public.verb_verbe v on v.id = f.verb
   cross join lateral (select public._verb_aratat(v.forme, f.cod, p_id) as forme) a
   where f.id = p_id % 100000;
$$;
revoke all on function public._verb_verdict(integer, boolean, integer) from public, anon, authenticated;

-- ---------------------------------------------------------
-- 6. Pentru profesor: verb_tabel dă și notele, numai la formele care au una ([5] cerința, [6] explicația),
--    ca să nu crească degeaba. Rămâne security invoker: politica din 0144 nu lasă pe altcineva.
-- ---------------------------------------------------------
create or replace function public.verb_tabel()
returns jsonb
language sql stable security invoker
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', v.id, 'infinitiv', v.infinitiv, 'conjugare', v.conjugare, 'activ', v.activ, 'forme', v.forme,
           'joc', j.joc) order by v.id), '[]'::jsonb)
    from public.verb_verbe v
    join (select f.verb, jsonb_agg(jsonb_build_array(f.id, f.cod, f.activ::int, f.jucate, f.corecte)
                                   || case when f.cerinta is not null or f.explicatie is not null
                                           then jsonb_build_array(f.cerinta, f.explicatie) else '[]'::jsonb end
                                   order by f.cod) as joc
            from public.verb_forme f group by f.verb) j on j.verb = v.id;
$$;
revoke all on function public.verb_tabel() from public, anon;
grant execute on function public.verb_tabel() to authenticated;

-- ---------------------------------------------------------
-- 7. PAZA: dacă ceva nu e cum trebuie, migrarea se oprește și nu rămâne nimic
-- ---------------------------------------------------------
do $$
declare
  v_id    integer;
  v_rand  jsonb;
  v_rez   jsonb;
  v_rau   text;
begin
  -- coloanele, marginile și declanșatorul (numai pe cele două coloane: răspunsurile nu-l pornesc)
  if (select count(*) from pg_attribute
       where attrelid = 'public.verb_forme'::regclass and not attisdropped
         and attname in ('cerinta', 'explicatie') and atttypid = 'text'::regtype) <> 2 then
    raise exception 'PAZA 0159: lipsesc coloanele cerinta și explicatie';
  end if;
  if (select count(*) from pg_constraint
       where conrelid = 'public.verb_forme'::regclass and contype = 'c' and convalidated
         and conname in ('verb_forme_cerinta_marime', 'verb_forme_explicatie_marime')) <> 2 then
    raise exception 'PAZA 0159: lipsesc marginile notelor';
  end if;
  if not exists (select 1 from pg_trigger t
                  where t.tgrelid = 'public.verb_forme'::regclass and t.tgname = 'verb_forme_nota' and t.tgenabled = 'O'
                    and t.tgfoid = 'public._verb_nota_curata()'::regprocedure
                    and pg_get_triggerdef(t.oid) like '%BEFORE INSERT OR UPDATE OF cerinta, explicatie ON public.verb_forme FOR EACH ROW%') then
    raise exception 'PAZA 0159: declanșatorul notelor lipsește ori pornește și la altceva';
  end if;

  -- drepturile: anon nu ajunge deloc la verb_forme; authenticated scrie numai activ și notele, iar RLS lasă
  -- numai profesorul (nicio politică nu deschide rândurile altcuiva)
  if has_table_privilege('anon', 'public.verb_forme', 'select, insert, update, delete, truncate')
     or has_any_column_privilege('anon', 'public.verb_forme', 'select, insert, update') then
    raise exception 'PAZA 0159: anon ajunge la verb_forme';
  end if;
  if not has_column_privilege('authenticated', 'public.verb_forme', 'cerinta', 'update')
     or not has_column_privilege('authenticated', 'public.verb_forme', 'explicatie', 'update') then
    raise exception 'PAZA 0159: profesorul n-ar putea scrie notele din pagină';
  end if;
  select string_agg(a.attname, ', ') into v_rau
    from pg_attribute a
   where a.attrelid = 'public.verb_forme'::regclass and a.attnum > 0 and not a.attisdropped
     and a.attname not in ('activ', 'cerinta', 'explicatie')
     and (has_column_privilege('authenticated', 'public.verb_forme', a.attname, 'update')
          or has_column_privilege('authenticated', 'public.verb_forme', a.attname, 'insert'));
  if v_rau is not null or has_table_privilege('authenticated', 'public.verb_forme', 'insert, delete, truncate') then
    raise exception 'PAZA 0159: authenticated poate scrie în verb_forme și altceva (%)', coalesce(v_rau, 'rânduri');
  end if;
  if not (select c.relrowsecurity from pg_class c where c.oid = 'public.verb_forme'::regclass)
     or not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'verb_forme'
                       and p.policyname = 'verb_forme_profesor')
     or exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'verb_forme'
                   and p.permissive = 'PERMISSIVE'
                   and (coalesce(p.qual, '') !~ '^\(?(public\.)?is_admin_user\(\)\)?$'
                        or (p.with_check is not null and p.with_check !~ '^\(?(public\.)?is_admin_user\(\)\)?$'))) then
    raise exception 'PAZA 0159: verb_forme nu mai e numai a profesorului (RLS ori politicile)';
  end if;

  -- ajutoarele _verb_*: numai din interior, cu search_path; verb_tabel rămâne invoker, numai cu cont
  select string_agg(p.oid::regprocedure::text, ', ') into v_rau
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace
   where s.nspname = 'public' and p.proname like '\_verb\_%'
     and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')
          or not coalesce(p.proconfig @> array['search_path=public'], false));
  if v_rau is not null then
    raise exception 'PAZA 0159: un ajutor _verb_* se poate chema din afară ori e fără search_path (%)', v_rau;
  end if;
  if (select p.prosecdef from pg_proc p where p.oid = 'public.verb_tabel()'::regprocedure)
     or has_function_privilege('anon', 'public.verb_tabel()', 'execute')
     or not has_function_privilege('authenticated', 'public.verb_tabel()', 'execute') then
    raise exception 'PAZA 0159: verb_tabel trebuie să rămână invoker și numai cu cont';
  end if;

  -- explicația nu pleacă odată cu întrebarea: runda, ce primește pagina și 50:50 n-o citesc și nu cer verdictul
  select string_agg(p.oid::regprocedure::text, ', ') into v_rau
    from pg_proc p
   where p.oid in (select to_regprocedure(x) from unnest(array[
                     'public._verb_runda(text, integer, integer[], integer[])', 'public._verb_de_aratat(jsonb)',
                     'public.verb_jumatate(integer, boolean, jsonb)', 'public.joc_putere(uuid, integer, text)']) x)
     and p.prosrc ~* '(explicatie|_verb_verdict)';
  if v_rau is not null then
    raise exception 'PAZA 0159: % ar putea trimite explicația odată cu întrebarea', v_rau;
  end if;

  -- proba pe un rând adevărat, întoarsă la loc: cerința pleacă numai la formele obișnuite, explicația numai
  -- cu verdictul; capetele se taie; gol = null; prea lung nu intră
  select f.id, to_jsonb(f) into v_id, v_rand from public.verb_forme f where f.cod <= 66 order by f.id limit 1;
  begin
    update public.verb_forme set cerinta = E'  ca în „Tu naște-mă”\n ', explicatie = E'\r\n Rândul 1\r\nRândul 2  '
     where id = v_id;
    v_rez := jsonb_build_object(
      'rand', (select jsonb_build_object('c', f.cerinta, 'e', f.explicatie) from public.verb_forme f where f.id = v_id),
      'obisnuit', public._verb_de_aratat(jsonb_build_array(jsonb_build_object('f', v_id, 'v', jsonb_build_array(1, 2)))) -> 0,
      'aur', public._verb_de_aratat(jsonb_build_array(jsonb_build_object('f', v_id, 'v', jsonb_build_array(1, 2), 'a', true))) -> 0,
      'verdict', public._verb_verdict(v_id, false, null),
      'verdict_aur', public._verb_verdict(v_id, true, null));
    begin
      update public.verb_forme set cerinta = repeat('x', 201) where id = v_id;
      v_rez := v_rez || '{"lunga_c": "a intrat"}';
    exception when check_violation then
      v_rez := v_rez || '{"lunga_c": "oprita"}';
    end;
    begin
      update public.verb_forme set explicatie = repeat('y', 1001) where id = v_id;
      v_rez := v_rez || '{"lunga_e": "a intrat"}';
    exception when check_violation then
      v_rez := v_rez || '{"lunga_e": "oprita"}';
    end;
    update public.verb_forme set cerinta = repeat('x', 200), explicatie = repeat('y', 1000) where id = v_id;
    update public.verb_forme set cerinta = E' \n\t ', explicatie = '' where id = v_id;
    v_rez := v_rez || jsonb_build_object('goale',
               (select jsonb_build_object('c', f.cerinta, 'e', f.explicatie) from public.verb_forme f where f.id = v_id));
    raise exception 'PAZA_0159_INAPOI';
  exception when raise_exception then
    if sqlerrm <> 'PAZA_0159_INAPOI' then raise; end if;
  end;
  if v_rez is null
     or v_rez -> 'rand' ->> 'c' is distinct from 'ca în „Tu naște-mă”'
     or v_rez -> 'rand' ->> 'e' is distinct from E'Rândul 1\nRândul 2'
     or v_rez -> 'obisnuit' ->> 'cerinta' is distinct from 'ca în „Tu naște-mă”'
     or v_rez -> 'obisnuit' ? 'explicatie'
     or v_rez -> 'aur' ?| array['cerinta', 'explicatie']
     or v_rez -> 'verdict' ->> 'explicatie' is distinct from E'Rândul 1\nRândul 2'
     or v_rez -> 'verdict_aur' ->> 'explicatie' is distinct from E'Rândul 1\nRândul 2'
     or v_rez ->> 'lunga_c' is distinct from 'oprita' or v_rez ->> 'lunga_e' is distinct from 'oprita'
     or v_rez -> 'goale' is distinct from '{"c": null, "e": null}'::jsonb then
    raise exception 'PAZA 0159: notele nu merg cum trebuie: %', v_rez;
  end if;
  if (select to_jsonb(f) from public.verb_forme f where f.id = v_id) is distinct from v_rand then
    raise exception 'PAZA 0159: rândul de probă nu s-a întors cum era';
  end if;
end $$;
