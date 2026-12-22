-- =========================================================
-- 0158_lobby_margini.sql · „Cu colegii”: margini la 0157, după două citiri cu ochi de adversar.
--
-- 1. Gazda care joacă pune pauză numai pe rezultat ori mai devreme de 4 s înainte de deschiderea întrebării
--    (la 0157: 3 s). Întrebarea pleacă spre telefoane cu 3 s înainte de deschisa_la; secunda în plus acoperă
--    clipele în care comanda își așteaptă rândul, pentru că now() e începutul tranzacției. Ceasul se citește și
--    după blocare (clock_timestamp), deci nicio așteptare mai lungă nu mai strecoară pauza. Profesorul și gazda
--    de la tablă pun pauză oricând, ca până acum.
-- 2. Un elev al cărui prenume doar arată ca „Profesor” primește tot „Membru …”, ca un „Profesor” scris cu litere
--    latine: litere care seamănă (chirilice, grecești, cherokee, cifre zero din alte scrieri …), litere late ori
--    matematice, semne nevăzute ori spații subțiri între litere, accente de sine stătătoare între litere, litere
--    subliniate ori tăiate, scris întors, litere rărite („P R O F E S O R”, „Ana P R O F”), greșeli de scriere
--    („Professor”, „Profesorr”), semne puse în locul literelor („PROFE$OR”, „PR0F3S0R”, „Profeſor”). Se verifică
--    și ce se vede în cameră, după tăierea la 20 de semne („Profesor” urmat de semne nevăzute și de altceva).
--    Numele obișnuite rămân cum sunt. Profesorul adevărat rămâne „Profesor”.
-- 3. Un prenume din care pe ecran nu se vede nimic (numai U+200B ori alte semne nevăzute) e gol, ca unul nescris:
--    se trece la numele afișat, apoi la „Membru”. Ce nu se vede la începutul numelor nu se mai socotește.
--
-- Paza adevărată e câmpul „profesor” de pe server (de la 0157, din contul profesorului): paginile pun semnul
-- profesorului numai după el, niciodată după nume. Verificarea numelui e doar o politețe, cu margini știute:
-- Unicode are prea multe desene care seamănă cu „Profesor” ca să fie prinse toate, se uită numai la primele
-- 200 de semne, iar un nume foarte ciudat poate primi „Membru” fără să fie titlu. Nimic nu se sprijină pe ea.
--
-- Numai funcții (create or replace) și drepturile lor; tabelele rămân cum sunt. Se poate rula de două ori.
-- Proiectul: Diverse/LOBBY-PROIECT.md (erata din 22 dec. 2026).
-- =========================================================

-- ---------------------------------------------------------
-- 1. Titlul de profesor, și cu literele care doar seamănă
-- ---------------------------------------------------------

