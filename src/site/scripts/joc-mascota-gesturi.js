// =========================================================
// GESTURILE mascotelor: ce se întâmplă, clipă de clipă, în fiecare gest. Mișcarea dintre două poziții o fac
// arcurile din joc-mascota.js, deci aici se scriu numai pozițiile-cheie, ca într-un desen animat:
// pregătirea, gestul, revenirea. Pozițiile mâinilor sunt în joc-mascota-maini.js, expresiile în
// joc-mascota-fata.js.
//
// UN GEST: `ms` cât ține, `k` cheile: [clipa, poziția]. O cheie schimbă numai ce scrie în ea, în afară de `b`
// (trupul) și `x` (mușchii feței, peste expresie), care se scriu mereu întregi.
//   f expresia · st, dr, am mâinile (stânga ecranului, dreapta, amândouă; o mână nescrisă în prima cheie pleacă spre „usor”,
//   iar cu „ramane” își așteaptă rândul unde era când a pornit gestul) · b trupul, față de repaus
//   x mușchi ai feței · v iuțeala arcurilor · o ce se clatină: canal: [cât, de câte ori pe secundă, faza]
//   em semnele din jur · ochi unde se uită: „tu”, „tinta”, „citeste” sau [x, y] · imp un ghiont: canal: viteză
// Trupul: tx aplecat în față, ty întors, tz înclinat, cy/cp/cr capul (întors, plecat, înclinat), us/uf umerii
// (ridicați, aduși în față), sq turtit, y mai sus, bz șoldul. Fără cifră la coadă, la amândouă părțile.
// `salt`: [clipa, înălțimea, durata] · `rot`: [clipa, axa, câte ture, durata] · `bucla`: clipa de la care se reia
// `calm`: cheia pe care o vede cine a cerut mai puțină mișcare · `numai`: gestul e al unei singure mascote
// `intreg`: are nevoie să se vadă toată · `laFoaie`: numai când se uită de după foaie · `muzica`: numai cu ea
// `oglinda: false`: nu se face niciodată în oglindă (ceasul e numai la mâna stângă)
// `peBataie`: dans cu loviturile scrise chiar pe pași, spre care mascota pornește cu cât îi trebuie ca să le prindă pe bătaie
// (BATAIA, joc-mascota.js) · `deodata`: tot trupul primește cheile odată, fără succesiunea de la bazin spre degete; scris
// într-o cheie, numai de la ea până la prima cheie fără el (un reflex, ca tresăritul)
// `drum`: { de, cat, curba } deplasarea pe ecran care ține de gest (root motion): pornește la clipa `de`, ține `cat` clipe de
// gest și merge după `curba` (cubic-bezier) · `lovitura`: [de la, până la] faza loviturii: înainte e pregătirea, după ea
// ținerea și revenirea; până la capătul ei ceasul gestului merge drept, fără tempoul ales și fără rubato · `sosire`: clipa
// contactului, care își așteaptă mâinile (motion warping): ceasul gestului stă pe loc până ajung la locul lor, cel mult
// SOSIRE (joc-mascota.js) · în chei, `catare` (0–1): cât din poza țintirii (`catarea`) se adună peste trup; ochi „tintit”:
// drept la ce țintește
// =========================================================

const opt = [0, 1, 2, 3, 4, 5, 6, 7];
/* Harta de amestec (blend space): o poză a trupului aflată între două poze-capăt, la `k` din drumul dintre ele (0 = prima,
   1 = a doua), plus ce se mai adaugă peste. Așa, de pildă, consolarea trece pe axa „trist → încurajator”, iar ațipitul pe axa
   „treaz → adormit”, fără ca vreo poză să sară de pe axă. */
const intrePoze = (a, b, k, plus = {}) => {
  const nume = new Set([a, b, plus].flatMap(Object.keys)), r = {};
  // o pereche scrisă o dată (us) și încă o dată numai pe o parte (us1) se desparte, ca partea aceea să le adune pe amândouă
  for (const n of [...nume]) if (!/[01]$/.test(n) && (nume.has(`${n}0`) || nume.has(`${n}1`))) { nume.delete(n); nume.add(`${n}0`); nume.add(`${n}1`); }
  const cat = (o, n) => o[n] ?? (/[01]$/.test(n) ? o[n.slice(0, -1)] : 0) ?? 0;
  for (const n of nume) r[n] = +(cat(a, n) + (cat(b, n) - cat(a, n)) * k + cat(plus, n)).toFixed(3);
  return r;
};
/* Stratul aditiv scris în gest: o atitudine (mândria) adunată peste fiecare poză a lui. */
const cuStrat = (strat, poza) => intrePoze(strat, strat, 0, poza);
/* Capetele axelor: consolarea merge de la TRIST la VOINIC, ațipitul de la TREAZ la ADORMIT; MANDRU e stratul mândriei. */
const TRIST = { tx: 0.18, cp: 0.2, cr: 0.06, us: -0.8, uf: 0.75, sq: -0.04, pe: -0.25 }, VOINIC = { tx: 0.04, cp: -0.02, cr: 0.04, us: 0.15, uf: 0.1, sq: 0.02 };
const TREAZ = { tx: 0.06, cp: 0.1, us: -0.4, cr: 0.03 }, ADORMIT = { tx: 0.16, cp: 0.42, us: -0.9, cr: 0.22, tz: 0.07, bz: 0.04, sq: -0.03, y: -0.02 };
const MANDRU = { tx: -0.1, cp: -0.07, us: 0.12, uf: -0.18, sq: 0.03, vant: 0.75, flacara: 0.5 };
/* Pozele de la care pleacă și la care se întorc gesturile care se reiau: roasul unghiilor, datul din mâini (cu tropăitul lui). */
const UNGHII = { tx: 0.12, cp: 0.08, us: 1.1, uf: 0.75, sq: -0.04, pe: -0.3, bz: 0.04 };
const AGITAT = { tx: -0.06, us: 0.9, cp: -0.06, tz: 0.05, bz: -0.04, py0: 0.035, py1: 0.035 };
const AGITAT_O = { dz0: [0.45, 5], dz1: [0.45, 5, 3.1], my0: [0.045, 5], my1: [0.045, 5, 3.1], py0: [0.035, 2.5], py1: [0.035, 2.5, 3.14], pt0: [0.15, 2.5], pt1: [0.15, 2.5, 3.14], tz: [0.03, 2.5, 3.14], sq: [0.012, 5] };
/* Cât zace leșinat astronautul: se leagănă rar în sus și-n jos, se mai rostogolește o idee și respiră. */
const LESIN_O = { y: [0.025, 0.28], rx: [0.03, 0.2, 1.2], sq: [0.01, 0.33] };
/* Capetele axei pe care se trezește astronautul: de la PLUTIND (leșinat, culcat pe o parte, cu rucsacul stins) la INDREPTAT
   (în picioare, încă moale și cenușiu); pozele dintre ele nu ies de pe drumul acesta. */
const PLUTIND = { flacara: 0, tx: -0.1, cp: -0.24, cr: 0.34, us: -0.8, rz: 1.15, y: -0.07, gri: 0.6, pz0: 0.16, pz1: -0.1 };
const INDREPTAT = { tx: 0.06, cp: 0.14, cr: -0.1, us: -0.2, rz: 0.08, y: 0.03, gri: 0.25 };
/* Țintirea din poze (aim offset): câte o poză a întregului trup pentru privitul în sus, în jos și spre dreapta ecranului (spre
   stânga, aceeași, oglindită: are numai canale care își schimbă semnul), amestecate după unde se uită, [x, y] ca la `ochi`.
   Capul îl întoarce oricum privirea (joc-mascota.js); aici vin pieptul, umerii și restul capului, ca într-o poză făcută de mână. */
const PRIV_SUS = { cp: -0.08, tx: -0.05, us: 0.06, cz: -0.012 }, PRIV_JOS = { cp: 0.12, tx: 0.07, cz: 0.02, us: -0.04, uf: 0.06 }, PRIV_DR = { cy: 0.1, ty: 0.09, cr: -0.03, bz: 0.015 };
const privire = ([x, y], plus = {}) => intrePoze({}, PRIV_DR, x, intrePoze({}, y > 0 ? PRIV_SUS : PRIV_JOS, Math.abs(y), plus));
/* Talpa care se rulează (foot roll) și rămâne lipită de podea (foot locking): talpa nu se înclină din gleznă, ci se rulează pe
   muchia din față (`pt` > 0, călcâiul sus) ori pe cea din spate (`pt` < 0, vârful sus), iar muchia pe care stă nu intră în podea
   și nu alunecă pe ea: glezna urcă și se mută (în lungul tălpii, care e întoarsă puțin în afară) exact cât trebuie. Măsurile sunt
   ale tălpii fulgerului, singurul care stă pe podea (astronautul plutește, iar la el talpa doar se îndoaie la fel); `i`: piciorul
   (0 ori 1), fără el amândouă. Între zero și `pt` drumul e aproape drept, așa că și pozele dintre ele (amestecate) stau pe podea. */
const rulare = (pt, i) => {
  const c = Math.cos(pt), s = Math.sin(pt), z = pt < 0 ? -0.133 : 0.223, d = z * (1 - c) + 0.114 * s, r = {}; // z: muchia pe care se rulează, d: cât merge glezna în lungul tălpii
  for (const j of i === undefined ? [0, 1] : [i]) Object.assign(r, { [`pt${j}`]: pt, [`py${j}`]: +(s * z - 0.114 * (1 - c)).toFixed(4), [`pz${j}`]: +(0.969 * d).toFixed(4), [`px${j}`]: +((j ? 0.247 : -0.247) * d).toFixed(4) });
  return r;
};
/* Legănatul pe tălpi (harta de amestec, cu trei poze pe axă): de pe CALCAIE (vârfurile sus, trupul lăsat puțin pe spate), prin
   talpa întreagă, pe VARFURI (călcâiele sus, talpa rulată pe degete, trupul ridicat cât s-a ridicat glezna, puțin în față),
   cu pivotul în tălpi (`pv`: 1 pe toată axa, ca trupul să se încline sprijinit pe ele, nu în jurul buricului); NEVINOVAT e
   stratul celui care așteaptă cuminte: pieptul deschis, bărbia puțin sus, umerii înapoi. Ca să nu se desprindă tălpile de podea
   când trece de pe vârfuri pe călcâie (amestecul drept dintre cele două capete le-ar ridica pe amândouă o clipă), trecerea se
   scrie cu poze de trecere pe axă, prin talpa întreagă. */
const CALCAIE = { rx: -0.03, ...rulare(-0.17), y: 0.017, tx: 0.025, cp: 0.045, pv: 1 }, VARFURI = { rx: 0.03, ...rulare(0.3), y: 0.056, tx: -0.03, cp: -0.035, us: 0.08, pv: 1 };
const leagan = (k, plus = {}) => intrePoze({ pv: 1 }, k < 0 ? CALCAIE : VARFURI, Math.abs(k), plus); // −1 pe călcâie, 0 pe toată talpa, 1 pe vârfuri
const NEVINOVAT = { tx: -0.03, cp: -0.05, us: 0.1, uf: -0.12 };
/* Greutatea pe un picior, cu brațele încrucișate: șoldul iese în sus pe partea piciorului care ține, umerii se înclină invers
   (contrapposto), iar celălalt genunchi se lasă, cu călcâiul desprins și talpa rulată pe degete (`rulare`). Trece de pe GREU_DR
   pe GREU_ST fără să iasă de pe axă; SCEPTIC e stratul lui „ia să vedem”: capul tras puțin înapoi, bărbia în jos, umerii strânși. */
const GREU_DR = { bz: 0.085, tz: -0.045, cr: -0.04, ...rulare(0.17, 0) }, GREU_ST = { bz: -0.08, tz: 0.04, cr: 0.035, ...rulare(0.17, 1) };
const SCEPTIC = { cp: 0.035, cz: -0.012, us: 0.12, tx: -0.02 };
/* Ritmul în trup, pe două axe: de la RITM_SUS (între bătăi) la RITM_JOS (pe bătaie: capul cade, genunchii se lasă, umerii
   coboară), iar pe a doua axă, șoldul trece de pe un picior pe altul la fiecare bătaie din `cheiRitm`. */
const RITM_SUS = { cp: -0.045, sq: 0.012, y: 0.006, us: 0.05 }, RITM_JOS = { cp: 0.11, sq: -0.022, y: -0.016, tx: 0.035, us: -0.05 };
/* Cheile lui `inRitm`, pe grila bătăilor: 525 de clipe de gest sunt o bătaie la fulger și două la astronaut, care dansează pe
   jumătate de tempo (joc-mascota.js). Fiecare cheie vine cu `E` clipe înaintea bătăii, cam cât le trebuie arcurilor să ajungă,
   așa că lovitura (capul jos, pocnetul) cade chiar pe bătaie, iar între bătăi trupul urcă (poza de trecere). Pocnește din degete
   din două în două bătăi; prima măsură o ascultă cu ochii închiși, în a doua îi deschide spre tine, bate și cu palma în coapsă
   pe celelalte bătăi, iar la urmă face cu ochiul. Ultima jumătate de bătaie îl aduce înapoi în repaus. Vârful pantofului bate
   tactul rulat pe călcâi (`rulare`): călcâiul stă pe loc, nu intră în podea și nu alunecă. */
const cheiRitm = (E = 85) => {
  const k = [];
  for (let i = 0; i < 8; i++) {
    const t = i * 525, p = i % 2 ? 1 : -1, pocnet = i % 2 === 1, palma = i >= 4 && !pocnet;
    const fata = i === 0 ? { f: "asculta", st: "usor", dr: "pocnesteSus" } : i === 4 ? { f: "zambet", ochi: "tu" } : i === 7 ? { f: "cuochiul" } : {};
    k.push([Math.max(0, t - E), { ...fata, ...(pocnet ? { dr: "pocneste" } : {}), ...(palma ? { st: "bateCoapsa" } : {}), v: i ? 1.5 : 1, // prima: doar se așază
      b: intrePoze(RITM_SUS, RITM_JOS, 1, { bz: 0.07 * p, tz: -0.03 * p, cr: 0.05 * p, ty: 0.03 * p, us1: 0.25 }), ...(i % 4 ? {} : { em: ["nota"] }) }]);
    k.push([t + 262 - E, { ...(pocnet ? { dr: "pocnesteSus" } : {}), ...(palma ? { st: "bateCoapsaSus" } : {}), v: 1.2,
      b: intrePoze(RITM_SUS, RITM_JOS, 0, { cr: 0.015 * p, us1: 0.25, ...rulare(-0.22, 0) }) }]);
  }
  k[k.length - 1] = [k[k.length - 1][0], { f: "zambet", am: "usor", b: {}, v: 1 }];
  return k;
};
/* Degetele care bat în braț, unul după altul (arătătorul, mijlociul, inelarul), ca o rafală. Le bate înadins, deci la astronaut
   se încetinesc ca restul gestului (INADINS, în joc-mascota.js), nu rămân iuți ca un tremur. */
const DEGETE_BAT = { g01: [0.2, 5, 0], g11: [0.2, 5, 1.2], g21: [0.2, 5, 2.4] };

/* Țintirea din poze (aim offset): poza celui care arată cu tot trupul în direcția u = [x, y, z] (x spre dreapta ecranului, y în
   sus), cu brațul i: pieptul, umerii și capul după privire (PRIV_*, mai apăsat decât o simplă privire), iar umărul brațului
   întins urcă și vine în față după mână (umărul care urmează mâna), cu cât mâna e mai sus. */
export const catarea = ([x, y], i) => privire([x * 1.4, y * 1.3], { [`us${i}`]: +(0.15 + 0.45 * Math.max(0, y)).toFixed(3), [`uf${i}`]: 0.25 });
/* Aceeași poză, de partea cealaltă: canalele unei părți (…0, …1) trec pe cealaltă, iar rotirile și mutările în lături își
   schimbă semnul (ca în oglindirea gesturilor, joc-mascota.js). */
const SEMN = new Set(["x", "ry", "rz", "bz", "ty", "tz", "cy", "cr", "px"]);
const oglinda = (p) => Object.fromEntries(Object.entries(p).map(([n, x]) => {
  const m = /^(.+?)([01])$/.exec(n), baza = m ? m[1] : n;
  return [m ? baza + (1 - m[2]) : n, SEMN.has(baza) ? -x : x];
}));
/* ——— Dansurile ———
   Se scriu pe grila bătăilor: un pas (PAS) e o jumătate de bătaie la fulger și o bătaie întreagă la astronaut, care dansează pe
   jumătate de tempo (joc-mascota.js); opt pași fac un dans, care se reia de la capăt fără cusătură. Loviturile stau chiar pe
   pas, iar mascota pornește spre ele cu cât îi trebuie arcurilor ei ca să le prindă pe bătaie (`peBataie`, BATAIA). La
   jumătatea pasului vine poza de trecere: pe unde trece mâna și cât se ridică trupul între bătăi. Peste fiecare poză se adună
   legănatul, ca un strat: pe lovitură trupul cade din genunchi și capul dă din el (RITM_JOS), mai apăsat pe pașii cu soț
   (accentul pe „unu” și pe „trei”); la trecere urcă (RITM_SUS). */
const PAS = 262.5;
const lovit = (i, poza = {}) => intrePoze(RITM_SUS, RITM_JOS, i % 2 ? 0.65 : 1, poza);
const trece = (poza = {}) => intrePoze(RITM_SUS, RITM_JOS, 0, poza);
/* Umerii: unul sare în sus, cu pumnul lui, iar celălalt coboară; pieptul aduce umărul ridicat puțin în față, trunchiul se
   îndoaie de partea cealaltă (latura umărului ridicat se lungește), șoldul iese de partea lui, cu greutatea pe piciorul acela,
   iar celălalt își desprinde călcâiul (talpa rulată pe degete). Capul se apleacă spre umăr. UMAR_ST: umărul din stânga ecranului. */
const UMAR_ST = { us0: 0.9, us1: -0.3, uf0: 0.14, ty: 0.1, tz: -0.08, bz: -0.17, cr: 0.1, cy: -0.05, ...rulare(0.16, 1) };
/* Discoul: arătătorul sus, în lături, cu trupul întins pe diagonala de la deget până la piciorul de jos (greutatea pe celălalt
   picior, umărul urcă după braț, capul și ochii după deget); apoi în jos, de-a curmezișul, cu trupul strâns după mână. */
const DISCO_SUS = { tz: -0.045, bz: -0.055, tx: -0.02, cp: -0.1, cy: 0.1, cr: -0.03, ty: 0.03, us1: 0.38, uf1: 0.1, sq: 0.015, y: 0.008, ...rulare(0.2, 1) };
const DISCO_JOS = { tz: 0.04, bz: 0.05, tx: 0.025, cp: 0.1, cy: -0.1, cr: 0.04, ty: -0.04, us1: -0.04, uf1: 0.26, ...rulare(0.2, 0) };
/* Floss-ul: brațele de o parte, șoldurile de cealaltă. Trupul se înclină din glezne (pivotul în tălpi), bazinul fuge în
   lături, pieptul și capul vin după brațe; greutatea pe piciorul dinspre șolduri, iar celălalt își ridică puțin călcâiul.
   FLOSS_ST: brațele în stânga ecranului. */
