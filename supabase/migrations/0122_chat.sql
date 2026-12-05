-- =========================================================
-- 0122 · CHATUL: mesageria nouă, pe site
--
-- Cererea lui Marius (1 decembrie 2026): chatul lucrat local (Diverse/mesagerie/,
-- varianta 9, „Masa de lucru”) trece pe site, în locul mesageriei vechi, „cât mai
-- fiabil: fără întârzieri”, cu mesajele venite pe loc, ca pe Facebook ori WhatsApp,
-- chiar dacă fila e în spate ori Chrome e strâns în bară.
--
-- 1. MESAJELE (social_messages) primesc:
--    · client_id: cheia pusă de pagină înainte să trimită. Dacă netul cade după ce
--      mesajul a ajuns, dar înainte de răspuns, pagina îl retrimite cu aceeași
--      cheie, iar baza îl refuză ca dublură: mesajul nu apare de două ori;
--    · delivered_at: când i-a ajuns omului (o filă a lui, deschisă, l-a primit).
--      De aici bifele: una gri = trimis; două gri = i-a ajuns; două albastre = văzut;
--    · withdrawn_at: retras de cel care l-a scris, în primele 5 minute (textul și
--      poza se șterg de tot, rămâne doar „Mesaj retras”);
--    · image_path: poza din mesaj, în găleata privată „chat-poze”;
--    · context: pagina de pe care a scris elevul (titlul și adresa);
--    · updated_at: când s-a schimbat ultima oară. După o pauză (fila în spate,
--      netul căzut), pagina cere „tot ce s-a schimbat de atunci” și nu pierde nimic.
--    Paza: la scriere, baza pune ea orele și golește bifele (nimeni nu-și scrie
--    singur „văzut”); o poză poate fi doar din dosarul celui care trimite.
--    Din pagină se pot schimba doar read_at și delivered_at; restul, prin funcții.
--
-- 2. FUNCȚIILE CHATULUI: lista conversațiilor (chat_conversatii), „mi-au ajuns”
--    (chat_confirma_primite), „le-am văzut” (chat_marcheaza_citite), retragerea
--    (chat_retrage), „de obicei răspunde în…” (chat_timp_raspuns, și pentru
--    vizitatori: dă doar un număr), mesajul liber între colegi cu client_id.
--
-- 3. VIZITATORUL (fără cont): cel mult 3 mesaje pe oră de pe o adresă de e-mail și
--    6 de pe același calculator (după IP, păstrat doar ca amprentă md5, o zi).
--
-- 4. ANUNȚURILE CU SITE-UL ÎNCHIS (Web Push): fiecare browser care a spus „da”
--    anunțurilor are un rând în push_abonamente. La un mesaj nou, baza cheamă
--    funcția chat-push (pg_net, fără să aștepte), care îl trimite criptat prin
--    serviciul de anunțuri al browserului (Google, Mozilla, Apple). Cheile (VAPID)
--    și parola dintre bază și funcție stau în push_config, pe care n-o poate citi
--    nimeni din pagină; se pun separat, nu stau în git.
--
-- 5. Mesajele nu mai fac și „notificări” în clopoțel: clopoțelul numără acum direct
--    mesajele necitite din chat (altfel s-ar fi numărat de două ori).
-- =========================================================

-- ---------- 1. coloanele noi ----------
alter table public.social_messages
  add column if not exists client_id uuid,
  add column if not exists delivered_at timestamptz,
  add column if not exists withdrawn_at timestamptz,
  add column if not exists image_path text,
  add column if not exists context jsonb,
  add column if not exists updated_at timestamptz not null default now();

update public.social_messages set updated_at = coalesce(read_at, created_at);
update public.social_messages set guest_email = lower(trim(guest_email)) where guest_email is not null;

create unique index if not exists social_messages_client_uniq
  on public.social_messages (sender_id, client_id) where client_id is not null;
create index if not exists social_messages_updated_idx on public.social_messages (updated_at);
create index if not exists social_messages_sender_idx on public.social_messages (sender_id, created_at);
create index if not exists social_messages_to_admin_idx on public.social_messages (created_at) where to_admin;
create index if not exists social_messages_image_idx on public.social_messages (image_path) where image_path is not null;

