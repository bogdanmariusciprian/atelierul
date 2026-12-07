-- =========================================================
-- CATALOGUL: COPII DE SIGURANȚĂ AUTOMATE ȘI SCHIMBĂRI PE LOC.
--
-- Pe 7 dec. 2026 profesorul a ales (din „50 de sugestii”, nr. 34 și 32):
--  · baza însăși face o copie a catalogului (catalog_note, 0124) în
--    catalog_note_copii (0125, 0126) la prima schimbare a zilei (ora
--    României) și încă una înainte de o schimbare mare: dispare o clasă ori
--    se pierd dintr-odată multe note (de pildă după un import greșit);
--  · copiile se deosebesc acum: `automata` = făcută de bază ori de pagină
--    singură (inclusiv varianta lăsată deoparte când s-a lucrat deodată pe
--    două dispozitive); celelalte sunt făcute de profesor, cu butonul;
--  · catalog_note intră în publicarea „supabase_realtime”, ca pagina
--    deschisă pe alt calculator să afle pe loc că s-a schimbat ceva. Cine
--    primește vestea o hotărăște tot RLS-ul de la 0124: numai adminul.
--
-- Copiile nu se șterg singure: un catalog are cam 30 kB în bază, deci un
-- an de copii zilnice înseamnă câțiva MB.
-- Cuprins în română, nume în engleză.
-- =========================================================

alter table public.catalog_note_copii
  add column automata boolean not null default false;

create or replace function public.catalog_note_copie_automata()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  azi date := (now() at time zone 'Europe/Bucharest')::date;
  clase_vechi int := coalesce(jsonb_array_length(old.date -> 'clase'), 0);
  clase_noi int := coalesce(jsonb_array_length(new.date -> 'clase'), 0);
  note_vechi int;
  note_noi int;
begin
  if new.date is not distinct from old.date then
    return new;
  end if;

  -- Copia zilei: cum era catalogul înainte de prima schimbare de azi.
  if not exists (
    select 1 from public.catalog_note_copii
    where automata and motiv like 'Copia zilei%'
      and (facut at time zone 'Europe/Bucharest')::date = azi
  ) then
    insert into public.catalog_note_copii (motiv, date, automata)
    values ('Copia zilei: cum era înainte de prima schimbare de azi', old.date, true);
  end if;

  -- Înainte de o schimbare mare: dispare o clasă ori se pierde cel puțin
  -- o cincime din note (măcar 15).
  select count(*) into note_vechi
    from jsonb_array_elements(coalesce(old.date -> 'clase', '[]')) c,
         jsonb_each(case when jsonb_typeof(c -> 'note') = 'object' then c -> 'note' else '{}' end) e,
         jsonb_each(case when jsonb_typeof(e.value) = 'object' then e.value else '{}' end) n;
  select count(*) into note_noi
    from jsonb_array_elements(coalesce(new.date -> 'clase', '[]')) c,
         jsonb_each(case when jsonb_typeof(c -> 'note') = 'object' then c -> 'note' else '{}' end) e,
         jsonb_each(case when jsonb_typeof(e.value) = 'object' then e.value else '{}' end) n;
  if clase_noi < clase_vechi
     or (note_vechi - note_noi >= 15 and note_noi * 5 <= note_vechi * 4) then
    insert into public.catalog_note_copii (motiv, date, automata)
    values (format('Înainte de o schimbare mare (clase: %s → %s, note: %s → %s)',
                   clase_vechi, clase_noi, note_vechi, note_noi), old.date, true);
  end if;

  return new;
end;
$$;

revoke all on function public.catalog_note_copie_automata() from public, anon, authenticated;

create trigger catalog_note_copie_automata
  before update on public.catalog_note
  for each row execute function public.catalog_note_copie_automata();

alter publication supabase_realtime add table public.catalog_note;