const FLOSS_ST = { rz: -0.08, pv: 1, bz: 0.25, tz: 0.1, ty: -0.07, cr: -0.06, cy: -0.05, ...rulare(0.14, 0) };
/* „Ridică tavanul”: pe pașii cu soț palmele împing tavanul, iar tot trupul se întinde după ele, de la tălpi până în vârful
   degetelor (TAVAN): brațele întinse, umerii urcă după mâini, pieptul se ridică, capul se uită în sus, călcâiele se desprind
   puțin (talpa rulată pe degete); pe pașii fără soț palmele se întorc la umeri, iar genunchii și capul fac un mic recul
   (TAVAN_JOS). Dansul e chiar contrastul dintre cele două siluete: strânsă, cu palmele la umeri, și întinsă, cu brațele sus.
   În a doua jumătate împinge pe diagonală, o dată spre o parte, o dată spre cealaltă (TAVAN_ST: trupul aplecat într-o parte,
   greutatea pe piciorul de acolo, celălalt călcâi desprins). */
const TAVAN = { us: 0.95, uf: 0.08, tx: -0.07, cp: -0.14, sq: 0.035, y: 0.012, ...rulare(0.16) }, TAVAN_JOS = { us: 0.12, uf: 0.05, tx: 0.05, cp: 0.09, sq: -0.04, y: -0.02 };
const TAVAN_ST = { tz: 0.1, bz: -0.06, ty: -0.08, cr: 0.06, cy: -0.08, ...rulare(0.06, 0), ...rulare(0.3, 1) };
/* Twist-ul (harta de amestec pe două axe: în ce parte se răsucește și cât de jos a coborât): șoldurile se răsucesc spre o parte
   (P), umerii spre cealaltă (S), iar capul rămâne cu fața spre tine. Trupul întreg se întoarce (ry) cât să ducă șoldurile, iar
   pieptul se întoarce invers față de el (ty); genunchii se lasă tot mai jos, apoi urcă. Tălpile se răsucesc pe pingele, ca la
   twist: vârful stă pe loc, călcâiul fuge în lături (pivotul tălpii e pingeaua, la 12 cm în fața gleznei fulgerului), iar glezna
   se mută exact cât trebuie ca talpa să nu alunece pe podea (la astronaut, care plutește, picioarele doar se răsucesc după
   șolduri). */
const rasucire = (P, S, adanc) => {
  const ty = (S - P) / 0.65, ry = P - 0.35 * ty, c = Math.cos(ry), s = Math.sin(ry);
  const r = { ry: +ry.toFixed(4), ty: +ty.toFixed(4), cy: +(-S * 0.85).toFixed(4), cr: +(0.25 * S).toFixed(4), sq: -0.035 * adanc, y: -0.03 * adanc, tx: 0.05 + 0.06 * adanc, uf0: +(1.4 * S).toFixed(3), uf1: +(-1.4 * S).toFixed(3) };
  for (const j of [0, 1]) {
    const sg = j ? 1 : -1, px0 = j ? 0.22 : -0.2, pz0 = 0.03, b = 0.12, a0 = sg * 0.25, th = 0.85 * P;
    const A = [px0 + b * (Math.sin(a0) - Math.sin(a0 + th)), pz0 + b * (Math.cos(a0) - Math.cos(a0 + th))];
    Object.assign(r, { [`px${j}`]: +(A[0] * c - A[1] * s - px0).toFixed(4), [`pz${j}`]: +(A[0] * s + A[1] * c - pz0).toFixed(4), [`pe${j}`]: +(sg * (th - ry)).toFixed(4) });
  }
  return r;
};
const ADANC = [0.3, 0.55, 0.8, 1, 1, 0.8, 0.55, 0.3];
/* Scutul: de la poza celui care se ferește (SE_FERESTE: capul întors, umerii strânși, greutatea pe călcâie) la cea a celui
   scăpat (USURAT: umerii lăsați, pieptul liber), pe o singură axă. */
const SE_FERESTE = { tx: -0.06, cp: 0.05, cy: 0.18, cr: -0.06, ty: 0.08, us: 0.4, us0: 0.25, uf: 0.2, sq: -0.03, ...rulare(-0.12), pv: 1 };
const USURAT = { tx: 0.05, cp: 0.08, cy: 0, us: -0.18, sq: -0.015 };