-- E un titlu de profesor într-un nume? („Profesor”, „profesoară”, „Prof.”, „Profu” …; „Profira” nu e.)
-- Se uită la ce arată numele pe ecran, nu doar la ce e scris, și numai la primele 200 de semne (în cameră se văd
-- oricum cel mult 20), ca un nume foarte lung să nu coste; tot așa semnele bidi și regula de la 0157:
--   • numele se ia o dată cum e scris și încă o dată fără spațiile subțiri (U+2006, U+2008–U+200A, U+202F,
--     U+205F), fără semnele de control care nu se văd (U+000B, U+000C, U+001C–U+001F, U+0085) și fără accentele
--     de sine stătătoare (U+00A8, U+00AF, U+00B4, U+00B8, U+02D8–U+02DD, U+0384, U+0385 și surorile lor), pe care
--     NFKD le-ar face spațiu: „Pro” + accent ori spațiu subțire + „fesor” e un cuvânt, „Ana” + accent + „Profesor”
--     rămâne două;
--   • s-ul lung (U+017F) arată ca f, deci devine f;
--   • NFKD: literele late, cele matematice (aldine, cursive, de mână …), cele încercuite ori în pătrat și cele
--     de sus ori de jos devin litere obișnuite, iar semnele de pe litere (accente, sublinieri, tăieturi) se desprind;
--   • semnele desprinse și caracterele nevăzute (spațiul fără lățime, legăturile, BOM …) se șterg;
--   • literele care seamănă cu cele latine (harta: chirilice, grecești, latine de tipar mic ori cu cârlig, lisu,
--     cherokee, armene, copte, canadiene, runice, liciene, osage, tifinagh, cifrele zero și literele rotunde din
--     scrierile indiene, din Asia de sud-est, arabe și ebraice, câteva semne de monedă ori de matematică, literele
--     albe din cercuri ori pătrate pline) devin latine, mici; harta se pune o dată înainte de litera mică și încă
--     o dată după ea, pentru literele mari a căror literă mică e în hartă (U+01A4, a cărei literă mică U+01A5 e acolo);
--   • cuvintele se iau întregi, fără ce nu e literă în ele („P.r.o.f”), și tăiate la orice nu e literă („Prof.Ana”);
--     tot numele se ia și fără niciun spațiu („P R O F E S O R”), iar literele rărite se lipesc între ele și lângă
--     alte cuvinte („Ana P R O F”); 0, 1 și | se încearcă și drept o, i, l („Pr0fesor”); l și i sunt aceeași
--     literă (I mare și l mic arată la fel);
--   • greșelile de scriere din litere obișnuite: orice literă din titlu se poate dubla („Professor”, „Proffesor”,
--     „Profesoor”, „Profesorr”), iar „Profesora” e tot titlu; „Profira”, „Profil”, „Profiriu”, „Profeta”,
--     „Profesionist”, „Profund” ori „Proiect” nu sunt;
--   • un nume cu semne care întorc ori mută scrisul (bidi: U+202A–U+202E, U+2066–U+2069, U+200E, U+200F, U+061C)
--     poate arăta pe ecran orice, deci se socotește titlu.
-- Prima bucată din `bucati` e regula de la 0157, neschimbată (pe primele 200 de semne): ce prindea atunci acolo
-- se prinde și acum. E o politețe, nu o pază (vezi capul fișierului).
create or replace function public._camera_titlu(p text)
returns boolean
language sql immutable
set search_path = public
as $$
  with harta (din, spre) as (values
    (E'\u023A\u0251\u0391\u03B1\u0410\u0430\u13AA\u1D00\u20B3\u2C65\uA4EE\uAB7A\U0001F150\U0001F170', 'a'),  -- a: chirilice 2, grecești 2, latine 4, lisu 1, cherokee 2, albe în cerc ori pătrat plin 2, semne 1
    (E'\u0299\u0392\u0412\u0432\u13F4\uA4D0\U0001F151\U0001F171', 'b'),  -- b: chirilice 2, grecești 1, latine 1, lisu 1, cherokee 1, albe în cerc ori pătrat plin 2
    (E'\u03C2\u0421\u0441\u13DF\u1D04\u2CA4\u2CA5\uA4DA\U0001F152\U0001F172', 'c'),  -- c: chirilice 2, grecești 1, latine 1, lisu 1, cherokee 1, copte 2, albe în cerc ori pătrat plin 2
    (E'\u0500\u0501\u13A0\u1D05\uA4D3\U0001F153\U0001F173', 'd'),  -- d: chirilice 2, latine 1, lisu 1, cherokee 1, albe în cerc ori pătrat plin 2
    (E'\u0246\u0247\u025B\u0395\u03B5\u0404\u0415\u0435\u0454\u04BC\u04BD\u0510\u0511\u13AC\u1971\u1D07\u212E\u2208\u220A\u22FF\u2D39\uA4F0\uAB32\uAB7C\U0001F154\U0001F174', 'e'),  -- e: chirilice 8, grecești 2, latine 5, lisu 1, cherokee 2, tifinagh 1, din Asia de sud-est 1, albe în cerc ori pătrat plin 2, semne 4
    (E'\u0191\u0192\u0283\u03DC\u03DD\u0492\u0493\u15B4\u16A0\u1D6E\u1D82\u20A3\u222B\uA4DD\uA730\uA798\uA799\uAB35\U0001F155\U0001F175\u0284\u2A0D\uA77C\uA77B\u04FB\u04FA', 'f'),  -- f: chirilice 2, grecești 2, latine 9, lisu 1, canadiene 1, runice 1, albe în cerc ori pătrat plin 2, semne 2
    (E'\u0261\u0262\u0581\u13C0\uA4D6\U0001F156\U0001F176', 'g'),  -- g: latine 2, lisu 1, cherokee 1, armene 1, albe în cerc ori pătrat plin 2
    (E'\u029C\u0397\u041D\u043D\u04BA\u04BB\u0570\u13BB\uA4E7\U0001F157\U0001F177', 'h'),  -- h: chirilice 4, grecești 1, latine 1, lisu 1, cherokee 1, armene 1, albe în cerc ori pătrat plin 2
    (E'\u0131\u0197\u0268\u0269\u026A\u0399\u03B9\u0406\u0456\u1D96\u2C92\u2C93\uA4F2\U0001F158\U0001F178', 'i'),  -- i: chirilice 2, grecești 2, latine 6, lisu 1, copte 2, albe în cerc ori pătrat plin 2
    (E'\u0237\u037F\u03F3\u0408\u0458\u13AB\u1D0A\uA4D9\U0001F159\U0001F179', 'j'),  -- j: chirilice 2, grecești 2, latine 2, lisu 1, cherokee 1, albe în cerc ori pătrat plin 2
    (E'\u039A\u03BA\u041A\u043A\u13E6\u1D0B\uA4D7\U0001F15A\U0001F17A', 'k'),  -- k: chirilice 2, grecești 2, latine 1, lisu 1, cherokee 1, albe în cerc ori pătrat plin 2
    (E'\u0141\u0142\u019A\u01C0\u023D\u026B\u026C\u026D\u029F\u04C0\u04CF\u053C\u13DE\u2C60\u2C61\u2C62\uA4E1\uABAE\U0001F15B\U0001F17B', 'l'),  -- l: chirilice 2, latine 12, lisu 1, cherokee 2, armene 1, albe în cerc ori pătrat plin 2
    (E'\u039C\u041C\u043C\u13B7\u1D0D\uA4DF\U0001F15C\U0001F17C', 'm'),  -- m: chirilice 2, grecești 1, latine 1, lisu 1, cherokee 1, albe în cerc ori pătrat plin 2
    (E'\u0274\u039D\u03B7\u0578\uA4E0\U0001F15D\U0001F17D', 'n'),  -- n: grecești 2, latine 1, lisu 1, armene 1, albe în cerc ori pătrat plin 2
    (E'\u00D8\u00F8\u019F\u0275\u039F\u03BF\u03C3\u041E\u043E\u0555\u0585\u05E1\u0647\u0665\u06BE\u06C1\u06D5\u06F5\u0966\u09E6\u0A66\u0AE6\u0B20\u0B66\u0BE6\u0C02\u0C66\u0C82\u0CE6\u0D02\u0D20\u0D66\u0D82\u0E50\u0ED0\u101D\u1040\u17E0\u1D0F\u1D11\u25CB\u2C9E\u2C9F\u2D54\u3007\uA4F3\uA74A\uA74B\uA74C\uA74D\uAB3D\U000104C2\U000104EA\U0001F15E\U0001F17E\u04E9\u04E8\u0473\u0472\u03B8', 'o'),  -- o: chirilice 2, grecești 3, latine 11, lisu 1, armene 2, copte 2, osage 2, tifinagh 1, indiene 15, din Asia de sud-est 5, arabe 6, ebraice 1, albe în cerc ori pătrat plin 2, semne 2
    (E'\u01A5\u03A1\u03C1\u03FC\u0420\u0440\u048E\u048F\u13E2\u146D\u1D18\u1D29\u1D71\u1D7D\u1D88\u20B1\u2118\u2374\u2C63\u2CA2\u2CA3\uA4D1\uA750\uA751\uA752\uA753\uA754\uA755\uABB2\U00010295\U0001F15F\U0001F17F\u00FE\u00DE\u01BF\u01F7', 'p'),  -- p: chirilice 4, grecești 4, latine 12, lisu 1, cherokee 2, copte 2, canadiene 1, liciene 1, albe în cerc ori pătrat plin 2, semne 3
    (E'\u051A\u051B\u0566\U0001F160\U0001F180', 'q'),  -- q: chirilice 2, armene 1, albe în cerc ori pătrat plin 2
    (E'\u024C\u024D\u027C\u027D\u027E\u0280\u042F\u0433\u044F\u13A1\u13D2\u1587\u16B1\u1D26\u1D72\u1D89\u2C64\u2C85\uA4E3\uA7A6\uA7A7\uAB47\uAB71\uAB81\uABA2\U000104B4\U0001F161\U0001F181\u0491\u0490\u04F7\u1D19\u1D73', 'r'),  -- r: chirilice 3, grecești 1, latine 12, lisu 1, cherokee 5, copte 1, canadiene 1, runice 1, osage 1, albe în cerc ori pătrat plin 2
    (E'\u01BD\u023F\u0282\u0405\u0455\u054F\u13D5\u13DA\u1D74\u1D8A\u20B4\u2C7E\uA4E2\uA731\uA7A8\uA7A9\uABA5\uABAA\U00010296\U0001F162\U0001F182', 's'),  -- s: chirilice 2, latine 9, lisu 1, cherokee 4, armene 1, liciene 1, albe în cerc ori pătrat plin 2, semne 1
    (E'\u03A4\u03C4\u0422\u0442\u13A2\u1D1B\uA4D4\U0001F163\U0001F183', 't'),  -- t: chirilice 2, grecești 2, latine 1, lisu 1, cherokee 1, albe în cerc ori pătrat plin 2
    (E'\u0244\u0289\u03BC\u03C5\u054D\u057D\u1D1C\u1D7E\u1D99\uA4F4\U0001F164\U0001F184', 'u'),  -- u: grecești 2, latine 5, lisu 1, armene 2, albe în cerc ori pătrat plin 2
    (E'\u03BD\u0474\u0475\u13D9\u1D20\uA4E6\U0001F165\U0001F185', 'v'),  -- v: chirilice 2, grecești 1, latine 1, lisu 1, cherokee 1, albe în cerc ori pătrat plin 2
    (E'\u03C9\u051C\u051D\u13B3\u1D21\uA4EA\U0001F166\U0001F186', 'w'),  -- w: chirilice 2, grecești 1, latine 1, lisu 1, cherokee 1, albe în cerc ori pătrat plin 2
    (E'\u03A7\u03C7\u0425\u0445\uA4EB\U0001F167\U0001F187', 'x'),  -- x: chirilice 2, grecești 2, lisu 1, albe în cerc ori pătrat plin 2
    (E'\u028F\u03A5\u03B3\u0423\u0443\u04AE\u04AF\uA4EC\U0001F168\U0001F188', 'y'),  -- y: chirilice 4, grecești 2, latine 1, lisu 1, albe în cerc ori pătrat plin 2
    (E'\u0396\u13C3\u1D22\uA4DC\U0001F169\U0001F189', 'z')   -- z: grecești 1, latine 1, lisu 1, cherokee 1, albe în cerc ori pătrat plin 2
  ), h (din, spre) as (
    select string_agg(din, '' order by spre), string_agg(repeat(spre, char_length(din)), '' order by spre) from harta
  ), nume (s) as (
    select left(coalesce(p, ''), 200)                                           -- numai primele 200 de semne
  ), variante (v) as (
    -- cum e scris; și, dacă are spații subțiri, semne de control nevăzute ori accente de sine stătătoare, fără ele
    select s from nume
    union all
    select translate(s, E'\u017F', 's') from nume where position(E'\u017F' in s) > 0   -- ſ citit ca s (altfel ca f)
    union all
    select r from nume, regexp_replace(s, E'[\u000B\u000C\u001C-\u001F\u0085\u00A8\u00AF\u00B4\u00B8\u02D8-\u02DD\u037A\u0384\u0385\u1FBD\u1FBF-\u1FC1\u1FCD-\u1FCF\u1FDD-\u1FDF\u1FED\u1FEE\u1FFD\u1FFE\u2006\u2008-\u200A\u2017\u202F\u203E\u205F\u309B\u309C\uFC5E-\uFC63\uFE49-\uFE4C\uFE70\uFE72\uFE74\uFE76\uFE78\uFE7A\uFE7C\uFE7E\uFFE3]', '', 'g') as r where r <> s
  ), curat (x) as (
    select translate(lower(translate(
             regexp_replace(normalize(translate(v, E'\u017F\u1E9B\u1E9C\u1E9D', 'ffff'), NFKD),
                            E'[\u0300-\u036F\u0483-\u0489\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F\uFE00-\uFE0F\u00AD\u180B-\u180F\u200B-\u200D\u2060-\u2064\u206A-\u206F\uFEFF\u17B4\u17B5\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A\U000E0000-\U000E007F\U000E0100-\U000E01EF]',
                            '', 'g'),
             h.din, h.spre)),
             h.din, h.spre)                                                     -- harta, și după litera mică
      from variante, h
  ), bucati (b) as (
    select regexp_replace(lower(translate(w, 'Ăă', 'aa')), '[^a-z]', '', 'g')    -- regula de la 0157
      from nume, regexp_split_to_table(nume.s, '\s+') as w
    union all
    select regexp_replace(w, '[^a-z]', '', 'g')                                 -- curățate, întregi
      from curat, regexp_split_to_table(curat.x, '\s+') as w
    union all
    select regexp_replace(translate(w, '01|$5§3€', 'oiisssee'), '[^a-z]', '', 'g')        -- … cu 0, 1, |, $, 5, §, 3, € drept litere
      from curat, regexp_split_to_table(curat.x, '\s+') as w
    union all
    select w from curat, regexp_split_to_table(curat.x, '[^a-z]+') as w         -- … ori tăiate la ce nu e literă
    union all
    select regexp_replace(curat.x, '[^a-z]', '', 'g') from curat                -- tot numele, fără niciun spațiu
    union all
    select regexp_replace(translate(curat.x, '01|$5§3€', 'oiisssee'), '[^a-z]', '', 'g') from curat
    union all
    select regexp_replace(w, '[^a-z]', '', 'g')                                 -- literele rărite, lipite („Ana P R O F”)
      from curat, regexp_split_to_table(regexp_replace(translate(curat.x, '01|$5§3€', 'oiisssee'), '\m([a-z])\s+(?=[a-z]\M)', '\1', 'g'),
                                        '\s+') as w
  )
  select (select s from nume) ~ E'[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]'
      or coalesce((select bool_or(translate(b, 'l', 'i')
                                  ~ '^p+r+o+f+(u+i?|a+|e+s+o+r+(u|e|ui|i|ii)?|e+s+o+a?r+(a|ea|e|eie)?)?$')
                     from bucati), false);
