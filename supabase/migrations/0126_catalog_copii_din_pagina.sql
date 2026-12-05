-- =========================================================
-- COPII DE SIGURANȚĂ ALE CATALOGULUI, FĂCUTE DIN PAGINĂ.
--
-- Pe 5 dec. 2026 profesorul a cerut un buton „Copie de siguranță”, care să
-- păstreze la cerere catalogul așa cum e. Copiile stau tot în
-- catalog_note_copii (0125), lângă cele făcute direct în bază, iar pagina le
-- arată în Fișier → Copii de siguranță, de unde se pot readuce ori descărca.
--
-- Sunt note și nume de elevi: le pune și le citește numai adminul. Din pagină
-- nu se schimbă și nu se șterg (nu există update ori delete pentru nimeni).
-- Cuprins în română, nume în engleză.
-- =========================================================

create policy "catalog copii: adminul citeste"
  on public.catalog_note_copii for select
  to authenticated
  using (public.is_admin_user());

create policy "catalog copii: adminul pune"
  on public.catalog_note_copii for insert
  to authenticated
  with check (public.is_admin_user());

grant select, insert on public.catalog_note_copii to authenticated;