create or replace function public.social_messages_paza()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.updated_at := now();
    new.read_at := null;
    new.delivered_at := null;
    new.withdrawn_at := null;
    if length(new.body) > 4000 then
      raise exception 'mesaj prea lung';
    end if;
    if new.template_key is not null and length(new.body) > 200
       and not exists (select 1 from public.profiles p where p.id = new.sender_id and p.role = 'admin') then
      raise exception 'șablon prea lung';
    end if;
    if new.image_path is not null
       and (new.sender_id is null or split_part(new.image_path, '/', 1) <> new.sender_id::text) then
      raise exception 'poza nu e a celui care trimite';
    end if;
    if new.context is not null
       and (jsonb_typeof(new.context) <> 'object' or length(new.context::text) > 600) then
      new.context := null;
    end if;
  else
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists social_messages_paza on public.social_messages;
create trigger social_messages_paza
  before insert or update on public.social_messages
  for each row execute function public.social_messages_paza();

-- din pagină se schimbă doar bifele; restul (retragerea), prin chat_retrage
revoke update on public.social_messages from anon, authenticated;
grant update (read_at, delivered_at) on public.social_messages to authenticated;

-- ---------- 2. funcțiile chatului ----------

/* Conversațiile mele: cheia fiecăreia, ultimul mesaj, mesajele necitite.
   Cheile, ca în pagină: profesorul are „u:<elev>” și „v:<e-mailul vizitatorului>”;
   elevul are „prof” (tot ce vorbește cu profesorul) și „u:<coleg>”. */
create or replace function public.chat_conversatii()
returns table (cheie text, ultimul_id uuid, necitite uuid[], numar bigint)
language sql
stable
security definer
set search_path = public
as $$
  with eu as (select auth.uid() as uid, public.is_admin_user() as adm),
  admini as (select id from public.profiles where role = 'admin'),
  m as (
    select s.id, s.sender_id, s.read_at, s.withdrawn_at, s.created_at,
      case
        when e.adm then
          case when s.sender_id is null then 'v:' || lower(s.guest_email)
               when s.sender_id = e.uid then 'u:' || s.recipient_id::text
               else 'u:' || s.sender_id::text end
        else
          case when s.to_admin
                 or s.sender_id in (select id from admini)
                 or s.recipient_id in (select id from admini) then 'prof'
               when s.sender_id = e.uid then 'u:' || s.recipient_id::text
               else 'u:' || s.sender_id::text end
      end as k
    from public.social_messages s, eu e
    where e.uid is not null
      and (s.sender_id = e.uid or s.recipient_id = e.uid or (s.to_admin and e.adm))
  )
  select m.k,
         (array_agg(m.id order by m.created_at desc))[1],
         coalesce(array_agg(m.id) filter (
           where m.sender_id is distinct from (select uid from eu)
             and m.read_at is null and m.withdrawn_at is null), '{}'),
         count(*)
    from m
   where m.k is not null
   group by m.k;
$$;

/* „Mi-au ajuns”: o filă a mea, deschisă, a primit mesajele (la cel care le-a
   scris apar două bife). Pentru toate mesajele care mi-au venit și n-aveau încă. */
create or replace function public.chat_confirma_primite()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  adm boolean := public.is_admin_user();
  n integer;
begin
  if uid is null then return 0; end if;
  update public.social_messages
     set delivered_at = now()
   where delivered_at is null
     and withdrawn_at is null
     and sender_id is distinct from uid
     and (recipient_id = uid or (to_admin and adm));
  get diagnostics n = row_count;
  return n;
end;
$$;