$$;

-- ---------------------------------------------------------
-- 2. Numele din cameră: un prenume din care nu se vede nimic e gol
-- ---------------------------------------------------------

-- Numele fără ce nu se vede la începutul lui: spațiile de orice fel, semnele de control, caracterele nevăzute
-- (U+200B, legăturile, semnele bidi, BOM …), umplutura hangul (U+3164 …), „Braille gol” (U+2800) și semnele
-- de pe litere care n-au nicio literă sub ele. Un nume numai din astfel de semne dă ''. Restul numelui rămâne
-- cum e scris (și accentele de după litere, și ce e la sfârșit).
create or replace function public._camera_vizibil(p text)
returns text
language sql immutable
set search_path = public
as $$
  select regexp_replace(coalesce(p, ''),
           E'^[\u0001-\u0020\u007F-\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180B-\u180F\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF9-\uFFFB\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A\U000E0000-\U000E007F\U000E0100-\U000E01EF\u0300-\u036F\u0483-\u0489\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F]+',
           '');
$$;

-- Numele scurt din cameră: „Ana M.”; „Profesor” numai pentru profesor; „ 2”, „ 3” dacă se repetă.
-- De la 0157: un prenume (ori primul cuvânt din numele afișat) cu un titlu de profesor se socotește gol, deci
-- se trece la regula următoare (numele afișat, apoi „Membru”).
-- De la 0158: ce nu se vede la începutul prenumelui, al numelui afișat (și al celui de-al doilea cuvânt din el)
-- ori al numelui de familie nu se socotește. Un prenume numai din semne nevăzute (de pildă U+200B) e deci gol,
-- ca unul nescris, iar un nume de familie numai din ele nu mai dă inițiala. Restul regulilor rămân cum erau.
create or replace function public._camera_nume(p_user uuid, p_camera uuid)
returns text
language plpgsql stable
set search_path = public
as $$
declare
  p       record;
  v_pren  text;
  v_afis  text;
  v_afis1 text;
  v_afis2 text;
  v_fam   text;
  v_baza  text;
  v_nume  text;
  v_k     integer := 1;
