-- =========================================================
-- 0123 · LICEU: orarul nou, de la 2 decembrie 2026
--
-- Marius a trimis pe 1 dec. orarul nou. Față de cel din 21 sept. se schimbă
-- doar două zile:
--
--   · MARȚI începe cu o oră mai devreme și are cinci ore, nu patru:
--       14:50 10D (s23) · 15:40 11F (s27) · 16:35 9B (s16) · 17:25 9B (s16)
--       · 18:15 10D (s23)
--     (înainte: 15:40 9B · 16:35 10D · 17:25 9B · 18:15 10D)
--   · JOI pierde ora lui 11F de la 15:40: 11F a trecut pe marți.
--
-- Luni, miercuri și vineri rămân la fel. Tot 23 de ore pe săptămână.
--
-- 1. ORARELE VECHI RĂMÂN. Orarul nou intră ca al patrulea, cu eticheta lui
--    („Orar – 2 dec."), ca în 0098: orele de până acum se citesc mai departe
--    după orarul care era atunci în vigoare.
--
-- 2. DE CE DE LA 2 DEC. Orarul a venit pe 1 dec. (zi liberă), deci ține de mâine.
--    Marțea nouă se vede abia pe 8 dec.; singura zi pe care data o atinge e joi,
--    3 dec., când ora lui 11F de la 15:40 nu mai e. Dacă orarul ține de fapt de
--    luni, 7 dec., se schimbă doar data de mai jos.
--
-- 3. PLANIFICĂRILE SE MUTĂ ȘI ELE, de la aceeași dată. O oră din planificare își
--    găsește locul în orar după clasă, zi și ceasul de început (liceu_azi, 0091).
--    Marțea, 9B avea prima oră la 15:40, acum la 16:35; 10D avea prima oră la
--    16:35, acum la 14:50. Orele de la 17:25 (9B) și 18:15 (10D) rămân pe loc.
--    Fișele nu se ating: ele stau pe numărul orei (school_fise.ore), nu pe ceas.
-- =========================================================

insert into public.school_timetable (clasa, an_scolar, zi, period, sala, valabil_de_la, eticheta) values
  ('11B','2026-2027','luni','1','s19','2026-12-02','Orar – 2 dec.'),
  ('12D','2026-2027','luni','2','s25','2026-12-02','Orar – 2 dec.'),
  ('12F','2026-2027','luni','3','s27','2026-12-02','Orar – 2 dec.'),
  ('12C','2026-2027','luni','4','s24','2026-12-02','Orar – 2 dec.'),
  ('10D','2026-2027','marti','9','s23','2026-12-02','Orar – 2 dec.'),
  ('11F','2026-2027','marti','10','s27','2026-12-02','Orar – 2 dec.'),
  ('9B','2026-2027','marti','11','s16','2026-12-02','Orar – 2 dec.'),
  ('9B','2026-2027','marti','12','s16','2026-12-02','Orar – 2 dec.'),
  ('10D','2026-2027','marti','13','s23','2026-12-02','Orar – 2 dec.'),
  ('12C','2026-2027','miercuri','1','s24','2026-12-02','Orar – 2 dec.'),
  ('11D','2026-2027','miercuri','2','s21','2026-12-02','Orar – 2 dec.'),
  ('11C','2026-2027','miercuri','5','s20','2026-12-02','Orar – 2 dec.'),
  ('11B','2026-2027','miercuri','6','s19','2026-12-02','Orar – 2 dec.'),
  ('12D','2026-2027','joi','2','s25','2026-12-02','Orar – 2 dec.'),
  ('11D','2026-2027','joi','6','s21','2026-12-02','Orar – 2 dec.'),
  ('9B','2026-2027','joi','7','s16','2026-12-02','Orar – 2 dec.'),
  ('10D','2026-2027','joi','8','s23','2026-12-02','Orar – 2 dec.'),
  ('12D','2026-2027','vineri','1','s25','2026-12-02','Orar – 2 dec.'),
  ('12C','2026-2027','vineri','2','s24','2026-12-02','Orar – 2 dec.'),
  ('11C','2026-2027','vineri','3','s20','2026-12-02','Orar – 2 dec.'),
  ('11C','2026-2027','vineri','4','s20','2026-12-02','Orar – 2 dec.'),
  ('11D','2026-2027','vineri','5','s21','2026-12-02','Orar – 2 dec.'),
  ('11B','2026-2027','vineri','6','s19','2026-12-02','Orar – 2 dec.');

/* Ordinea contează din cauza cheii unice (clasa, an, data, ora): niciuna dintre
   mutări nu cade pe un ceas pe care clasa îl are deja în aceeași zi. */
update public.school_plan set ora = '16:35'
 where an_scolar = '2026-2027' and clasa = '9B' and zi = 'marti'
   and data >= '2026-12-02' and ora = '15:40';

update public.school_plan set ora = '14:50'
 where an_scolar = '2026-2027' and clasa = '10D' and zi = 'marti'
   and data >= '2026-12-02' and ora = '16:35';

-- ---------- paza de după ----------
do $$
declare n int;
begin
  select count(*) into n from public.school_timetable
   where an_scolar = '2026-2027' and valabil_de_la = '2026-12-02';
  if n <> 23 then
    raise exception 'Orarul din 2 dec. are % ore, așteptam 23.', n;
  end if;

  select count(distinct valabil_de_la) into n from public.school_timetable where an_scolar = '2026-2027';
  if n <> 4 then
    raise exception 'Am găsit % orare, așteptam 4 (7, 14, 21 sept. și 2 dec.).', n;
  end if;

  /* Nicio oră de planificare de după 2 dec. nu mai stă la ceasul vechi. */
  select count(*) into n from public.school_plan
   where an_scolar = '2026-2027' and zi = 'marti' and data >= '2026-12-02'
     and ((clasa = '9B' and ora = '15:40') or (clasa = '10D' and ora = '16:35'));
  if n > 0 then
    raise exception '% ore de marți au rămas la ceasul vechi.', n;
  end if;

  /* Aceeași pază ca în 0098: fiecare oră din planificări își găsește locul în
     orarul care era în vigoare în ziua ei. */
  select count(*) into n
  from public.school_plan p
  join (select (e->>'id') as id, (e->>'start') as inceput
          from public.school_config c, jsonb_array_elements(c.valoare) e
         where c.cheie = 'intervale') iv on iv.inceput = p.ora
  where p.an_scolar = '2026-2027'
    and not exists (
      select 1 from public.school_timetable t
       where t.clasa = p.clasa and t.zi = p.zi and t.period = iv.id
         and t.valabil_de_la = (select max(valabil_de_la) from public.school_timetable
                                 where an_scolar = '2026-2027' and valabil_de_la <= p.data));
  if n > 0 then
    raise exception '% ore din planificări nu-și găsesc locul în orar.', n;
  end if;

  /* Și invers: orele planificate rămase fără ceas cunoscut (ora scrisă greșit)
     ar scăpa de paza de mai sus. */
  select count(*) into n from public.school_plan p
   where p.an_scolar = '2026-2027'
     and not exists (select 1 from public.school_config c, jsonb_array_elements(c.valoare) e
                      where c.cheie = 'intervale' and e->>'start' = p.ora);
  if n > 0 then
    raise exception '% ore din planificări au un ceas care nu e în intervale.', n;
  end if;

  raise notice 'Orarul din 2 dec. e în bază, iar marțile lui 9B și 10D s-au mutat.';
end $$;
