-- =========================================================
-- Migrarea 0132: la biletele de pe Acasă (citatul din colț și „Știai că…”)
-- votează și cine NU e în cont, iar numerele le vede doar profesorul.
--
-- CE VEDE FIECARE
--   · vizitatorul fără cont: 👍 / 👎, un vot pe bilet, al browserului lui. Pagina
--     trimite un semn întâmplător, ținut minte în browser (`oaspete`, bilete-vot.js);
--     al doilea clic pe același buton retrage votul, clicul pe celălalt îl schimbă;
--   · cine e în cont: la fel, cu contul. Votul dat fără cont din același browser
--     trece pe cont la primul vot dat din cont (cel de oaspete se șterge), ca să
--     nu se numere de două ori;
--   · câte 👍 și câte 👎 are biletul primește DOAR profesorul (is_admin_user()),
--     cu defalcarea cu cont / fără cont. Ceilalți primesc doar votul lor;
--   · profesorul nu votează (voteaza_bilet îl refuză), iar la numărare se sar și
--     voturile vechi ale oricărui cont de admin. Butoanele lui rămân cele din 0129:
--     👍 = îl păstrez, 👎 = îl scot, ↻ = următorul (bilet_admin, neschimbat).
--
-- LIMITA ASUMATĂ (hotărât 11 dec.): fără cont, votul e al browserului. Dintr-o
-- fereastră privată ori după ștergerea datelor browserului se poate vota din nou.
--
-- PAZA: tabelele cu voturile oaspeților nu se scriu direct și le citește doar
-- profesorul; totul trece prin funcțiile de mai jos (security definer).
-- Depinde de 0129. Se poate rula de mai multe ori.
-- =========================================================