begin
  select x.role, x.first_name, x.last_name, x.display_name into p from public.profiles x where x.id = p_user;
  if p.role = 'admin' then
    v_baza := 'Profesor';
  else
    v_pren  := nullif(btrim(public._camera_vizibil(p.first_name)), '');
    v_afis  := btrim(public._camera_vizibil(p.display_name));
    v_afis1 := nullif(split_part(v_afis, ' ', 1), '');
    v_afis2 := nullif(public._camera_vizibil(split_part(v_afis, ' ', 2)), '');
    v_fam   := nullif(btrim(public._camera_vizibil(p.last_name)), '');
    -- și ce se vede, tăiat la 20 de semne: „Profesor” urmat de semne nevăzute și de altceva nu mai trece
    if public._camera_titlu(v_pren) or public._camera_titlu(left(v_pren, 20)) then v_pren := null; end if;
    if public._camera_titlu(v_afis1) or public._camera_titlu(left(v_afis1, 20)) then v_afis1 := null; end if;
    v_baza := rtrim(left(coalesce(v_pren, v_afis1, 'Membru'), 20));
    if v_fam is not null then
      v_baza := v_baza || ' ' || upper(left(v_fam, 1)) || '.';
    elsif v_pren is null and v_afis2 is not null then
      v_baza := v_baza || ' ' || upper(left(v_afis2, 1)) || '.';
    end if;
  end if;
  v_nume := v_baza;
  while exists (select 1 from public.camere_jucatori j where j.camera = p_camera and j.nume = v_nume) loop
    v_k := v_k + 1;
    v_nume := v_baza || ' ' || v_k;
  end loop;
  return v_nume;
end $$;

-- ---------------------------------------------------------
-- 3. Pauza gazdei care joacă: o secundă de siguranță
-- ---------------------------------------------------------

-- Comenzile. Oricine: plec. Gazda ori profesorul: restul (vezi proiectul, secțiunea 5).
-- De la 0157: cine cheamă, ce cere și dacă are voie se văd întâi, fără blocare; abia apoi blocarea camerei și trecerile.
-- Gazda care joacă: nu scoate și nu primește pe nimeni în rundă, nu pune pauză cu o întrebare deschisă.
-- De la 0158: pauza ei, numai pe rezultat ori mai devreme de 4 s înainte de deschidere (o secundă de siguranță).
create or replace function public.camera_comanda(p_camera uuid, p_ce text, p_cu jsonb default '{}'::jsonb)
returns jsonb
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_eu  uuid := public._camera_eu();
  c     public.camere;
  j     public.camere_jucatori;
  t     public.camere_jucatori;
  v_sef boolean;
  v_joc boolean;   -- gazda joacă și ea: nu grăbește întrebarea, nu-și ia timp de gândire și nu scoate pe nimeni în rundă
  v_l   integer;
  v_cu  jsonb := case when jsonb_typeof(p_cu) = 'object' then p_cu else '{}'::jsonb end;
