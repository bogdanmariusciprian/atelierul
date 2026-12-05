-- =========================================================
-- CATALOGUL DE LUCRU („Note și evaluări”), în cont.
--
-- Pagina /comunitate/catalog/ ține clasele, elevii, evaluările, notele,
-- observațiile și setările profesorului într-un singur obiect. Până acum
-- obiectul stătea doar în browser (și într-un .json ales de el); acum stă și
-- aici, ca să-l găsească de pe orice calculator ori telefon pe care e în cont.
-- În browser rămâne o copie, ca pagina să meargă și fără internet.
--
-- Sunt note și nume de elevi: le citește și le scrie numai adminul, ca la
-- prezență (0110, 0111). Un singur rând: e un singur profesor.
--
-- `actualizat` e și semnul versiunii: pagina scrie doar dacă rândul e încă
-- cel pe care l-a citit (update … where actualizat = cel știut). Altfel
-- înseamnă că s-a lucrat între timp pe alt dispozitiv, iar pagina le
-- potrivește întâi.
-- Cuprins în română, nume în engleză.
-- =========================================================

create table public.catalog_note (
  id          int primary key default 1 check (id = 1),
  date        jsonb       not null,
  actualizat  timestamptz not null default now()
);

alter table public.catalog_note enable row level security;

create policy "catalog note: adminul citeste"
  on public.catalog_note for select
  to authenticated
  using (public.is_admin_user());

create policy "catalog note: adminul scrie"
  on public.catalog_note for insert
  to authenticated
  with check (public.is_admin_user());

create policy "catalog note: adminul schimba"
  on public.catalog_note for update
  to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

revoke all on public.catalog_note from anon;
revoke delete, truncate on public.catalog_note from authenticated;
grant select, insert, update on public.catalog_note to authenticated;