export const GESTURI = {
  // ——— salutul ———
  salutMana: { ms: 2750, calm: 2, k: [ // te recunoaște (sprâncenele sar o clipă, ca la oameni), ridică mâna și flutură; fluturatul se domolește încet
    [0, { f: "zambet", dr: "fluturaMic", b: { tx: 0.07, cp: 0.12, cr: 0.04, us1: 0.2 }, ochi: "tu" }],
    [110, { x: { si0: 0.95, si1: 0.95, se0: 0.85, se1: 0.85, ps0: 1.18, ps1: 1.18 }, b: { tx: 0.03, cp: -0.04, cr: 0.06, us1: 0.3 }, v: 1.6 }],
    [300, { f: "bucuros", x: {}, dr: "flutura", st: "usor", b: { tx: -0.06, tz: 0.08, cr: 0.17, cp: -0.06, us1: 0.8, bz: -0.06 }, o: { dx1: [0.6, 2.6], mx1: [0.05, 2.6, 0.5] }, v: 1.35 }],
    [1050, { b: { tx: -0.04, tz: 0.06, cr: 0.12, cp: -0.03, us1: 0.72, bz: -0.05 }, o: { dx1: [0.42, 2.6], mx1: [0.034, 2.6, 0.5] } }],
    [1500, { f: "incurajare", dr: "fluturaMic", b: { tx: 0.02, cr: 0.1, cp: 0.04 }, o: { dx1: [0.18, 2.4] } }],
    [1900, { f: "zambet", dr: "sold", st: "usor", o: {}, b: { tz: -0.05, bz: 0.07, cr: -0.06 } }]] },
  salutDegete: { ms: 2300, calm: 2, k: [ // două degete la tâmplă, o mică plecăciune din cap, apoi le zvâcnește spre tine
    [0, { f: "atent", dr: "salutOstas", st: "sold", b: { cp: 0.1, cr: -0.08, us1: 0.5 }, v: 1.3, ochi: "tu" }],
    [330, { b: { cp: 0.18, cr: -0.06, us1: 0.55, tx: 0.04 }, v: 1.5 }],
    [500, { f: "cuochiul", dr: "victorie", b: { cp: -0.1, cr: 0.16, tz: 0.06, ty: -0.1, us1: 0.7 }, v: 2, imp: { cp: -2 } }],
    [800, { b: { cp: -0.06, cr: 0.13, tz: 0.05, ty: -0.08, us1: 0.6 }, v: 1.4 }],
    [1300, { f: "zambet", dr: "fluturaMic", b: { cr: 0.06 } }],
    [1700, { dr: "sold", b: { tz: -0.05, bz: 0.07 } }]] },
  salutErou: { ms: 2700, numai: "flash", calm: 2, k: [ // trage aer în piept, mâna la mască, bărbia sus, mantia tot mai în vânt
    [0, { f: "hotarat", dr: "pumnGata", st: "soldPumn", b: { tx: 0.12, cp: 0.14, sq: -0.05 }, ochi: "tu" }],
    [150, { b: { tx: 0.06, cp: 0.04, sq: 0.02, us: 0.3 }, v: 1.4 }],
    [300, { f: "mandru", dr: "salutOstas", b: { tx: -0.12, cp: -0.12, us1: 0.6, sq: 0.03, vant: 0.7 }, v: 1.6 }],
    [800, { b: { tx: -0.13, cp: -0.16, us1: 0.6, sq: 0.04, vant: 0.95 }, v: 1.1 }],
    [1300, { f: "cuochiul", dr: "victorie", b: { tx: -0.04, cr: 0.14, cp: -0.04, vant: 0.5 }, v: 1.6 }],
    [2000, { f: "zambet", dr: "soldPumn", b: { vant: 0.3 } }]] },

  // ——— un răspuns bun ———
  pumnul: { ms: 1650, calm: 2, k: [ // „da!”: își dă seama, adună pumnul jos, îl aruncă sus cu un salt mic, îl trage înapoi tare, un ecou mai mic, apoi răsuflă
    [0, { f: "incantat", dr: "pumnGata", st: "usor", b: { tx: -0.04, cp: -0.06, us: 0.25 }, v: 1.8, ochi: "tu" }],
    [110, { f: "hotarat", dr: "pumnJos", st: "pumnGata", b: { tx: 0.24, cp: 0.22, sq: -0.1, us: -0.22, ty: 0.16, tz: -0.04 }, v: 1.7 }],
    [250, { f: "rade", dr: "pumnSus", st: "pumnJos", b: { tx: -0.14, tz: 0.1, cp: -0.26, cr: 0.1, us1: 1.25, sq: 0.05, ty: -0.2 }, v: 2.3, em: ["linii"] }],
    [520, { f: "ranjet", dr: "pumnGata", st: "pumnGata", b: { tx: 0.16, cp: 0.1, sq: -0.08, us: 0.45, ty: 0.06 }, v: 2.4 }],
    [700, { b: { tx: 0.05, cp: -0.02, us: 0.35 }, v: 1.6 }],
    [800, { f: "bucuros", b: { tx: 0.12, cp: 0.06, sq: -0.04, us: 0.42 }, v: 2.2 }],
    [1000, { dr: "pumnGata", st: "usor", b: { tx: -0.02, cp: -0.05, us: 0.2, ty: 0.03 }, v: 1.3 }],
    [1330, { f: "zambet", dr: "sold", st: "usor", b: { tz: -0.05, bz: 0.07, cp: 0.02 }, v: 1 }]], salt: [[260, 0.2, 320]] },
  degetul: { ms: 1800, calm: 2, k: [ // degetul mare sus și cu ochiul: îl ridică dintr-un avânt mic, îl ține, face cu ochiul, îl mai saltă o dată
    [0, { f: "zambet", dr: "pumnGata", st: "sold", b: { cp: 0.12, tx: 0.08, ty: 0.06 }, v: 1.5, ochi: "tu" }],
    [120, { dr: "pumnJos", b: { cp: 0.06, tx: 0.1, ty: 0.12, us1: -0.1 }, v: 1.8 }],
    [230, { f: "incurajare", dr: "degetMare", b: { ty: -0.27, tx: -0.06, tz: 0.04, cr: 0.17, cy: 0.12, us1: 0.38, uf1: 0.75, bz: 0.07 }, v: 2.1, imp: { my1: 2.2 } }],
    [620, { f: "cuochiul", b: { ty: -0.25, tx: -0.03, tz: 0.04, cr: 0.21, cy: 0.13, cp: 0.08, us1: 0.36, uf1: 0.72, bz: 0.07 }, v: 1.4 }],
    [980, { f: "incurajare", b: { ty: -0.22, cr: 0.13, cy: 0.1, uf1: 0.6, bz: 0.07, us1: 0.42 }, v: 1.6, imp: { my1: 1.2 } }],
    [1180, { b: { ty: -0.2, cr: 0.1, cy: 0.08, uf1: 0.55, bz: 0.06, us1: 0.3 } }],
    [1450, { f: "zambet", dr: "usor", b: { tz: -0.04, bz: 0.06 }, v: 1 }]] },
  arcul: { ms: 1650, calm: 2, k: [ // două degete spre tine: „tu ești!”, cu un pas mic de dans și o clătinare din cap
    [0, { f: "mandru", am: "pumnGata", b: { tx: -0.1, cp: -0.04, us: 0.5 }, v: 1.5, ochi: "tu" }],
    [110, { b: { tx: -0.14, cp: 0.04, us: 0.3, ty: -0.08, bz: 0.04 }, v: 1.7 }],
    [230, { f: "cuochiul", am: "tuEsti", b: { tx: 0.13, cp: -0.06, cr: 0.16, ty: 0.15, uf: 0.85, bz: -0.06 }, v: 2.4, em: ["scantei"] }],
    [470, { b: { tx: -0.06, cp: -0.12, cr: 0.15, us: 0.5, bz: -0.06, ty: 0.06 }, v: 2 }],
    [640, { f: "bucuros", b: { tx: 0.09, cr: 0.11, uf: 0.55, ty: -0.05 }, v: 1.8 }],
    [820, { b: { tx: 0.04, cr: -0.06, uf: 0.5, ty: -0.08, cp: -0.04 }, v: 1.6 }],
    [1250, { f: "zambet", dr: "usor", st: "sold", b: { bz: 0.06 }, v: 1 }]] },
  aplauze: { ms: 1980, calm: 1, k: [ // bate din palme ca un om: întâi rar și larg, apoi se aprinde (mai des, mai mic, mai sus), apoi se domolește;
    // mâna dominantă lovește, cealaltă abia se mișcă (uneori stă pe loc, ca o țintă)
    [0, { f: "bucuros", am: "palmaLarg", b: { tx: 0.05, cp: -0.04, us: 0.3 }, v: 1.9, ochi: "tu" }],
    [175, { am: "palmaPalma", v: 3, b: { tx: 0.045, cp: -0.08, cr: 0.03, us: 0.36 } }], [335, { dr: "palmaLarg", st: "palmaMijloc", v: 1.9 }],
    [480, { am: "palmaPalma", v: 3.1, b: { tx: 0.035, cp: -0.1, cr: 0.08, us: 0.4 } }], [610, { dr: "palmaMijloc", st: "palmaMijloc", v: 2.1, f: "rade" }],
    [722, { am: "palmaPalmaSus", v: 3.4, b: { tx: 0.02, cp: -0.13, cr: -0.05, us: 0.5, uf: 0.15 } }], [826, { dr: "palmaMijlocSus", st: "palmaPalmaSus", v: 2.5 }],
    [928, { am: "palmaPalmaSus", v: 3.4, b: { tx: 0.025, cp: -0.09, cr: 0.07, us: 0.52, uf: 0.15 } }], [1030, { dr: "palmaMijlocSus", st: "palmaMijlocSus", v: 2.5, ochi: [0.2, 0.25] }],
    [1132, { am: "palmaPalmaSus", v: 3.4, b: { tx: 0.02, cp: -0.14, cr: -0.06, us: 0.47, uf: 0.12 } }], [1248, { dr: "palmaMijloc", st: "palmaPalma", v: 2.2, f: "bucuros", ochi: "tu" }],
    [1390, { am: "palmaPalma", v: 3, b: { tx: 0.035, cp: -0.07, cr: 0.03, us: 0.38 } }], [1565, { dr: "palmaLarg", st: "palmaMijloc", v: 1.7 }],
    [1725, { am: "palmaPalma", v: 2.8, b: { tx: 0.025, cp: -0.05, us: 0.3 } }], [1850, { f: "zambet", am: "usor", b: {}, v: 1 }]] },
  dadada: { ms: 1450, calm: 0, k: [ // dă din cap, mulțumit: trei dături, tot mai mici, cu capul puțin aplecat într-o parte
    [0, { f: "zambet", am: "usor", b: { cp: 0.17, tx: 0.03, us: 0.08 }, v: 1.7, ochi: "tu" }], [165, { b: { cp: -0.09, us: 0.14 } }],
    [330, { f: "incurajare", b: { cp: 0.14, cr: 0.07 } }], [490, { b: { cp: -0.06, cr: 0.09, us: 0.1 } }], [640, { b: { cp: 0.09, cr: 0.1 } }],
    [800, { f: "zambet", b: { cp: -0.02, cr: 0.09, us: 0.04 } }], [1050, { b: { cr: 0.06 }, v: 1.1 }]] },
  ok: { ms: 1700, calm: 2, k: [ // „perfect!”: ridică mâna în dreptul umărului, face cerc din arătător și degetul mare, dă o dată din cap, apoi o lasă
    [0, { f: "zambet", dr: "pumnGata", st: "usor", b: { tx: 0.05, cp: 0.08, us1: 0.15 }, v: 1.4, ochi: "tu" }],
    [190, { f: "incantat", dr: "ok", b: { tx: -0.04, cp: -0.06, cr: 0.12, cy: 0.1, ty: -0.12, us1: 0.35, uf1: 0.3, bz: 0.05 }, v: 2, imp: { my1: 1.4 } }],
    [520, { f: "cuochiul", b: { tx: -0.02, cp: 0.1, cr: 0.14, cy: 0.1, ty: -0.12, us1: 0.32, uf1: 0.3, bz: 0.05 }, v: 1.5 }],
    [740, { f: "zambet", b: { tx: -0.03, cp: -0.02, cr: 0.12, cy: 0.08, ty: -0.1, us1: 0.3, uf1: 0.28, bz: 0.05 }, v: 1.3 }],
    [1150, { dr: "usor", b: { cr: 0.04, bz: 0.04 }, v: 1.1 }],
    [1450, { f: "zambet", b: {} }]] },
  palma: { ms: 1750, calm: 2, k: [ // „bate palma!”, spre ecran: își ia avânt, lovește, palma sare înapoi, o scutură (a usturat!), apoi degetul mare
    [0, { f: "bucuros", dr: "flutura", st: "pumnGata", b: { tx: -0.14, ty: 0.25, us1: 0.85, cr: 0.06 }, v: 1.6, ochi: "tu" }],
    [140, { b: { tx: -0.18, ty: 0.32, us1: 0.95, cr: 0.08, cp: 0.04 }, v: 1.8 }],
    [260, { f: "rade", dr: "stop", b: { tx: 0.17, ty: -0.23, uf1: 1.25, us1: 0.4, cp: -0.08, cr: 0.1 }, v: 2.8, em: ["linii"] }],
    [400, { b: { tx: -0.06, ty: -0.04, us1: 0.62, uf1: 0.6 }, v: 2.2 }],
    [560, { f: "ranjet", dr: "scutur", b: { tx: 0.02, cr: 0.12, us1: 0.4 }, o: { mx1: [0.03, 9], my1: [0.015, 9, 1.6] }, v: 1.8 }],
    [900, { f: "bucuros", dr: "degetMare", st: "sold", o: {}, b: { cr: 0.12, uf1: 0.5 }, v: 1.6 }],
    [1380, { f: "zambet", dr: "usor", b: {}, v: 1 }]] },
  // Suflă în „pistolul” din degete, ca un pistolar după împușcătură: țintește cu tot trupul, cu un ochi mijit, „trage” (mâna sare
  // în sus, capul se smucește puțin, iar degetul mai tremură o clipă), aduce degetul la gură pe o curbă și suflă fumul, apoi îl
  // bagă în „toc”, la șold, și îți face cu ochiul, mândru. Ține cât un răspuns bun: ultima cheie e înainte de 1450.
  sufla: { ms: 1700, numai: "flash", calm: 5, k: [
    [0, { f: "hotarat", dr: "pistol", st: "soldPumn", x: { ps0: 0.55 }, b: { ty: -0.12, tx: -0.04, cr: -0.05, us1: 0.35 }, v: 2, ochi: "tu" }],
    [200, { dr: "pistolSus", x: {}, b: { ty: -0.08, tx: -0.1, cp: -0.08, us1: 0.45 }, imp: { cp: -1.6 }, o: { my1: [0.012, 10] }, v: 2.6 }],
    [340, { o: {}, b: { ty: -0.1, tx: -0.06, cp: -0.04, us1: 0.4 }, v: 1.6 }],
    [430, { f: "usurat", dr: "pistolGura", x: { bot: 0.8, lat: -0.7, desc: 0.15 }, b: { ty: -0.12, cp: 0.08, cr: -0.12, us1: 0.3 }, ochi: [0.3, -0.3], v: 2.1 }],
    [650, { em: ["abur"], b: { ty: -0.12, cp: 0.1, cr: -0.13, us1: 0.3, tx: 0.02 }, v: 1 }],
    [950, { f: "cuochiul", dr: "soldPumn", x: {}, b: cuStrat(MANDRU, { cr: 0.12, tz: 0.04 }), ochi: "tu", v: 1.8 }],
    [1200, { f: "zambet", b: cuStrat(MANDRU, { cr: 0.06 }), v: 1 }],
    [1420, { b: {} }]] },

  // ——— mai multe la rând ———
  saritura: { ms: 1800, calm: 2, k: [ // își dă seama, se ghemuiește cu brațele în spate, sare cu brațele sus, strânge genunchii în aer, aterizează moale, pumnii
    [0, { f: "incantat", am: "usor", b: { tx: 0.06, us: 0.2 }, v: 1.8 }],
    [100, { f: "hotarat", am: "inapoi", b: { tx: 0.36, cp: -0.1, sq: -0.17, us: -0.32 }, v: 1.8 }],
    [290, { f: "rade", am: "palmeSus", b: { tx: -0.13, cp: -0.24, us: 1.25, sq: 0.1, pt: 0.5, pz0: -0.14, pz1: 0.1, py0: 0.17, py1: 0.05, px0: -0.06, px1: 0.06 }, v: 2.3, em: ["scantei"] }],
    [560, { b: { tx: -0.08, cp: -0.18, us: 1.1, sq: 0.06, pt: 0.6, pz0: -0.2, pz1: 0.16, py0: 0.24, py1: 0.12 }, v: 1.8 }],
    [850, { f: "bucuros", am: "ridic", b: { tx: 0.2, sq: -0.13, cp: -0.04 }, v: 1.9 }],
    [1050, { am: "pumnGata", b: { tx: -0.05, us: 0.6, cp: -0.1 }, o: { my0: [0.04, 5.5], my1: [0.04, 5.5] }, v: 1.6 }],
    [1500, { f: "zambet", am: "usor", o: {}, b: {} }]], salt: [[290, 0.42, 560]] },
  tumba: { ms: 2000, numai: "verb", calm: 3, k: [ // salt pe spate, cum se poate numai în spațiu: brațele sus la desprindere, strânse în rotire (se rotește mai iute), deschise la aterizare
    [0, { f: "hotarat", am: "inapoi", b: { tx: 0.4, cp: 0.1, sq: -0.08 }, v: 1.5 }],
    [160, { f: "rade", am: "palmeSus", b: { tx: 0.12, cp: 0.06, us: 0.8, flacara: 1 }, v: 2.2 }],
    [290, { am: "subCot", b: { tx: 0.5, cp: 0.3, py: 0.24, pz: 0.12, flacara: 1 }, v: 2.4 }],
    [740, { f: "bucuros", am: "palmeSus", b: { tx: -0.16, cp: -0.16, us: 1, pe: 0.5, flacara: 0.8 }, v: 2, em: ["scantei"] }], [1450, { f: "ranjet", dr: "degetMare", st: "sold", b: { cr: 0.14, uf1: 0.5 }, ochi: "tu" }], [1800, { f: "zambet", dr: "usor", b: {} }]], salt: [[160, 0.3, 760]], rot: [[200, "rx", -1, 680]] },
  piruieta: { ms: 2000, calm: 3, k: [ // ca patinatorii: pornește cu brațele desfăcute, le strânge la piept și se rotește tot mai iute, apoi le deschide și se oprește moale
    [0, { f: "zambet", st: "plutesc", dr: "ridic", b: { ty: 0.5, sq: -0.07, tx: 0.06 }, v: 1.6 }],
    [170, { f: "bucuros", am: "plutesc", b: { sq: 0.05, us: 0.3, vant: 1 }, v: 2 }],
    [290, { am: "incrucisate", b: { sq: 0.06, us: 0.45, tx: -0.03, vant: 1 }, v: 2.6 }],
    [650, { f: "rade", am: "ridic", b: { tx: -0.1, cp: -0.12, sq: -0.06, us: 0.7, tz: 0.06, cr: 0.12 }, v: 2, em: ["scantei"], ochi: "tu" }], [1350, { f: "mandru", am: "soldPumn", b: { tx: -0.06, cp: -0.08 } }], [1800, { f: "zambet", b: {} }]], salt: [[170, 0.16, 620]], rot: [[160, "ry", 1, 680]] },
  rucsac: { ms: 2400, numai: "verb", calm: 2, k: [ // pornește rucsacul: se ghemuiește, flacăra izbucnește și urcă drept, cu pumnul sus ca un supererou; plutește o clipă, apoi coboară moale
    [0, { f: "hotarat", am: "pumnJos", b: { tx: 0.26, cp: 0.16, sq: -0.14, us: -0.25, flacara: 0.4 }, v: 1.6 }],
    [240, { f: "rade", dr: "zbor", st: "inapoi", b: { tx: -0.1, cp: -0.22, sq: 0.08, us1: 1.1, flacara: 1.8, vant: 1, pt: 0.35, pz0: -0.06, pz1: 0.04 }, v: 2.2, em: ["linii"] }],
    [900, { f: "bucuros", b: { tx: -0.06, cp: -0.14, us1: 1, flacara: 1.2, vant: 0.8, pt: 0.3 }, v: 1.2, em: ["scantei"] }],
    [1450, { f: "incantat", am: "ridic", b: { tx: 0.04, flacara: 0.8, pt: 0.1 }, v: 1.3 }],
    [1900, { f: "zambet", dr: "degetMare", st: "sold", b: { cr: 0.1, uf1: 0.4, flacara: 0.2 }, v: 1.3, ochi: "tu" }],
    [2200, { f: "zambet", am: "usor", b: {} }]], salt: [[240, 0.55, 1500]] },
  victorie: { ms: 2600, calm: 2, k: [ // victoria: se adună, apoi amândoi pumnii sus, capul pe spate, cât ține ovația; doi pumni trași în jos („da!”), apoi semnul victoriei, cu ochiul
    [0, { f: "hotarat", am: "pumnJos", b: { tx: 0.2, cp: 0.18, sq: -0.1, us: -0.2 }, v: 1.6 }],
    [230, { f: "rade", am: "pumnSus", b: { tx: -0.18, cp: -0.36, sq: 0.06, us: 1.15, vant: 1, flacara: 1 }, v: 2.1, em: ["scantei"] }],
    [700, { f: "incantat", b: { tx: -0.2, cp: -0.4, cr: 0.05, sq: 0.05, us: 1.2, vant: 1, flacara: 0.9 }, v: 0.8 }],
    [1450, { f: "ranjet", am: "pumnGata", b: { tx: 0.16, cp: 0.12, sq: -0.08, us: 0.5 }, v: 2.2 }],
    [1640, { b: { tx: 0.1, cp: 0.06, sq: -0.04, us: 0.6 }, v: 1.6 }],
    [2000, { f: "cuochiul", dr: "victorie", st: "sold", b: { tx: -0.06, cp: -0.04, cr: 0.12, us1: 0.4, vant: 0.7 }, v: 1.3, ochi: "tu" }],
    [2400, { f: "zambet", am: "usor", b: {} }]], salt: [[240, 0.16, 460]] },
  dublaTumba: { ms: 2700, numai: "verb", calm: 3, k: [ // două salturi pe spate, legate, cu rucsacul aprins: se adună, se desprinde cu brațele sus, se strânge ghem (se rotește mai iute), se deschide la aterizare
    [0, { f: "hotarat", am: "inapoi", b: { tx: 0.42, cp: 0.12, sq: -0.1 }, v: 1.5 }],
    [170, { f: "rade", am: "palmeSus", b: { tx: 0.1, cp: 0.06, us: 0.8, flacara: 1.4 }, v: 2.2 }],
    [300, { am: "subCot", b: { tx: 0.55, cp: 0.32, py: 0.26, pz: 0.14, flacara: 1.4 }, v: 2.6 }],
    [1260, { f: "bucuros", am: "palmeSus", b: { tx: -0.16, cp: -0.16, us: 1, pe: 0.5, flacara: 0.8 }, v: 2, em: ["scantei"] }],
    [1880, { f: "incantat", am: "ridic", b: { tx: -0.1, cp: -0.12, us: 0.6, vant: 0.8 }, ochi: "tu" }],
    [2350, { f: "zambet", am: "usor", b: {} }]], salt: [[170, 0.55, 1240]], rot: [[210, "rx", -2, 1150]] },
  biceps: { ms: 2000, calm: 2, k: [ // își arată mușchii: se adună, ridică brațele, se uită la unul, apoi la celălalt, îi strânge de două ori, face cu ochiul
    [0, { f: "hotarat", am: "pumnJos", b: { tx: 0.14, sq: -0.06, cp: 0.1, us: -0.1 }, v: 1.5 }],
    [120, { b: { tx: 0.18, sq: -0.08, cp: 0.14, us: -0.2 }, v: 1.6 }],
    [260, { f: "ranjet", am: "biceps", b: { tx: -0.12, us: 0.82, cp: -0.06, cy: 0.42, cr: -0.06 }, v: 2, ochi: [0.8, 0.2] }],
    [560, { b: { tx: -0.1, us: 0.95, cp: -0.08, cy: 0.4, cr: -0.07 }, v: 2.2, imp: { my1: 1.4 } }],
    [780, { f: "mandru", b: { tx: -0.12, us: 0.9, cp: -0.06, cy: -0.42, cr: 0.06 }, ochi: [-0.8, 0.2], v: 1.8 }],
    [1010, { b: { tx: -0.1, us: 1, cp: -0.08, cy: -0.4, cr: 0.07 }, v: 2.2, imp: { my0: 1.4 } }],
    [1260, { f: "cuochiul", b: { tx: -0.1, us: 0.8, cr: 0.12 }, ochi: "tu", v: 1.6 }],
    [1700, { f: "zambet", am: "usor", b: {}, v: 1 }]] },
  pumniMarunti: { ms: 1700, calm: 1, k: [ // pumnii strânși la gură, tremurând de bucurie; apoi îi ridică pe amândoi, cu un salt mic
    [0, { f: "incantat", am: "gura", b: { tx: 0.06, cp: 0.04, us: 0.6 }, v: 1.6, ochi: "tu" }],
    [300, { f: "rade", am: "pumnGata", b: { tx: 0.1, cp: -0.1, us: 1, sq: -0.03 }, o: { my0: [0.035, 7.5], my1: [0.035, 7.5, 3.1], sq: [0.018, 7.5] }, v: 1.8 }],
    [760, { b: { tx: 0.12, cp: -0.06, us: 1.05, sq: -0.04, cr: 0.06 }, o: { my0: [0.03, 8.2], my1: [0.03, 8.2, 2.6], sq: [0.015, 8.2] } }],
    [1120, { f: "bucuros", am: "pumnSus", o: {}, b: { tx: -0.1, cp: -0.16, us: 1.1 }, v: 2, em: ["scantei"] }],
    [1500, { f: "zambet", am: "usor", b: {}, v: 1.1 }]], salt: [[1120, 0.16, 300]] },
  dab: { ms: 1800, calm: 2, k: [ // își ia avânt, „dab” cu capul în cot, ține o clipă, se ridică râzând
    [0, { f: "mandru", am: "pumnGata", b: { tx: 0.08, us: 0.3 }, v: 1.6 }],
    [110, { b: { tx: -0.06, us: 0.45, ty: 0.12, tz: -0.06, cr: -0.06 }, v: 1.8 }],
    [230, { f: "asculta", dr: "intinsSus", st: "dab", b: { tx: 0.2, tz: 0.2, cp: 0.36, cy: -0.4, cr: 0.16, us1: 0.8, us0: 0.9, bz: -0.1, pe1: 0.5 }, v: 2.7, em: ["linii"] }],
    [620, { b: { tx: 0.22, tz: 0.21, cp: 0.38, cy: -0.42, cr: 0.17, us1: 0.82, us0: 0.92, bz: -0.1, pe1: 0.5 }, v: 1.2 }],
    [880, { f: "ranjet", am: "pumnGata", b: { tx: -0.02, cr: 0.12, us: 0.4 }, v: 1.7, ochi: "tu" }],
    [1100, { f: "rade", b: { tx: -0.04, cr: 0.06, us: 0.45, cp: -0.06 }, v: 1.6 }],
    [1450, { f: "zambet", dr: "sold", st: "usor", b: { bz: 0.06 }, v: 1 }]] },
  // ——— dansurile (se reiau) ———
  // Umerii, pe rând, cu pumnii strânși la piept (pumnul sare odată cu umărul), ascultând cu ochii închiși; deschide ochii spre
  // tine, apoi discoul: degetul sus, în lături, și jos, de-a curmezișul, de două ori, cu ochii și pieptul după el. Rucsacul
  // astronautului arde mai tare la fiecare deget sus (acțiunea secundară a loviturii).
  dansUmeri: { ms: 2100, bucla: 0, peBataie: true, calm: 8, k: [
    [0, { f: "asculta", am: "pumnGata", b: lovit(0, { ...UMAR_ST, flacara: 0.6 }), v: 2, em: ["nota"] }],
    [PAS * 0.5, { b: trece({ ty: 0.02, flacara: 0.5 }), v: 1.4 }],
    [PAS, { b: lovit(1, { ...oglinda(UMAR_ST), flacara: 0.5 }), v: 2.2 }],
    [PAS * 1.5, { b: trece({ ty: -0.02, flacara: 0.5 }), v: 1.4 }],
    [PAS * 2, { f: "bucuros", b: lovit(2, { ...UMAR_ST, flacara: 0.6 }), v: 2.2, ochi: "tu" }],
    [PAS * 2.5, { b: trece({ ty: 0.02, flacara: 0.5 }), v: 1.4 }],
    [PAS * 3, { b: lovit(3, { ...oglinda(UMAR_ST), flacara: 0.5 }), v: 2.2 }],
    [PAS * 3.5, { dr: "discoTrece", b: trece({ us1: 0.2, ty: 0.03, flacara: 0.5 }), v: 1.3 }],
    [PAS * 4, { dr: "disco", st: "sold", b: intrePoze(RITM_SUS, RITM_JOS, 0.35, { ...DISCO_SUS, flacara: 0.9 }), v: 1.9, ochi: [0.6, 0.8] }],
    [PAS * 4.5, { dr: "discoTrece", b: trece({ us1: 0.15, flacara: 0.5 }), v: 1.3 }],
    [PAS * 5, { dr: "discoJos", b: lovit(5, { ...DISCO_JOS, flacara: 0.5 }), v: 1.4, ochi: [-0.5, -0.6] }],
    [PAS * 5.5, { dr: "discoTrece", b: trece({ us1: 0.15, flacara: 0.5 }), v: 1.3, ochi: "tu" }],
    [PAS * 6, { f: "rade", dr: "disco", b: intrePoze(RITM_SUS, RITM_JOS, 0.35, { ...intrePoze({}, DISCO_SUS, 1.15), flacara: 0.85 }), v: 1.9, ochi: [0.6, 0.8] }],
    [PAS * 6.5, { dr: "discoTrece", b: trece({ us1: 0.15, flacara: 0.5 }), v: 1.3 }],
    [PAS * 7, { f: "bucuros", dr: "discoJos", b: lovit(7, { ...DISCO_JOS, flacara: 0.5 }), v: 1.4, ochi: [-0.5, -0.6] }],
    [PAS * 7.5, { f: "asculta", am: "pumnGata", b: trece({ flacara: 0.5 }), v: 1.5, ochi: "tu" }]] },
  // Floss-ul: brațele întinse, cu pumnii strânși, trec dintr-o parte în alta, iar șoldurile fug invers. Brațul care trece de
  // partea cealaltă trece o dată prin fața trupului și o dată pe la spate; cel rămas în lături își schimbă locul (din față în
  // spate ori invers) chiar acolo, lângă șold, unde are loc: așa nu trec niciodată unul prin altul.
  dansFloss: { ms: 2100, intreg: true, bucla: 0, peBataie: true, calm: 0, k: opt.flatMap((i) => {
    const st = i % 2 === 0, j = i % 4; // st: brațele în stânga ecranului
    const loc = [["flossFata", "flossDeparte"], ["flossDeparte", "flossSpate"], ["flossSpate", "flossDeparte"], ["flossDeparte", "flossFata"]][j];
    const trec = [["flossTreceFata", "flossTreceSpate"], ["flossTreceSpate", "flossTreceSpate"], ["flossTreceSpate", "flossTreceFata"], ["flossTreceFata", "flossTreceFata"]][j];
    return [[i * PAS, { ...(i % 4 === 0 ? { f: i ? "bucuros" : "ranjet", ochi: "tu" } : {}), dr: loc[0], st: loc[1], b: lovit(i, { ...(st ? FLOSS_ST : oglinda(FLOSS_ST)), flacara: st ? 0.65 : 0.5 }), v: 1.8, ...(i ? {} : { em: ["nota"] }) }],
      [(i + 0.5) * PAS, { dr: trec[0], st: trec[1], b: trece({ ty: st ? 0.02 : -0.02, pv: 1, flacara: 0.5 }), v: 1.6 }]];
  }) },
  // „Ridică tavanul”: o împingere plină pe fiecare pas cu soț (o dată pe bătaie la fulger, o dată la două bătăi la astronaut),
  // de la palmele la umeri până la brațele întinse, cu tot trupul după ele; pe pașii fără soț palmele se întorc la umeri, cu un
  // mic recul din genunchi și din cap. Fiecare drum al palmelor are un pas întreg, ca arcurile să le ducă până la capăt, iar
  // iuțeala lor (`v`) e aleasă ca palmele să treacă de 90% din drum chiar pe bătaie, nu înaintea ei (măsurat cu muzica). În a
  // doua jumătate împinge pe diagonală, o dată spre o parte, o dată spre cealaltă. Rucsacul pulsează odată cu împingerile.
  dansSus: { ms: 2100, bucla: 0, peBataie: true, calm: 0, k: opt.map((i) => {
    const diag = i < 4 ? {} : i < 6 ? TAVAN_ST : oglinda(TAVAN_ST);
    return i % 2
      ? [i * PAS, { am: "tavanJos", b: intrePoze({}, diag, 0.35, { ...TAVAN_JOS, flacara: 0.5 }), v: 1.55 }]
      : [i * PAS, { ...(i === 0 ? { f: "bucuros", em: ["nota"] } : i === 4 ? { f: "rade" } : i === 6 ? { f: "bucuros", ochi: "tu" } : {}), am: "tavan", b: { ...TAVAN, ...diag, flacara: 0.9 }, v: 1.75 }];
  }) },
  // Twist-ul: șoldurile într-o parte, umerii în cealaltă, pe fiecare pas, cu pumnii în fața taliei; coboară tot mai jos din
  // genunchi, apoi urcă la loc. Capul stă cu fața spre tine și dă din el pe bătaie.
  dansTwist: { ms: 2100, bucla: 0, peBataie: true, calm: 0, k: opt.flatMap((i) => {
    const s = i % 2 ? -1 : 1, d = ADANC[i], urm = ADANC[(i + 1) % 8];
    return [[i * PAS, { ...(i === 0 ? { f: "bucuros", em: ["nota"] } : i === 3 ? { f: "rade" } : i === 6 ? { f: "bucuros" } : {}), st: s > 0 ? "pumnJos" : "pumnGata", dr: s > 0 ? "pumnGata" : "pumnJos", b: lovit(i, { ...rasucire(0.3 * s, -0.15 * s, d), flacara: i % 2 ? 0.5 : 0.65 }), v: 1.7 }],
      [(i + 0.5) * PAS, { b: trece({ ...rasucire(0, 0, (d + urm) / 2), flacara: 0.5 }), v: 1.4 }]];
  }) },

  // ——— mirarea: întrebarea specială, verbul de aur ———
  mirare: { ms: 2500, calm: 3, k: [ // „privirea dublă”: vede, își ia ochii, apoi se întoarce brusc, cu sprâncenele sus
    [0, { f: "bine", x: { ps0: 0, ps1: 0 }, am: "usor", b: { cp: 0.06 }, v: 1.5 }],
    [110, { f: "atent", x: {}, b: { cp: 0.02, cy: 0.12, tx: 0.03 }, v: 1.6, ochi: "tinta" }],
    [300, { f: "bine", b: { cp: 0.04, cy: -0.1, tx: 0.02 }, v: 1.4, ochi: [-0.6, 0.1] }],
    [470, { f: "tresarit", am: "fluturaMic", b: { tx: -0.2, cp: -0.06, us: 1, sq: 0.05, cz: -0.02, cy: 0.08 }, v: 2.6, em: ["exclama"], ochi: "tinta" }],
    [760, { f: "uimit", am: "obrajii", b: { tx: 0.04, cp: -0.04, cr: 0.08, us: 0.9, cz: 0.02 }, v: 1.5 }],
    [1250, { f: "incantat", am: "impreunate", b: { tx: 0.05, cr: -0.12, cp: -0.06, us: 0.7 }, o: { sq: [0.012, 5] }, em: ["scantei"], ochi: "tu" }],
    [2000, { f: "hotarat", am: "pumnGata", o: {}, b: { tx: 0.1, cp: 0.06, us: 0.2 }, v: 1.5 }]] },
  mirareMare: { ms: 2400, calm: 2, k: [ // se apleacă să vadă mai bine, îi cade falca, se trage înapoi, apoi arată și strânge pumnii
    [0, { f: "atent", am: "usor", b: { tx: 0.1, cp: 0.02, cz: 0.03 }, ochi: "tinta" }],
    [260, { b: { tx: 0.14, cp: 0.06, cz: 0.05 }, v: 0.9 }],
    [420, { f: "uimit", dr: "gura", st: "usor", b: { tx: -0.1, cp: -0.05, us1: 0.6 }, v: 2, em: ["exclama"] }],
    [700, { b: { tx: -0.15, cp: -0.1, us1: 0.7, us0: 0.3 }, v: 1.4 }],
    [1000, { f: "incantat", dr: "arata", st: "pumnGata", b: { tx: 0.06, ty: -0.14, cr: 0.1, uf1: 0.5 }, v: 1.7 }],
    [1500, { f: "bucuros", am: "pumnGata", b: { us: 0.8, cp: -0.08 }, o: { my0: [0.03, 7], my1: [0.03, 7] }, ochi: "tu" }],
    [2050, { f: "hotarat", o: {}, b: { tx: 0.08, cp: 0.05 } }]] },

  // ——— o greșeală: tresare, strânge din dinți, se uită ———
  au: { ms: 1650, calm: 1, k: [ // tresare, strânge din dinți (de două ori, a doua oară mai încet), trage cu ochiul, apoi clatină din cap
    [0, { f: "tresarit", am: "stop", b: { tx: -0.26, cp: -0.06, us: 1.1, sq: 0.05, cz: -0.02 }, v: 2.6, em: ["linii"] }],
    [200, { f: "au", am: "strans", b: { tx: 0.12, cp: 0.12, cr: 0.16, us: 1.3, uf: 0.7, sq: -0.05, tz: 0.06 }, v: 2 }],
    [430, { b: { tx: 0.15, cp: 0.15, cr: 0.1, us: 1.2, uf: 0.75, sq: -0.06, tz: 0.04 }, v: 2.2 }],
    [760, { f: "au", x: { ps1: 0.9, si1: 0.7, pi1: 0.2, gx: 0.2 }, b: { tx: 0.06, cp: 0.06, cr: 0.12, us: 1, uf: 0.5, sq: -0.03 }, v: 1.3, ochi: "tinta" }],
    [1080, { f: "necaz", x: {}, am: "josMoale", b: { tx: 0.1, cp: 0.12, us: -0.1, cy: 0.1 }, v: 1.2 }],
    [1230, { b: { tx: 0.1, cp: 0.12, us: -0.15, cy: -0.1 } }], [1390, { b: { tx: 0.12, cp: 0.13, us: -0.2, cy: 0.03 } }]] },
  acopera: { ms: 2000, calm: 2, k: [ // își pune mâinile la ochi, tremură puțin, apoi se uită printre degete
    [0, { f: "tresarit", am: "stop", b: { tx: -0.2, us: 0.9, sq: 0.04 }, v: 2.4 }],
    [190, { f: "au", x: { ps1: 0, pi1: 0.9 }, am: "ochi", b: { tx: 0.16, cp: 0.22, us: 0.9, uf: 0.6, sq: -0.04 }, v: 2.1 }],
    [480, { b: { tx: 0.18, cp: 0.25, us: 1, uf: 0.65, sq: -0.05 }, o: { cy: [0.035, 6.5], us: [0.04, 6.5] }, v: 1.6 }],
    [950, { f: "tresarit", x: { desc: 0.1, co0: -0.5, co1: -0.5, pal: 0 }, am: "ochiPrintre", o: {}, b: { tx: 0.08, cp: 0.06, us: 0.7, uf: 0.5 }, v: 1.4, ochi: "tinta" }],
    [1300, { b: { tx: 0.07, cp: 0.04, us: 0.65, uf: 0.45, cr: 0.05 }, v: 1.1 }],
    [1600, { f: "necaz", x: {}, am: "obrajii", b: { tx: 0.06, cp: 0.08, cr: 0.08, us: 0.4 } }]] },
  fruntea: { ms: 1850, calm: 1, k: [ // palma la frunte: „cum de n-am văzut?”; oftează cu ochii închiși, clatină din cap, apoi se scarpină la ceafă
    [0, { f: "tresarit", dr: "fluturaMic", st: "usor", b: { tx: -0.14, cp: -0.08, us1: 0.7 }, v: 2.3 }],
    [230, { f: "au", x: { ps0: 0, ps1: 0, pi0: 0.6, pi1: 0.6, nas: 0.4 }, dr: "frunte", b: { tx: 0.14, cp: 0.3, cr: -0.06, us1: 0.9, uf1: 0.4 }, v: 2.4, em: ["linii"] }],
    [400, { b: { tx: 0.17, cp: 0.34, cr: -0.08, us1: 0.95, uf1: 0.45 }, v: 1.8 }],
    [640, { f: "ofteaza", x: {}, b: { tx: 0.14, cp: 0.28, cr: -0.06, us1: 0.8 }, o: { cy: [0.16, 1.7] }, v: 1, em: ["abur"] }],
    [1200, { o: {}, b: { tx: 0.1, cp: 0.18, cr: -0.02, us1: 0.7 }, v: 1.1 }],
    [1450, { f: "necaz", dr: "ceafa", b: { tx: 0.05, cp: 0.08, cr: 0.14, us1: 0.6 }, ochi: "tu" }]] },
  mainiInCap: { ms: 1750, calm: 1, k: [ // mâinile în cap, se clatină, apoi le lasă jos încet, cu umerii căzuți
    [0, { f: "tresarit", am: "fluturaMic", b: { tx: -0.2, us: 0.8 }, v: 2.4, em: ["exclama"] }],
    [220, { f: "panica", am: "crestetAmandoua", b: { tx: -0.1, cp: -0.1, us: 1, sq: 0.03 }, o: { tz: [0.05, 2.4], cr: [0.06, 2.4, 1] }, v: 1.9 }],
    [950, { f: "au", o: {}, b: { tx: 0.12, cp: 0.16, us: 0.8 } }],
    [1200, { f: "necaz", b: { tx: 0.14, cp: 0.18, us: 0.6, cr: 0.05 }, v: 1.1 }],
    [1420, { am: "josMoale", b: { tx: 0.1, cp: 0.12, us: -0.15 }, v: 0.9 }]] },

  hopa: { ms: 1750, calm: 2, k: [ // „hopa!”: umerii sar la urechi, mâna la gură, ochii mari; apoi un zâmbet stânjenit și mâna la ceafă
    [0, { f: "tresarit", dr: "fluturaMic", st: "usor", b: { tx: -0.16, cp: -0.06, us: 1.1, sq: 0.04 }, v: 2.6, em: ["exclama"] }],
    [170, { f: "au", dr: "gura", b: { tx: 0.06, cp: 0.08, us: 1.25, uf: 0.5, sq: -0.03 }, v: 2.1 }],
    [520, { b: { tx: 0.08, cp: 0.1, cr: 0.08, us: 1.15, uf: 0.5 }, v: 1.4, ochi: "tinta" }],
    [900, { f: "ranjet", dr: "ceafa", b: { tx: 0.04, cp: 0.12, cr: 0.16, us: 0.5, uf: 0.2 }, v: 1.4, ochi: "tu" }],
    [1150, { b: { tx: 0.04, cp: 0.1, cr: 0.12, us: 0.45 }, v: 1.1 }],
    [1450, { f: "zambet", dr: "usor", b: { cr: 0.05 }, v: 1 }]] },
  pacat: { ms: 1900, calm: 2, k: [ // „ah, păcat!”: pocnește o dată din degete, cu mâna aruncată în jos, își lasă capul pe spate și oftează, apoi se adună
    [0, { f: "tresarit", dr: "pocnesteSus", st: "usor", b: { tx: -0.08, cp: -0.06, us1: 0.6, ty: -0.08 }, v: 2.2 }],
    [210, { f: "necaz", dr: "pocneste", b: { tx: 0.14, cp: 0.12, us1: 0.3, ty: 0.1, sq: -0.04 }, v: 2.6, em: ["linii"] }],
    [440, { dr: "josStrans", b: { tx: 0.08, cp: 0.06, us1: 0.1, ty: 0.06 }, v: 1.6 }],
    [700, { f: "ofteaza", dr: "usor", b: { tx: -0.1, cp: -0.3, cr: -0.06, us: 0.4 }, v: 0.9, em: ["abur"] }],
    [1250, { f: "necaz", b: { tx: 0.08, cp: 0.12, cr: 0.06, us: -0.2 }, v: 0.9, ochi: "tu" }],
    [1600, { f: "incurajare", b: { cr: 0.04 }, v: 1 }]] },
  genunchi: { ms: 3200, calm: 2, k: [ // cade în genunchi, cu pumnii spre cer („de ce, univers?!”, ca în filme); apoi oftează, se ridică și zâmbește strâmb, cu mâna la ceafă
    [0, { f: "tresarit", am: "stop", b: { tx: -0.2, us: 0.9, sq: 0.04 }, v: 2.2, em: ["exclama"] }],
    [260, { f: "panica", am: "pumnGata", b: { tx: 0.25, cp: 0.15, us: 0.4, y: -0.12, sq: -0.06, pz0: -0.05, pz1: 0.05 }, v: 1.6 }],
    [560, { f: "au", am: "pumnSus", b: { ry: 0.5, tx: -0.2, cp: -0.42, cy: -0.3, y: -0.28, us: 1.2, pz0: -0.27, pz1: -0.25, px0: -0.03, px1: 0.03, pt: 1.1 }, v: 1.5 }],
    [1400, { f: "necaz", am: "josMoale", b: { ry: 0.45, tx: 0.3, cp: 0.3, cy: -0.25, y: -0.29, us: -0.5, pz0: -0.27, pz1: -0.25, px0: -0.03, px1: 0.03, pt: 1.1 }, v: 1, em: ["abur"] }],
    [2100, { f: "hotarat", am: "pumnGata", b: { ry: 0.2, tx: 0.2, cp: 0.05, y: -0.1, us: 0.2, pz0: -0.06, pz1: 0.02 }, v: 1.2 }],
    [2450, { f: "ranjet", dr: "ceafa", st: "usor", b: { tx: 0.02, cr: 0.12, us: 0.3 }, v: 1.2, ochi: "tu" }],
    [2900, { f: "zambet", am: "usor", b: {} }]] },
  deriva: { ms: 3600, numai: "verb", calm: 2, k: [ // i se desprind cizmele de podea: se ridică încet, se dă peste cap în gol și dă din mâini ca înotând; pornește rucsacul, aterizează și își potrivește casca
    [0, { f: "tresarit", am: "stop", b: { tx: -0.12, us: 0.8 }, v: 2, em: ["exclama"] }],
    [300, { f: "uimit", am: "plutesc", b: { tx: -0.05, us: 0.6, pz0: 0.06, pz1: -0.08, pt: 0.2 }, v: 0.9, o: { dz0: [0.35, 1.6], dz1: [0.35, 1.6, 2.4], my0: [0.05, 1.6], my1: [0.05, 1.6, 2.4], py0: [0.04, 1.3], py1: [0.04, 1.3, 1.5] } }],
    [1500, { f: "panica", b: { tx: 0.1, cp: 0.1, us: 0.8, pz0: 0.1, pz1: -0.1, pt: 0.3 }, v: 1 }],
    [2300, { f: "hotarat", am: "pumnJos", o: {}, b: { tx: 0.15, cp: 0.08, us: 0.3, flacara: 1.2 }, v: 1.6, em: ["linii"] }],
    [2800, { f: "usurat", am: "casca", b: { cp: 0.04, us: 0.4, flacara: 0.3 }, v: 1.2 }],
    [3300, { f: "zambet", am: "usor", b: {} }]], salt: [[260, 0.5, 2400]], rot: [[500, "rz", 1, 1800]] },
  // Se pitește după foaie, apoi scoate numai ochii. Tresare cu mâinile sus, se adună o clipă (ochii strânși, mâinile pe cap) și
  // se lasă de tot după foaie (acolo își acoperă ochii cu palmele); o clipă nu se vede nimic. Apar întâi degetele, care apucă muchia (și o țin fix, oricât s-ar mișca
  // trupul, vezi joc-mascota.js), apoi, încet, creștetul și ochii; se uită la întrebare, apoi la tine, și se mai ridică puțin,
  // stânjenit.
  ascuns: { ms: 2300, laFoaie: true, calm: 6, k: [ // la FlashGame, după o singură greșeală, frica ține 1,2 s: până atunci trebuie să se vadă ochii
    [0, { f: "tresarit", am: "stop", b: { tx: -0.16, us: 1, y: 0.1, sq: 0.05 }, v: 2.4, em: ["exclama"], ochi: "tinta" }],
    [130, { f: "au", x: { ps0: 0, ps1: 0 }, am: "crestetAmandoua", b: { tx: 0.1, cp: 0.15, us: 0.9, uf: 0.4, y: -0.06, sq: -0.08 }, v: 2 }],
    [250, { b: { tx: 0.12, cp: 0.22, us: 1, uf: 0.45, y: -1.4, sq: -0.04 }, v: 1.8 }],
    [520, { am: "ochi", b: { tx: 0.12, cp: 0.2, us: 0.7, uf: 0.35, y: -1.3, sq: -0.04 }, o: { tz: [0.015, 8] }, v: 1 }],
    [700, { f: "tresarit", x: { pal: 0, desc: 0 }, am: "margine", b: { tx: 0.05, cp: 0.05, us: 0.8, y: -1.05 }, o: {}, v: 1.2 }],
    [850, { b: { tx: 0.04, cp: -0.05, us: 0.9, y: -0.5 }, v: 0.8, ochi: "tinta" }],
    [1250, { b: { tx: 0.04, cp: -0.06, us: 0.92, y: -0.49 }, v: 0.7 }],
    [1600, { b: { tx: 0.05, cp: -0.06, us: 0.92, cr: -0.03, y: -0.48 }, v: 0.7 }],
    [1850, { b: { tx: 0.04, cp: -0.04, us: 0.9, cr: 0.07, y: -0.46 }, ochi: "tu" }],
    [2050, { f: "necaz", x: {}, b: { cr: 0.1, us: 0.5, y: -0.18 }, v: 0.9 }]] },

  // ——— după greșeală: oftează, apoi te încurajează ———
  // Trupul merge pe axa „trist → încurajator” (intrePoze): stă plecat și se mai lasă puțin (ținere vie), trage aer (pieptul și
  // umerii urcă, ochii pe jumătate închiși), îl dă afară cu abur și cade mai jos decât era, ridică ochii spre tine, mâna urcă
  // pe lângă trup (poză de trecere la piept) și se oprește pe inimă cât s-o vezi; apoi, tot mai drept, pumnul cu două bătăi pe
  // câte o dare din cap (umărul urcă și coboară cu el) și degetul mare, ținut, cu trunchiul răsucit spre el.
  consolare: { ms: 4200, calm: 6, k: [
    [0, { f: "trist", am: "josMoale", b: intrePoze(TRIST, VOINIC, 0, { bz: 0.03 }), v: 0.8, ochi: [0.2, -0.55] }],
    [450, { b: intrePoze(TRIST, VOINIC, 0, { tx: 0.03, cp: 0.04, bz: 0.03 }), v: 0.6 }],
    [820, { x: { ps0: 0.45, ps1: 0.45 }, b: { tx: 0.06, cp: 0.06, cr: 0.04, us: 0.4, uf: 0.3, sq: 0.04, pe: -0.2 }, v: 0.75, ochi: [0.1, 0.25] }],
    [1200, { f: "ofteaza", x: {}, b: intrePoze(TRIST, VOINIC, 0, { tx: 0.04, cp: 0.03, us: -0.1, uf: 0.08, sq: -0.01 }), v: 0.9, em: ["abur"], ochi: [0.15, -0.5] }],
    [1550, { f: "necaz", b: intrePoze(TRIST, VOINIC, 0.12), v: 0.8, ochi: "tu" }],
    [1880, { f: "cald", dr: "subCot", b: intrePoze(TRIST, VOINIC, 0.45, { cr: -0.06, uf1: 0.15 }), v: 1.1 }],
    [2080, { dr: "inima", b: intrePoze(TRIST, VOINIC, 0.62, { cr: -0.15, bz: 0.05, uf1: 0.25, us1: 0.1 }), v: 1, em: ["inimi"] }],
    [2550, { b: intrePoze(TRIST, VOINIC, 0.68, { cr: -0.17, tx: 0.04, cp: 0.04, bz: 0.05, uf1: 0.28, us1: 0.1 }), v: 0.8 }],
    [2830, { f: "incurajare", dr: "pumnGata", st: "sold", b: intrePoze(TRIST, VOINIC, 0.9, { tx: 0.06, cp: 0.1, cr: -0.06, us1: 0.35, uf1: 0.3, ty: -0.08, bz: 0.04 }), v: 1.4 }],
    [2990, { b: intrePoze(TRIST, VOINIC, 0.95, { cp: -0.05, cr: -0.04, us1: 0.42, uf1: 0.28, ty: -0.05, bz: 0.04 }) }],
    [3150, { b: intrePoze(TRIST, VOINIC, 0.95, { tx: 0.05, cp: 0.07, cr: -0.05, us1: 0.3, uf1: 0.28, ty: -0.07, bz: 0.04 }) }],
    [3350, { dr: "degetMare", b: intrePoze(TRIST, VOINIC, 1, { cr: 0.12, cp: -0.03, uf1: 0.45, us1: 0.2, bz: 0.06, ty: -0.12 }), v: 1.6, imp: { my1: 1 } }],
    [3750, { f: "zambet", b: intrePoze(TRIST, VOINIC, 1, { cr: 0.1, uf1: 0.4, us1: 0.15, bz: 0.05, ty: -0.1 }), v: 1 }],
    [3980, { am: "usor", b: {}, v: 1 }]] },
  ridicaUmerii: { ms: 3700, calm: 2, k: [ // „se mai întâmplă!”: oftează, ridică din umeri cu palmele în sus, îi lasă să cadă, apoi degetul mare
    [0, { f: "trist", am: "josMoale", b: { tx: 0.16, cp: 0.2, us: -0.8, uf: 0.7 }, v: 0.9 }],
    [600, { f: "ofteaza", b: { tx: 0.1, cp: 0.12, us: 0.2, uf: 0.4 }, v: 0.9, em: ["abur"] }],
    [800, { f: "necaz", x: { si0: 0.9, si1: 0.9, co0: -0.1, co1: -0.1, lat: 0.35, bot: 0.5 }, am: "ridic", b: { tx: -0.05, cp: 0.02, cr: 0.18, us: 1.4 }, v: 1.5, ochi: "tu" }],
    [1250, { b: { tx: -0.05, cp: 0.03, cr: 0.2, us: 1.5 }, v: 0.9 }],
    [1450, { f: "cald", x: {}, am: "josMoale", b: { cr: 0.1, us: -0.35, tx: 0.03 }, v: 1.9 }],
    [1750, { am: "usor", b: { cr: 0.08, us: -0.1 }, v: 1 }],
    [2300, { f: "incurajare", dr: "degetMare", st: "sold", b: { cr: 0.12, uf1: 0.5, us1: 0.2, bz: 0.06 }, v: 1.4 }],
    [3250, { f: "zambet", dr: "usor", b: {} }]] },

  // ——— timpul fuge ———
  // Își roade unghiile (se reia): ronțăie în reprize scurte, cu pauze, cu umerii strânși la urechi; ochii fug la întrebare, la
  // ceas (capul îi urmează, puțin), înapoi la întrebare; înghite în sec; ronțăie iar și bate nervos din vârful piciorului (talpa
  // se rulează pe călcâi); se uită la tine; apoi o ia de la capăt, din aceeași poză.
  unghii: { ms: 1900, bucla: 0, calm: 0, k: [
    [0, { f: "frica", x: {}, am: "unghii", b: UNGHII, o: { my0: [0.008, 8], my1: [0.008, 8, 1.3], desc: [0.06, 8], tx: [0.006, 8] }, v: 1.3, ochi: "tinta", em: ["sudoare"] }],
    [380, { b: cuStrat(UNGHII, { tx: 0.02, cp: -0.02 }), o: {}, v: 1 }],
    [620, { b: cuStrat(UNGHII, { tx: -0.06, cp: -0.18, us: 0.05, uf: -0.03, cr: 0.03 }), v: 1.2, ochi: [0.1, 0.9] }],
    [860, { f: "panica", x: { desc: 0.25, cl: 1 }, b: cuStrat(UNGHII, { tx: -0.02, cp: -0.04, us: 0.15, sq: -0.02 }), v: 1.4, ochi: "tinta" }],
    [1020, { f: "frica", x: {}, b: cuStrat(UNGHII, { pt1: -0.11 }), o: { my0: [0.01, 9], my1: [0.01, 9, 1.8], desc: [0.07, 9], pt1: [0.11, 3.2] }, v: 1.2 }],
    [1380, { b: cuStrat(UNGHII, { cr: 0.06, pt1: -0.11 }), o: { pt1: [0.11, 3.2] }, ochi: "tu", em: ["sudoare"] }],
    [1650, { b: UNGHII, o: {}, v: 1, ochi: "tinta" }]] },
  // Dă din mâini și tropăie (se reia): palmele flutură la încheieturi, picioarele bat pe rând (călcâiul lovește întâi, vârful
  // se întinde când urcă), iar trunchiul se lasă de fiecare dată peste piciorul care stă pe podea. Se uită în dreapta, apoi
  // în stânga, cu tot pieptul întors într-acolo; încremenește o clipă, cu respirația tăiată, apoi o ia de la capăt.
  agitat: { ms: 1600, bucla: 0, calm: 0, k: [
    [0, { f: "panica", am: "scutur", b: AGITAT, o: AGITAT_O, v: 1.6, em: ["picaturi"], ochi: "tinta" }],
    [420, { b: cuStrat(AGITAT, { cy: 0.35, ty: 0.12, cr: -0.04 }), ochi: [0.85, 0.15] }],
    [820, { b: cuStrat(AGITAT, { cy: -0.32, ty: -0.12, cr: 0.05 }), ochi: [-0.85, 0.2], em: ["sudoare"] }],
    [1130, { f: "tresarit", b: { tx: -0.1, us: 1.1, sq: 0.04, cp: -0.08 }, o: {}, v: 1.8, ochi: "tinta" }],
    [1360, { f: "panica", b: AGITAT, o: AGITAT_O, v: 1.4 }]] },

  // ——— cât aștepți ———
  citeste: { ms: 2600, calm: 0, k: [ // citește întrebarea: se apleacă puțin, buzele se mișcă abia văzut, capul coboară câte un pic la fiecare rând
    [0, { f: "atent", am: "usor", b: { tx: 0.07, cp: 0.04, cz: 0.02 }, ochi: "citeste" }],
    [380, { b: { tx: 0.08, cp: 0.06, cz: 0.025 }, o: { desc: [0.025, 4.6], lat: [0.04, 2.3] } }],
    [900, { b: { tx: 0.085, cp: 0.08, cz: 0.025, cr: 0.02 } }],
    [1500, { f: "incordat", x: { lc: 0, asim: 0 }, o: {}, b: { tx: 0.08, cp: 0.05, cr: 0.06, cz: 0.02 } }],
    [2300, { f: "atent", x: {}, b: { cr: 0.04 } }]] },
  ganditor: { ms: 5200, calm: 1, k: [ // mâna la bărbie, bate cu degetul, ochii fug în sus, buzele se țuguie („hmm”), capul se înclină când într-o parte, când în alta
    [0, { f: "atent", dr: "subCot", st: "usor", b: { cp: 0.05 } }],
    [260, { f: "gandeste", dr: "barbie", st: "subCot", b: { tx: -0.02, cp: -0.07, cr: -0.14, ty: 0.1, bz: 0.07, tz: -0.03 }, v: 0.9, o: { g01: [0.22, 1.5] } }],
    [1100, { x: { bot: 0.35, lat: -0.25 }, b: { tx: -0.02, cp: -0.09, cr: -0.16, ty: 0.1, bz: 0.07, tz: -0.03 } }],
    [1900, { f: "incordat", x: {}, b: { tx: 0.05, cp: 0.08, cr: 0.08, bz: 0.07 }, ochi: "tinta" }],
    [2600, { b: { tx: 0.05, cp: 0.06, cr: 0.1, bz: 0.07 }, o: {} }],
    [3300, { f: "gandeste", x: { gx: -0.75, si0: -0.35, si1: 0.75, se0: -0.1, se1: 0.85, ps0: 0.78, ps1: 1.02 }, b: { tx: -0.02, cp: -0.06, cr: 0.12, bz: 0.07 }, o: { g01: [0.2, 1.9] } }],
    [4100, { x: { gx: -0.55, si0: -0.2, si1: 0.55, bot: 0.25 }, b: { tx: -0.01, cp: -0.05, cr: 0.09, bz: 0.06 } }],
    [4700, { f: "atent", x: {}, o: {}, dr: "usor", st: "usor", b: {} }]] },
  scarpina: { ms: 2600, calm: 1, k: [ // se scarpină în cap în două reprize, cu o pauză între ele; ochii în sus, gura strâmbă
    [0, { f: "indoiala", dr: "crestetLa", b: { cr: -0.06, us1: 0.6 }, v: 1.1 }],
    [300, { dr: "ceafa", b: { cr: -0.16, cp: 0.08, us1: 0.9, tz: 0.05 }, o: { mx1: [0.028, 5.5], g01: [0.2, 5.5], g11: [0.2, 5.5] }, ochi: "tinta" }],
    [850, { o: {}, b: { cr: -0.14, cp: 0.06, us1: 0.85, tz: 0.05 }, x: { asim: 0.6, bot: 0.3 }, ochi: [0.4, 0.7] }],
    [1150, { o: { mx1: [0.024, 6.2], g01: [0.18, 6.2], g11: [0.18, 6.2, 0.6] }, x: {}, ochi: "tinta" }],
    [1550, { o: {}, f: "gandeste", b: { cr: -0.1, us1: 0.8 } }],
    [2100, { f: "atent", dr: "usor", b: {} }]] },
  // Se leagănă pe tălpi, cu mâinile la spate, ca unul care așteaptă cuminte și fluieră a pagubă. Mâinile se prind la spate, apoi
  // se ridică pe vârfuri (călcâiele se desprind, talpa se rulează pe degete, pivotul trece în tălpi), stă o clipă acolo,
  // clătinându-se să-și țină echilibrul, și se lasă pe călcâie (vârfurile urcă, capul vine puțin în față, din urmă); a doua oară
  // mai mic, cu greutatea pe un picior. Ochii se plimbă prin jur, te prind o clipă (zâmbet stânjenit, fluieratul se oprește), apoi
  // mâinile vin înapoi, iar ultima legănare se stinge singură, din avântul ei. Fiecare trecere de pe vârfuri pe călcâie (ori
  // invers) e o rulare lină, prin poze de trecere pe axă (jumătate, talpa întreagă, jumătate): tălpile rămân pe podea tot drumul.
  seLeagana: { ms: 4200, calm: 0, k: [
    [0, { f: "bine", am: "inauntru", b: cuStrat(NEVINOVAT, leagan(0, { us: 0.06 })), v: 0.65, ochi: [0.25, 0.35] }],
    [420, { f: "zambet", x: { bot: 0.5, lat: -0.55, desc: 0.05 }, b: cuStrat(NEVINOVAT, leagan(0.45)), v: 0.9, ochi: [0.45, 0.5] }],
    [560, { b: cuStrat(NEVINOVAT, leagan(1)), v: 1 }],
    [880, { b: cuStrat(NEVINOVAT, leagan(1.1, { tz: 0.012 })), o: { rz: [0.006, 1.4], tz: [0.008, 1.4, 1.6] }, v: 0.75, em: ["nota"] }],
    [1130, { b: cuStrat(NEVINOVAT, leagan(0.55)), o: {}, v: 0.85 }],
    [1210, { b: cuStrat(NEVINOVAT, leagan(0)), v: 0.85, ochi: [-0.35, 0.55] }],
    [1290, { b: cuStrat(NEVINOVAT, leagan(-0.6)), v: 0.9 }],
    [1370, { b: cuStrat(NEVINOVAT, leagan(-1)), v: 0.95 }],
    [1580, { b: cuStrat(NEVINOVAT, leagan(-0.9)), v: 0.8 }],
    [1720, { b: cuStrat(NEVINOVAT, leagan(-0.45, { tz: 0.008, bz: -0.009, cr: 0.008 })), v: 0.85, ochi: [-0.55, 0.4] }],
    [1800, { b: cuStrat(NEVINOVAT, leagan(0, { tz: 0.015, bz: -0.018, cr: 0.015 })), v: 0.85 }],
    [1880, { b: cuStrat(NEVINOVAT, leagan(0.45, { tz: 0.024, bz: -0.028, cr: 0.024 })), v: 0.9 }],
    [1960, { b: cuStrat(NEVINOVAT, leagan(0.78, { tz: 0.03, bz: -0.035, cr: 0.03 })), v: 0.95 }],
    [2180, { b: cuStrat(NEVINOVAT, leagan(0.4, { tz: 0.025, bz: -0.03, cr: 0.022 })), v: 0.85 }],
    [2260, { x: {}, b: cuStrat(NEVINOVAT, leagan(0, { tz: 0.02, bz: -0.025, cr: 0.012 })), v: 0.85, ochi: "tu" }],
    [2340, { b: cuStrat(NEVINOVAT, leagan(-0.35, { tz: 0.017, bz: -0.022 })), v: 0.9 }],
    [2420, { b: cuStrat(NEVINOVAT, leagan(-0.65, { tz: 0.015, bz: -0.02 })), v: 0.95 }],
    [2660, { f: "zambet", b: cuStrat(NEVINOVAT, leagan(0, { cr: 0.06, cp: 0.03 })), v: 0.8, ochi: [0.35, 0.15] }],
    [2980, { f: "bine", am: "usor", b: leagan(0.3, { pv: -0.5 }), v: 0.7 }],
    [3280, { b: leagan(0, { pv: -0.75 }), v: 0.75 }],
    [3380, { b: leagan(-0.25, { pv: -1 }), v: 0.8 }],
    [3720, { b: {}, v: 0.8 }]] },
  // Brațele încrucișate, „ia să vedem”: întâi brațul de jos, apoi cel de deasupra (umerii urcă o clipă cât se strâng); cel de
  // deasupra își așteaptă rândul unde era (`ramane`), așa că, dacă stătea deja cu brațele încrucișate, nu le mai desface degeaba,
  // iar de pe șold ori de lângă trup vine drept peste celălalt. Greutatea
  // pe un picior (șoldul sus pe partea lui, umerii invers, celălalt genunchi lăsat, cu călcâiul desprins), capul puțin tras
  // înapoi, ochii pe întrebare. Cât ține poza, nu stă înghețat: degetele bat în braț, în rafale scurte, privirea mai fuge o clipă
  // în sus, iar la jumătate greutatea trece pe celălalt picior, prin mijloc, cu o lăsare mică. La urmă desface brațele, unul după
  // altul, și răsuflă.
  brateIncrucisate: { ms: 4400, calm: 2, k: [
    [0, { f: "bine", st: "incrucisate", dr: "ramane", b: intrePoze({}, GREU_DR, 0.4, { tx: -0.02, us: 0.12, cp: 0.02 }), v: 0.9, ochi: "tinta" }],
    [240, { dr: "incrucisateSus", b: intrePoze({}, GREU_DR, 0.8, { tx: -0.04, us: 0.18, uf: 0.06 }), v: 0.95 }],
    [600, { f: "atent", b: cuStrat(SCEPTIC, GREU_DR), v: 0.7 }],
    [1050, { f: "indoiala", b: cuStrat(SCEPTIC, intrePoze({}, GREU_DR, 1, { cr: -0.06, cp: 0.02 })), o: DEGETE_BAT }],
    [1450, { o: {}, b: cuStrat(SCEPTIC, privire([-0.4, 0.55], GREU_DR)), ochi: [-0.45, 0.6], v: 0.8 }],
    [1800, { b: cuStrat(SCEPTIC, GREU_DR), ochi: "tinta", o: DEGETE_BAT }],
    [2200, { o: {}, b: intrePoze(GREU_DR, GREU_ST, 0.5, { y: -0.012, sq: -0.014, cp: 0.05, us: 0.06 }), v: 0.75 }],
    [2500, { f: "gandeste", x: { bot: 0.4, asim: 0.35 }, b: cuStrat(SCEPTIC, intrePoze(GREU_DR, GREU_ST, 1, { cr: 0.05 })), v: 0.8 }],
    [2950, { o: DEGETE_BAT }],
    [3250, { f: "atent", x: {}, o: {}, b: cuStrat(SCEPTIC, intrePoze({}, GREU_ST, 1, { cp: 0.07 })) }],
    [3550, { dr: "usor", b: intrePoze({}, GREU_ST, 0.6, { us: -0.1, sq: -0.016, tx: 0.03 }), v: 0.85 }],
    [3760, { st: "usor", f: "bine" }],
    [4050, { b: {}, v: 0.8 }]] },
  // Ascultă muzica și ține tactul (vezi `cheiRitm`): capul cade pe bătaie, genunchii se lasă, șoldul trece de pe un picior pe
  // altul, vârful unui pantof bate tactul, iar mâna pocnește din degete; în a doua măsură deschide ochii spre tine și bate și cu
  // palma în coapsă.
  inRitm: { ms: 4200, calm: 2, muzica: true, k: cheiRitm() },
  // Își aranjează mănușa: ridică mâna în fața pieptului și se uită la ea (pieptul și capul se apleacă după privire); cealaltă
  // pornește odată cu ea spre manșetă, pe lângă talie (`mansetaGata`, o poză de trecere pe drumul spre încheietură, ca să nu
  // plece întâi în lături), îi prinde manșeta între degete, chiar la încheietură (prinsoarea se potrivește pe mâna ei, oriunde ar
  // fi, și la astronaut, și la fulger), și o trage spre cot de două ori, a doua oară mai puțin, cu limba în colțul gurii. Apoi
  // strânge pumnul s-o încerce, mișcă din degete, întoarce mâna să-i vadă și dosul și, mulțumit, îți zâmbește. Fulgerul ține
  // mănușa jos, sub gură: de după foaie nu s-ar vedea, de aceea gestul cere să se vadă toată mascota (`intreg`).
  aranjeazaManusa: { ms: 3100, calm: 1, intreg: true, k: [
    [0, { f: "atent", dr: "manusa", st: "mansetaGata", b: privire([0.15, -0.8], { us1: 0.15, tx: 0.02 }), v: 0.85, ochi: [0.15, -0.85] }],
    [380, { st: "manseta", x: { lc: 0.7, asim: 0.3 }, b: privire([0.1, -0.85], { us0: 0.12, us1: 0.2, tx: 0.03 }), v: 0.75 }],
    [800, { st: "mansetaTrasa", b: privire([0.1, -0.85], { us0: 0.2, us1: 0.2, tx: 0.035, ty: 0.03 }), imp: { my1: -0.35 }, v: 1.5 }],
    [1000, { st: "manseta", v: 1.1 }],
    [1200, { st: "mansetaTrasa", imp: { my1: -0.2 }, v: 0.9 }],
    [1400, { st: "usor", x: {}, b: privire([0.15, -0.8], { us1: 0.15, tx: 0.02 }), v: 1 }],
    [1550, { dr: "manusaPumn", b: privire([0.15, -0.75], { us1: 0.18, cr: 0.04 }), v: 1.1 }],
    [1800, { dr: "manusa", o: { g01: [0.14, 4.5, 0], g11: [0.14, 4.5, 1.1], g21: [0.14, 4.5, 2.2] }, v: 1.1 }],
    [2050, { dr: "manusaDos", o: {}, b: privire([0.2, -0.7], { us1: 0.15, cr: 0.06 }), ochi: [0.2, -0.75], v: 0.9 }],
    [2400, { f: "zambet", ochi: "tu", b: { cp: 0.07, cr: 0.05, us1: 0.1 }, v: 1 }],
    [2600, { dr: "usor", b: { cp: -0.02, cr: 0.04 } }],
    [2900, { b: {}, v: 0.8 }]] },
  // Mantia: întinde mâna după ea, la spate (trupul se răsucește invers, genunchii se lasă puțin), o smulge pe o curbă, în lături
  // și în sus (răsucirea trupului, desfăcută până dincolo de mijloc, îi poartă mâna pe arc), iar mantia se umflă chiar în partea
  // în care o aruncă: vântul ei bate mereu spre stânga ecranului, de aceea gestul nu se face niciodată în oglindă. Ține poza
  // privind departe, sare mic într-o poziție de erou: se lasă întâi pe genunchi (pregătirea, cât tălpile sunt încă pe podea), se
  // întinde când se desprinde, iar în aer își depărtează picioarele (tălpile se mută numai cât sunt în aer) și strânge genunchiul
  // stâng (șoldul stâng îi stă mai jos, așa că piciorul acela ar atârna mai jos decât celălalt); înainte să atingă podeaua își
  // întinde tălpile și aterizează pe toată talpa, întâi cu stângul, cu genunchii lăsați (tălpile nu alunecă și nu intră în podea
  // nici cât se desprind ori aterizează: le ține scheletul, vezi `lipit`). Cu pumnii în șolduri, îți face cu ochiul, apoi își
  // strânge picioarele la loc pas cu pas: greutatea trece pe celălalt picior, talpa se ridică întreagă, se mută cât e în aer și se
  // pune la loc, fără să alunece pe podea. (Peste MANDRU, care are vântul lui, `vant` se scrie cât se adaugă.)
  mantia: { ms: 2700, numai: "flash", oglinda: false, calm: 9, k: [
    [0, { f: "hotarat", st: "inapoi", dr: "soldPumn", b: { ty: -0.2, cy: 0.16, tx: 0.06, y: -0.016, sq: -0.05, us0: -0.1 }, v: 1.3, ochi: [-0.5, 0.1] }],
    [260, { f: "mandru", st: "mantieSus", b: { ty: 0.24, cy: -0.12, tx: -0.08, cp: -0.1, us0: 0.55, y: 0.01, vant: 1 }, v: 2.2 }],
    [520, { b: cuStrat(MANDRU, { ty: 0.14, cy: -0.06, us0: 0.5, vant: 0.25 }), v: 1.2, ochi: [-0.65, 0.35] }],
    [860, { st: "soldPumn", b: cuStrat(MANDRU, { sq: -0.05, y: -0.016, tx: 0.05, vant: 0.2 }), v: 1.6 }],
    [935, { b: cuStrat(MANDRU, { y: 0.004, tx: -0.03, vant: 0.25 }), v: 1.3 }],
    [965, { b: cuStrat(MANDRU, { y: 0.004, tx: -0.03, py0: 0.05, vant: 0.25 }), v: 1.5 }],
    [1050, { b: cuStrat(MANDRU, { px0: -0.045, px1: 0.045, py0: 0.05, pt: 0.05, vant: 0.2 }), v: 1.4 }],
    [1130, { b: cuStrat(MANDRU, { px0: -0.045, px1: 0.045, vant: 0.18 }), v: 1.6 }],
    [1220, { b: cuStrat(MANDRU, { px0: -0.045, px1: 0.045, sq: -0.03, y: -0.012, vant: 0.15 }), v: 1.6 }],
    [1420, { b: cuStrat(MANDRU, { px0: -0.045, px1: 0.045, cp: -0.04, vant: 0.1 }), v: 0.9, ochi: [0.55, 0.3] }],
    [1760, { f: "cuochiul", ochi: "tu", b: cuStrat(MANDRU, { px0: -0.045, px1: 0.045, cr: 0.1, vant: -0.05 }), v: 1.2 }],
    [2040, { f: "zambet", b: { px0: -0.045, px1: 0.045, py0: 0.045, pt0: 0.05, bz: -0.05, tz: 0.02, vant: 0.4 }, v: 1.3 }],
    [2110, { b: { px1: 0.045, py0: 0.04, pt0: 0.03, bz: -0.05, tz: 0.02, vant: 0.35 } }],
    [2190, { b: { px1: 0.045, bz: -0.01, vant: 0.3 } }],
    [2280, { b: { px1: 0.045, py1: 0.045, pt1: 0.05, bz: 0.05, tz: -0.02, vant: 0.25 } }],
    [2350, { b: { py1: 0.04, pt1: 0.03, bz: 0.05, tz: -0.02, vant: 0.2 } }],
    [2430, { am: "usor", b: {}, v: 1 }]], salt: [[970, 0.06, 240]] },
  // Antena: întâi ochii urcă spre ea, apoi capul și pieptul după ei, apoi mâna, cu umărul ridicat după ea; arătătorul se încovoaie
  // sub degetul mare și îi dă un bobârnac. Antena se clatină, iar vârful ei mai tremură o clipă, tot mai mărunt (tremurul de după
  // lovitură); el clipește strâns și se trage puțin, își retrage mâna ca s-o vadă cum se clatină, se miră, apoi rânjește spre
  // tine, încurcat, și lasă mâna. Antena e numai pe partea dreaptă a căștii, deci gestul nu se face în oglindă; degetul o lovește
  // din dreapta, deci ea pleacă întâi spre stânga (`ax` negativ).
  antenaAtinsa: { ms: 2300, numai: "verb", oglinda: false, calm: 7, k: [
    [0, { f: "atent", b: privire([0.5, 0.75]), v: 0.9, ochi: [0.6, 0.9] }],
    [180, { dr: "ureche", b: privire([0.5, 0.75], { us1: 0.35, cr: -0.03 }), v: 0.9 }],
    [500, { dr: "antenaGata", x: { lc: 0.6, asim: 0.3 }, b: privire([0.45, 0.7], { us1: 0.6, cr: -0.06 }), v: 1 }],
    [800, { dr: "antena", imp: { ax: -4 }, o: { ax: [0.1, 9] }, x: { ps0: 0.25, ps1: 0.25, sq: 0.6 }, b: privire([0.35, 0.55], { us1: 0.55, cr: 0.04, cp: -0.03 }), v: 1.6 }],
    [910, { o: { ax: [0.06, 9] } }],
    [1020, { f: "uimit", dr: "ureche", x: {}, o: { ax: [0.03, 9] }, ochi: [0.6, 0.9], v: 0.9 }],
    [1150, { o: {} }],
    [1300, { f: "ranjet", ochi: "tu", b: { us1: 0.45, cr: 0.08, cp: 0.03 }, v: 1 }],
    [1500, { dr: "usor", b: { cr: 0.05 }, v: 0.9 }],
    [1880, { f: "zambet", b: {} }]] },

  // ——— plictiseala și somnul ———
  ochiPesteCap: { ms: 3100, calm: 0, k: [ // dă ochii peste cap: privirea face un arc, capul o urmează puțin; apoi oftează lung
    [0, { f: "plictisit", dr: "sold", st: "josMoale", b: { tz: -0.08, bz: 0.14, cr: 0.1, us: -0.4 }, v: 0.8 }],
    [450, { x: { gx: -0.8, gy: 0.3 }, b: { tz: -0.08, bz: 0.14, cr: 0.06, us: -0.4, cy: -0.05 } }],
    [700, { x: { gx: 0, gy: 1, ps0: 0.7, ps1: 0.7 }, b: { tz: -0.08, bz: 0.14, cr: 0.1, us: -0.35, cp: -0.06 } }],
    [950, { x: { gx: 0.8, gy: 0.4 }, b: { tz: -0.08, bz: 0.14, cr: 0.14, us: -0.4, cy: 0.05 } }],
    [1250, { x: {}, f: "ofteaza", b: { tz: -0.08, bz: 0.14, cr: 0.12, us: 0.5, cp: -0.04 }, em: ["abur"], v: 0.8 }],
    [1700, { f: "plictisit", b: { tz: -0.08, bz: 0.14, cr: 0.14, us: -0.7, cp: 0.1 }, v: 1.2 }],
    [2400, { b: { tz: -0.07, bz: 0.13, cr: 0.12, us: -0.6, cp: 0.08 }, ochi: "tinta" }]] },
  tropaie: { ms: 3300, intreg: true, calm: 0, k: [ // bate din picior și tamburinează cu degetele pe braț, în alt ritm decât piciorul
    [0, { f: "plictisit", st: "incrucisate", dr: "incrucisateSus", b: { tx: -0.04, cr: -0.08, bz: 0.1 }, o: { pt1: [0.3, 2.3, 1.5], g01: [0.24, 4.4], g11: [0.22, 4.4, 1.2], g21: [0.2, 4.4, 2.4] }, v: 0.9, ochi: "tinta" }],
    [1000, { o: { pt1: [0.3, 2.3, 1.5] } }],
    [1450, { o: { pt1: [0.3, 2.3, 1.5], g01: [0.24, 4.4], g11: [0.22, 4.4, 1.2], g21: [0.2, 4.4, 2.4] } }],
    [1800, { ochi: "tu", f: "plictisit", x: { se0: 0.5, gx: 0, gy: 0 }, b: { tx: -0.04, cr: 0.1, bz: 0.1 } }],
    [2800, { x: {}, o: {}, am: "usor", b: {} }]] },
  casca: { ms: 3000, calm: 2, k: [ // trage aer încet, gura se deschide tot mai larg, capul pe spate, tremură puțin la vârf, se închide repede; ochii rămân umezi
    [0, { f: "somnoros", st: "josMoale", dr: "usor", b: { cp: 0.05, us: -0.3 }, v: 0.8 }],
    [300, { f: "casca", x: { desc: 0.55 }, dr: "cascat", b: { tx: -0.06, cp: -0.1, cr: 0.05, us: 0.5 }, v: 0.7 }],
    [800, { x: {}, b: { tx: -0.12, cp: -0.22, cr: 0.1, us: 0.9, sq: 0.03 }, v: 0.75 }],
    [1300, { x: { desc: 1.0 }, b: { tx: -0.13, cp: -0.24, cr: 0.12, us: 1, sq: 0.03 }, o: { cp: [0.012, 6.5], us: [0.03, 6.5] } }],
    [1650, { f: "somnoros", x: { lac: 0.6 }, o: {}, dr: "usor", b: { tx: 0.06, cp: 0.12, us: -0.7 }, v: 1.3 }],
    [2000, { x: { lac: 0.5, ps0: 0.3, ps1: 0.3 }, b: { tx: 0.04, cp: 0.1, us: -0.6 }, v: 0.9 }],
    [2400, { f: "bine", x: { ps0: 0.55, ps1: 0.55, lac: 0.35 }, b: { cp: 0.05 } }]] },
  seIntinde: { ms: 2900, calm: 1, k: [ // brațele sus, tremură de efort la vârf, se răsucește într-o parte și în alta, apoi se lasă cu un „ah”
    [0, { f: "somnoros", am: "josStrans", b: { tx: 0.12, cp: 0.12 }, v: 0.8 }],
    [350, { f: "casca", x: { desc: 0.5 }, am: "palmeSus", b: { tx: -0.2, cp: -0.2, us: 1.2, sq: 0.07, tz: 0.06 }, v: 0.75 }],
    [1000, { b: { tx: -0.21, cp: -0.21, us: 1.25, sq: 0.08, tz: 0.02 }, o: { us: [0.03, 8], mx0: [0.006, 8], mx1: [0.006, 8, 1.4] } }],
    [1400, { o: {}, b: { tx: -0.2, cp: -0.2, us: 1.2, sq: 0.07, tz: -0.08 } }],
    [1950, { f: "usurat", x: {}, am: "josMoale", b: { tx: 0.1, cp: 0.1, us: -0.6, sq: -0.02 }, v: 1.1, em: ["abur"] }],
    [2450, { f: "zambet", am: "usor", b: {} }]] },
  // Ațipește în picioare. Trupul merge pe axa „treaz → adormit” (intrePoze) și se clatină din glezne, ca un om care adoarme
  // stând (pivotul în tălpi, `pv`). Pleoapele cad, capul pornește încet și cade tot mai iute, ca sub greutatea lui; tresare
  // (capul sare înapoi și se mai clatină o clipă), clipește spre tine, încearcă să stea treaz, apoi alunecă iar și adoarme.
  // De aici se reia: doarme, se leagănă rar din glezne, zâmbește în somn, capul i se mai lasă și și-l mai potrivește.
  atipeste: { ms: 9000, bucla: 4200, calm: 9, k: [
    [0, { f: "somnoros", am: "josMoale", b: intrePoze(TREAZ, ADORMIT, 0.1, { pv: 1 }), v: 0.5, ochi: [0.1, -0.3] }],
    [600, { x: { ps0: 0.12, ps1: 0.16 }, b: intrePoze(TREAZ, ADORMIT, 0.3, { pv: 1, rz: 0.015 }), v: 0.4 }],
    [1150, { b: intrePoze(TREAZ, ADORMIT, 0.45, { pv: 1, rz: 0.025 }), v: 0.45 }],
    [1500, { f: "doarme", x: { desc: 0.06 }, b: intrePoze(TREAZ, ADORMIT, 0.85, { pv: 1, rz: 0.04 }), v: 0.75 }],
    [1780, { f: "tresarit", x: { desc: 0, pal: 0, ps0: 0.95, ps1: 0.9 }, b: intrePoze(TREAZ, ADORMIT, 0, { pv: 1, tx: -0.06, cp: -0.2, us: 0.7, sq: 0.03, rz: -0.02 }), o: { cp: [0.025, 5], cr: [0.02, 5, 1] }, v: 2.2, imp: { cp: -1.2 }, ochi: [0.35, 0.1] }],
    [2000, { f: "somnoros", x: { ps0: 0.6, ps1: 0.55 }, b: intrePoze(TREAZ, ADORMIT, 0.05, { pv: 1 }), o: {}, v: 0.7, ochi: "tu" }],
    [2400, { x: {}, b: intrePoze(TREAZ, ADORMIT, 0.15, { pv: 1, cr: 0.02 }), v: 0.5 }],
    [2950, { x: { ps0: 0.08, ps1: 0.12 }, b: intrePoze(TREAZ, ADORMIT, 0.45, { pv: 1, rz: 0.03 }), v: 0.4 }],
    [3550, { f: "doarme", x: {}, b: intrePoze(TREAZ, ADORMIT, 0.9, { pv: 1, rz: 0.045 }), v: 0.4 }],
    [4200, { f: "doarme", em: ["zzz"], b: intrePoze(TREAZ, ADORMIT, 1, { pv: 1, rz: 0.045 }), o: { rz: [0.018, 0.22], cr: [0.025, 0.22, 0.7] }, v: 0.4 }],
    [5500, { x: { co0: 0.45, co1: 0.45 } }],
    [6600, { em: ["zzz"], x: {}, b: intrePoze(TREAZ, ADORMIT, 1, { pv: 1, rz: 0.05, cp: 0.04, cr: 0.04 }), v: 0.35 }],
    [7500, { b: intrePoze(TREAZ, ADORMIT, 0.92, { pv: 1, rz: 0.04, cp: -0.03 }), v: 0.6 }],
    [8200, { x: { desc: 0.1, bot: 0.3 } }],
    [8500, { x: {}, b: intrePoze(TREAZ, ADORMIT, 1, { pv: 1, rz: 0.045 }), v: 0.4 }]] },
  trezire: { ms: 2400, calm: 2, k: [ // tresare din somn, clipește, se freacă la ochi, scutură capul, apoi râde stânjenit și se scarpină la ceafă
    [0, { f: "tresarit", am: "fluturaMic", b: { tx: -0.2, cp: -0.14, us: 1.1, sq: 0.06 }, v: 2.6, em: ["exclama"] }],
    [260, { x: { ps0: 0.1, ps1: 0.1 }, b: { tx: -0.1, cp: -0.08, us: 0.8 }, v: 1.8 }],
    [340, { x: {}, f: "somnoros", am: "frecOchi", b: { tx: 0.06, cp: 0.12, us: 0.5 }, o: { mx0: [0.018, 4], mx1: [0.018, 4, 3.1] }, v: 1.6 }],
    [900, { o: { cy: [0.08, 3.2] }, am: "usor", b: { tx: 0.02, cp: 0.04, us: 0.2 }, v: 1.5 }],
    [1150, { f: "ranjet", o: {}, dr: "ceafa", st: "usor", b: { cr: -0.14, cp: 0.06, us1: 0.8 }, v: 1.4, ochi: "tu" }],
    [1900, { f: "zambet", dr: "usor", b: {} }]] },

  // ——— sfârșitul ———
  // Poza de erou, cu mândria ca strat (MANDRU: pieptul înainte, bărbia sus, umerii trași înapoi, mantia în vânt) peste fiecare
  // poză. Se adună, trage aer și se ridică pe vârfuri cu pumnii în șolduri, apoi se lasă pe călcâie, mulțumit. Apoi (de aici se
  // reia) stă, cu greutatea când pe un picior, când pe celălalt, se uită departe, în zare, cu tot pieptul întors într-acolo,
  // face cu ochiul, îți arată degetul mare, apoi se uită în zare de partea cealaltă. Mantia se umflă când privește în zare.
  mandrie: { ms: 5200, bucla: 900, calm: 3, k: [
    [0, { f: "zambet", am: "pumnGata", b: { tx: 0.06, cp: 0.05, sq: -0.03 }, v: 1.4, ochi: "tu" }],
    [200, { f: "mandru", am: "soldPumn", b: cuStrat(MANDRU, { tx: -0.08, cp: -0.07, us: 0.22, sq: 0.03, py0: 0.04, py1: 0.04, pt0: 0.35, pt1: 0.35 }), v: 1.4 }],
    [480, { b: cuStrat(MANDRU, { tx: -0.02, cp: -0.02, us: 0.04 }), v: 1.1, imp: { sq: -0.5 } }],
    [900, { f: "mandru", am: "soldPumn", b: cuStrat(MANDRU, { bz: 0.07, tz: -0.04, cr: 0.05 }), v: 0.8, ochi: "tu" }],
    [1700, { b: cuStrat(MANDRU, { cy: -0.28, ty: -0.12, tz: -0.03, bz: 0.08, cp: -0.03, cr: -0.04, vant: 0.12 }), v: 0.75, ochi: [-0.6, 0.35] }],
    [2450, { f: "cuochiul", b: cuStrat(MANDRU, { cr: 0.14, cp: 0.04, bz: 0.05, tz: -0.02 }), v: 1.2, ochi: "tu" }],
    [2850, { f: "zambet", dr: "degetMare", b: cuStrat(MANDRU, { cr: 0.1, uf1: 0.5, us1: 0.22, ty: -0.1, bz: 0.06, vant: -0.12 }), v: 1.4, imp: { my1: 1 } }],
    [3450, { f: "mandru", dr: "soldPumn", b: cuStrat(MANDRU, { bz: -0.07, tz: 0.04, cr: -0.04 }), v: 0.9 }],
    [4150, { b: cuStrat(MANDRU, { cy: 0.26, ty: 0.1, bz: -0.08, tz: 0.03, cp: -0.03, cr: 0.03, vant: 0.15 }), v: 0.75, ochi: [0.6, 0.35] }],
    [4850, { b: cuStrat(MANDRU, { bz: 0.03, tz: -0.02, cr: 0.03 }), v: 0.8, ochi: "tu" }]] },
  // Fulgerul leșină, lat, și se ridică. Tresare, dă din mâini, încremenește o clipă cu ochii la tine; ochii i se dau peste cap,
  // genunchii se înmoaie și se clatină o idee în partea cealaltă (pregătirea), apoi cade ca un sac: întâi încet, apoi tot
  // mai iute, rotit din genunchi (pivotul jos, `pv`), cu picioarele fugind de sub el (ca să rămână tot în cadru). Lovește
  // podeaua (se turtește, ricoșează o idee, praf și stele); brațul rămas în sus mai stă o clipă, apoi cade moale; zace
  // respirând, cu o tresărire de picior; își ridică întâi capul,
  // se sprijină într-o mână (jumătatea drumului), se scoală clătinându-se și scutură din cap cu mâna la ceafă, ridică din
  // umeri, apoi își strânge pumnul de trei ori și îți arată degetul mare.
  lesinFulger: { ms: 7600, numai: "flash", calm: 7, k: [
    [0, { f: "tresarit", am: "stop", b: { tx: -0.3, us: 1, sq: 0.06 }, v: 2.2 }],
    [260, { f: "panica", am: "scutur", b: { tx: -0.1, cp: -0.1, us: 0.8 }, o: { dz0: [0.5, 5.5], dz1: [0.5, 5.5, 3.1] } }],
    [620, { f: "uimit", am: "ridic", b: { tx: -0.06, cp: -0.06, us: 0.95, sq: 0.03 }, o: { tz: [0.01, 7] }, v: 1.6, ochi: "tu" }],
    [800, { f: "lesinat", am: "josMoale", b: { tx: 0.1, cp: 0.28, cr: -0.06, us: -0.5, sq: -0.07, y: -0.05, rz: -0.05, pv: 1 }, o: {}, v: 0.9 }],
    [1000, { b: { tx: 0.08, cp: 0.22, cr: 0.1, us: -0.6, sq: -0.06, y: -0.07, rz: 0.16, pv: 0.6, gri: 0.25 }, v: 0.7 }],
    [1180, { st: "subCot", dr: "lesinate", b: { aer: 0.6, rz: 0.5, x: 0.12, y: -0.05, pv: 0.6, tx: 0.04, cp: 0.08, cr: 0.12, us: -0.5, gri: 0.4, pz0: 0.06 }, v: 0.8 }],
    [1330, { b: { aer: 1, rz: 1.36, x: 0.38, pv: 0.6, cp: -0.1, us: -0.4, gri: 0.55, pz0: 0.14, pz1: -0.1, py0: 0.06 }, v: 1.15 }],
    [1520, { imp: { sq: -1.6, cr: 3, rz: -0.5 }, em: ["praf", "stele"] }],
    [1800, { f: "ametit", b: { aer: 1, rz: 1.3, x: 0.38, y: 0.01, pv: 0.6, cp: -0.12, cr: -0.12, us: -0.5, gri: 0.6, pz0: 0.14, pz1: -0.1 }, o: { sq: [0.012, 0.32] }, v: 0.4 }],
    [2250, { dr: "josMoale", v: 0.5 }],
    [2900, { o: { sq: [0.012, 0.32], pt1: [0.3, 6], pz1: [0.03, 6] } }],
    [3150, { o: { sq: [0.012, 0.32] } }],
    [3400, { f: "somnoros", x: { ps1: 0.6 }, b: { aer: 1, rz: 1.24, x: 0.38, y: 0.02, pv: 0.6, cp: 0.04, cr: 0.16, us: -0.4, gri: 0.5, pz0: 0.12, pz1: -0.08 }, v: 0.6 }],
    [3700, { st: "jos", dr: "ceafa", b: { aer: 1, rz: 0.7, x: 0.2, y: -0.12, pv: 0.6, tx: 0.15, cp: 0.15, cr: -0.05, us: -0.3, sq: -0.06, gri: 0.4, pz0: 0.08 }, o: {}, v: 0.9 }],
    [4050, { f: "ametit", x: {}, st: "josMoale", b: { rz: 0.05, y: -0.04, pv: 0.6, tx: 0.2, cp: 0.12, cr: -0.1, sq: -0.08, gri: 0.25 }, o: { cy: [0.1, 3.4] }, v: 1 }],
    [4500, { f: "necaz", x: { co0: 0.2, co1: 0.2 }, am: "ridic", b: { cr: 0.14, us: 1.2 }, o: {}, v: 1.2, ochi: "tu" }],
    [5300, { f: "incurajare", x: {}, dr: "pumnGata", st: "sold", b: { tx: 0.06, cp: 0.1, us1: 0.3, bz: 0.04 }, v: 1.4 }], [5500, { b: { cp: -0.05, us1: 0.3, bz: 0.04 } }], [5700, { b: { cp: 0.1, us1: 0.3, bz: 0.04 } }],
    [5900, { dr: "degetMare", b: { cr: 0.12, uf1: 0.5, us1: 0.2, bz: 0.06, tz: -0.03 }, imp: { my1: 1 } }], [7000, { f: "zambet", dr: "usor", b: {} }]] },
  // Astronautul rămas fără vieți leșină plutind, apoi își revine și te cheamă încă o dată. Tresare, dă din mâini, apoi
  // rucsacul tușește (flacăra pâlpâie) și el se uită peste umăr după el; flacăra se stinge, trupul se lasă (fără împingere),
  // brațele i se ridică moi, plutind, iar el se rostogolește încet într-o parte, cu stele în jurul capului. Plutește așa,
  // legănat și respirând, cu o tresărire de picior; rucsacul tușește iar, pornește și îl îndreaptă (trezirea merge pe axa
  // PLUTIND → INDREPTAT); scutură din cap cu mâna la ceafă, ridică din umeri, apoi, cu ochii la tine, își strânge pumnul de
  // două ori, mărunt, și îți arată degetul mare. Pe ecranul de sfârșit, VerbGame îl pune să vorbească la 5,4 s după ce a
  // început gestul (joc-verb.js), adică, după tempoul lui, de pe la cheia 2900: până atunci e treaz, în picioare, cu fața
  // încurajatoare, iar stelele s-au stins. Pumnii, mici, cad pe vorbă, ca să i se vadă buzele; degetul mare, spre capătul ei.
  lesin: { ms: 4650, numai: "verb", calm: 6, k: [
    [0, { f: "tresarit", am: "stop", b: { tx: -0.3, us: 1, sq: 0.06 }, v: 2.2 }],
    [260, { f: "panica", am: "scutur", b: { tx: -0.1, cp: -0.1, us: 0.8 }, o: { dz0: [0.5, 5.5], dz1: [0.5, 5.5, 3.1] } }],
    [620, { f: "uimit", am: "ridic", b: { tx: -0.08, cp: -0.05, us: 0.9, cy: 0.35, ty: 0.1, flacara: 0.22 }, o: { flacara: [0.22, 9] }, v: 1.4, ochi: [0.9, -0.3] }],
    [900, { f: "lesinat", am: "lesinate", b: { flacara: 0, tx: -0.1, cp: -0.2, cr: 0.15, us: -0.5, rz: 0.2, y: -0.02, gri: 0.3 }, o: {}, v: 0.55, imp: { y: -0.3 }, ochi: [0.12, 0.45] }],
    [1100, { em: ["stele"] }], // stelele țin 3,2 s: așa se sting înainte să vorbească
    [1300, { b: { flacara: 0, tx: -0.2, cp: -0.3, cr: 0.3, us: -0.62, rz: 0.92, y: -0.06, gri: 0.55, pz0: 0.16, pz1: -0.1 }, v: 0.45 }],
    [1520, { f: "ametit", b: PLUTIND, o: LESIN_O, v: 0.38 }],
    [1760, { o: { ...LESIN_O, pt1: [0.3, 6] } }], [1880, { o: LESIN_O }],
    [2000, { f: "somnoros", x: { ps1: 0.7 }, b: intrePoze(PLUTIND, INDREPTAT, 0.15, { flacara: 0.3 }), o: { flacara: [0.3, 8] }, em: ["abur"], v: 0.6, ochi: [0.1, -0.3] }],
    [2180, { dr: "ceafa", st: "josMoale", b: intrePoze(PLUTIND, INDREPTAT, 1, { flacara: 0.9, us1: 0.3, uf1: 0.15 }), o: {}, v: 1, imp: { rz: -0.8, sq: -0.4 } }],
    [2270, { f: "ametit", x: { ps0: 0.4, ps1: 0.35 }, b: cuStrat(INDREPTAT, { flacara: 0.5, cp: -0.04, cy: 0.15, ty: -0.04, us1: 0.3, uf1: 0.15, gri: -0.12 }), v: 1.4, ochi: [0, 0.1] }],
    [2375, { b: cuStrat(INDREPTAT, { flacara: 0.45, cp: -0.05, cy: -0.17, ty: 0.04, us1: 0.3, uf1: 0.15, gri: -0.16 }) }],
    [2475, { b: cuStrat(INDREPTAT, { flacara: 0.4, cp: -0.06, cy: 0.08, ty: -0.02, us1: 0.28, uf1: 0.14, gri: -0.19 }), v: 1.2 }],
    [2560, { f: "necaz", x: { co0: 0.2, co1: 0.2 }, am: "ridic", b: { cr: 0.14, us: 1.15, tx: -0.02 }, o: {}, v: 1.2, ochi: "tu" }],
    [2760, { f: "incurajare", x: {}, dr: "pumnGata", st: "sold", b: { tx: 0.06, cp: 0.08, us1: 0.3, bz: 0.03 }, v: 1.3, ochi: "tu" }],
    [2950, { b: { tx: 0.05, cp: 0.05, cr: 0.04, us1: 0.32, bz: 0.04 }, v: 0.8 }],
    [3120, { b: { tx: 0.08, cp: 0.1, cr: 0.03, us1: 0.2, uf1: 0.12, bz: 0.04 }, v: 1.3, imp: { my1: -2.6, mz1: 0.8 } }],
    [3220, { b: { tx: 0.05, cp: 0.03, cr: 0.04, us1: 0.32, bz: 0.04 } }],
    [3320, { b: { tx: 0.08, cp: 0.09, cr: 0.03, us1: 0.22, uf1: 0.1, bz: 0.04 }, imp: { my1: -2.2, mz1: 0.6 } }],
    [3420, { b: { tx: 0.05, cp: 0.03, cr: 0.04, us1: 0.3, bz: 0.04 } }],
    [3600, { dr: "degetMare", b: { cr: 0.12, uf1: 0.5, us1: 0.2, tz: -0.03, bz: 0.05 }, v: 1.4, imp: { my1: 1 } }],
    [3950, { b: { cr: 0.1, uf1: 0.46, us1: 0.18, tz: -0.025, bz: 0.05 }, v: 0.8 }],
    [4350, { f: "zambet", dr: "usor", b: {}, v: 1 }]] },

  // ——— gâdilat (când apeși pe ea) ———
  // Gâdilat: tresare și se strânge, cu brațele lipite de coaste; se răsucește într-o parte și se lasă pe spate din glezne
  // (pivotul în tălpi), ferindu-se de deget, cu un genunchi ridicat; chicotește în valuri (umerii saltă), se răsucește în
  // partea cealaltă cu celălalt genunchi, apoi râsul se stinge și se îndreaptă.
  gadilat: { ms: 1500, calm: 0, k: [
    [0, { f: "rade", am: "subCot", b: { tx: 0.2, cp: 0.1, us: 0.95, uf: 0.85, tz: 0.12, ty: -0.16, sq: -0.07, y: -0.03, rx: -0.05, pv: 1, py1: 0.12, pz1: 0.05, pt1: 0.3 }, o: { us0: [0.16, 4.6], us1: [0.16, 4.6, 0.5], sq: [0.018, 4.6], desc: [0.22, 4.6], tz: [0.03, 2.3] }, v: 2.2, imp: { tz: 1.2 } }],
    [560, { b: { tx: 0.14, cp: -0.06, us: 0.75, uf: 0.6, tz: -0.12, ty: 0.15, sq: -0.04, rx: -0.03, pv: 1, py0: 0.1, pz0: 0.04, pt0: 0.25 }, o: { us0: [0.12, 4.6], us1: [0.12, 4.6, 0.5], sq: [0.014, 4.6], desc: [0.18, 4.6], tz: [0.02, 2.3] }, v: 1.5 }],
    [950, { f: "bucuros", am: "usor", b: { tx: 0.06, cp: -0.04, us: 0.35, uf: 0.25, tz: -0.04, pv: 1 }, o: { us0: [0.05, 4.6], us1: [0.05, 4.6, 0.5], desc: [0.08, 4.6] }, v: 1.2 }],
    [1250, { o: {}, b: {}, v: 1, ochi: "tu" }]] },
  // Amețit, de prea mult gâdilat: își ia avânt răsucindu-se invers, apoi se învârte de două ori ca un titirez, cu brațele
  // strânse (se învârte mai iute și mâinile nu zboară); se oprește cu brațele întinse, să-și țină echilibrul, și se clatină
  // în cerc din glezne (pivotul în tălpi), cu capul căzând invers; când se lasă prea mult, face un pas în lături și calcă apăsat;
  // clătinatul se domolește, scutură din cap și se scarpină la ceafă, zâmbind.
  ametit: { ms: 3000, calm: 2, k: [
    [0, { f: "uimit", am: "pumnGata", b: { ty: -0.3, cy: -0.15, tx: 0.04, sq: -0.04 }, v: 1.8 }],
    [160, { f: "rade", st: "incrucisate", dr: "incrucisateSus", b: { ty: 0.12, tx: -0.03, cp: -0.05, sq: 0.03, vant: 1 }, v: 1.6 }],
    [980, { f: "ametit", am: "plutesc", b: { tx: 0.05, cr: 0.14, pv: 1, sq: -0.05, y: -0.03, px0: -0.04, px1: 0.04 }, o: { rz: [0.07, 0.75], rx: [0.05, 0.75, 1.57], cr: [0.12, 0.75, 3.14], cy: [0.12, 0.75, 2] }, v: 1.1, em: ["stele"] }],
    [1400, { b: { tx: 0.05, cr: 0.14, pv: 1, sq: -0.05, y: -0.03, px0: -0.04, px1: 0.12, py1: 0.06 }, v: 1.4 }],
    [1560, { b: { tx: 0.05, cr: 0.12, pv: 1, sq: -0.06, y: -0.04, px0: -0.04, px1: 0.12 }, imp: { sq: -0.4 } }],
    [1900, { b: { tx: 0.04, cr: 0.08, pv: 1, sq: -0.03, y: -0.02, px1: 0.1 }, o: { rz: [0.04, 0.75], rx: [0.03, 0.75, 1.57], cr: [0.07, 0.75, 3.14], cy: [0.06, 0.75, 2] }, v: 0.9 }],
    [2250, { f: "ranjet", dr: "ceafa", st: "usor", b: { cr: -0.12, us1: 0.5, uf1: 0.2, pv: 1, px1: 0.06 }, o: { cy: [0.06, 3.6] }, v: 1.2, ochi: "tu" }],
    [2500, { b: { cr: -0.1, us1: 0.45, uf1: 0.2, px1: 0.04 }, o: {} }],
    [2720, { f: "zambet", am: "usor", b: {}, v: 1 }]], rot: [[160, "ry", 2, 900]] },

  // ——— numai la FlashGame: fulgerul din deget · numai la VerbGame: zborul de partea cealaltă ———
  // Fulgerul din deget. Trăsnetul pleacă din vârful degetului chiar când îl cere jocul (joc-flash.js), așa că pregătirea și
  // lovitura vin deodată, fără succesiunea de la bazin spre degete (`deodata`): brațul zvâcnește spre țintă, cu tot trupul după
  // el (catare: pieptul, capul și umărul urmează direcția țintei, umărul brațului întins urcă și vine în față), iar vârful
  // degetului rămâne lipit de locul din care pleacă trăsnetul (joc-mascota.js). Când a ajuns, vine reculul: mâna sare puțin în
  // sus, ca un pistol, capul se dă înapoi, trunchiul se întoarce puțin de la țintă, iar degetul vibrează tot mai mărunt
  // (tremurul de impact); ține ținta cu ochii pe ea și rânjește; apoi scutură degetul, ca după ceva fierbinte, și aduce pumnul
  // în șold. După un răspuns bun, jocul îl trece înapoi în starea lui pe la 330 ms: până atunci se văd ținta, trăsnetul,
  // reculul și rânjetul.
  tinteste: { ms: 620, numai: "flash", calm: 2, deodata: true, lovitura: [0, 190], k: [
    [0, { f: "hotarat", st: "tinta", dr: "soldPumn", catare: 1, b: { tx: 0.04, ty: -0.08, sq: -0.02, us0: 0.2, vant: 0.9 }, v: 5, ochi: "tintit" }],
    [120, { f: "ranjet", b: { tx: -0.05, ty: 0.05, sq: 0.02, us0: 0.3, vant: 1 }, v: 2.6, em: ["fulgere"], imp: { my0: 0.6, cp: -0.8 }, o: { mx0: [0.012, 16], my0: [0.01, 16, 1.6] } }],
    [190, { o: { mx0: [0.005, 16], my0: [0.004, 16, 1.6] }, b: { tx: -0.04, ty: 0.04, us0: 0.3, vant: 1 }, v: 1.6 }],
    [270, { o: {}, b: { tx: -0.03, ty: 0.03, us0: 0.28, cr: -0.04, vant: 0.9 }, v: 1.1 }],
    [400, { f: "zambet", st: "scutur", catare: 0, b: { tx: 0.02, cr: 0.06, us0: 0.15, vant: 0.6 }, o: { mx0: [0.03, 9], my0: [0.015, 9, 1.6] }, v: 1.8 }],
    [520, { st: "soldPumn", o: {}, b: { cr: 0.04 }, v: 1.4 }]] },
  // ——— puterile (VerbGame) ———
  // Timpul înghețat. Frigul e un strat (`strat`, vezi joc-mascota.js): umerii strânși, capul tras între ei, obrajii roșii și
  // tremurul stau peste tot gestul, apoi încă vreo șase secunde peste orice face, tot mai slabe, cu tremurul venind în valuri.
  // Gestul însuși: îl scutură frigul o dată, tare (tremurul se stinge în cel obișnuit), aduce mâinile la gură și suflă de două
  // ori în ele, își freacă palmele bătând din picioare, apoi se strânge în brațe și se freacă pe brațe, legănându-se.
  frig: { ms: 2400, calm: 8, strat: { b: { us: 0.4, uf: 0.25, tx: 0.05, cp: 0.05, sq: -0.03 }, x: { rosu: 0.3, pal: 0.2 }, o: { tz: [0.01, 10], cr: [0.014, 10, 1], us: [0.05, 10, 2], desc: [0.035, 13] }, val: [0.42, 0.12], ms: 6500 }, k: [
    [0, { f: "frig", am: "subCot", b: { tx: 0.06, cp: 0.04, us: 0.45, uf: 0.25, sq: -0.05, tz: 0.03 }, o: { tz: [0.03, 12], cr: [0.03, 12, 1], us: [0.12, 12, 2], desc: [0.08, 13] }, v: 2, em: ["fulgi"], imp: { us0: 1.2, us1: 1.2 }, ochi: "tu" }],
    [200, { b: { tx: 0.05, cp: 0.03, us: 0.3, uf: 0.18, sq: -0.04 }, o: { tz: [0.016, 11], cr: [0.016, 11, 1], us: [0.06, 11, 2], desc: [0.05, 13] }, v: 1.4 }],
    [340, { am: "impreunate", b: { tx: 0.03, cp: 0.02, us: 0.22, uf: 0.2 }, o: {}, v: 1.3 }],
    [500, { am: "palmeGura", x: { bot: 0.45, lat: -0.4, desc: 0.1 }, b: { tx: 0.04, cp: 0.08, us: 0.35, uf: 0.3, cr: 0.04 }, v: 1.2, ochi: [0.15, -0.35] }],
    [640, { x: { bot: 0.8, lat: -0.7, desc: 0.16, ps0: 0.55, ps1: 0.55 }, b: { tx: 0.05, cp: 0.1, us: 0.38, uf: 0.32, cr: 0.04, sq: 0.02 }, em: ["abur"] }],
    [830, { x: { bot: 0.2, desc: 0.22 }, b: { tx: 0.02, cp: 0.06, us: 0.45, uf: 0.3, cr: 0.03, sq: 0.03 }, v: 1 }],
    [960, { x: { bot: 0.85, lat: -0.7, desc: 0.16, ps0: 0.5, ps1: 0.5 }, b: { tx: 0.05, cp: 0.1, us: 0.38, uf: 0.32, cr: 0.05 }, em: ["abur"] }],
    [1180, { am: "impreunate", x: {}, b: { tx: 0.05, cp: 0.03, us: 0.2, uf: 0.25, py0: 0.03, py1: 0.03 }, o: { my0: [0.022, 5], my1: [0.022, 5, 3.14], mz0: [0.012, 5, 1.57], mz1: [0.012, 5, 4.71], py0: [0.03, 2.2], py1: [0.03, 2.2, 3.14], pt0: [0.12, 2.2], pt1: [0.12, 2.2, 3.14], bz: [0.025, 2.2] }, v: 1.3, ochi: "tu" }],
    [1680, { st: "incrucisate", dr: "incrucisateSus", b: { tx: 0.08, cp: 0.08, us: 0.12, uf: 0.35, sq: -0.02, bz: 0.03 }, o: { my0: [0.018, 3], my1: [0.018, 3, 3.14], tz: [0.022, 1.1] }, v: 1.3, ochi: "tinta" }],
    [2150, { b: { tx: 0.09, cp: 0.09, us: 0.1, uf: 0.38, sq: -0.02, bz: 0.03 }, o: { my0: [0.01, 3], my1: [0.01, 3, 3.14], tz: [0.014, 1.1] } }]] },
  // Scutul (fazele gestului: pregătirea, lovitura, ținerea, retragerea). Tresare dintr-un reflex, cu tot trupul odată (`deodata`):
  // capul se întoarce, ochii se strâng, umerii urcă, greutatea trece pe călcâie, iar mâna sare în fața pieptului (`scutGata`); de
  // acolo palma se întinde în fața feței și își desface degetele, iar scutul ia lovitura abia când palma a ajuns sus: bula se
  // umflă, trupul e împins puțin înapoi din glezne (pivotul în tălpi), iar palma și trupul vibrează tot mai mărunt (tremurul de
  // impact). Se uită printre degete, vede că a scăpat, răsuflă (umerii cad), lasă palma, apoi, mândru, îți arată degetul mare și
  // îți face cu ochiul. Până la capătul loviturii ceasul gestului merge drept, iar lovitura își așteaptă palma (`sosire`): la
  // fulger vine la clipa ei, la astronaut, cu mâinile lui mai încete, abia când palma a ajuns sus, oricât de departe ar fi
  // pornit (de la spate ori de pe șold); așa, la amândouă mascotele, palma e sus când vine lovitura, nu după ea.
  scut: { ms: 1800, calm: 4, lovitura: [130, 360], sosire: 170, k: [
    [0, { f: "tresarit", st: "scutGata", dr: "pumnGata", b: intrePoze(SE_FERESTE, USURAT, 0, { us1: 0.2 }), x: { ps0: 0.35, ps1: 0.35 }, v: 2, ochi: [0.4, -0.2], deodata: true }],
    [130, { st: "scut", v: 2.2, deodata: true }],
    [170, { b: intrePoze(SE_FERESTE, USURAT, -0.35, { rx: -0.05, us1: 0.2 }), v: 1.8, imp: { tx: -1, sq: -0.4 }, em: ["scut"], o: { tz: [0.012, 9], cr: [0.016, 9, 1], ax: [0.05, 9], mx0: [0.007, 11], my0: [0.005, 11, 1.6] } }],
    [260, { o: { tz: [0.005, 9], cr: [0.007, 9, 1], ax: [0.02, 9], mx0: [0.003, 11], my0: [0.002, 11, 1.6] } }],
    [360, { f: "atent", x: {}, o: {}, b: intrePoze(SE_FERESTE, USURAT, 0.2, { us1: 0.15 }), v: 1.1, ochi: "tinta" }],
    [640, { f: "usurat", st: "usor", b: intrePoze(SE_FERESTE, USURAT, 1), v: 1, em: ["abur"] }],
    [910, { f: "mandru", dr: "degetMare", b: cuStrat(MANDRU, { cr: 0.1, uf1: 0.45, us1: 0.2, bz: 0.05, ty: -0.08 }), v: 1.3, ochi: "tu" }],
    [1200, { f: "cuochiul", b: cuStrat(MANDRU, { cr: 0.12, uf1: 0.4, us1: 0.18, bz: 0.05, ty: -0.06 }), v: 1 }],
    [1470, { f: "zambet", am: "usor", b: {}, v: 1 }]] },
  // Pleacă în sus cu racheta (`drum`: drumul pe ecran pornește când se desprinde și urcă tot mai iute, joc-mascota.js). Se
  // uită întâi în sus, încotro pleacă (pieptul și capul după ochi), se ghemuiește adânc cu pumnii jos cât se aprind motoarele,
  // apoi se întinde dintr-odată, chiar când se desprinde (picioarele strânse, vârfurile întinse, flăcările la maximum), iar
  // pumnul vine sus după trup, ca la un supererou, cu celălalt braț pe lângă trup; cât urcă, își întoarce o clipă capul spre tine.
  lansare: { ms: 1900, numai: "verb", calm: 3, lovitura: [290, 620], drum: { de: 300, cat: 667, curba: ".6,0,.85,.45" }, k: [
    [0, { f: "hotarat", am: "pumnGata", b: privire([0, 0.9], { us: 0.1, flacara: 0.4 }), v: 1.3, ochi: [0, 0.95] }],
    [150, { st: "pumnJos", dr: "pumnGata", b: { tx: 0.18, cp: 0.12, sq: -0.12, y: -0.02, us: -0.3, flacara: 0.8, pt: -0.15 }, v: 1.6, ochi: [0, 0.6] }],
    [290, { f: "rade", st: "inapoi", b: { tx: -0.08, cp: -0.22, sq: 0.07, y: 0.02, us1: 0.3, flacara: 1.9, vant: 1, pt: 0.5, px0: 0.03, px1: -0.03 }, v: 1.7, em: ["linii"] }],
    [370, { dr: "pumnSus", b: { tx: -0.1, cp: -0.22, sq: 0.07, y: 0.02, us1: 1.1, flacara: 1.9, vant: 1, pt: 0.5, px0: 0.03, px1: -0.03 }, v: 1.5 }],
    [620, { f: "bucuros", b: { tx: -0.08, cp: -0.16, sq: 0.06, y: 0.04, us1: 1.05, flacara: 1.7, vant: 1, pt: 0.45, cy: -0.25, rz: 0.04 }, v: 1.1, ochi: "tu", em: ["scantei"] }],
    [1000, { b: { tx: -0.1, cp: -0.22, sq: 0.07, y: 0.04, us1: 1.1, flacara: 1.8, vant: 1, pt: 0.5 }, v: 1, ochi: [0, 0.9] }]] },
  // Coboară ținându-se de sforile parașutei (`drum`: cât ține coborârea, joc-mascota.js). Pumnii strânși sus, pe sfori, coatele
  // în lături; picioarele atârnă și se leagănă după trup, cu o clipă de întârziere, ca un pendul care se domolește; se uită în jos,
  // unde va ateriza, apoi te vede și zâmbește; înainte de pământ trage de sfori, își strânge genunchii și se lasă puțin pe spate
  // (frânarea), iar aterizarea (praful, steluțele, turtirea) o face joc-mascota.js, la capătul drumului.
  parasuta: { ms: 2600, numai: "verb", calm: 0, lovitura: [800, 1160], drum: { cat: 1160, curba: ".3,.55,.4,1" }, k: [
    [0, { f: "bucuros", am: "sfori", b: { tx: -0.03, cp: 0.12, us: 0.45, flacara: 0, pt: 0.35, py: 0.02 }, o: { rz: [0.07, 0.55], cr: [0.04, 0.55, 1], pz0: [0.05, 0.55, 2], pz1: [0.05, 0.55, 2.3] }, v: 1.4, ochi: [0.15, -0.6] }],
    [400, { f: "zambet", b: { tx: -0.02, cp: -0.02, us: 0.4, flacara: 0, pt: 0.3 }, o: { rz: [0.045, 0.55], cr: [0.03, 0.55, 1], pz0: [0.03, 0.55, 2], pz1: [0.03, 0.55, 2.3] }, v: 0.8, ochi: "tu" }],
    [800, { f: "hotarat", am: "sforiTrase", b: { tx: -0.1, cp: 0.08, us: 0.35, flacara: 0, py: 0.09, pz: 0.12, pt: -0.1, sq: -0.03 }, o: { rz: [0.015, 0.55] }, v: 1.1, ochi: [0, -0.5] }],
    [1160, { f: "bucuros", am: "ridic", b: { tx: 0.04, cp: 0.06, us: 0.1, flacara: 0 }, o: {}, v: 0.7 }],
    [1700, { f: "zambet", am: "usor", b: {}, v: 0.8 }]] },
  // Își potrivește casca: ridică mâinile cu coatele în lături (umerii urcă după ele), o prinde de margini, o răsucește în câteva
  // smucituri mici, ca pe un capac care se înșurubează (fiecare se oprește scurt, cu un tremur care se stinge), o apasă în jos
  // (capul se lasă o idee între umeri), apoi o bate de două ori cu palma pe creștet, mulțumit. Mâna urcă până acolo pe lângă cască
  // (poza de trecere `langaCasca`, în afara conturului ei, cu umărul ridicat după ea și capul aplecat puțin spre ea) și coboară tot
  // pe acolo, alunecând pe marginea căștii, nu drept prin aer și nici peste geamul vizierei.
  potrivesteCasca: { ms: 2900, numai: "verb", calm: 1, k: [
    [0, { f: "atent", am: "casca", b: { cp: 0.03, us: 0.35, uf: -0.1 }, v: 0.9, ochi: "tu" }],
    [420, { f: "incordat", b: { cp: 0.02, us: 0.5, uf: -0.12 }, v: 1 }],
    [650, { b: { cy: 0.12, cr: -0.03, us: 0.5, uf: -0.12 }, v: 1.25 }],
    [760, { o: { cy: [0.008, 10] } }],
    [880, { o: {}, b: { cy: -0.08, cr: 0.04, us: 0.5, uf: -0.12 }, v: 1.25 }],
    [990, { o: { cy: [0.007, 10] } }],
    [1100, { o: {}, b: { cy: 0.03, us: 0.5, uf: -0.12 }, v: 1.1 }],
    [1300, { b: { cp: 0.07, sq: -0.03, y: -0.01, us: 0.55, uf: -0.1 }, o: { cp: [0.006, 11] }, v: 1.4 }],
    [1440, { f: "zambet", o: {}, st: "usor", dr: "langaCasca", b: { cp: 0.01, cr: -0.04, us0: 0.2, us1: 0.75 }, v: 1.1 }],
    [1590, { dr: "bateCascaSus", b: { cp: -0.02, cr: -0.08, us1: 0.95, uf1: 0.08 }, v: 1.1 }],
    [1740, { dr: "bateCasca", imp: { cp: 0.6 }, v: 1.6 }],
    [1880, { dr: "bateCascaSus", v: 1.4 }],
    [2020, { dr: "bateCasca", imp: { cp: 0.45 }, v: 1.6 }],
    [2170, { ochi: "tu", dr: "langaCasca", b: { cr: -0.02, cp: 0.01, us1: 0.7 }, v: 1 }],
    [2300, { dr: "casca", b: { cr: 0.05, cp: 0.02, us1: 0.3 }, v: 0.9 }],
    [2440, { dr: "usor", b: { cr: 0.04 }, v: 0.8 }],
    [2700, { b: {} }]] },
  // Ceasul de la mâna stângă (în dreapta ecranului): ridică brațul cu o smucitură scurtă, ca să-i alunece mâneca, se apleacă spre
  // el (pieptul și capul după privire), citește cu ochii în salturi mici, ridică o sprânceană, bate de două ori cu arătătorul în
  // geam, mai citește o dată, apoi lasă brațul și îți zâmbește.
  ceasul: { ms: 3000, numai: "verb", oglinda: false, calm: 2, k: [
    [0, { f: "atent", dr: "ceas", b: privire([0.5, -0.9], { us1: 0.3 }), v: 1.1, ochi: [0.5, -0.92] }],
    [300, { imp: { my1: 1.4, dz1: -1.2 }, v: 1.2 }],
    [600, { b: privire([0.5, -0.92], { us1: 0.3, cr: -0.04 }), ochi: [0.44, -0.9] }],
    [800, { ochi: [0.56, -0.95] }],
    [1000, { f: "indoiala", ochi: [0.5, -0.92] }],
    [1250, { st: "bateCeasSus", b: privire([0.45, -0.9], { us1: 0.3, us0: 0.1 }), v: 1 }],
    [1450, { st: "bateCeas", v: 1.6 }],
    [1600, { st: "bateCeasSus", v: 1.3 }],
    [1750, { st: "bateCeas", v: 1.6 }],
    [1900, { st: "usor", f: "gandeste", x: { gx: 0.5, gy: -0.85 }, v: 1 }],
    [2250, { f: "zambet", x: {}, dr: "usor", b: { cr: 0.04 }, ochi: "tu" }],
    [2650, { b: {} }]] },
  // Zborul de partea cealaltă (`drum`: drumul pe scenă pornește când se desprinde, ține cât scrie aici și are curba lui; gestul e
  // scris pentru zborul spre dreapta, iar spre stânga se face în oglindă, joc-mascota.js). Se lasă pe vine, cu brațele în spate,
  // cât pornește motorul, cu ochii deja încotro pleacă (și trupul începe să se întoarcă după ei); se desprinde întinzându-se, cu
  // pumnul dinspre drum întins înainte, în sus, celălalt braț și picioarele trase în urmă, cu vârfurile întinse, iar trupul doar
  // pe trei sferturi întors, ca să i se vadă fața; urcă pe un arc și coboară; înainte de capăt se îndreaptă, își aduce picioarele
  // sub el, desface brațele și dă motorul mai tare, frânând; atinge pământul, se lasă din genunchi, cu pieptul dus puțin înainte
  // de avânt, și se așază.
  zbor: { ms: 1060, numai: "verb", calm: 0, lovitura: [110, 760], drum: { de: 150, cat: 680, curba: ".45,0,.25,1" }, k: [
    [0, { f: "hotarat", am: "inapoi", b: { spre: 0.35, tx: 0.2, sq: -0.08, y: -0.04, us: -0.2, x: -0.05, flacara: 0.7, pt: -0.1 }, v: 1.7 }],
    [110, { f: "ranjet", dr: "zborInainte", st: "inapoi", b: { spre: 0.62, tx: 0.08, cp: -0.15, sq: 0.07, y: 0.1, flacara: 1.4, us1: 0.35, pz0: -0.1, pz1: -0.06, pt: 0.6 }, v: 1, em: ["linii"] }],
    [400, { b: { spre: 0.62, tx: 0.12, cp: -0.12, sq: 0.03, y: 0.26, flacara: 0.95, us1: 0.35, pz0: -0.12, pz1: -0.08, pt: 0.7 }, v: 1.1 }],
    [580, { f: "bucuros", am: "ridic", b: { spre: 0.4, tx: -0.07, cp: 0.04, y: 0.16, flacara: 1.3, pz0: 0.08, pz1: 0.08, pt: -0.15 }, v: 0.9 }],
    [760, { b: { spre: 0.12, tx: 0.08, sq: -0.09, y: -0.05, flacara: 0.5, x: 0.04 }, v: 1.25, em: ["stelute"], imp: { sq: -0.4 } }],
    [920, { am: "usor", b: { tx: 0.02, flacara: 0.3 }, v: 1.1 }]] },
};