begin
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu;
  if not found or j.scos then
    raise exception 'camera:nu_esti' using errcode = '42501';
  end if;
  if p_ce is null or p_ce not in ('plec', 'porneste', 'arata', 'mai_departe', 'pauza', 'continua', 'incuie', 'descuie',
                                  'scoate', 'primeste', 'setari', 'joc', 'iar', 'termina', 'inchide') then
    raise exception 'camera:comanda' using errcode = '22023';
  end if;
  if p_ce <> 'plec' and not (j.gazda or j.profesor) then
    raise exception 'camera:nu_poti' using errcode = '42501';
  end if;
  if p_ce = 'plec' and j.plecat and not j.gazda then
    return jsonb_build_object('ok', true);   -- a plecat deja: nimic de schimbat, nimic de sunat
  end if;

  perform pg_advisory_xact_lock(hashtextextended('camera:' || p_camera, 0));
  select * into j from public.camere_jucatori where camera = p_camera and user_id = v_eu;   -- din nou, sub blocare
  if not found or j.scos then
    raise exception 'camera:nu_esti' using errcode = '42501';
  end if;
  perform public._camera_mers(p_camera);
  select * into c from public.camere where id = p_camera;
  if c.inchisa_la is not null then
    return jsonb_build_object('ok', false, 'motiv', 'inchisa');
  end if;

  if p_ce = 'plec' then
    if j.gazda then
      perform public._camera_inchide(p_camera);   -- gazda care pleacă închide camera
    else
      update public.camere_jucatori set plecat = true where camera = p_camera and nr = j.nr and not plecat;
      if found then
        if j.intrat_la < now() - interval '10 seconds' then
          perform public._camera_ating(p_camera);
        else
          -- a intrat (ori a revenit) acum câteva secunde: versiunea crește, dar soneria nu sună iar
          update public.camere set versiune = versiune + 1 where id = p_camera;
        end if;
      end if;
    end if;
    return jsonb_build_object('ok', true);
  end if;

  v_sef := j.gazda or j.profesor;
  v_joc := j.joaca and not j.profesor;
  if not v_sef then
    raise exception 'camera:nu_poti' using errcode = '42501';
  end if;

  if p_ce = 'porneste' then
    if c.faza <> 'asteapta' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    if not exists (select 1 from public.camere_jucatori x where x.camera = p_camera and x.joaca and not x.scos and not x.plecat) then
      return jsonb_build_object('ok', false, 'motiv', 'gol');
    end if;
    perform public._camera_construieste(p_camera);
    select * into c from public.camere where id = p_camera;
    if c.n = 0 then return jsonb_build_object('ok', false, 'motiv', 'fara_intrebari'); end if;
    v_l := (c.arata -> 0 ->> 'secunde')::int;
    update public.camere
       set faza = 'joc', loc = 1, dezvaluita = false, intreaga = true,
           deschisa_la = now() + interval '5 seconds',
           termen = now() + interval '5 seconds' + v_l * interval '1 second',
           urmatoarea_la = null,
           expira = least(creata_la + interval '4 hours', now() + interval '2 hours')
     where id = p_camera;
    update public.camere_jucatori set puncte = 0, bune = 0, timp = 0, raspunsuri = '{}'::jsonb where camera = p_camera;
  elsif p_ce = 'arata' then
    if c.faza <> 'joc' or c.dezvaluita or c.pauza_la is not null or now() < c.deschisa_la then
      return jsonb_build_object('ok', false, 'motiv', 'faza');
    end if;
    if v_joc then return jsonb_build_object('ok', false, 'motiv', 'joci'); end if;
    perform public._camera_judeca(p_camera);
  elsif p_ce = 'mai_departe' then
    if c.faza <> 'joc' or not c.dezvaluita or c.pauza_la is not null then
      return jsonb_build_object('ok', false, 'motiv', 'faza');
    end if;
    perform public._camera_urmatoarea(p_camera);
  elsif p_ce = 'pauza' then
    if c.faza <> 'joc' or c.pauza_la is not null then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    -- gazda care joacă: numai cât nu e nicio întrebare deschisă, adică pe rezultat ori mai devreme de 4 s înainte de
    -- deschidere; altfel ar gândi cât vrea, cu toate punctele vitezei. Întrebarea pleacă spre telefoane cu 3 s înainte,
    -- iar secunda în plus acoperă clipele în care comanda își așteaptă rândul (now() e începutul tranzacției). Ceasul
    -- se citește din nou aici, după blocare, ca nicio așteptare mai lungă să nu strecoare pauza.
    if v_joc and not c.dezvaluita
       and coalesce(greatest(now(), clock_timestamp()) >= c.deschisa_la - interval '4 seconds', true) then
      return jsonb_build_object('ok', false, 'motiv', 'joci');
    end if;
    update public.camere set pauza_la = now(), pauza_viu = now() where id = p_camera;
  elsif p_ce = 'continua' then
    if c.pauza_la is null then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    perform public._camera_continua(p_camera);
  elsif p_ce in ('incuie', 'descuie') then
    update public.camere set incuiata = (p_ce = 'incuie') where id = p_camera;
  elsif p_ce in ('scoate', 'primeste') then
    if coalesce(v_cu ->> 'nr', '') !~ '^[0-9]{1,3}$' then
      return jsonb_build_object('ok', false, 'motiv', 'nu');
    end if;
    select * into t from public.camere_jucatori where camera = p_camera and nr = (v_cu ->> 'nr')::smallint;
    if not found or t.gazda or t.nr = j.nr or (t.profesor and not j.profesor) then
      return jsonb_build_object('ok', false, 'motiv', 'nu');
    end if;
    -- gazda care joacă nu scoate și nu primește pe nimeni cât ține runda (2.17 și 5.5)
    if c.faza = 'joc' and v_joc then
      return jsonb_build_object('ok', false, 'motiv', 'joci');
    end if;
    -- „primeste” îl aduce înapoi numai pe cel scos; pe cine e în cameră ori a plecat singur nu-l atinge
    if p_ce = 'primeste' and not t.scos then
      return jsonb_build_object('ok', false, 'motiv', 'nu');
    end if;
    -- primit înapoi: intră din nou cu codul, când vrea
    update public.camere_jucatori set scos = (p_ce = 'scoate'), plecat = (p_ce = 'primeste') where camera = p_camera and nr = t.nr;
  elsif p_ce in ('setari', 'joc') then
    if c.faza <> 'asteapta' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    if p_ce = 'joc' then
      if coalesce(v_cu ->> 'joc', '') not in ('flashgame', 'verbgame') then
        raise exception 'camera:joc' using errcode = '22023';
      end if;
      update public.camere
         set joc = v_cu ->> 'joc', setari = public._camera_setari(v_cu ->> 'joc', coalesce(v_cu -> 'setari', '{}'::jsonb)),
             folosite = '[]'::jsonb
       where id = p_camera;
    elsif v_cu ? 'setari' then
      update public.camere set setari = public._camera_setari(c.joc, v_cu -> 'setari') where id = p_camera;
    end if;
    if v_cu ->> 'joaca' in ('true', 'false') and j.gazda then
      update public.camere_jucatori set joaca = (v_cu ->> 'joaca')::boolean where camera = p_camera and nr = j.nr;
    end if;
  elsif p_ce = 'iar' then
    if c.faza <> 'podium' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    update public.camere
       set faza = 'asteapta', runda = runda + 1, loc = 0, n = 0, dezvaluita = false, intreaga = true,
           itemi = '[]'::jsonb, arata = '[]'::jsonb, dezvaluiri = '[]'::jsonb,
           deschisa_la = null, termen = null, urmatoarea_la = null,
           expira = least(creata_la + interval '4 hours', now() + interval '45 minutes')
     where id = p_camera;
    update public.camere_jucatori set puncte = 0, bune = 0, timp = 0, raspunsuri = '{}'::jsonb where camera = p_camera;
  elsif p_ce = 'termina' then
    if c.faza <> 'joc' then return jsonb_build_object('ok', false, 'motiv', 'faza'); end if;
    update public.camere set intreaga = false, pauza_la = null, pauza_viu = null where id = p_camera;
    perform public._camera_podium(p_camera);
  elsif p_ce = 'inchide' then
    perform public._camera_inchide(p_camera);
    return jsonb_build_object('ok', true);
  else
    raise exception 'camera:comanda' using errcode = '22023';
  end if;
  perform public._camera_ating(p_camera);
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------
-- 4. Drepturile: create or replace le păstrează; se pun din nou, ca la 0157 (și pe ajutorul nou _camera_vizibil)
-- ---------------------------------------------------------
do $$
declare
  f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace s on s.oid = p.pronamespace
            where s.nspname = 'public' and p.proname like '\_camera\_%' and p.proname <> '_camera_e_membru' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