/* „Le-am văzut”: toate mesajele necitite dintr-o conversație (văzut înseamnă și ajuns). */
create or replace function public.chat_marcheaza_citite(p_cheie text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  adm boolean := public.is_admin_user();
  x uuid;
  n integer := 0;
begin
  if uid is null or p_cheie is null then return 0; end if;
  if p_cheie = 'prof' then
    update public.social_messages
       set read_at = now(), delivered_at = coalesce(delivered_at, now())
     where recipient_id = uid and read_at is null
       and sender_id in (select id from public.profiles where role = 'admin');
  elsif p_cheie like 'u:%' then
    x := substr(p_cheie, 3)::uuid;
    if adm then
      update public.social_messages
         set read_at = now(), delivered_at = coalesce(delivered_at, now())
       where sender_id = x and read_at is null and (to_admin or recipient_id = uid);
    else
      update public.social_messages
         set read_at = now(), delivered_at = coalesce(delivered_at, now())
       where sender_id = x and recipient_id = uid and read_at is null;
    end if;
  elsif p_cheie like 'v:%' and adm then
    update public.social_messages
       set read_at = now(), delivered_at = coalesce(delivered_at, now())
     where sender_id is null and to_admin and read_at is null
       and lower(guest_email) = lower(substr(p_cheie, 3));
  end if;
  get diagnostics n = row_count;
  return n;
end;
$$;

/* Retragerea: doar mesajul meu, doar în primele 5 minute (plus câteva secunde
   pentru „Anulează” din pagină). Textul, poza și pagina se șterg de tot. */
create or replace function public.chat_retrage(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  r public.social_messages%rowtype;
begin
  if uid is null then return jsonb_build_object('eroare', 'cont'); end if;
  select * into r from public.social_messages where id = p_id and sender_id = uid;
  if r.id is null then return jsonb_build_object('eroare', 'nu'); end if;
  if r.withdrawn_at is not null then return jsonb_build_object('ok', true); end if;
  if r.created_at < now() - interval '5 minutes 20 seconds' then
    return jsonb_build_object('eroare', 'tarziu');
  end if;
  update public.social_messages
     set withdrawn_at = now(), body = '', image_path = null, context = null
   where id = p_id;
  return jsonb_build_object('ok', true, 'poza', r.image_path);
end;
$$;

/* „De obicei răspunde în…”: mediana (în secunde) dintre primul mesaj al unui
   elev și răspunsul profesorului, pe ultimele 120 de zile. Dă doar numărul,
   deci o poate cere și un vizitator. */
create or replace function public.chat_timp_raspuns()
returns double precision
language sql
stable
security definer
set search_path = public
as $$
  select percentile_cont(0.5) within group (order by d)
    from (
      select extract(epoch from (r.created_at - (
               select min(q.created_at)
                 from public.social_messages q
                where q.to_admin and q.sender_id = r.recipient_id
                  and q.created_at < r.created_at
                  and q.created_at > coalesce((
                        select max(p.created_at) from public.social_messages p
                         where p.recipient_id = r.recipient_id and p.sender_id = r.sender_id
                           and p.created_at < r.created_at), '-infinity'::timestamptz)
             )))::double precision as d
        from public.social_messages r
        join public.profiles a on a.id = r.sender_id and a.role = 'admin'
       where r.recipient_id is not null
         and r.created_at > now() - interval '120 days'
    ) x
   where d is not null;
$$;

/* Mesajul liber între colegi (cel mult 30 de litere, câte îi dau punctele),
   acum cu client_id (fără dubluri la retrimitere) și cu rândul înapoi. */
drop function if exists public.send_free_message(uuid, text);
create or replace function public.send_free_message(p_recipient uuid, p_body text, p_client_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid       uuid := auth.uid();
  pts       integer;
  allowance integer;
  used      integer;
  clean     text;
  r         public.social_messages%rowtype;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  if p_client_id is not null then
    select * into r from public.social_messages where sender_id = uid and client_id = p_client_id;
    if r.id is not null then
      return jsonb_build_object('ok', true, 'id', r.id, 'created_at', r.created_at);
    end if;
  end if;
  clean := trim(coalesce(p_body, ''));
  if length(clean) = 0 then return jsonb_build_object('error', 'empty'); end if;
  if length(clean) > 30 then return jsonb_build_object('error', 'too-long'); end if;
  if p_recipient = uid then return jsonb_build_object('error', 'self'); end if;

  select points into pts from public.profiles where id = uid;
  allowance := 3 + floor(coalesce(pts, 0) / 100.0);

  -- Mesajele libere pe care i le-am trimis deja (template_key IS NULL).
  select count(*) into used
    from public.social_messages
   where sender_id = uid and recipient_id = p_recipient
     and to_admin = false and template_key is null;

  if used >= allowance then
    return jsonb_build_object('error', 'quota', 'allowance', allowance, 'used', used, 'remaining', 0);
  end if;

  insert into public.social_messages (sender_id, recipient_id, to_admin, body, template_key, client_id)
    values (uid, p_recipient, false, clean, null, p_client_id)
  returning * into r;

  return jsonb_build_object('ok', true, 'id', r.id, 'created_at', r.created_at,
                            'allowance', allowance, 'used', used + 1, 'remaining', allowance - used - 1);
end;
$$;
grant execute on function public.send_free_message(uuid, text, uuid) to authenticated;

-- ---------- 3. vizitatorul ----------
create table if not exists public.chat_vizitatori (
  id bigint generated always as identity primary key,
  email text not null,
  ip_hash text,
  la timestamptz not null default now()
);
alter table public.chat_vizitatori enable row level security;
revoke all on public.chat_vizitatori from anon, authenticated;
create index if not exists chat_vizitatori_la_idx on public.chat_vizitatori (la);

drop function if exists public.contact_teacher(text, text, text);
create or replace function public.contact_teacher(p_name text, p_email text, p_body text, p_context jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  em     text := lower(trim(coalesce(p_email, '')));
  corp   text := trim(coalesce(p_body, ''));
  ip     text;
  amp    text;
  n_em   integer;
  n_ip   integer;
  primul timestamptz;
begin
  if corp = '' then return jsonb_build_object('eroare', 'gol'); end if;
  if length(em) > 200 or em !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    return jsonb_build_object('eroare', 'email');
  end if;
  begin
    ip := trim(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1));
  exception when others then
    ip := '';
  end;
  amp := case when ip <> '' then md5(ip) end;

  delete from public.chat_vizitatori where la < now() - interval '1 day';
  select count(*) into n_em from public.chat_vizitatori where email = em and la > now() - interval '1 hour';
  select count(*) into n_ip from public.chat_vizitatori where amp is not null and ip_hash = amp and la > now() - interval '1 hour';
  if n_em >= 3 or n_ip >= 6 then
    select min(la) into primul from public.chat_vizitatori
     where (email = em or (amp is not null and ip_hash = amp)) and la > now() - interval '1 hour';
    return jsonb_build_object('eroare', 'limita',
      'minute', greatest(1, ceil(extract(epoch from (primul + interval '1 hour' - now())) / 60)));
  end if;

  insert into public.chat_vizitatori (email, ip_hash) values (em, amp);
  insert into public.social_messages (sender_id, recipient_id, to_admin, body, guest_name, guest_email, context)
  values (null, null, true, left(corp, 2000), nullif(left(trim(coalesce(p_name, '')), 80), ''), em,
          case when jsonb_typeof(p_context) = 'object' then p_context end);
  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.contact_teacher(text, text, text, jsonb) to anon, authenticated;
grant execute on function public.chat_timp_raspuns() to anon, authenticated;
grant execute on function public.chat_conversatii() to authenticated;
grant execute on function public.chat_confirma_primite() to authenticated;
grant execute on function public.chat_marcheaza_citite(text) to authenticated;
grant execute on function public.chat_retrage(uuid) to authenticated;
revoke execute on function public.chat_conversatii() from anon;
revoke execute on function public.chat_confirma_primite() from anon;
revoke execute on function public.chat_marcheaza_citite(text) from anon;
revoke execute on function public.chat_retrage(uuid) from anon;

-- ---------- pozele din mesaje: găleata privată „chat-poze” ----------
-- fiecare își pune pozele în dosarul lui (<id>/…); le vede el și cel căruia i-a scris
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-poze', 'chat-poze', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists chat_poze_pune on storage.objects;
create policy chat_poze_pune on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-poze' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists chat_poze_schimba on storage.objects;
create policy chat_poze_schimba on storage.objects for update to authenticated
  using (bucket_id = 'chat-poze' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'chat-poze' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists chat_poze_sterge on storage.objects;
create policy chat_poze_sterge on storage.objects for delete to authenticated
  using (bucket_id = 'chat-poze' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists chat_poze_citire on storage.objects;
create policy chat_poze_citire on storage.objects for select to authenticated
  using (bucket_id = 'chat-poze' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.social_messages m
                where m.image_path = storage.objects.name and m.withdrawn_at is null
                  and (m.recipient_id = auth.uid() or (m.to_admin and public.is_admin_user())))));

-- ---------- 4. anunțurile cu site-ul închis (Web Push) ----------
create extension if not exists pg_net with schema extensions;

create table if not exists public.push_abonamente (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  abonare jsonb not null,
  creat_la timestamptz not null default now()
);
create index if not exists push_abonamente_user_idx on public.push_abonamente (user_id);
alter table public.push_abonamente enable row level security;
revoke all on public.push_abonamente from anon, authenticated;
grant select on public.push_abonamente to authenticated;
drop policy if exists push_abonamente_ale_mele on public.push_abonamente;
create policy push_abonamente_ale_mele on public.push_abonamente for select to authenticated
  using (user_id = auth.uid());

-- cheile VAPID și parola dintre bază și funcția chat-push: nu le citește nimeni din pagină
create table if not exists public.push_config (
  id smallint primary key default 1 check (id = 1),
  vapid_jwk jsonb not null,
  vapid_public text not null,
  secret text not null
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;

/* Browserul ăsta vrea anunțuri pentru contul meu. Același browser poate fi
   înainte al altui cont (un calculator al familiei): abonarea trece la mine. */
create or replace function public.chat_aboneaza(p_abonare jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  ep text := p_abonare ->> 'endpoint';
begin
  if uid is null then raise exception 'not signed in'; end if;
  if ep is null or ep !~ '^https://' or length(ep) > 1000
     or coalesce(p_abonare #>> '{keys,p256dh}', '') = '' or coalesce(p_abonare #>> '{keys,auth}', '') = '' then
    raise exception 'abonare greșită';
  end if;
  delete from public.push_abonamente where endpoint = ep;
  insert into public.push_abonamente (user_id, endpoint, abonare)
  values (uid, ep, jsonb_build_object('endpoint', ep, 'keys', p_abonare -> 'keys'));
  -- cel mult 10 browsere pe cont: cele mai vechi pleacă
  delete from public.push_abonamente
   where user_id = uid
     and id not in (select id from public.push_abonamente where user_id = uid order by creat_la desc limit 10);
end;
$$;

create or replace function public.chat_dezaboneaza(p_endpoint text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_abonamente where endpoint = p_endpoint and user_id = auth.uid();
$$;

grant execute on function public.chat_aboneaza(jsonb) to authenticated;
grant execute on function public.chat_dezaboneaza(text) to authenticated;
revoke execute on function public.chat_aboneaza(jsonb) from anon;
revoke execute on function public.chat_dezaboneaza(text) from anon;

/* La un mesaj nou: dacă cel care îl primește are anunțurile pornite într-un
   browser, baza cheamă funcția chat-push. pg_net trimite după ce mesajul s-a
   salvat și nu-l ține pe loc; dacă ceva nu merge, mesajul pleacă oricum. */
create or replace function public.chat_push_anunta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  s text;
begin
  if not exists (
    select 1 from public.push_abonamente a
     where a.user_id = new.recipient_id
        or (new.to_admin and a.user_id in (select id from public.profiles where role = 'admin'))
  ) then
    return new;
  end if;
  select secret into s from public.push_config where id = 1;
  if s is null then return new; end if;
  perform net.http_post(
    url := 'https://xfxfjxalovyutbtmjozd.supabase.co/functions/v1/chat-push',
    body := jsonb_build_object('id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-chat-secret', s),
    timeout_milliseconds := 8000
  );
  return new;
exception when others then
  return new;
end;
$$;

drop trigger if exists social_messages_push on public.social_messages;
create trigger social_messages_push
  after insert on public.social_messages
  for each row execute function public.chat_push_anunta();

-- ---------- 5. mesajele nu mai fac și notificări în clopoțel ----------
drop trigger if exists messages_notify on public.social_messages;
drop function if exists public.notify_message();
update public.social_notifications set read_at = now() where type = 'message' and read_at is null;

-- funcția chat-push citește cu rolul service_role (tabelele noi nu i se dau singure)
grant select on public.push_config to service_role;
grant select, delete on public.push_abonamente to service_role;
grant select on public.social_messages, public.profiles to service_role;

-- funcțiile sunt, din oficiu, ale tuturor (PUBLIC): cele ale chatului rămân doar pentru cei din cont
revoke execute on function public.chat_conversatii() from public, anon;
revoke execute on function public.chat_confirma_primite() from public, anon;
revoke execute on function public.chat_marcheaza_citite(text) from public, anon;
revoke execute on function public.chat_retrage(uuid) from public, anon;
revoke execute on function public.chat_aboneaza(jsonb) from public, anon;
revoke execute on function public.chat_dezaboneaza(text) from public, anon;
revoke execute on function public.send_free_message(uuid, text, uuid) from public, anon;
revoke execute on function public.chat_push_anunta() from public, anon, authenticated;
revoke execute on function public.social_messages_paza() from public, anon, authenticated;
