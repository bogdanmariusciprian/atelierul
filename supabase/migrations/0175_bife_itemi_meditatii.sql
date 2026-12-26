-- =========================================================
-- 0175 · BIFA „LUCRAT” PE ITEMII DIN JOC, pentru elevii de la meditații
--
-- Cererea lui Marius (26 decembrie 2026): elevii marcați pentru meditații să poată pune o bifă vizibilă
-- pe itemii din joc, ca să se vadă că i-au lucrat.
--
-- Un rând = o bifă. Bifa pusă din greșeală se scoate (rândul se șterge).
--   • citește: fiecare numai bifele lui;
--   • scrie: numai cine are acces la meditații (`has_planner_access()`), numai pe numele lui;
--   • perechea (item, examen) trimite la un item adevărat, ca la `tests_progress`.
--
-- Nu atinge niciun rând existent. Se poate rula de mai multe ori.
-- =========================================================

create table if not exists public.tests_ticks (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  item_id    uuid not null,
  exam       text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id),
  constraint tests_ticks_item_fk foreign key (item_id, exam)
    references public.tests_items (id, exam) on delete cascade on update cascade
);
comment on table public.tests_ticks is
  'Bifa „Lucrat” pusă de elevii de la meditații pe itemii din joc: un rând pe elev și item.';

-- Cheia străină, pentru ștergerea unui item; cheia primară începe cu elevul și nu ajută aici.
create index if not exists tests_ticks_item_idx on public.tests_ticks (item_id, exam);

alter table public.tests_ticks enable row level security;
revoke all on table public.tests_ticks from anon, authenticated;
grant select, insert, delete on table public.tests_ticks to authenticated;

drop policy if exists tests_ticks_read on public.tests_ticks;
create policy tests_ticks_read on public.tests_ticks
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists tests_ticks_put on public.tests_ticks;
create policy tests_ticks_put on public.tests_ticks
  for insert to authenticated with check (user_id = (select auth.uid()) and (select public.has_planner_access()));

drop policy if exists tests_ticks_drop on public.tests_ticks;
create policy tests_ticks_drop on public.tests_ticks
  for delete to authenticated using (user_id = (select auth.uid()));