revoke all on function public.camera_comanda(uuid, text, jsonb) from public, anon;
grant execute on function public.camera_comanda(uuid, text, jsonb) to authenticated;

-- ---------------------------------------------------------
-- 5. PAZA: dacă ceva nu e cum trebuie, migrarea se oprește și nu rămâne nimic
-- ---------------------------------------------------------
do $$
declare
  v_src text;
  v_rau text;
begin
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
              where s.nspname = 'public' and p.proname like 'camera\_%'
                and (not p.prosecdef or not coalesce(p.proconfig @> array['search_path=public'], false)
                     or has_function_privilege('anon', p.oid, 'execute')
                     or not has_function_privilege('authenticated', p.oid, 'execute'))) then
    raise exception 'PAZA 0158: o funcție camera_* nu e definer cu search_path, ori are alte drepturi';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
              where s.nspname = 'public' and p.proname like '\_camera\_%' and p.proname <> '_camera_e_membru'
                and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))) then
    raise exception 'PAZA 0158: un ajutor _camera_* se poate chema din afară';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
              where s.nspname = 'public' and p.proname like '\_camera\_%'
                and not coalesce(p.proconfig @> array['search_path=public'], false)) then
    raise exception 'PAZA 0158: un ajutor _camera_* e fără search_path';
  end if;

  -- titlul: ce prindea 0157 se prinde și acum (în primele 200 de semne), iar numele obișnuite rămân ale lor
  if not public._camera_titlu('Profesor') or not public._camera_titlu('profesoară') or not public._camera_titlu('PROF.')
     or not public._camera_titlu('Ana Profesor') or public._camera_titlu('Profira') or public._camera_titlu('Ana')
     or public._camera_titlu(null) then
    raise exception 'PAZA 0158: _camera_titlu nu mai recunoaște ce recunoștea la 0157';
  end if;
  -- literele care doar seamănă (scrise cu codurile lor, ca fișierul să n-aibă caractere ascunse)
  select string_agg(t.k::text, ', ') into v_rau
    from unnest(array[
           E'\u0420rofesor',                                        -- P chirilic
           E'PR\u041EFES\u041ER',                                    -- O chirilic
           E'\u03A1r\u03BFf',                                        -- P și o grecești
           E'\uFF30\uFF52\uFF4F\uFF46\uFF45\uFF53\uFF4F\uFF52',       -- litere late
           E'\U0001D40F\U0001D42B\U0001D428\U0001D41F',              -- litere matematice aldine
           E'Pro\u200Bfesor', E'Pro\u2060fes\uFEFFor',               -- caractere nevăzute între litere
           E'P\u0332r\u0332o\u0332f\u0332', E'Pr\u00F3fes\u00F6r',    -- subliniate; cu accente
           E'\u1D18\u0280\u1D0F\uA730\u1D07\uA731\u1D0F\u0280',      -- litere mici de tipar
           E'P\u044F\u03C3\u0192\u0454\u0455\u03C3\u044F',           -- litere „de efect”
           E'\u202Erosefor' || 'P', E'Ana\u200F',                    -- scris întors (bidi)
           E'Pro\u017Fesor',                                         -- s lung
           'Prof.Ana', 'Ana_Profesor', 'Pr0fes0r', 'ProfuI', 'Profesoru', 'Profesore',
           E'Ana\u3164Profesor', E'Ana\u00A0Profesor']) with ordinality as t(x, k)
   where not coalesce(public._camera_titlu(t.x), false);
  if v_rau is not null then
    raise exception 'PAZA 0158: _camera_titlu nu prinde literele care doar seamănă (proba %)', v_rau;
  end if;
  -- a doua citire: harta și după litera mică (U+01A4, U+01A6, U+0190, U+A7C5), numele rărit ori cu spații ciudate,
  -- greșelile de scriere, un titlu după 150 de semne nevăzute
  select string_agg(t.k::text, ', ') into v_rau
    from unnest(array[
           E'\u01A4rofesor', E'P\u01A6OFESOR', E'PROF\u0190SOR', E'PROFE\uA7C5OR',
           'P R O F E S O R', E'P\u2009R\u2009O\u2009F\u2009E\u2009S\u2009O\u2009R', E'Pro\u00A0fesor', E'Pro\u3000fesor',
           'P r 0 f', 'Professor', 'Proffesor', 'Profesoor', 'Profesorr', 'Profesora', 'Profesorul', 'PROFESOARELE',
           'Ana P R O F E S O R', 'Ana P R 0 F', repeat(E'\u200B', 150) || 'Profesor']) with ordinality as t(x, k)
   where not coalesce(public._camera_titlu(t.x), false);
  if v_rau is not null then
    raise exception 'PAZA 0158: _camera_titlu nu prinde ce a găsit a doua citire (proba %)', v_rau;
  end if;
  -- fiecare spațiu subțire, semn de control nevăzut ori accent de sine stătător, în mijlocul unui cuvânt
  select string_agg(to_hex(ascii(s)), ', ') into v_rau
    from regexp_split_to_table(E'\u000B\u000C\u001C\u001D\u001E\u001F\u0085\u2006\u2008\u2009\u200A\u202F\u205F\u00A8\u00AF\u00B4\u00B8\u02D8\u02D9\u02DA\u02DB\u02DC\u02DD\u037A\u0384\u0385\u1FBD\u1FBF\u1FC0\u1FC1\u1FCD\u1FCE\u1FCF\u1FDD\u1FDE\u1FDF\u1FED\u1FEE\u1FFD\u1FFE\u2017\u203E\u309B\u309C\uFC5E\uFC5F\uFC60\uFC61\uFC62\uFC63\uFE49\uFE4A\uFE4B\uFE4C\uFE70\uFE72\uFE74\uFE76\uFE78\uFE7A\uFE7C\uFE7E\uFFE3', '') as s
   where not coalesce(public._camera_titlu('Ana Pro' || s || 'fesor'), false);
  if v_rau is not null then
    raise exception 'PAZA 0158: _camera_titlu nu prinde „Profesor” cu U+% în mijloc', v_rau;
  end if;
  -- fiecare spațiu, de orice fel, ori accent de sine stătător între cuvinte: „Ana Profesor” rămâne prins
  select string_agg(to_hex(ascii(s)), ', ') into v_rau
    from regexp_split_to_table(E'\u0009\u000A\u000B\u000C\u000D\u001C\u001D\u001E\u001F\u0020\u0085\u00A0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200A\u2028\u2029\u202F\u205F\u3000\u3164\u00A8\u00AF\u00B4\u00B8\u02D8\u02D9\u02DA\u02DB\u02DC\u02DD\u037A\u0384\u0385\u1FBD\u1FBF\u1FC0\u1FC1\u1FCD\u1FCE\u1FCF\u1FDD\u1FDE\u1FDF\u1FED\u1FEE\u1FFD\u1FFE\u2017\u203E\u309B\u309C\uFC5E\uFC5F\uFC60\uFC61\uFC62\uFC63\uFE49\uFE4A\uFE4B\uFE4C\uFE70\uFE72\uFE74\uFE76\uFE78\uFE7A\uFE7C\uFE7E\uFFE3', '') as s
   where not coalesce(public._camera_titlu('Ana' || s || 'Profesor'), false);
  if v_rau is not null then
    raise exception 'PAZA 0158: _camera_titlu nu mai prinde „Profesor” după U+%', v_rau;
  end if;
  -- fiecare literă adăugată în hartă la a doua citire, pusă în locul ei în „profesor” și în „PROFESOR”
  select string_agg(to_hex(ascii(c)), ', ') into v_rau
    from (values ('p', E'\u03FC\u146D\u1D29\u2374\U00010295'),
           ('r', E'\u13D2\u1587\u16B1\u1D26\u2C85\uAB47\uAB81\uABA2\U000104B4'),
           ('o', E'\u05E1\u0647\u0665\u06BE\u06C1\u06D5\u06F5\u0966\u09E6\u0A66\u0AE6\u0B20\u0B66\u0BE6\u0C02\u0C66\u0C82\u0CE6\u0D02\u0D20\u0D66\u0D82\u0E50\u0ED0\u101D\u1040\u17E0\u1D11\u25CB\u2D54\u3007\uAB3D\U000104C2\U000104EA'),
           ('f', E'\u0283\u15B4\u16A0\u222B\uAB35'),
           ('e', E'\u0510\u0511\u1971\u2208\u220A\u22FF\u2D39\uAB32'),
           ('s', E'\u01BD\u13D5\uABA5\U00010296')) as h(l, cs),
         regexp_split_to_table(h.cs, '') as c
   where not coalesce(public._camera_titlu(overlay('profesor' placing c from strpos('profesor', h.l) for 1)), false)
      or not coalesce(public._camera_titlu(overlay('PROFESOR' placing c from strpos('profesor', h.l) for 1)), false);
  if v_rau is not null then
    raise exception 'PAZA 0158: _camera_titlu nu prinde litera nouă U+%', v_rau;
  end if;
  select string_agg(t.k::text, ', ') into v_rau
    from unnest(array['Profil', 'Profesionist', 'Prosper', 'Florin', 'Maria-Ioana', 'Ana Maria', '',
           E'\u0418\u0432\u0430\u043D', E'\u03A0\u03B1\u03CD\u03BB\u03BF\u03C2', E'\u0645\u062D\u0645\u062F',
           'Profira', 'Profiriu', 'Profeta', 'Profund', 'Proiect', 'Profi', 'Proorocu', 'Ana Popescu', 'Ioan-Florin', 'Pr. Ion',
           E'\u041F\u0440\u043E\u0444\u0438\u0440\u0430', E'\u0393\u03B9\u03CE\u03C1\u03B3\u03BF\u03C2',
           E'\u0639\u0628\u062F \u0627\u0644\u0644\u0647', E'\u05D9\u05D5\u05E1\u05E3',
           'Ion A B C', 'Ana B Pop', 'Ana P R O F I R A',
           repeat('x', 200) || ' Profesor', repeat('x', 200) || E'\u202E']) with ordinality as t(x, k)
   where coalesce(public._camera_titlu(t.x), true);
  if v_rau is not null then
    raise exception 'PAZA 0158: _camera_titlu prinde nume obișnuite (proba %)', v_rau;
  end if;
  -- nu se poticnește în niciun caracter: câte unul din 97 în 97, din tot Unicode-ul (fără bidi), în bucăți de 150
  perform count(public._camera_titlu(substr(z.s, k, 150)))
     from (select string_agg(chr(g), '') as s from generate_series(1, 1114111, 97) as g
            where g not between 55296 and 57343 and g not in (1564, 8206, 8207)
              and g not between 8234 and 8238 and g not between 8294 and 8297) as z,
          generate_series(1, char_length(z.s), 150) as k;

  -- prenumele din care nu se vede nimic: _camera_vizibil taie numai ce nu se vede la început
  if public._camera_vizibil(E'\u200B\u200B') <> '' or public._camera_vizibil(E'\u200B\u3164\u2800\u00A0\u0301 Ana') <> 'Ana'
     or public._camera_vizibil('Ana') <> 'Ana' or public._camera_vizibil(E'Ana\u0301 \u200B') <> E'Ana\u0301 \u200B'
     or public._camera_vizibil(E'S\u0326tefan') <> E'S\u0326tefan' or public._camera_vizibil(null) <> '' then
    raise exception 'PAZA 0158: _camera_vizibil nu taie bine ce nu se vede la începutul numelui';
  end if;
  v_src := (select p.prosrc from pg_proc p where p.oid = 'public._camera_nume(uuid, uuid)'::regprocedure);
  if position('_camera_vizibil(p.first_name)' in v_src) = 0 or position('_camera_vizibil(p.last_name)' in v_src) = 0
     or position('_camera_vizibil(p.display_name)' in v_src) = 0
     or position('_camera_titlu(v_pren)' in v_src) = 0 or position('_camera_titlu(v_afis1)' in v_src) = 0 then
    raise exception 'PAZA 0158: _camera_nume nu socotește gol prenumele din care nu se vede nimic';
  end if;

  -- ce se vede, tăiat la 20 de semne, trece și el prin verificare; semnele puse în locul literelor; litere noi în hartă
  v_src := (select p.prosrc from pg_proc p where p.oid = 'public._camera_nume(uuid, uuid)'::regprocedure);
  if position('_camera_titlu(left(v_pren, 20))' in v_src) = 0 or position('_camera_titlu(left(v_afis1, 20))' in v_src) = 0
     or position('rtrim(left(coalesce(v_pren, v_afis1, ''Membru''), 20))' in v_src) = 0
     or not public._camera_titlu(left('Profesor' || repeat(E'\u200B', 12) || 'Ana', 20)) then
    raise exception 'PAZA 0158: numele tăiat la 20 de semne nu trece prin verificare';
  end if;
  if not (select bool_and(public._camera_titlu(x)) from unnest(array['PROFE$OR', 'Profe5or', 'PR0F3S0R', 'PROFE§OR',
            'Pr0f€$0r', E'Profe\u017For', E'Pr\u04E9fesor', E'PR\u04E8FESOR', E'\u00DErofesor', E'\u00FErofesor',
            E'Pro\u0284esor', E'P\u0491ofesor', E'Pr\u03B8fesor']) as x)
     or (select bool_or(public._camera_titlu(x)) from unnest(array['Ana', 'Ioana', 'Profira', 'Profil', 'Profiriu', 'Profeta',
            'Profesionist', 'Profund', 'Proiect', 'Alexandru', '5tefan', 'Ana$', E'\u0218tefan',
            E'\u0398\u03B5\u03CC\u03B4\u03C9\u03C1\u03BF\u03C2', E'\u00DE\u00F3runn', E'\u0490\u0440\u0435\u0442\u0430']) as x) then
    raise exception 'PAZA 0158: semnele ori literele noi din hartă nu se citesc cum trebuie';
  end if;

  -- pauza gazdei care joacă: 4 s, cu ceasul citit și după blocare
  v_src := (select p.prosrc from pg_proc p where p.oid = 'public.camera_comanda(uuid, text, jsonb)'::regprocedure);
  if position('c.deschisa_la - interval ''4 seconds''' in v_src) = 0 or position('clock_timestamp()' in v_src) = 0
     or position('c.deschisa_la - interval ''3 seconds''' in v_src) > 0 then
    raise exception 'PAZA 0158: pauza gazdei care joacă nu are secunda de siguranță';
  end if;
  -- și, ca la 0157: întâi cine cheamă, abia apoi blocarea camerei
  if not (position('camera:nu_esti' in v_src) < position('pg_advisory_xact_lock(' in v_src)
          and position('camera:comanda' in v_src) < position('pg_advisory_xact_lock(' in v_src)
          and position('camera:nu_poti' in v_src) < position('pg_advisory_xact_lock(' in v_src)
          and position('pg_advisory_xact_lock(' in v_src) < position('_camera_mers(' in v_src)) then
    raise exception 'PAZA 0158: camera_comanda ia blocarea înainte să vadă cine cheamă';
  end if;
end $$;
