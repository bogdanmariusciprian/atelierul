-- =========================================================
-- 0171: programul provocărilor ține cont și de cele puse de mână.
--
-- De acum, din „Programul” (tabloul profesorului) o întrebare se pune la o ORĂ
-- anume (6, 14 ori 19), nu numai pe toată ziua. Coada propunerilor (0120) însă
-- socotea că orice întrebare cu oră e de-a ei:
--   • la „Accept” lua locul de după ULTIMA întrebare din program, deci una pusă
--     de mână peste o lună ar fi trimis coada după ea, cu o lună goală înainte;
--   • la „Scoate din coadă” muta cu un loc TOT ce era după, și pe cele puse de
--     mână, la alte ore decât cele alese;
--   • o propunere mutată de tine pe toată ziua nu mai ieșea din program.
-- Acum: „Accept” ia primul loc liber de acum încolo, iar la scoatere urcă numai
-- întrebările venite din propuneri; cele puse de mână stau unde le-ai pus.
--
-- Nu schimbă niciun rând. Se poate rula de mai multe ori.
-- =========================================================

-- ---------------------------------------------------------
-- Primul loc liber, începând cu cel de acum. O zi cu o întrebare pusă pe toată
-- ziua e socotită plină, ca în tabelul din „Programul”.
-- ---------------------------------------------------------
create or replace function public.challenge_queue_next_slot(out d date, out s smallint)
language plpgsql stable
set search_path = public
as $$
begin
  select n.d, n.s into d, s from public.challenge_slot_now() n;
  while exists (select 1 from public.learn_challenges c
                 where c.active_date = d and (c.slot = s or c.slot is null)) loop
    select n.d, n.s into d, s from public.challenge_slot_next(d, s) n;
  end loop;
end;
$$;

-- ---------------------------------------------------------
-- „Nou” ori „respins” (scoate din coadă). Ca în 0120, dar numai provocările
-- venite din propuneri urcă în locul rămas liber.
-- ---------------------------------------------------------
create or replace function public.set_challenge_proposal_status(p_id uuid, p_status text, p_nota text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  pr    public.learn_challenge_proposals;
  acum  record;
  c     public.learn_challenges;
  loc_d date;
  loc_s smallint;
  r     record;
begin
  if not public.is_admin_user() then raise exception 'admin only'; end if;
  if p_status not in ('nou', 'respins') then raise exception 'stare necunoscută'; end if;

  perform pg_advisory_xact_lock(hashtext('atelierul:coada-provocari'));

  select * into pr from public.learn_challenge_proposals where id = p_id for update;
  if not found then raise exception 'nu există propunerea'; end if;

  if pr.challenge_id is not null then
    select * into acum from public.challenge_slot_now();
    select * into c from public.learn_challenges where id = pr.challenge_id;
    if found and c.slot is null and c.active_date > acum.d then
      -- mutată între timp pe toată ziua: nu eliberează nicio oră, deci nu urcă nimic
      delete from public.learn_challenges where id = c.id;
      pr.challenge_id := null;
    elsif found and c.slot is not null and (c.active_date, c.slot) > (acum.d, acum.s) then
      loc_d := c.active_date; loc_s := c.slot;
      delete from public.learn_challenges where id = c.id;
      -- cele de după urcă, pe rând, în locul rămas liber
      for r in select ch.id, ch.active_date, ch.slot from public.learn_challenges ch
               where ch.slot is not null and (ch.active_date, ch.slot) > (loc_d, loc_s)
                 and exists (select 1 from public.learn_challenge_proposals p where p.challenge_id = ch.id)
               order by ch.active_date, ch.slot loop
        update public.learn_challenges set active_date = loc_d, slot = loc_s where id = r.id;
        loc_d := r.active_date; loc_s := r.slot;
      end loop;
      pr.challenge_id := null;
    end if;
  end if;

  update public.learn_challenge_proposals
     set status = p_status, nota = coalesce(p_nota, nota),
         challenge_id = pr.challenge_id, updated_at = now()
   where id = p_id;
end;
$$;

revoke all on function public.set_challenge_proposal_status(uuid, text, text) from public, anon;
grant execute on function public.set_challenge_proposal_status(uuid, text, text) to authenticated;

-- PAZA: locul găsit e liber, nu e în trecut, iar toate cele dinaintea lui sunt ocupate.
do $$
declare
  acum record;
  gol  record;
  x    record;
begin
  select * into acum from public.challenge_slot_now();
  select * into gol from public.challenge_queue_next_slot();
  if gol.d is null or (gol.d, gol.s) < (acum.d, acum.s)
     or exists (select 1 from public.learn_challenges c where c.active_date = gol.d and (c.slot = gol.s or c.slot is null)) then
    raise exception 'PAZA 0171: locul % %', gol.d, gol.s;
  end if;
  x := acum;
  while (x.d, x.s) < (gol.d, gol.s) loop
    if not exists (select 1 from public.learn_challenges c where c.active_date = x.d and (c.slot = x.s or c.slot is null)) then
      raise exception 'PAZA 0171: era liber % %', x.d, x.s;
    end if;
    select n.d, n.s into x from public.challenge_slot_next(x.d, x.s) n;
  end loop;
  if has_function_privilege('anon', 'public.set_challenge_proposal_status(uuid,text,text)', 'execute') then
    raise exception 'PAZA 0171: drepturile';
  end if;
end $$;