/** Ce gesturi se pot juca în fiecare stare; `tare`: când sunt mai multe răspunsuri bune la rând. */
export const STARI = {
  bine: { gesturi: [] }, atent: { gesturi: ["citeste"] },
  salut: { gesturi: ["salutMana", "salutDegete", "salutErou"] },
  bucurie: { gesturi: ["pumnul", "degetul", "arcul", "aplauze", "palma", "sufla", "dadada"], tare: ["saritura", "tumba", "piruieta", "biceps", "pumniMarunti", "dab", "pumnul", "palma", "arcul"],
    // pe șapte trepte, după câte răspunsuri bune sunt la rând (le spune jocul): de la degetul mare, la un salt dublu pe spate
    trepte: [["degetul", "dadada", "ok"], ["arcul", "palma", "pumnul"], ["aplauze", "pumniMarunti", "biceps", "sufla"], ["dab", "saritura", "dansUmeri"],
      ["piruieta", "dansTwist", "dansSus"], ["tumba", "rucsac", "dansFloss", "piruieta"], ["victorie", "dublaTumba", "victorie", "dansFloss"]] },
  dans: { gesturi: ["dansUmeri", "dansFloss", "dansSus", "dansTwist"] }, mandru: { gesturi: ["mandrie"] },
  uimit: { gesturi: ["mirare", "mirareMare"] }, tinteste: { gesturi: ["tinteste"] }, zbor: { gesturi: ["zbor"] },
  frica: { gesturi: ["au", "acopera", "fruntea", "mainiInCap", "ascuns"],
    // pe șapte trepte, după câte greșeli sunt la rând: de la un „hopa!”, la cizmele desprinse de podea
    trepte: [["hopa", "au", "scarpina"], ["pacat", "fruntea"], ["fruntea", "acopera"], ["acopera", "mainiInCap"], ["mainiInCap", "agitat", "ascuns"], ["genunchi", "ametit"], ["deriva", "genunchi"]] },
  // după supărare: „se mai întâmplă!” la început, apoi tot mai multă consolare
  trist: { gesturi: ["consolare", "ridicaUmerii"], trepte: [["ridicaUmerii"], ["ridicaUmerii"], ["ridicaUmerii", "consolare"], ["consolare", "ridicaUmerii"], ["consolare"], ["consolare"], ["consolare"]] },
  panica: { gesturi: ["unghii", "agitat"] },
  gandeste: { gesturi: ["ganditor", "scarpina", "brateIncrucisate"] }, plictisit: { gesturi: ["ochiPesteCap", "casca", "tropaie", "seIntinde"] }, somn: { gesturi: ["atipeste"] },
  trezit: { gesturi: ["trezire"] }, frig: { gesturi: ["frig"] }, scut: { gesturi: ["scut"] }, lansare: { gesturi: ["lansare"] }, parasuta: { gesturi: ["parasuta"] }, gata: { gesturi: ["lesin", "lesinFulger"] }, gadilat: { gesturi: ["gadilat", "palma", "piruieta", "ametit"] },
};
/** Ce mai face când nu i se cere nimic. */
export const MARUNTE = ["seLeagana", "inRitm", "aranjeazaManusa", "mantia", "antenaAtinsa", "brateIncrucisate", "scarpina", "potrivesteCasca", "ceasul"];
