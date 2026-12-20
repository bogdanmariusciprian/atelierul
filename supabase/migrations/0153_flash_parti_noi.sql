-- =========================================================
-- Migrarea 0153: două părți noi la FlashGame, „Textul nonliterar” și „Redactare” (rezumatul, vorbirea
-- directă și indirectă, compunerea, textul argumentativ, caracterizarea personajului).
--
-- Regula veche e înlocuită de una mai largă, în aceeași comandă: nicio întrebare nu se schimbă. Cum se
-- aleg întrebările lor într-o rundă e deja în 0152.
-- =========================================================
alter table public.flash_intrebari
  drop constraint if exists flash_intrebari_domeniu_check,
  add constraint flash_intrebari_domeniu_check
    check (domeniu in ('gramatica', 'narativ', 'liric', 'dramatic', 'nonliterar', 'redactare'));

comment on column public.flash_texte.prezentare is
  'Paragrafe, câte unul pe rând. Rândul care începe cu ## e un subtitlu, iar **cuvânt** e îngroșat.';