-- ---------------------------------------------------------
-- Voturile fără cont: unul pe bilet și pe browser
-- (numele: tabelul de voturi din 0129 + `_oaspeti`)
-- ---------------------------------------------------------
create table if not exists public.stiai_ca_voturi_oaspeti (
  fapt_id    bigint not null references public.stiai_ca (id) on delete cascade,
  oaspete    uuid not null,
  vot        smallint not null check (vot in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (fapt_id, oaspete)
);
create table if not exists public.citate_voturi_oaspeti (
  citat_id   bigint not null references public.citate (id) on delete cascade,
  oaspete    uuid not null,
  vot        smallint not null check (vot in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (citat_id, oaspete)
);
alter table public.stiai_ca_voturi_oaspeti enable row level security;
alter table public.citate_voturi_oaspeti enable row level security;
drop policy if exists stiai_ca_voturi_oaspeti_profesor on public.stiai_ca_voturi_oaspeti;
create policy stiai_ca_voturi_oaspeti_profesor on public.stiai_ca_voturi_oaspeti for select
  using (public.is_admin_user());
drop policy if exists citate_voturi_oaspeti_profesor on public.citate_voturi_oaspeti;
create policy citate_voturi_oaspeti_profesor on public.citate_voturi_oaspeti for select
  using (public.is_admin_user());
revoke all on public.stiai_ca_voturi_oaspeti, public.citate_voturi_oaspeti from anon, authenticated;
grant select on public.stiai_ca_voturi_oaspeti, public.citate_voturi_oaspeti to authenticated;

-- ---------------------------------------------------------
-- Biletul, cu votul meu și, doar pentru profesor, cu numerele
-- ---------------------------------------------------------
drop function if exists public._bilet_json(text, bigint, timestamptz);
create or replace function public._bilet_json(p_tip text, p_id bigint, p_schimba_la timestamptz,
                                              p_oaspete uuid default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t record; tvo text; r jsonb;
  v_cont smallint; v_oasp smallint;
  sus_c int; jos_c int; sus_o int; jos_o int;
begin
  select * into t from public._bilet_tabele(p_tip);
  tvo := t.tv || '_oaspeti';
  execute format('select to_jsonb(i) - ''created_at'' - ''activ'' from public.%I i where id = $1', t.ti)
    into r using p_id;
  if r is null then return null; end if;

  -- votul meu: al contului; dacă n-am votat cu contul, cel dat din browserul ăsta
  if auth.uid() is not null then
    execute format('select vot from public.%I where %I = $1 and user_id = auth.uid()', t.tv, t.col)
      into v_cont using p_id;
  end if;
  if p_oaspete is not null then
    execute format('select vot from public.%I where %I = $1 and oaspete = $2', tvo, t.col)
      into v_oasp using p_id, p_oaspete;
  end if;
  r := r || jsonb_build_object('tip', p_tip, 'schimba_la', p_schimba_la,
                               'votul_meu', coalesce(v_cont, v_oasp));

  -- numerele: doar profesorului, fără voturile vreunui cont de admin
  if public.is_admin_user() then
    execute format('select count(*) filter (where v.vot = 1), count(*) filter (where v.vot = -1)
                    from public.%I v
                    where v.%I = $1
                      and not exists (select 1 from public.profiles p
                                      where p.id = v.user_id and p.role = ''admin'')', t.tv, t.col)
      into sus_c, jos_c using p_id;
    execute format('select count(*) filter (where vot = 1), count(*) filter (where vot = -1)
                    from public.%I where %I = $1', tvo, t.col)
      into sus_o, jos_o using p_id;
    r := r || jsonb_build_object('sus', sus_c + sus_o, 'jos', jos_c + jos_o,
                                 'sus_cont', sus_c, 'jos_cont', jos_c,
                                 'sus_oaspeti', sus_o, 'jos_oaspeti', jos_o);
  end if;
  return r;
end $$;

-- ---------------------------------------------------------
-- Ce e acum pe bilet (oricine; `p_oaspete`, ca să-și vadă votul și cine n-are cont)
-- ---------------------------------------------------------
drop function if exists public.bilet_acum(text);
create or replace function public.bilet_acum(p_tip text, p_oaspete uuid default null)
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
  return public._bilet_json(p_tip, v_id, tu.schimba_la, p_oaspete);
end $$;

-- ---------------------------------------------------------
-- Votul: cu contul, ori (fără cont) cu semnul browserului.
-- Același buton a doua oară îl retrage; profesorul nu votează.
-- ---------------------------------------------------------
drop function if exists public.voteaza_bilet(text, bigint, smallint);
create or replace function public.voteaza_bilet(p_tip text, p_id bigint, p_vot smallint,
                                                p_oaspete uuid default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare t record; tvo text; v_exista boolean; v_vechi smallint; v_cont smallint; v_oasp smallint;
begin
  if p_vot is null or p_vot not in (-1, 1) then raise exception 'Vot greșit.'; end if;
  if public.is_admin_user() then
    raise exception 'Profesorul nu votează: 👍 păstrează biletul, 👎 îl scoate.' using errcode = '42501';
  end if;
  select * into t from public._bilet_tabele(p_tip);
  tvo := t.tv || '_oaspeti';
  execute format('select exists (select 1 from public.%I where id = $1)', t.ti) into v_exista using p_id;
  if not v_exista then raise exception 'Biletul nu mai e în bază.' using errcode = 'P0002'; end if;

  if auth.uid() is not null then
    -- cu contul; votul dat fără cont din browserul ăsta trece pe cont (nu se numără de două ori)
    execute format('select vot from public.%I where %I = $1 and user_id = auth.uid()', t.tv, t.col)
      into v_cont using p_id;
    if p_oaspete is not null then
      execute format('delete from public.%I where %I = $1 and oaspete = $2 returning vot', tvo, t.col)
        into v_oasp using p_id, p_oaspete;
    end if;
    v_vechi := coalesce(v_cont, v_oasp);
    if v_vechi = p_vot then
      execute format('delete from public.%I where %I = $1 and user_id = auth.uid()', t.tv, t.col) using p_id;
    else
      execute format('insert into public.%I (%I, user_id, vot) values ($1, auth.uid(), $2)
                      on conflict (%I, user_id) do update set vot = excluded.vot, created_at = now()',
                     t.tv, t.col, t.col) using p_id, p_vot;
    end if;

  elsif p_oaspete is not null then
    -- fără cont: votul e al browserului
    execute format('select vot from public.%I where %I = $1 and oaspete = $2', tvo, t.col)
      into v_vechi using p_id, p_oaspete;
    if v_vechi = p_vot then
      execute format('delete from public.%I where %I = $1 and oaspete = $2', tvo, t.col) using p_id, p_oaspete;
    else
      execute format('insert into public.%I (%I, oaspete, vot) values ($1, $2, $3)
                      on conflict (%I, oaspete) do update set vot = excluded.vot, created_at = now()',
                     tvo, t.col, t.col) using p_id, p_oaspete, p_vot;
    end if;

  else
    raise exception 'Lipsește semnul browserului.' using errcode = '22023';
  end if;
  return public._bilet_json(p_tip, p_id, (select schimba_la from public._bilet_tura(p_tip)), p_oaspete);
end $$;

-- ---------------------------------------------------------
-- Cine poate chema ce (funcțiile noi primesc din oficiu drept pentru toți)
-- ---------------------------------------------------------
revoke all on function public._bilet_json(text, bigint, timestamptz, uuid) from public, anon, authenticated;
revoke all on function public.bilet_acum(text, uuid) from public;
revoke all on function public.voteaza_bilet(text, bigint, smallint, uuid) from public;
grant execute on function public.bilet_acum(text, uuid) to anon, authenticated;
grant execute on function public.voteaza_bilet(text, bigint, smallint, uuid) to anon, authenticated;

notify pgrst, 'reload schema';
