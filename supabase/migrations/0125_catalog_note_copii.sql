-- =========================================================
-- COPII DE SIGURANȚĂ ALE CATALOGULUI, în bază.
--
-- Înainte de o schimbare făcută dintr-odată pe tot catalogul (nu din pagină,
-- ci direct în baza site-ului), rândul din catalog_note (0124) se copiază
-- aici, ca să se poată reveni la el. Prima copie: 5 dec. 2026, înainte ca
-- notele cu zecimale și punctele de la lucrările punctate să fie trecute și
-- la observații.
--
-- Sunt note și nume de elevi: tabelul nu e deschis nimănui din pagină (nici
-- adminului din browser); se citește și se scrie doar din baza site-ului.
-- Cuprins în română, nume în engleză.
-- =========================================================

create table public.catalog_note_copii (
  id     bigint generated always as identity primary key,
  facut  timestamptz not null default now(),
  motiv  text        not null,
  date   jsonb       not null
);

alter table public.catalog_note_copii enable row level security;

revoke all on public.catalog_note_copii from anon, authenticated;
