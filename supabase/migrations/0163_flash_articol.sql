-- =========================================================
-- 0163: la completare, cuvântul scris cu articol ori fără articol e tot cuvântul acela.
--
-- „nervozitate” pentru „nervozitatea”, „emoție” pentru „emoția”, „codru” pentru „codrul”, „frate” pentru „fratele” (și invers) se
-- primesc. Nu și la gramatică (clasa a 8-a) și la „Enunțuri de corectat” (clasa a 12-a), unde chiar forma
-- e întrebarea. Pluralul cu „-ii” rămâne neatins („copii” nu e „copiii”). Restul verdictului, neschimbat.
-- =========================================================
create or replace function public._flash_fara_articol(p text)
 returns text
 language sql
 immutable
 set search_path to 'public'
as $function$
  -- p vine deja curățat (_flash_curat): litere mici, fără diacritice
  select case
           when length(p) >= 5 and p ~ 'ea$' then left(p, -1)                          -- nervozitatea → nervozitate
           when length(p) >= 5 and p ~ 'ia$' then left(p, -1) || 'e'                   -- emoția → emoție, poezia → poezie
           when length(p) >= 5 and p ~ 'le$' then left(p, -2)                          -- fratele → frate, casele → case
           when length(p) >= 4 and p ~ 'ul$' then regexp_replace(left(p, -2), 'u$', '') -- omul → om, codrul → codr
           when length(p) >= 4 and p ~ 'u$' then left(p, -1)                           -- codru → codr
           else p
         end;
$function$;

create or replace function public._flash_verdict(p_id uuid, p_raspuns text)
 returns jsonb
 language sql
 stable
 set search_path to 'public'
as $function$
  select jsonb_build_object(
           'bun', case when q.tip = 'completare'
                    then public._flash_curat(p_raspuns) <> ''
                         and exists (select 1 from unnest(q.raspunsuri) x
                                      where public._flash_curat(x) = public._flash_curat(p_raspuns)
                                         or (q.domeniu not in ('gramatica', 'corectare')
                                             and public._flash_fara_articol(public._flash_curat(x))
                                                 = public._flash_fara_articol(public._flash_curat(p_raspuns))))
                    else btrim(coalesce(p_raspuns, '')) = q.corect::text end,
           'varianta', q.corect,
           'raspuns', case when q.tip = 'completare' then q.raspunsuri[1]
                           else q.variante ->> q.corect::int end,
           'explicatie', q.explicatie,
           'ales', case when q.tip = 'completare' then left(btrim(coalesce(p_raspuns, '')), 60)
                        when btrim(coalesce(p_raspuns, '')) ~ '^[0-3]$' then q.variante ->> btrim(p_raspuns)::int
                        else '' end)
    from public.flash_intrebari q
   where q.id = p_id;
$function$;
