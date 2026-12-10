-- =========================================================
-- 0131 · TABLA ALBĂ: NOTIȚELE CLASEI, DOAR PENTRU PROFESOR
--
-- Cererea lui Marius (10 decembrie 2026): „tooltips la hover, vizibile doar pe
-- admin", ca să-și noteze idei pentru oră (întâi la 11D). Pe tabla clasei
-- arată ce scrie, deci notițele nu au voie să ajungă la elevi.
--
-- DE ACEEA STAU SEPARAT, nu în desenul paginilor ori în starea clasei:
--   • paginile și starea pleacă la elevi (funcțiile din 0115, 0119) și pe
--     canalul live; tabelul ăsta nu e citit de nicio funcție a vizitatorului
--     și nu e în publicația Realtime;
--   • îl citește și îl scrie doar adminul (`is_admin_user()`), ca restul
--     tabelelor tablei (0113).
--
-- Un rând pe clasă: `ideile`, text simplu, o idee pe rând. Pagina le numără
-- singură și arată mai mic ce e între paranteze la sfârșitul rândului.
--
-- Se poate rula de mai multe ori.
-- =========================================================

create table if not exists public.tabla_alba_notite (
  clasa_id       uuid primary key references public.tabla_alba_clase(id) on delete cascade,
  ideile         text not null default '' check (octet_length(ideile) <= 200000),
  actualizat_la  timestamptz not null default now()
);

comment on table public.tabla_alba_notite is
  'Tabla albă: notițele profesorului pe clasă, văzute doar de admin, la trecerea mausului (0131).';

alter table public.tabla_alba_notite enable row level security;
revoke all on public.tabla_alba_notite from anon, authenticated;
grant select, insert, update, delete on public.tabla_alba_notite to authenticated;

drop policy if exists tabla_alba_notite_admin on public.tabla_alba_notite;
create policy tabla_alba_notite_admin on public.tabla_alba_notite
  for all to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

-- ---------- PAZA ----------
do $$
begin
  if not (select relrowsecurity from pg_class where oid = 'public.tabla_alba_notite'::regclass) then
    raise exception '0131: tabla_alba_notite n-are RLS pornit';
  end if;
  if has_table_privilege('anon', 'public.tabla_alba_notite', 'SELECT') then
    raise exception '0131: vizitatorul nelogat poate citi notițele';
  end if;
  if exists (select 1 from pg_publication_tables
             where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tabla_alba_notite') then
    raise exception '0131: notițele ar pleca pe Realtime';
  end if;
  if (select count(*) from pg_policies where schemaname = 'public' and tablename = 'tabla_alba_notite') <> 1 then
    raise exception '0131: notițele trebuie să aibă o singură regulă, a adminului';
  end if;
end $$;
