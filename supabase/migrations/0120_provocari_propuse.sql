-- =========================================================
-- Migrarea 0120: PROVOCĂRILE PROPUSE și COADA de trei pe zi.
--
-- Profesorul trece prin provocările propuse (în Comunitate → Profesor →
-- „Provocări propuse"): le îndreaptă, le acceptă ori le respinge. Ce acceptă
-- intră în COADĂ: primește singură următorul loc liber din program.
--
-- PROGRAMUL: trei provocări pe zi, după ora României:
--   tura 0 de la 6:00, tura 1 de la 14:00, tura 2 de la 19:00
--   (între 0:00 și 6:00 rămâne tura 2 din ziua dinainte).
-- Locul unei provocări = (active_date, slot). Rândurile vechi, fără `slot`,
-- țin toată ziua, ca până acum.
--
-- DE CE LOCUL SE DĂ ÎN BAZĂ, NU ÎN PAGINĂ: două file deschise ar fi putut da
-- același loc la două provocări. Aici, un lacăt pe tranzacție le ține la rând.
--
-- Scoaterea din coadă a uneia care încă n-a apărut: se șterge, iar cele de
-- după ea urcă un loc, ca să nu rămână găuri în program. Una care a apărut
-- deja (ori apare acum) nu se mai mută: are răspunsuri și puncte.
--
-- PAZA: toate funcțiile cer rolul de profesor (is_admin_user()), iar tabelul
-- propunerilor se vede și se scrie numai de profesor (RLS).
-- Depinde de 0004 (challenges), 0011, 0024, 0062 (redenumirea).
-- Se poate rula de mai multe ori.
-- =========================================================

alter table public.learn_challenges
  add column if not exists slot smallint;
do $$ begin
  alter table public.learn_challenges
    add constraint learn_challenges_slot_ck check (slot is null or slot between 0 and 2);
exception when duplicate_object then null; end $$;
create index if not exists learn_challenges_loc_ix on public.learn_challenges (active_date, slot);
-- un singur loc, o singură provocare
create unique index if not exists learn_challenges_loc_uq on public.learn_challenges (active_date, slot) where slot is not null;

-- ---------------------------------------------------------
-- Propunerile
-- ---------------------------------------------------------
create table if not exists public.learn_challenge_proposals (
  id           uuid primary key default gen_random_uuid(),
  ext_id       text unique,                 -- „ort-001": de unde vine
  domeniu      text not null default '',
  subiect      text not null default '',
  nivel        text not null default '',
  prompt       text not null,
  options      jsonb not null default '[]'::jsonb,
  correct      smallint not null default 0,
  explanation  text not null default '',
  nota         text not null default '',
  original     jsonb,                       -- textul de la început, pentru „Inițial"
  status       text not null default 'nou' check (status in ('nou', 'acceptat', 'respins')),
  challenge_id uuid references public.learn_challenges (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.learn_challenge_proposals enable row level security;
drop policy if exists learn_challenge_proposals_admin on public.learn_challenge_proposals;
create policy learn_challenge_proposals_admin on public.learn_challenge_proposals for all
  using (public.is_admin_user()) with check (public.is_admin_user());
grant select, insert, update, delete on public.learn_challenge_proposals to authenticated;

-- ---------------------------------------------------------
-- Locul de ACUM, după ora României.
-- ---------------------------------------------------------
create or replace function public.challenge_slot_now(out d date, out s smallint)
language plpgsql stable
set search_path = public
as $$
declare
  t timestamp := now() at time zone 'Europe/Bucharest';
  h integer := extract(hour from t);
begin
  if h < 6 then d := t::date - 1; s := 2;
  elsif h < 14 then d := t::date; s := 0;
  elsif h < 19 then d := t::date; s := 1;
  else d := t::date; s := 2;
  end if;
end;
$$;

-- locul de după (d, s)
create or replace function public.challenge_slot_next(p_d date, p_s smallint, out d date, out s smallint)
language sql immutable
as $$
  select case when p_s < 2 then p_d else p_d + 1 end,
         case when p_s < 2 then (p_s + 1)::smallint else 0::smallint end;
$$;

-- ---------------------------------------------------------
-- Următorul loc liber din coadă.
--   • dacă locul de acum e gol și coada nu are nimic după el → chiar locul de acum
--     (ca elevii să nu stea fără provocare până la tura următoare);
--   • altfel → locul de după ultima provocare programată (ori de după cel de acum).
-- ---------------------------------------------------------
create or replace function public.challenge_queue_next_slot(out d date, out s smallint)
language plpgsql stable
set search_path = public
as $$
declare
  acum record;
  ultim record;
begin
  select * into acum from public.challenge_slot_now();
  select active_date, slot into ultim from public.learn_challenges
    where slot is not null
    order by active_date desc, slot desc limit 1;

  if ultim.active_date is null or (ultim.active_date, ultim.slot) < (acum.d, acum.s) then
    d := acum.d; s := acum.s;                        -- coada e goală: începe acum
  elsif (ultim.active_date, ultim.slot) = (acum.d, acum.s) then
    select * into d, s from public.challenge_slot_next(acum.d, acum.s);
  else
    select * into d, s from public.challenge_slot_next(ultim.active_date, ultim.slot);
  end if;
end;
$$;

-- ---------------------------------------------------------
-- accept_challenge_proposal: salvează textele, pune provocarea în coadă.
-- Întoarce { challenge_id, date, slot }.
-- ---------------------------------------------------------
create or replace function public.accept_challenge_proposal(
  p_id uuid, p_prompt text, p_options jsonb, p_correct integer, p_explanation text, p_nota text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pr  public.learn_challenge_proposals;
  loc record;
  cid uuid;
  res jsonb;
begin
  if not public.is_admin_user() then raise exception 'admin only'; end if;
  if jsonb_typeof(p_options) <> 'array' or jsonb_array_length(p_options) < 2
     or p_correct < 0 or p_correct >= jsonb_array_length(p_options) or coalesce(trim(p_prompt), '') = '' then
    raise exception 'provocare incompletă';
  end if;

  perform pg_advisory_xact_lock(hashtext('atelierul:coada-provocari'));

  select * into pr from public.learn_challenge_proposals where id = p_id for update;
  if not found then raise exception 'nu există propunerea'; end if;

  -- deja în coadă: doar textele se îndreaptă (și la provocarea programată, dacă n-a apărut)
  if pr.status = 'acceptat' and pr.challenge_id is not null then
    perform public.save_challenge_proposal(p_id, p_prompt, p_options, p_correct, p_explanation, p_nota);
    select jsonb_build_object('challenge_id', c.id, 'date', c.active_date, 'slot', c.slot) into res
      from public.learn_challenges c where c.id = pr.challenge_id;
    return res;
  end if;

  select * into loc from public.challenge_queue_next_slot();
  insert into public.learn_challenges (active_date, slot, prompt, data, correct, reward, created_by)
    values (loc.d, loc.s, trim(p_prompt),
            jsonb_build_object('options', p_options, 'explanation', coalesce(p_explanation, ''), 'propunere', pr.ext_id),
            p_correct::text, 15, auth.uid())
    returning id into cid;

  update public.learn_challenge_proposals
     set prompt = trim(p_prompt), options = p_options, correct = p_correct,
         explanation = coalesce(p_explanation, ''), nota = coalesce(p_nota, ''),
         status = 'acceptat', challenge_id = cid, updated_at = now()
   where id = p_id;

  return jsonb_build_object('challenge_id', cid, 'date', loc.d, 'slot', loc.s);
end;
$$;

-- ---------------------------------------------------------
-- save_challenge_proposal: îndreaptă textele. Dacă e în coadă și încă n-a
-- apărut, îndreaptă și provocarea programată.
-- ---------------------------------------------------------
create or replace function public.save_challenge_proposal(
  p_id uuid, p_prompt text, p_options jsonb, p_correct integer, p_explanation text, p_nota text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  pr   public.learn_challenge_proposals;
  acum record;
  c    public.learn_challenges;
begin
  if not public.is_admin_user() then raise exception 'admin only'; end if;
  update public.learn_challenge_proposals
     set prompt = coalesce(nullif(trim(p_prompt), ''), prompt),
         options = coalesce(p_options, options),
         correct = coalesce(p_correct, correct),
         explanation = coalesce(p_explanation, explanation),
         nota = coalesce(p_nota, nota),
         updated_at = now()
   where id = p_id
   returning * into pr;
  if not found then raise exception 'nu există propunerea'; end if;

  if pr.status = 'acceptat' and pr.challenge_id is not null then
    select * into acum from public.challenge_slot_now();
    select * into c from public.learn_challenges where id = pr.challenge_id;
    -- numai cât n-a apărut încă: după aceea, elevii au răspuns la textul de atunci
    if found and c.slot is not null and (c.active_date, c.slot) > (acum.d, acum.s) then
      update public.learn_challenges
         set prompt = pr.prompt,
             data = coalesce(data, '{}'::jsonb) || jsonb_build_object('options', pr.options, 'explanation', pr.explanation),
             correct = pr.correct::text
       where id = c.id;
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------
-- set_challenge_proposal_status: „nou" ori „respins" (scoate din coadă).
-- O provocare care n-a apărut încă se șterge din program, iar cele de după ea
-- urcă un loc. Una care a apărut rămâne în istoric.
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
    if found and c.slot is not null and (c.active_date, c.slot) > (acum.d, acum.s) then
      loc_d := c.active_date; loc_s := c.slot;
      delete from public.learn_challenges where id = c.id;
      -- cele de după urcă, pe rând, în locul rămas liber
      for r in select id, active_date, slot from public.learn_challenges
               where slot is not null and (active_date, slot) > (loc_d, loc_s)
               order by active_date, slot loop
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

revoke all on function public.accept_challenge_proposal(uuid, text, jsonb, integer, text, text) from public, anon;
revoke all on function public.save_challenge_proposal(uuid, text, jsonb, integer, text, text) from public, anon;
revoke all on function public.set_challenge_proposal_status(uuid, text, text) from public, anon;
grant execute on function public.accept_challenge_proposal(uuid, text, jsonb, integer, text, text) to authenticated;
grant execute on function public.save_challenge_proposal(uuid, text, jsonb, integer, text, text) to authenticated;
grant execute on function public.set_challenge_proposal_status(uuid, text, text) to authenticated;
grant execute on function public.challenge_slot_now() to anon, authenticated;
