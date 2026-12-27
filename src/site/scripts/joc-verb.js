// =========================================================
// VERBGAME (Teste → Clasa a 8-a → bila „Jocuri” → VerbGame).
//
// O rundă = 20 de verbe. Apare o formă, cu pronumele în față dacă e la un mod personal,
// iar elevul îi alege numele (modul și timpul) din 4, 3 ori 2 variante: ușor, mediu, greu.
// La greu rămân două, tocmai cele care se confundă, iar cine vrea bifează să i se ceară și
// persoana, și numărul (Greu+, nivelul 4 în bază). Fiecare al cincilea e VERBUL DE AUR,
// întors pe dos: se dă numele și se alege forma; aduce puncte duble și o viață înapoi.
//
// VIEȚI: 3. O greșeală ori timpul trecut ia una; la zero, runda se încheie.
// PUNCTE: după nivel, cu cât mai multe la rând, cu atât se înmulțesc (verb-coduri.js). Timpul rămas la un
// răspuns bun aduce în plus puncte de viteză (0154), care nu se înmulțesc; în cont, ele umplu rezervorul
// navei, iar plin, aduce o piesă pentru album (joc-rezervor.js).
//
// PUTERI (0155, joc-puteri.js): la 3, la 6 și la 10 răspunsuri bune la rând, câte una: 50:50 ascunde variante
// greșite, timpul înghețat oprește cronometrul zece secunde, scutul apără la o greșeală viața și șirul. Unde
// una n-ar avea rost (fără cronometru, cu două variante), vine alta. Stau în bord, lângă punctaj.
//
// CINE CORECTEAZĂ: serverul (0145). Verbele vin fără răspunsuri. Cu cont de elev, tot el
// ține viețile și punctele și scrie runda în cont; fără cont, le ține pagina, după
// aceeași regulă, iar recordul rămâne în browser.
//
// DESENUL. Verbul stă pe cerul unui apus, deasupra drumului timpului (joc-orizont.js). La
// fiecare verb nou se face un salt; după răspuns, drumul pleacă înainte la viitor și înapoi la
// trecut, iar cerul ia culoarea timpului aceluia. Cu cât mai multe la rând, cu atât mai repede.
// Muzica prinde câte un instrument la ×2, la ×3 și la ×4, iar astronautul (joc-mascota.js) zboară
// de partea cealaltă, cu motoarele tot mai tari. La ultima viață pierdută, totul merge o clipă încet.
// Cine a cerut mai puțină mișcare are cerul nemișcat, fără zguduiri și fără trecerea automată
// la verbul următor.
//
// NIMIC PIERDUT (0169, joc-tura.js): runda întreruptă se continuă de unde a rămas, cu viețile, șirul și puterile ei
// (J.neterminata); un verb greșit se întoarce, din două în două runde, până e știut de trei ori la rând; o dată pe
// rundă, cronometrul așteaptă cât pagina stă ascunsă; ecranul nu se stinge cât merge cronometrul.
//
// PORNIREA are două ecrane, fiecare cât să încapă fără derulare (J.pas): 1, „Pornește”, cu alegerile de data
// trecută; 2, „Pregătește runda” (nivelul, verbele, cronometrul). Amândouă stau pe același cer: se schimbă numai
// ce e peste el. „Înapoi” al browserului se întoarce la 1. Regulile și verbul de probă: joc-verb-cum.js.
//
// Stilurile: joc-verb.css (aduse de jocuri.js odată cu jocul).
// =========================================================
import { aduRundaVerb, verificaVerb, semnaleazaVerbul } from "../../shared/scripts/verb-repo.js";
import { rundaNeterminata, reiaRunda, caVerbe, verdictulVerb } from "../../shared/scripts/runda-repo.js";
import {
  TIMPURI, PRONUME, NIVELURI, TEME_VERB, CEASURI, VERBE_PE_RUNDA, VIETI, TREPTE,
  timpul, numeleTimpului, numelePersoanei, numeleFormei, loculInRand, cuPronume, semnele, deStiut,
  inmultitor, puncteVerb, bonusulVietii,
} from "../../shared/scripts/verb-coduri.js";
import { jocurileMele } from "../../shared/scripts/jocuri-repo.js";
import { puncteViteza, celMultViteza, anuntaIntrebarea, rezervorDeProba, REZERVOR, INTRA_DE_LA } from "../../shared/scripts/joc-viteza.js";
import { piesePeRunda } from "../../shared/scripts/puzzle-repo.js";
import { puterePrag, felurile, folosestePuterea, jumatateVerb, INGHETAT } from "../../shared/scripts/puteri-repo.js";
import { iaLocal, punLocal, isLoggedIn, isAdmin } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { showToast } from "../../shared/scripts/toast.js";
import { confirmDialog } from "../../shared/scripts/confirm.js";
import { countNoun } from "../../shared/scripts/format.js";
import { esc, calm, aduSus, arataJos, scrieAltundeva, plusPuncte, confetti, cereSemnalarea, arataAlbumul, ALBUM, RASPLATA } from "./joc-comun.js";
import { contorHtml, rotesteContorul } from "./joc-contor.js";
import { lumeaTimpului, luminaLumii } from "./joc-orizont.js";
import { faScena } from "./joc-scena.js";
import { calitate } from "./joc-calitate.js";
import { efect, fanfara, muzica, intensitate, butoaneSunet, pregatesteSunetul, subApa } from "./joc-sunet.js";
import { butonSetari, ecran } from "./joc-ecran.js";
import { tresare, impinge, incetinitor, scantei, sparge, poza, vibreaza, striveste } from "./joc-simt.js";
import { rezervorHtml, drumulHtml, arataRezervorul, umpleRezervorul, curge } from "./joc-rezervor.js";
import { tineEcranul, pauzaLaAscundere, rundaTinuta, tineRunda, uitaRunda, reiaHtml, greselileDeAici, spuneNesalvata, NESALVATA, IESIRE, pasulRundei, inapoiInRunda, pauzaAjunsa } from "./joc-tura.js";
import { faMascota } from "./joc-mascota.js";
import { spune as spuneBalon, taci as taciBalonul } from "./joc-verb-baloane.js";
import { alegeCer, intampla, stingeCerul } from "./joc-verb-cer.js";
import { leagaPortile, potrivestePortile } from "./joc-verb-porti.js";
import { inRunda, incape, incapeIar, treptele } from "./joc-incape.js";
import { puteriHtml, arataPuterile, vinePuterea, stinge, scutul, ingheata, dezgheata, NUME as NUME_PUTERI } from "./joc-puteri.js";
// Notele profesorului (0159), aduse fără ca jocul să depindă de ele: dacă modulul lipsește ori nu vine, jocul merge fără note.
const { cerintaHtml, explicatieHtml } = await import("./joc-verb-note.js").catch(() => ({ cerintaHtml: () => "", explicatieHtml: () => "" }));

const CHEIE_ALEGERI = "verb:alegeri"; // { tema, nivel (cel ales, 1–3), persoane, ceas }
const CHEIE_RECORD = "verb:record";   // { "1": 420, … }: cele mai multe puncte, pe niveluri
const CHEIE_VAZUTE = "verb:vazute";   // numerele formelor jucate, de la cea mai veche
const CHEIE_REINNOITA = "verb:reinnoita"; // în sessionStorage: pagina s-a reîncărcat deja o dată
const CATE_VAZUTE = 2000;
const SINGUR = 3400;                  // ms până la verbul următor, după un răspuns bun (cât să se citească vorba astronautului)

const BRAVO = ["Exact!", "Corect!", "Așa e!", "Foarte bine!", "Bravo!"];
const AUR = ["#fbbf24", "#fde68a", "#ffffff", "#67e8f9"];

let root = null;
let legat = false;
let cer = null; // scena de pe ecran (cerul, munții, drumul), ca să se oprească la plecare
let mascota = null; // astronautul de pe ecran
const J = {
  ecran: "start",      // start | incarc | eroare | joc | gata
  pas: 1,              // la pornire: 1, „Pornește”; 2, „Pregătește runda”
  tema: null, ceas: 0,
  ales: 1, persoane: false, // nivelul ales (1–3) și bifa de la Greu
  nivel: 1,                 // ce iese din ele: 1–4 (NIVELURI)
  runda: [],           // verbele, fiecare cu `raspuns` după ce s-a ales
  id: null,            // runda din cont; null = nu se salvează
  final: null,         // ce a scris serverul la sfârșit
  loc: 0, vieti: VIETI, sir: 0, sirMax: 0, puncte: 0, bonus: 0,
  viteza: 0,           // punctele pentru timpul rămas, cuprinse și în `puncte`
  deLa: 0,             // de când e verbul pe ecran
  anuntat: null,       // i s-a spus și serverului (numai la o rundă din cont)
  seVerifica: false,
  bilet: 0,            // a câta rundă cerută: un răspuns întârziat al alteia nu se mai ia în seamă
  ramas: 0, tic: null, // cronometrul
  puteri: { j: 0, t: 0, s: 0 }, // câte are (0155)
  folosite: { j: null, t: false }, // la verbul de acum: variantele ascunse de 50:50, timpul înghețat
  cerePutere: false,
  ingheatDe: 0, dezgheata: null, // de când stă cronometrul înghețat și când se topește
  singur: null,        // trecerea automată la verbul următor
  semnalate: new Set(),
  recordVechi: null, recordNou: false,
  pauza: false,        // cronometrul a așteptat deja o dată, cât pagina era ascunsă
  neterminata: null,   // runda întreruptă: { id (din cont) ori date (din browser), tema, nivel, ceas, raspunse, total }
  deCe: "",            // ecranul „eroare”: "" = n-au venit verbele; reia = nici runda întreruptă; incheiata = nu mai poate continua
};

/* Bifa e numai a lui Greu; la modurile nepersonale n-are ce întreba. */
const cuBifa = () => J.ales === 3 && J.tema !== "nepersonale";
const asazaNivelul = () => { J.nivel = cuBifa() && J.persoane ? 4 : J.ales; };
/* Numele unei forme, atât cât se cere la nivelul acesta. */
const cuPersoane = () => !!NIVELURI[J.nivel].persoane;
const numele = (cod) => numeleFormei(cod, cuPersoane());

// ---------- intrarea și ieșirea (le cheamă jocuri.js) ----------

export function initJocVerb(mountEl) {
  root = mountEl;
  if (!legat) { leagaEvenimente(); legat = true; }
  // Pagina se redesenează și când se află cine e conectat: runda începută rămâne.
  if (J.ecran === "joc" && root.querySelector(".vrb-joc")) return;
  const t = iaLocal(CHEIE_ALEGERI, {}) || {};
  J.tema = TEME_VERB.some((x) => x.key === t.tema) ? t.tema : null;
  J.ales = [1, 2, 3].includes(t.nivel) ? t.nivel : 1;
  J.persoane = t.persoane === true;
  asazaNivelul();
  J.ceas = CEASURI.some((c) => c.s === t.ceas) ? t.ceas : 0;
  pregatesteSunetul("verb");
  J.ecran = "start";
  J.pas = pasulDinIstorie();
  J.neterminata = null;
  deseneaza();
  aduRecordurile();
  aduNeterminata();
}

export function plecDinVerb() {
  opresteCeasul();
  tineEcranul(false);
  lasaSosirea();
  opresteGheata();
  clearTimeout(J.singur);
  lasaSaltul();
  taciBalonul(true);
  stingeCerul(true);
  cer?.opreste(); cer = null;
  mascota?.opreste(); mascota = null;
  muzica(null);
  J.bilet += 1;
  J.ecran = "start";
  J.pas = 1;
  J.runda = [];
  inRunda(false);
}

// ---------- recordurile: cele mai multe puncte, pe fiecare nivel ----------

const cuCont = () => isLoggedIn() && !isAdmin(); // numai elevilor li se salvează rundele
let alContului; // undefined = încă se aduc; null = fără cont ori n-au venit: cele din browser
let rezervor = { are: 0, din: REZERVOR.verbgame }; // cât s-a strâns în cont
const dinBrowser = () => iaLocal(CHEIE_RECORD, {}) || {};
const recordul = () => (alContului || dinBrowser())[J.nivel] ?? null;

async function aduRecordurile() {
  const mele = cuCont() ? await jocurileMele() : null;
  alContului = mele && (mele.verbgame?.puncte || {});
  if (mele?.verbgame) rezervor = mele.verbgame.rezervor;
  if (J.ecran === "start") { subPornire(); arataRezervorul(root, rezervor); }
}

/** Pentru cartonașul din „Jocuri”: recordul, ca HTML, ori "" dacă n-a jucat încă. */
export async function bilantVerb() {
  const mele = cuCont() ? await jocurileMele() : null;
  const p = Object.entries(mele ? mele.verbgame?.puncte || {} : dinBrowser()).filter(([, n]) => Number.isFinite(n));
  if (!p.length) return "";
  const [nivel, puncte] = p.sort((a, b) => b[1] - a[1])[0];
  return `Recordul tău: <b>${puncte}</b> de puncte, la ${NIVELURI[nivel]?.nume || ""}`
    + (mele?.verbgame ? ` · ${countNoun(mele.verbgame.runde, "rundă", "runde")}` : "");
}

const cuDe = (n) => countNoun(n, "punct", "puncte");

// ---------- runda ----------

/* Se stinge ce mergea și se golește tabla: de aici pornește și runda nouă, și cea continuată. */
function pregatesteRunda() {
  const bilet = ++J.bilet;
  opresteCeasul();
  opresteGheata();
  clearTimeout(J.singur);
  efect("start");
  intensitate(1);
  muzica("verb");
  Object.assign(J, { ecran: "incarc", deCe: "", id: null, final: null, loc: 0, vieti: VIETI, sir: 0, sirMax: 0, puncte: 0, bonus: 0, viteza: 0,
    seVerifica: false, puteri: { j: 0, t: 0, s: 0 }, folosite: { j: null, t: false }, cerePutere: false, aterizat: false, recordNou: false, pauza: false, duPauza: null });
  deseneaza();
  return bilet;
}
function nuMerge(deCe = "") {
  J.ecran = "eroare";
  J.deCe = deCe;
  muzica(null);
  deseneaza();
}
function intraInRunda() {
  J.ecran = "joc";
  J.neterminata = null;
  pasulRundei("vrb");
  deseneaza();
  if (cuCont() && !J.id) spuneNesalvata();
}

async function pornesteRunda() {
  const bilet = pregatesteRunda();
  const noua = await aduRundaVerb({ tema: J.tema, nivel: J.nivel, ceas: J.ceas,
    vazute: iaLocal(CHEIE_VAZUTE, []) || [], gresite: cuCont() ? [] : greseli().deReluat().map(Number) });
  if (bilet !== J.bilet) return;
  if (!noua?.verbe.length) return nuMerge();
  if (noua.verbe[0].variante.length !== NIVELURI[J.nivel].variante && await reinnoieste()) return;
  J.runda = noua.verbe.map((q) => ({ ...q, raspuns: null }));
  J.id = noua.id;
  intraInRunda();
}

// ---------- runda întreruptă ----------

const JOC = "verb"; // cum o știe joc-tura.js
const greseli = () => greselileDeAici(JOC); // verbele greșite care se întorc, fără cont

async function aduNeterminata() {
  const dinCont = cuCont() ? await rundaNeterminata("verbgame") : null;
  if (J.ecran !== "start") return;
  const deAici = rundaTinuta(JOC);
  J.neterminata = dinCont ? { id: dinCont.runda, tema: dinCont.tema, nivel: dinCont.nivel, ceas: dinCont.ceas, raspunse: dinCont.raspunse, total: dinCont.total }
    : deAici ? { date: deAici, tema: deAici.tema, nivel: deAici.nivel, ceas: deAici.ceas, raspunse: deAici.loc, total: deAici.runda.length } : null;
  if (J.neterminata) punePornirea();
}

/* Tot ce știa runda întreruptă se pune la loc, iar verbul la care a rămas pornește din nou. */
async function continuaRunda() {
  const n = J.neterminata;
  if (!n) return pornesteRunda();
  const bilet = pregatesteRunda(), r = n.id ? await reiaRunda(n.id) : n.date;
  if (bilet !== J.bilet) return;
  if (!r) return nuMerge("reia");
  if (r.error) { J.neterminata = null; return nuMerge("incheiata"); }
  J.tema = r.tema ?? null;
  J.ales = Math.min(3, r.nivel);
  J.persoane = r.nivel === 4;
  asazaNivelul();
  Object.assign(J, { nivel: r.nivel, ceas: r.ceas, puteri: r.puteri, vieti: r.vieti, sir: r.sir, puncte: r.puncte, viteza: r.viteza, pauza: !!r.pauza, aterizat: true });
  if (n.id) {
    J.id = r.runda;
    J.loc = r.loc - 1; // baza numără de la 1
    J.runda = caVerbe(r.intrebari).map((q) => ({ ...q, raspuns: null }));
    for (const v of r.raspunsuri) {
      const d = verdictulVerb(v);
      J.runda[v.loc - 1].raspuns = { ...d, castigat: d.puncteAcum, viteza: d.vitezaAcum, ms: v.ms, folosite: { j: !!v.pj, t: v.pt != null } };
    }
  } else {
    J.runda = r.runda;
    J.loc = r.loc;
  }
  const acum = J.runda[J.loc];
  acum.reluat = true;
  if (r.ascunse?.length) acum.ascunse = r.ascunse;
  let sir = 0;
  for (const { raspuns: x } of raspunse()) { sir = x.bun ? sir + 1 : x.scut ? sir : 0; J.sirMax = Math.max(J.sirMax, sir); }
  intraInRunda();
  showToast(`Continui de unde ai rămas.${J.ceas ? " Verbul acesta nu mai aduce puncte de cronometru și de viteză." : ""}`, { duration: 4500 });
}

/* Vin alte variante decât scrie pe buton: pagina a rămas deschisă de dinaintea unei
   schimbări a jocului. Fișierele se iau proaspete, iar pagina se deschide la loc, pe jocul
   acesta, cu alegerile lui; o singură dată. */
async function reinnoieste() {
  try {
    if (sessionStorage.getItem(CHEIE_REINNOITA)) return false;
    sessionStorage.setItem(CHEIE_REINNOITA, "1");
  } catch { return false; }
  const ale = performance.getEntriesByType("resource").map((r) => r.name)
    .filter((a) => a.startsWith(`${location.origin}/src/`));
  await Promise.all([...new Set(ale)].map((a) => fetch(a, { cache: "no-cache" }).catch(() => {})));
  location.reload();
  return true;
}

/** `i`: a câta variantă, în ordinea de pe ecran; null = a trecut timpul. */
async function raspunde(i) {
  const q = J.runda[J.loc];
  if (J.ecran !== "joc" || !q || q.raspuns || J.seVerifica || (i != null && (!(i in q.variante) || J.folosite.j?.includes(i)))) return;
  J.seVerifica = true;
  pornesteAcum(); // a răspuns (cu tastele) înainte să înceapă să vină verbul: cronometrul și anunțul pornesc acum
  // secundele înghețate nu se socotesc
  const ms = J.deLa ? Math.round(performance.now() - J.deLa - (J.ingheatDe ? performance.now() - J.ingheatDe : 0)) : 0;
  opresteCeasul();
  opresteGheata();
  gataSaltul(); // a răspuns înainte să pornească saltul scenei: întâi saltul, apoi lumea răspunsului
  const cutie = root.querySelector(".vrb-variante"), aleasa = cutie.querySelector(`[data-i="${i}"]`);
  cutie.classList.add("is-verific");
  aleasa?.classList.add("opt-picked");
  potrivestePortile(cutie); // și cu tastele 1–4: vârtejul porții alese se învârte mai repede, ca sub cursor
  // Poarta apăsată se strivește spre drum și revine ca un arc, oricare ar fi: e răspunsul la apăsare, nu verdictul.
  // Cât vine verdictul, rămâne același buton (imbracaPortile), ca arcul să meargă până la capăt. Pe telefon, unde
  // porțile țin toată lățimea, cu jumătate, ca verbul (--sv, din joc-verb.css).
  if (aleasa) striveste(aleasa, { cat: 0.09 * (parseFloat(getComputedStyle(root.querySelector(".vrb-scena")).getPropertyValue("--sv")) || 1) });
  const bilet = J.bilet;
  await Promise.race([J.anuntat, new Promise((gata) => setTimeout(gata, 1500))]); // întâi să afle că a apărut
  await pauzaAjunsa(J);
  if (bilet !== J.bilet) return;
  const v = await verificaVerb({ q, i, runda: J.id, loc: J.loc, ms, puteri: true });
  if (bilet !== J.bilet) return;
  J.seVerifica = false;
  if (v?.incheiata) { J.neterminata = null; return nuMerge("incheiata"); }
  if (!v) {
    cutie.classList.remove("is-verific");
    cutie.querySelector(".opt-picked")?.classList.remove("opt-picked");
    potrivestePortile(cutie);
    // Dacă timpul a trecut, porțile nu mai au ce primi: se retrimite din mesaj.
    showToast("N-am putut verifica răspunsul: nu merge netul.", i == null ? { kind: "error", duration: 60000, action: { label: "Mai încearcă", onClick: () => { if (bilet === J.bilet && J.runda[J.loc] === q) raspunde(null); } } } : { kind: "error", duration: 5000 });
    if (J.ceas && J.ramas > 0) pornesteCeasul(J.ramas);
    return;
  }

  const vieti = J.vieti, treapta = inmultitor(J.sir);
  let castigat, viata, viteza, scut, putere;
  if (v.salvat) {
    ({ puncteAcum: castigat, vitezaAcum: viteza, viata, scut, putere } = v);
    J.sir = v.sir; J.vieti = v.vieti; J.puncte = v.puncte; J.final = v.final;
    if (v.puteri) J.puteri = v.puteri;
  } else {
    // aceeași regulă ca în bază: scutul păstrează viața și șirul; la praguri vine câte o putere
    scut = !v.bun && J.puteri.s > 0;
    J.sir = v.bun ? J.sir + 1 : scut ? J.sir : 0;
    castigat = v.bun ? puncteVerb(J.nivel, q.reluat ? 0 : J.ceas, J.sir, q.aur) : 0;
    viteza = v.bun && !q.reluat ? puncteViteza("verbgame", J.ceas, ms) : 0;
    viata = v.bun && q.aur && vieti < VIETI;
    J.vieti += v.bun ? (viata ? 1 : 0) : scut ? 0 : -1;
    J.puncte += castigat + viteza;
    putere = v.bun ? puterePrag("verbgame", J.ceas, q.variante.length, J.sir) : null;
    J.puteri = { ...J.puteri, s: J.puteri.s - (scut ? 1 : 0), ...(putere ? { [putere]: J.puteri[putere] + 1 } : {}) };
  }
  J.sirMax = Math.max(J.sirMax, J.sir);
  J.viteza += viteza;
  q.raspuns = { ...v, castigat, viteza, ms, viata, scut: !!scut, putere: putere || null, folosite: { j: !!J.folosite.j, t: J.folosite.t },
    urcat: v.bun && inmultitor(J.sir) > treapta };
  punLocal(CHEIE_VAZUTE, [...(iaLocal(CHEIE_VAZUTE, []) || []).filter((x) => x !== q.id), q.id].slice(-CATE_VAZUTE));
  if (!J.id) { // ce ar ține baza, ține browserul
    if (!cuCont()) greseli().noteaza(q.id % 2 ** 30, v.bun, raspunse().length === 1); // fără bitul 30: a doua formă a căsuței („arde!”, „arzi!”) e același verb
    if (eUltimul()) uitaRunda(JOC);
    else tineRunda(JOC, { runda: J.runda, loc: J.loc + 1, tema: J.tema, nivel: J.nivel, ceas: J.ceas, puteri: J.puteri, vieti: J.vieti, sir: J.sir, puncte: J.puncte, viteza: J.viteza, pauza: J.pauza });
  }
  arataVerdictul(q);
}

const eUltimul = () => J.vieti === 0 || J.loc === J.runda.length - 1;
const eIncheiata = () => eUltimul() && !!J.runda[J.loc]?.raspuns; // verdictul ultimului verb

function maiDeparte() {
  clearTimeout(J.singur);
  opresteGheata();
  if (J.ecran !== "joc" || !J.runda[J.loc]?.raspuns) return;
  taciBalonul();
  stingeCerul();
  if (!eUltimul()) { J.loc += 1; return arataVerbul(); }

  // Sfârșitul: fiecare viață rămasă aduce puncte, dar numai dacă s-a ajuns până la capăt.
  J.bonus = J.final ? J.final.bonus : J.vieti * bonusulVietii(J.nivel);
  J.puncte = J.final ? J.final.puncte : J.puncte + J.bonus;
  J.recordVechi = J.final ? J.final.record : recordul();
  if (J.final) rezervor = { are: (J.final.rezervor.inainte + J.final.rezervor.plus) % J.final.rezervor.din, din: J.final.rezervor.din };
  // O rundă de elev care nu s-a putut salva nu se laudă cu record: în cont n-ar fi.
  J.recordNou = J.recordVechi != null && J.puncte > J.recordVechi && (!!J.final || !cuCont());
  if (J.final) alContului = { ...alContului, [J.nivel]: Math.max(J.puncte, J.recordVechi ?? 0) };
  punLocal(CHEIE_RECORD, { ...dinBrowser(), [J.nivel]: Math.max(J.puncte, dinBrowser()[J.nivel] ?? 0) });
  // Înaintea rezultatelor, privirea de sus: camera urcă, stelele rundei se leagă (o atingere ori o tastă o scurtează);
  // la record, trece și o cometă.
  const bilet = J.bilet;
  // Astronautul pleacă în sus cu racheta, cât urcă și camera; fără vieți, rămâne jos.
  const sus = J.vieti > 0 && mascota ? subBord() : 0;
  if (sus) mascota.pleaca(sus + mascota.el.getBoundingClientRect().height + mascota.el.offsetWidth * 0.5);
  J.ecran = "zbor";
  root.querySelector(".vrb-joc")?.classList.add("is-zbor");
  (cer ? cer.final({ record: J.recordNou }) : Promise.resolve()).then(() => {
    if (J.ecran !== "zbor" || J.bilet !== bilet) return;
    J.ecran = "gata";
    deseneaza();
  });
}

// ---------- cronometrul (numai dacă l-a ales) ----------

function opresteCeasul() {
  clearInterval(J.tic);
  J.tic = null;
}

/* Un apel, altă filă: o dată pe rundă, cronometrul așteaptă (joc-tura.js). */
const ascundeCeasul = pauzaLaAscundere(J, { opreste: opresteCeasul, porneste: pornesteCeasul, topeste: () => topeste() });

function pornesteCeasul(ms = J.ceas * 1000) {
  opresteCeasul();
  J.ramas = ms;
  J.deLa = performance.now() - (J.ceas * 1000 - ms);
  if (ms === J.ceas * 1000) J.anuntat = J.id && anuntaIntrebarea(J.id, J.loc + 1);
  if (!J.ceas) return;
  const capat = performance.now() + ms;
  const bara = root.querySelector(".vrb-ceas"), cifra = bara?.querySelector("b");
  let secunda = Math.ceil(ms / 1000);
  const pas = () => {
    J.ramas = Math.max(0, capat - performance.now());
    if (!bara?.isConnected) return opresteCeasul();
    const k = J.ramas / (J.ceas * 1000);
    bara.firstElementChild.style.transform = `scaleX(${k})`;
    bara.style.setProperty("--k", k.toFixed(4));
    bara.classList.toggle("is-putin", J.ramas < 5000);
    const s = Math.ceil(J.ramas / 1000);
    // Secundele, pe pastila de la capătul barei; în ultimele cinci, fiecare tresare odată cu ticăitul.
    if (cifra && cifra.firstChild.nodeValue !== String(s)) {
      cifra.firstChild.nodeValue = String(s);
      if (s <= 5 && s > 0 && !calm()) cifra.animate([{ scale: 1 }, { scale: 1.24 }, { scale: 1 }], { duration: 320, easing: "ease-out" });
    }
    if (s < secunda && s <= 5 && s > 0) { efect("tic"); vibreaza("tic"); }
    if (J.ramas < 5000 && mascota.acum !== "panica") mascota.stare("panica");
    secunda = s;
    if (J.ramas > 0) return;
    opresteCeasul();
    raspunde(null);
  };
  bara.classList.remove("is-oprit", "e-golit"); // bara e aceeași de la o întrebare la alta: se umple iar
  J.tic = setInterval(pas, 100);
  pas();
  if (document.hidden) ascundeCeasul();
}

/* Cronometrul unui verb nou pornește când verbul chiar începe să vină pe ecran, nu la clic: după anticipare (cât se
   strânge și sare cel vechi) și după ce aparatul a desenat pagina nouă, care pe unul încet ține câteva zecimi de
   secundă. Semnul e începutul sosirii (vrb-vine-verbul, din joc-verb.css); fără mișcare, primul cadru desenat. Până
   atunci bara stă plină, iar serverul n-a aflat încă de verb: anunțul pleacă odată cu cronometrul. Ca la primul verb
   din rundă, punctele de viteză se socotesc de când începe să vină verbul. Un răspuns ori o putere cerută mai devreme
   (cu tastele, înainte să se vadă verbul) îl pornesc pe loc (pornesteAcum). */
let sosirea = null;
function pornesteLaSosire(verb) {
  lasaSosirea();
  umpleCeasul();
  J.deLa = 0;
  const s = (sosirea = {});
  const porneste = () => { if (sosirea === s) pornesteAcum(); };
  if (verb && !calm()) {
    s.verb = verb;
    s.f = (e) => { if (e.target === verb && e.animationName === "vrb-vine-verbul") porneste(); };
    verb.addEventListener("animationstart", s.f);
  } else s.raf = requestAnimationFrame(() => { s.t = setTimeout(porneste, 0); });
  s.cel = setTimeout(porneste, ANTICIPARE + 1500); // fila în spate ori o animație care n-a pornit: nu mai mult de atât
}
function lasaSosirea() {
  const s = sosirea;
  if (!s) return;
  sosirea = null;
  s.verb?.removeEventListener("animationstart", s.f);
  cancelAnimationFrame(s.raf);
  clearTimeout(s.t);
  clearTimeout(s.cel);
}
/* Cronometrul verbului de pe ecran pornește acum, dacă încă aștepta sosirea. */
function pornesteAcum() {
  if (!sosirea) return;
  lasaSosirea();
  pornesteCeasul();
}
/* La verbul nou, bara se umple la loc, cum era la început, dar nu curge încă. */
function umpleCeasul() {
  opresteCeasul();
  J.ramas = J.ceas * 1000;
  const bara = root.querySelector(".vrb-ceas");
  if (!bara) return;
  bara.classList.remove("is-oprit", "e-golit", "is-putin");
  bara.firstElementChild.style.transform = "scaleX(1)";
  bara.style.setProperty("--k", "1");
  const cifra = bara.querySelector("b");
  if (cifra) cifra.firstChild.nodeValue = String(J.ceas);
}

// ---------- ecranul de pornire ----------

/* Astronautul: pe cerul de la pornire, lângă verb în rundă, lângă punctaj la sfârșit. */
let primaOara = true;
/* Astronautul vorbește, într-un balon cu forma lui (joc-verb-baloane.js), care își caută singur loc: în joc, lângă cască,
   fără să acopere verbul, variantele ori verdictul; la sfârșit, lângă scor. `text` ori, în `o`, felul vorbei din listă
   (fel, sir, x, treapta); `o.forma`, `o.paleta`: un balon anume. */
const FERI_JOC = [".vrb-bord", ".vrb-drum", ".vrb-cerinta", ".vrb-verb", ".vrb-descriere", ".vrb-sens", ".vrb-axa", ".vrb-ceas", ".vrb-ceas b", ".vrb-variante", ".vrb-verdict"];
const FERI_GATA = [".vrb-inimi", ".vrb-total > b", ".vrb-total > span:not(.vrb-inimi)", ".vrb-final > :not(.vrb-total)"];
const FERI_START = [".vrb-titlu", ".vrb-sub", ".vrb-unelte > *", ".vrb-porneste > *", ".vrb-jos > *"];
function vorbeste(dupa, text, o = {}) {
  // numai dacă nu s-a trecut între timp la alt verb, la alt ecran ori la altă rundă
  const m = mascota, bilet = J.bilet, ecran = J.ecran, loc = J.loc;
  setTimeout(() => { if (m && mascota === m && J.bilet === bilet && J.ecran === ecran && J.loc === loc) vorbesteAcum(m, text, o); }, dupa);
}
/* Întâmplarea din cer care însoțește vorba (joc-verb-cer.js), cu sunetul ei; tot numai dacă nu s-a trecut mai departe.
   Astronautul se uită la ea. */
function cerul(c, dupa) {
  const bilet = J.bilet, ecran = J.ecran, loc = J.loc;
  setTimeout(() => {
    if (J.bilet !== bilet || J.ecran !== ecran || J.loc !== loc) return;
    const lume = root.querySelector(".vrb-lume"), m = mascota, uita = (e) => m?.priveste(e.detail);
    lume?.addEventListener("vrc-priveste", uita);
    intampla(c, lume);
    lume?.removeEventListener("vrc-priveste", uita);
    fanfara({ sunet: c.sunet, k: c.k, tarie: c.tarie }, false);
  }, dupa);
}

function vorbesteAcum(m, text, o) {
  const joc = J.ecran === "joc", start = J.ecran === "start", loc = root.querySelector(joc ? ".vrb-scena" : start ? ".vrb-cap" : ".vrb-total");
  if (!loc) return null;
  const cine = { capul: () => capulLaCapat(m), buze: (t, ms) => m.spune(t, ms, { balon: false }) };
  // Nu acoperă nimic de citit: nici întrebarea (după răspuns spune infinitivul și conjugarea), nici sensul. „Puncte ×3!”
  // trece repede: dacă n-are încotro, o acoperă (și ea se stinge). Peste drumul de verbe poate trece, cât se spune vorba,
  // dacă altfel n-ar încăpea lângă cască (pe telefon, ori un balon mare pe laptop).
  const feri = (joc ? FERI_JOC.filter((x) => x !== ".vrb-drum") : start ? FERI_START : FERI_GATA).flatMap((x) => [...root.querySelectorAll(x)]);
  const unde = { loc, zona: root.querySelector(joc ? ".vrb-lume" : start ? ".vrb-cap" : ".vrb-final"), feri, lasa: joc ? [...root.querySelectorAll(".vrb-treapta")] : [],
    peste: joc ? [...root.querySelectorAll(".vrb-drum")] : [] };
  const spus = spuneBalon(cine, unde, { text, cat: joc ? undefined : 3900, ...o });
  if (!spus && (text || o.rezerva)) m.spune(text || o.rezerva, 3900); // fără loc: balonul simplu
  return spus;
}
if (window.PROBA) Object.assign(window.PROBA, { vorbeste: (text, o = {}) => mascota && vorbesteAcum(mascota, text, o), mascota: () => mascota });
/* Casca astronautului, acolo unde ajunge: dacă tocmai zboară de partea cealaltă a scenei, unde va fi la capăt. */
function capulLaCapat(m) {
  const c = m.capul?.(), sc = m.el.closest(".vrb-scena");
  if (!c || !sc) return c;
  const cs = getComputedStyle(sc), lat = sc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  // cât e deja dus (din locul lui în pagină, nu din `translate`, care poate fi un calc() ori la jumătatea drumului)
  const p = m.el.offsetParent, r = m.el.getBoundingClientRect(), pr = p?.getBoundingClientRect();
  const acum = p ? r.left + r.width / 2 - (pr.left + p.clientLeft + m.el.offsetLeft + m.el.offsetWidth / 2) : 0;
  const tinta = m.el.dataset.parte === "dr" ? lat - m.el.offsetWidth : 0;
  return [c[0] + tinta - acum, c[1], c[2]];
}
/* Când astronautul vine din cer ori pleacă într-acolo, se vede numai de sub bara de sus și de sub drumul verbelor:
   ce e mai sus se taie. Întoarce cât e de la vârful lui până sub drumul verbelor (pixeli). */
function subBord() {
  const loc = root.querySelector(".vrb-scena .vrb-mascota"), bara = root.querySelector(".vrb-drum") || root.querySelector(".vrb-bord");
  if (!loc || !bara || !mascota) return 0;
  const linia = bara.getBoundingClientRect().bottom, d = Math.max(0, loc.getBoundingClientRect().top - linia);
  loc.style.clipPath = `inset(${(-d).toFixed(1)}px -100vw -100vh -100vw)`;
  return Math.max(0, mascota.el.getBoundingClientRect().top - linia);
}
function puneMascota() {
  const loc = root.querySelector(".vrb-mascota");
  if (loc && mascota?.ecran === J.ecran) return mascota.muta(loc);
  mascota?.opreste();
  mascota = loc && Object.assign(faMascota(loc, "verb"), { ecran: J.ecran });
}

function deseneaza() {
  taciBalonul(true);
  stingeCerul(true);
  lasaSaltul();
  lasaSosirea();
  cer?.opreste(); cer = null;
  root.className = "vrb-wrap";
  inRunda(J.ecran === "joc");
  tineEcranul(J.ecran === "joc" && !!J.ceas);
  if (J.ecran === "start") {
    root.innerHTML = startHtml();
    cer = faScena(root.querySelector(".vrb-cap .vrb-cer"), { liniste: calm(), orizont: (h) => h * 0.74, soare: 0.42, verb: ".vrb-titlu", ocoleste: ".msc, .vrb-titlu, .vrb-sub, .joc-album" });
    puneMascota();
    if (J.pas === 1) {
      mascota.stare("salut");
      vorbeste(450, null, primaOara ? { fel: "salut", rezerva: "Salut!" } : { fel: "iar", rezerva: "Gata de zbor?" });
      primaOara = false;
    }
    subPornire();
    arataAlbumul(root);
  } else if (J.ecran === "incarc") {
    root.innerHTML = `<div class="vrb vrb-stare" role="status"><span class="vrb-stare__semn" aria-hidden="true">⏳</span><p>Se pregătesc verbele…</p></div>`;
  } else if (J.ecran === "eroare") {
    const [spune, ce, buton] = J.deCe === "incheiata" ? ["Runda aceasta nu mai poate continua: ai ieșit din cont ori ai terminat-o în altă parte.", "porneste", "Rundă nouă"]
      : ["N-am putut aduce verbele. Verifică internetul și mai încearcă o dată.", J.deCe === "reia" ? "reia" : "porneste", "Încearcă din nou"];
    root.innerHTML = `<div class="vrb vrb-stare"><p>${spune}</p>
      <button type="button" class="tgame-btn tgame-btn--primary" data-vrb="${ce}">${buton}</button></div>`;
  } else if (J.ecran === "joc") {
    root.innerHTML = jocHtml();
    const scena = root.querySelector(".vrb-scena"); // orizontul se ține de ea, oricâte porți ar fi dedesubt
    cer = faScena(root.querySelector(".vrb-cer"), { liniste: calm(), orizont: () => scena.offsetHeight * 0.77, soare: 0.26, sus: ".vrb-drum" });
    puneMascota();
    mascota.poateDormi(!J.ceas);
    arataVerbul();
    // La începutul rundei, astronautul coboară din cer, cu parașuta (o singură dată pe rundă).
    if (J.loc === 0 && !J.runda[0]?.raspuns && !J.aterizat) {
      J.aterizat = true;
      const sus = subBord(), loc = root.querySelector(".vrb-scena .vrb-mascota");
      if (sus) mascota.intra(sus + mascota.el.offsetWidth * 1.15, "atent"); // pornește de cum i se ascund tălpile sub drumul verbelor
      setTimeout(() => { if (loc) loc.style.clipPath = ""; }, 2900); // după ce s-a strâns parașuta, semnele din jurul capului se văd iar întregi
    }
  } else {
    root.innerHTML = gataHtml();
    puneMascota();
    if (!J.vieti) mascota.stare("gata"); else mascota.stare(J.vieti === VIETI || J.recordNou ? "dans" : "bucurie", J.vieti === VIETI ? 7000 : 2600, "mandru");
    const perfecta = raspunse().every((q) => q.raspuns.bun);
    vorbeste(J.vieti ? 900 : 5400, null, !J.vieti ? { fel: "pierdut", rezerva: "Mai zburăm o dată?" } : perfecta ? { fel: "perfect", treapta: 4, rezerva: "Misiune îndeplinită!" }
      : J.recordNou ? { fel: "record", treapta: 4, rezerva: "Am doborât recordul!" } : { fel: "final", treapta: 2, rezerva: "Am aterizat cu bine!" });
    window.scrollTo({ top: 0 });
    // totalul se așază roată cu roată, ca la un contor pornit de la zero
    rotesteContorul(root.querySelector(".vrb-total b"), J.puncte, { dela: "", lent: 1.35 });
    muzica(null);
    efect(J.vieti ? "capat" : "pierdut");
    if (J.vieti === VIETI || J.recordNou) confetti(root.querySelector(".vrb-total"), { cate: 64, culori: AUR });
    const rez = rezervorulRundei(), plin = umpleRezervorul(root, root.querySelector(".vrb-socoteala .e-timp") || root.querySelector(".vrb-total"), rez);
    arataAlbumul(root, { cate: raspunse().length === J.runda.length && raspunse().every((q) => q.raspuns.bun) ? piesePeRunda.verb(J.nivel) : 0, pline: rez.piese, vas: "rezervorul", asteapta: plin, salvata: !!J.final });
  }
}

/* O alegere din configurator: un buton radio îmbrăcat. Merge și de la tastatură. */
const optiune = (nume, val, ales, cuprins, cls = "") => `<label class="vrb-op ${cls}">
    <input type="radio" name="vrb-${nume}" value="${val ?? ""}"${val === ales ? " checked" : ""} /><span>${cuprins}</span></label>`;

const startHtml = () => `<div class="vrb vrb-start">
    <div class="vrb-cap" data-pas="${J.pas}">
      <canvas class="vrb-cer" aria-hidden="true"></canvas><div class="vrb-mascota"></div>
      <div class="vrb-pas">${pasulHtml()}</div>
    </div>
  </div>`;
const pasulHtml = () => (J.pas === 2 ? alegeHtml() : joacaHtml());

/* Pornirea, ori runda de adineauri, dacă a rămas una. */
const pornitHtml = () => { const n = J.neterminata; return n
  ? reiaHtml("data-vrb", `${NIVELURI[n.nivel].nume}, ${mic(TEME_VERB.find((t) => t.key === n.tema)?.nume || "")}: ai răspuns la ${n.raspunse} din ${n.total}.`)
  : `<button type="button" class="tgame-btn tgame-btn--primary tgame-btn--lg" data-vrb="porneste">Pornește</button>
    <p class="vrb-scurt" data-spune="scurt"></p>`; };
const mic = (t) => t.charAt(0).toLowerCase() + t.slice(1);
function punePornirea() {
  const loc = J.ecran === "start" && root.querySelector(".vrb-pornit");
  if (loc) { loc.innerHTML = pornitHtml(); subPornire(); }
}

/* Ecranul 1: se poate porni pe loc, cu alegerile de data trecută. */
function joacaHtml() {
  return `<div class="vrb-unelte">
      <button type="button" class="tgame-btn" data-vrb="cum">Cum se joacă</button>
      ${butoaneSunet(butonSetari())}
    </div>
    <div class="vrb-afis">
      <h1 class="vrb-titlu">Verb<span>Game</span></h1>
      <p class="vrb-sub">O călătorie prin timpurile verbului: ${VERBE_PE_RUNDA} de verbe, ${VIETI} vieți.</p>
      <div class="vrb-porneste">
        <div class="vrb-pornit">${pornitHtml()}</div>
        <button type="button" class="tgame-btn" data-vrb="pas" data-v="2">Alege nivelul și verbele <span aria-hidden="true">→</span></button>
      </div>
    </div>
    <div class="vrb-jos">
      <p class="vrb-record" data-spune="record"></p>
      ${rezervorHtml("verb", rezervor, cuCont() || isAdmin() ? "Plin, aduce o piesă pentru album." : "Se umple numai în cont.")}
      ${ALBUM}
    </div>`;
}

/* Ecranul 2: cât de greu, ce verbe, cu cronometru ori fără. */
function alegeHtml() {
  return `<div class="vrb-sus">
      <button type="button" class="tgame-btn" data-vrb="pas" data-v="1"><span aria-hidden="true">←</span> Înapoi</button>
      <h1 class="vrb-titlu2" tabindex="-1">Pregătește runda</h1>
    </div>
    <div class="vrb-regie">
      <fieldset><legend><i>1</i> Cât de greu?</legend>
        <div class="vrb-ops vrb-ops--niveluri">${[1, 2, 3].map((n) => optiune("nivel", n, J.ales,
          `<b>${NIVELURI[n].nume}</b><em class="n${n}" aria-hidden="true">${"<i></i>".repeat(NIVELURI[n].variante)}</em><small>${NIVELURI[n].variante} variante</small><small${n === 3 ? ' data-spune="greu"' : ""}>${countNoun(n * 10, "punct", "puncte")}</small>`, "vrb-op--nivel")).join("")}</div>
        <label class="vrb-bifa" hidden><input type="checkbox" name="vrb-persoane"${J.persoane ? " checked" : ""} />
          <span><b>Și persoana, și numărul</b> <small>${countNoun(40, "punct", "puncte")} în loc de 30</small></span></label>
        <p class="vrb-spune" data-spune="nivel"></p>
      </fieldset>
      <fieldset><legend><i>2</i> Ce verbe?</legend>
        <div class="vrb-ops vrb-ops--teme">${TEME_VERB.map((t) => optiune("tema", t.key, J.tema, esc(t.nume))).join("")}</div>
        <p class="vrb-spune" data-spune="tema"></p>
      </fieldset>
      <fieldset><legend><i>3</i> Cu cronometru?</legend>
        <div class="vrb-ops vrb-ops--ceas">${CEASURI.map((c) => optiune("ceas", c.s, J.ceas, esc(c.nume))).join("")}</div>
        <p class="vrb-spune" data-spune="ceas"></p>
      </fieldset>
    </div>
    <div class="vrb-plecare">
      <p class="vrb-rezumat" data-spune="rezumat" aria-live="polite"></p>
      <button type="button" class="tgame-btn tgame-btn--primary tgame-btn--lg" data-vrb="porneste">Pornește</button>
    </div>`;
}

/* Celălalt ecran intră dinspre partea unde se află, pe același cer, iar cititorul de ecran și tastele pornesc de la
   capătul lui. De la sfârșitul rundei, pornirea se face din nou. */
function mergiLa(pas) {
  if (pas === 2 && pasulDinIstorie() !== 2) history[history.state?.vrb === "joc" ? "replaceState" : "pushState"]({ vrb: 2 }, ""); // de la sfârșitul rundei, în locul pasului ei
  const cap = J.ecran === "start" && root.querySelector(".vrb-cap");
  J.pas = pas;
  if (cap) {
    taciBalonul(true);
    cap.dataset.pas = pas;
    cap.querySelector(".vrb-pas").innerHTML = pasulHtml();
    subPornire();
    arataAlbumul(root);
  } else { J.ecran = "start"; deseneaza(); }
  root.querySelector(".vrb-pas").className = `vrb-pas ${pas === 2 ? "vine-dreapta" : "vine-stanga"}`;
  if (root.getBoundingClientRect().top < 0) window.scrollTo({ top: 0, behavior: "instant" });
  root.querySelector(pas === 2 ? "h1" : '[data-vrb="pas"]').focus({ preventScroll: true });
}

const pasulDinIstorie = () => (history.state?.vrb === 2 ? 2 : 1);

/* „Înapoi” și „Înainte” ale browserului, între cele două ecrane; de la sfârșitul rundei, la fel. În timpul rundei, întreabă,
   iar scena rămâne la locul ei: browserul derulează pagina unde era pe ecranul de dinainte. */
function dinIstorie() {
  if (location.hash !== "#verbgame") return;
  const lume = root.querySelector(".vrb-joc .vrb-lume");
  if (lume) {
    requestAnimationFrame(() => aduSus(lume));
    if (J.ecran === "joc") inapoiInRunda("vrb", { inceputa: !!raspunse().length, gata: eIncheiata(), maiDeparte, iesi: () => { stai(); ieseDinRunda(); } });
    return;
  }
  if (J.ecran !== "eroare" && !root.querySelector(".vrb-start, .vrb-gata")) return;
  const pas = pasulDinIstorie();
  if (J.ecran === "start" && J.pas === pas) return;
  root.closest("main")?.querySelectorAll("dialog[open]").forEach((d) => d.close()); // albumul, regulile: țin de ecranul care pleacă
  mergiLa(pas);
}

const CONT = `<a href="/comunitate/login/" data-vrb="cont">Intră în cont</a>`;

/* Rândurile care se schimbă odată cu alegerile: ce înseamnă fiecare, rezumatul, recordul. */
function subPornire() {
  const spune = (ce, html) => { const el = root.querySelector(`[data-spune="${ce}"]`); if (el) el.innerHTML = html; };
  const tema = TEME_VERB.find((t) => t.key === J.tema), c = CEASURI.find((x) => x.s === J.ceas);
  const bifa = root.querySelector(".vrb-bifa");
  if (bifa) bifa.hidden = !cuBifa();
  spune("nivel", esc(NIVELURI[J.nivel].spune));
  spune("greu", countNoun(J.persoane && J.tema !== "nepersonale" ? 40 : 30, "punct", "puncte"));
  spune("tema", esc(tema.spune));
  const iute = celMultViteza("verbgame", J.ceas);
  spune("ceas", c.s ? `Fiecare răspuns bun aduce ${c.bonus} puncte în plus și încă până la ${iute}, dacă răspunzi repede.`
    : `Te gândești cât vrei. Un răspuns dat repede aduce până la ${iute} puncte în plus.`);
  const rec = recordul();
  const spus = rec == null ? "" : `Recordul tău la ${NIVELURI[J.nivel].nume}: <b>${cuDe(rec)}</b>.`;
  spune("record", isAdmin() ? "Rundele tale, de profesor, nu se salvează. Ale elevilor, da."
    : cuCont() ? (alContului === undefined ? "" : spus || "Punctele fiecărei runde rămân în contul tău.")
    : `${spus} Fără cont, punctele nu se salvează. ${CONT}`);
  spune("scurt", `${esc(NIVELURI[J.nivel].nume)} · ${esc(mic(tema.nume))} · ${c.s ? `${c.nume} la fiecare verb` : "fără cronometru"}`);
  const piese = piesePeRunda.verb(J.nivel);
  spune("rezumat", `<b>${VERBE_PE_RUNDA} de verbe</b> ${tema.la},<span class="vrb-rezumat__plus"> cu câte ${NIVELURI[J.nivel].variante} variante,</span> ${c.s ? `${c.nume} la fiecare` : "fără cronometru"}.<span class="vrb-rezumat__plus"> Fără greșeală: ${["o piesă", "două piese", "trei piese"][piese - 1]} pentru album.</span>`);
}

/* Proba, din fereastra „Cum se joacă”: un verb din tema aleasă, cu variantele nivelului ales. Nu cere serverului
   nimic și nu se numără. `gresite`: pe niveluri, ca în joc; de la bine deosebite la cea vecină. */
const PROBE = {
  toate: { forma: "noi cântaserăm", cod: 28, gresite: { 1: [34, 58, 46], 2: [22, 34], 3: [22], 4: [29] } },
  indicativ: { forma: "ea va pleca", cod: 33, gresite: { 1: [9, 27, 3], 2: [39, 9], 3: [39], 4: [36] } },
  trecut: { forma: "eu citeam", cod: 7, gresite: { 1: [13, 25, 31], 2: [19, 13], 3: [19], 4: [10] } },
  personale: { forma: "tu să fi plecat", cod: 50, gresite: { 1: [2, 32, 8], 2: [44, 32], 3: [44], 4: [53] } },
  nepersonale: { forma: "scriind", cod: 73, gresite: { 1: [71, 75, 7], 2: [74, 71], 3: [74] } },
};
let proba = null; // { q, ales }

function arataProba(ales = null) {
  const loc = root.querySelector(".vrb-proba__loc");
  if (!loc) return;
  const p = PROBE[J.tema || "toate"], [prima, ...rest] = p.gresite[J.nivel];
  const variante = [prima, p.cod, ...rest];
  const q = { forma: p.forma, cod: null, aur: false, variante,
    raspuns: ales == null ? null : { bun: variante[ales] === p.cod, cod: p.cod, forma: p.forma, i: ales, ales: null } };
  proba = { variante };
  const bun = q.raspuns?.bun;
  loc.innerHTML = `<div class="vrb-scena vrb-scena--mica${q.raspuns ? (bun ? " is-bun" : " is-gresit") : ""}">${scenaHtml(q)}</div>
    <div class="vrb-variante" data-cate="${variante.length}">${varianteHtml(q, "proba")}</div>
    <p class="vrb-proba__spus" aria-live="polite">${!q.raspuns ? "Apasă pe numele verbului de sus."
      : bun ? `<b class="ok">Exact, așa se joacă!</b> Închide fereastra și apasă pe „Pornește”.`
      : `<b class="no">Nu e aceasta.</b> ${regulaHtml(timpul(p.cod))} <button type="button" class="vrb-leg" data-vrb="proba-iar">Mai încearcă</button>`}</p>`;
  if (q.raspuns) potrivestePortile(loc.querySelector(".vrb-variante")); // ca în joc: vârtejul celei bune se învârte de-a binelea
}

// ---------- ecranul jocului ----------

/* O inimă: conturul, apoi cele două jumătăți. Pline, se lipesc; pierdută, se rup. */
const INIMA = `<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21 2.9 12A6 6 0 0 1 11.3 3.4l.7.7.7-.7A6 6 0 0 1 21.1 12Z"/></svg>`;
const inimi = (cate, schimbata = -1, cum = "") => Array.from({ length: VIETI }, (_, k) =>
  `<i class="vrb-inima${k < cate ? "" : " is-goala"}${k === schimbata ? ` ${cum}` : ""}">${INIMA.repeat(3)}</i>`).join("");

const STEA = `<svg viewBox="0 0 24 24"><path d="M12 1.6 15.1 8.5 22.6 9.3 17 14.3 18.6 21.7 12 17.9 5.4 21.7 7 14.3 1.4 9.3 8.9 8.5Z"/></svg>`;

function jocHtml() {
  return `<div class="vrb vrb-joc">
    <div class="vrb-lume"><canvas class="vrb-cer" aria-hidden="true"></canvas>
      <div class="vrb-scena">
        <div class="vrb-bord">
          <a class="tgame-back" href="#jocuri" data-vrb="iesire">← Ieși</a>
          <span class="vrb-bord__nume"><span>VerbGame · </span>${esc(NIVELURI[J.nivel].nume)}</span>
          ${cuCont() && !J.id ? NESALVATA : ""}
          ${butoaneSunet(butonSetari())}
          <span class="vrb-vieti" role="img"></span>
          <span class="vrb-sir"></span>
          ${puteriHtml("verb", J.puteri, feluri())}
          <span class="vrb-puncte">Puncte <b class="joc-contor">${contorHtml(J.puncte)}</b></span>
        </div>
        <div class="vrb-drum"></div>
        ${J.ceas ? `<div class="vrb-ceas" aria-hidden="true"><i></i><b>${J.ceas}<small>s</small></b></div>` : ""}
        <div class="vrb-mascota"></div>
        <div class="vrb-scena__in" tabindex="-1"></div>
      </div>
      <div class="vrb-variante"></div>
    </div>
    <div class="vrb-verdict" aria-live="polite"></div>
  </div>`;
}

/* Viețile, șirul și drumul de 20 de verbe, cu numărul celui de acum; cele de aur au câte o stea. `schimbare`: ce s-a întâmplat acum cu viețile. */
function arataBordul(schimbare = "") {
  const v = root.querySelector(".vrb-vieti");
  v.innerHTML = schimbare === "luata" ? inimi(J.vieti, J.vieti, "se-rupe") : schimbare === "data" ? inimi(J.vieti, J.vieti - 1, "vine") : inimi(J.vieti);
  v.dataset.cate = J.vieti;
  v.classList.toggle("is-scut", J.puteri.s > 0); // scutul pregătit: o bulă în jurul vieților
  v.setAttribute("aria-label", `${countNoun(J.vieti, "viață", "vieți")} din ${VIETI}${J.puteri.s > 0 ? ", apărate de scut" : ""}`);
  arataDock();

  const x = inmultitor(J.sir), urmatoarea = TREPTE.filter(([de]) => de > J.sir).pop();
  const deLa = TREPTE.find(([de]) => J.sir >= de)[0];
  const s = root.querySelector(".vrb-sir");
  s.dataset.x = x;
  s.innerHTML = `<b>×${x}</b><small>${J.sir} la rând${urmatoarea ? `<span class="vrb-sir__ura">, ×${urmatoarea[1]} la ${urmatoarea[0]}</span>` : ""}</small>
    <i style="--k:${urmatoarea ? (J.sir - deLa) / (urmatoarea[0] - deLa) : 1}"></i>`;

  const d = root.querySelector(".vrb-drum");
  d.innerHTML = `<b>Verbul ${J.loc + 1} din ${J.runda.length}</b><span aria-hidden="true">${J.runda.map((q, i) => `<i class="${[q.aur ? "aur" : "", q.raspuns ? (q.raspuns.bun ? "ok" : "no") : "",
    i === J.loc ? "acum" : ""].filter(Boolean).join(" ")}">${q.aur ? STEA : ""}</i>`).join("")}</span>`;
}

/* Cuprinsul scenei: verbul (ori, la cel de aur, numele lui), apoi, după răspuns, unde
   stă pe axa timpului. */
function scenaHtml(q) {
  const r = q.raspuns;
  if (q.afirmatie) {
    return `<p class="vrb-cerinta">${r ? verdictAf(r) : "Adevărat sau fals?"}</p>
      <p class="vrb-descriere vrb-descriere--af" style="--semne:${[...q.afirmatie].length}"><b>${esc(q.afirmatie)}</b></p>
      <p class="vrb-sens" aria-hidden="true">&nbsp;</p>`;
  }
  if (q.aur) {
    return `<p class="vrb-cerinta vrb-cerinta--aur">★ Verbul de aur: puncte duble${J.vieti < VIETI && !r ? ", +1 viață" : ""}</p>
      <p class="vrb-descriere"><b>${esc(numeleTimpului(timpul(q.cod)))}</b>${cuPersoane() ? `<span>${esc(numelePersoanei(q.cod))}</span>` : ""}</p>
      ${r ? sensHtml(q.cod) : `<p class="vrb-sens">Care dintre forme e?</p>`}`;
  }
  const [pron, verb] = cuPronume(r ? r.forma : q.forma);
  const lung = (r ? r.forma : q.forma).length; // litera se face după cât de lungă e forma (joc-verb.css)
  return `<p class="vrb-cerinta">${r?.infinitiv ? `a ${esc(r.infinitiv)}, conjugarea ${CONJUGAREA[r.conjugare]}` : `${q.revenit && !r ? "↻ L-ai greșit altă dată. " : ""}Ce formă e?`}</p>
    <p class="vrb-verb" style="--lung:${lung}">${pron ? `<span>${pron}</span> ` : ""}<b>${r ? cuSemn(verb, r.cod) : esc(verb)}</b></p>
    ${r ? sensHtml(r.cod) : `<p class="vrb-sens" aria-hidden="true">&nbsp;</p>`}${cerintaHtml(q) /* a profesorului, numai cât se răspunde (joc-verb-note.js) */}`;
}

/* „Adevărat sau fals”: o afirmație despre un verb, cu două porți. */
const verdictAf = (r) => `Afirmația este ${r.af?.adevarat ? "adevărată" : "falsă"}.`;
const CONJUGAREA = { I: "I", II: "a II-a", III: "a III-a", IV: "a IV-a" };
/* Forma, cu părțile ei colorate (semnele, din verb-coduri.js; culorile, în joc-verb.css): auxiliarul ori cuvântul mic
   din față, „fi”, „-se-”, terminația. Numai după răspuns; unde despărțirea nu e sigură, forma rămâne întreagă. */
const cuSemn = (verb, cod) => semnele(verb, cod).map(([t, parte]) => (parte ? `<mark class="vrb-p vrb-p--${parte}">${esc(t)}</mark>` : esc(t))).join("");

/* Ce înseamnă timpul. La indicativ, și unde stă pe axa trecut – acum – viitor, cu felul acțiunii (alegerea 4): un
   punct (acțiunea văzută întreagă, într-un moment), o durată (acțiunea în desfășurare, fără capete: imperfectul) ori
   un punct înaintea altui punct, al altei acțiuni (un cerc gol, cu „altă acțiune” sub el: mai-mult-ca-perfectul, în
   trecut; viitorul anterior, în viitor). Prezentul stă chiar pe „acum”; perfectul simplu, încheiat de curând, aproape
   de el; perfectul compus, mai departe în trecut. `x`: punctul; `de`, `la`: capetele duratei; `alta`: cealaltă
   acțiune; toate în procente din lățimea axei. `axa`: ce arată ea, spus cititorului de ecran. Celelalte moduri n-au
   axă: numai ce înseamnă. */
const SENS = {
  1: { x: 50, spune: "se petrece acum", axa: "chiar acum" },
  2: { de: 12, la: 42, spune: "era în desfășurare", axa: "o durată în trecut" },
  3: { x: 24, spune: "s-a încheiat", axa: "un punct în trecut" },
  4: { x: 40, spune: "s-a încheiat de curând", axa: "un punct în trecut, aproape de acum" },
  5: { x: 11, alta: 30, spune: "înaintea altei acțiuni trecute", axa: "un punct în trecut, înaintea altei acțiuni trecute" },
  6: { x: 88, spune: "se va petrece", axa: "un punct în viitor" },
  7: { x: 61, alta: 75, spune: "înaintea altei acțiuni viitoare", axa: "un punct în viitor, înaintea altei acțiuni viitoare" },
};
function sensHtml(cod) {
  const g = timpul(cod), s = SENS[g];
  if (!s) return `<p class="vrb-sens">${g <= 9 ? "acțiune posibilă" : g <= 11 ? "acțiune dorită ori condiționată" : g === 12 ? "ordin ori îndemn" : "fără persoană, deci fără pronume"}</p>`;
  const fel = s.de != null ? "durata" : s.alta != null ? "inainte" : g === 1 ? "acum" : "punct";
  const semn = s.de != null ? `<b class="vrb-axa__durata" style="--de:${s.de};--la:${s.la}"><b></b></b>`
    : `${s.alta != null ? `<b class="vrb-axa__spre" style="--de:${s.x};--la:${s.alta}"></b><b class="vrb-axa__alta" style="--x:${s.alta}"></b><b class="vrb-axa__eticheta" style="--x:${s.alta}"><small><b class="vrb-axa__lung">altă acțiune</b><b class="vrb-axa__scurt">alta</b></small></b>` : ""}<i style="--x:${s.x}"></i>`;
  return `<div class="vrb-axa vrb-axa--${fel}" role="img" aria-label="Pe axa timpului: ${s.axa}."><b class="vrb-axa__acum"></b>${semn}<span>trecut</span><span>acum</span><span>viitor</span></div>
    <p class="vrb-sens">${s.spune}</p>`;
}

/* Butoanele cu variante, și în joc, și la probă. */
function varianteHtml(q, act = "alege") {
  const r = q.raspuns;
  const bunul = r ? q.variante.indexOf(q.afirmatie ? (r.af?.adevarat ? 1 : 0) : q.aur ? r.forma : r.cod) : -1;
  return q.variante.map((v, i) => {
    const cls = ["vrb-opt", r ? (i === bunul ? "opt-correct" : i === r.i ? "opt-wrong" : "is-stinsa") : ""].join(" ");
    const [pron, verb] = q.aur ? cuPronume(v) : [];
    const cuprins = q.afirmatie ? `<b><span>${v ? "Adevărat" : "Fals"}</span></b>` : q.aur
      ? `<b class="vrb-opt__forma">${pron ? `<span>${pron}</span> ` : ""}${i === bunul ? cuSemn(verb, r.cod) : esc(verb)}</b>`
      : `<b>${numeleTimpului(timpul(v)).split(/(?<=,) /).map((x) => `<span>${esc(x)}</span>`).join(" ")}</b>${cuPersoane() ? `<small>${esc(numelePersoanei(v))}</small>` : ""}`;
    const spus = act !== "alege" || !r ? "" : i === r.i ? (i === bunul ? "răspunsul tău, corect" : "răspunsul tău") : i === bunul ? "răspunsul corect" : "";
    // întâi vârtejul de energie din poartă (joc-verb-porti.js, joc-verb.css): numai lumină, nu se citește
    return `<button type="button" class="${cls}" data-vrb="${act}" data-i="${i}"${r ? " disabled" : ""}><span class="vrb-opt__vartej" aria-hidden="true"></span>
        <kbd>${r && i === bunul ? "✓" : r && i === r.i ? "✗" : i + 1}</kbd><span class="vrb-opt__t">${cuprins}</span>${spus ? `<em class="vrb-opt__spus">${spus}</em>` : ""}</button>`;
  }).join("");
}

/* Porțile, după verdict: aceleași butoane, îmbrăcate altfel (cea bună, cea greșită, cele stinse). Nu se fac
   altele: poarta apăsată își duce arcul până la capăt (striveste, din joc-simt.js). Iau toate atributele celor
   noi, ca și cum ar fi fost făcute din nou: și cele ascunse de 50:50 se văd iar, pentru cititorul de ecran.
   Rămân numai stilul pus de scripturi (înclinarea spre cursor, care revine lin) și vârtejul, care se învârte mai
   departe din locul lui: scos din pagină și pus la loc, ar porni de la capăt. */
function imbracaPortile(cutie, q) {
  const t = document.createElement("template");
  t.innerHTML = varianteHtml(q);
  const noi = [...t.content.children], vechi = [...cutie.children];
  if (noi.length !== vechi.length || vechi.some((b, k) => b.dataset.i !== noi[k].dataset.i)) return void cutie.replaceChildren(...noi);
  vechi.forEach((b, k) => {
    const n = noi[k], vartej = b.querySelector(":scope > .vrb-opt__vartej");
    for (const a of [...b.attributes]) if (!n.hasAttribute(a.name) && a.name !== "style") b.removeAttribute(a.name);
    for (const a of n.attributes) b.setAttribute(a.name, a.value);
    for (const x of [...b.childNodes]) if (x !== vartej) x.remove();
    b.append(...[...n.childNodes].filter((x) => !(vartej && x.classList?.contains("vrb-opt__vartej"))));
  });
}

/* Poarta greșită se sparge (sparge, din joc-simt.js). Cioburile pornesc din cutia ei de pe ecran, iar ea e tot
   butonul apăsat: dacă verdictul vine cât se strivește încă (arcul, striveste), cutia e mai scundă și coborâtă, iar
   cioburile ar porni cu câțiva pixeli mai jos și mai la stânga decât poarta. Arcul se oprește întâi (sub cioburi nu
   se vede), ca ele să pornească fix de pe ea. */
function spargePoarta(cutie, model) {
  const b = cutie.querySelector(".opt-wrong");
  b?.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation || a instanceof CSSTransition)) a.cancel(); });
  sparge(b, model);
}

const ANTICIPARE = 130; // ms: cât se strânge verbul vechi înainte de salt (cât --salt-dupa din joc-verb.css)

const TREPTE_LOC = treptele();
/* Runda încape pe ecran, cu tot cu explicație (joc-incape.js); la dispunerile din „Setări”, verdictul lung s-ar derula în el. */
const verdictulIese = (joc) => { const v = joc.querySelector(".vrb-verdict"); return v.scrollHeight > v.clientHeight + 1; };
const incapeRunda = (fel) => incape(root.querySelector(".vrb-joc"), { fel, trepte: TREPTE_LOC, iese: verdictulIese });

/* Un aparat care nu ține pasul: treapta desenului (joc-calitate.js) a coborât la 1 ori la 0, fiindcă pierdea cadre,
   ori a pornit de la 1, la un aparat cu memorie puțină. Treapta se ține minte pe aparat, deci data viitoare se știe de
   la primul verb. Pe el, verbul nou vine direct, ca primul din rundă: fără copia celui vechi și urmele ei de lumină,
   fără litera care se îngroașă și fără nicio măsurare a literelor la clic. Pe celelalte, totul rămâne ca până acum. */
const aparatSlab = () => calitate.treapta <= 1;

function arataVerbul() {
  const q = J.runda[J.loc];
  J.folosite = { j: q.ascunse || null, t: false };
  const scena = root.querySelector(".vrb-scena"), cutie = root.querySelector(".vrb-variante"), loc = scena.querySelector(".vrb-scena__in");
  arataBordul();
  // Verbul de dinainte se strânge o clipă (anticiparea), apoi sare spre tine și se stinge; cel nou pornește de la
  // orizont abia când sare el, odată cu porțile și cu saltul scenei.
  const usor = aparatSlab();
  const fantoma = J.loc > 0 && !calm() && !usor ? desprinde(loc) : null, salt = fantoma ? " e-salt" : "";
  scena.className = `vrb-scena${q.aur ? " is-aur" : ""}${salt}`;
  loc.innerHTML = scenaHtml(q);
  if (fantoma) loc.append(...urmeleVerbului(fantoma), fantoma);
  cutie.className = `vrb-variante is-noua${salt}`;
  cutie.dataset.cate = q.variante.length;
  cutie.innerHTML = varianteHtml(q);
  if (q.ascunse) stinge(q.ascunse.map((k) => cutie.querySelector(`[data-i="${k}"]`)).filter(Boolean)).then(() => potrivestePortile(cutie)); // runda continuată: 50:50 fusese deja folosit
  const verdict = root.querySelector(".vrb-verdict");
  verdict.className = "vrb-verdict";
  verdict.innerHTML = `<p class="vrb-indemn">${q.afirmatie ? "Citește afirmația, apoi alege." : q.aur ? "Apasă pe forma potrivită." : "Apasă pe numele potrivit."}
    <span class="vrb-taste">Ori tastele ${q.variante.length > 2 ? `1–${q.variante.length}` : "1 și 2"}.</span></p>`;
  incapeRunda("intrebare");
  // Abia acum, cu porțile și îndemnul în locul verdictului: pe tablă, la videoproiector, pe laptop și pe tabletă, litera
  // verbului ține de înălțimea lumii (cqh), care crește când pleacă verdictul; măsurate mai devreme, cutiile ar fi mici.
  if (!usor) seIngroasa(loc);
  // Verbul următor: saltul, cu o cotitură ori un deal, iar noaptea înaintează. Cât se răspunde, scena nu arată timpul verbului.
  const pe = { k: J.loc, n: J.runda.length, aur: q.aur, x: inmultitor(J.sir) };
  sari(() => {
    cer?.verb(pe);
    if (cer) mascota?.lumina(cer.lumina()); // astronautul, în lumina nopții de acum
  }, fantoma ? ANTICIPARE : 0);
  mascota.priveste(scena.querySelector(".vrb-verb, .vrb-descriere"));
  mascota.stare(q.aur ? "uimit" : "atent", q.aur ? 1800 : 0, "atent");
  pornesteLaSosire(loc.querySelector(":scope > :is(.vrb-verb, .vrb-descriere):not(.vrb-fantoma)"));
  scena.querySelector(".vrb-scena__in").focus({ preventScroll: true }); // de aici pleacă Tab și cititorul de ecran
  aduSus(root.querySelector(".vrb-lume"));
}

/* Verbul de pe ecran, desprins de locul lui: o copie, peste cel nou, care se strânge și sare spre tine (vrb-pleaca,
   în joc-verb.css). Nu se citește și nu se apasă; pleacă singură. */
function desprinde(loc) {
  const v = loc.querySelector(":scope > :is(.vrb-verb, .vrb-descriere):not(.vrb-fantoma)");
  if (!v?.offsetWidth) return null;
  // Un salt de bucurie încă în aer (Enter apăsat repede): copia pleacă din locul verbului, nu din aer.
  for (const a of v.getAnimations({ subtree: true })) try { a.finish(); } catch { a.cancel(); }
  // Locul și lățimea cu zecimale: rotunjite, verbul s-ar putea rupe pe două rânduri ori ar sări cu un pixel.
  const f = v.cloneNode(true), r = v.getBoundingClientRect(), b = loc.getBoundingClientRect(), k = b.width / loc.offsetWidth || 1;
  f.classList.add("vrb-fantoma");
  f.classList.remove("e-gros");
  f.querySelectorAll(":scope > *").forEach((p) => { p.style.width = ""; });
  f.setAttribute("aria-hidden", "true");
  f.inert = true;
  Object.assign(f.style, {
    left: `${(r.left - b.left) / k - loc.clientLeft}px`,
    top: `${(r.top - b.top) / k - loc.clientTop}px`,
    width: getComputedStyle(v).width,
  });
  // Și litera, cât era, la fiecare bucată: pe tablă, la videoproiector, pe laptop și pe tabletă, ea ține de înălțimea
  // lumii (cqh, în joc-ecran.css), care crește când pleacă verdictul; altfel copia s-ar mări și s-ar rupe pe două rânduri.
  const din = [v, ...v.querySelectorAll("*")];
  [f, ...f.querySelectorAll("*")].forEach((e, i) => { e.style.fontSize = getComputedStyle(din[i]).fontSize; });
  const pleaca = () => f.remove();
  f.addEventListener("animationend", (e) => { if (e.target === f) pleaca(); });
  setTimeout(pleaca, 1200); // cu fila în spate, animația nu se termină
  return f;
}

/* Urmele de lumină ale verbului care pleacă (alegerea 41, „subtile”): două copii ale lui, numai din lumină (întâi
   neon, apoi roz), care pleacă pe același drum cu o clipă în urmă, slabe (vrb-urma, în joc-verb.css). Se văd abia
   când verbul s-a stins aproape de tot, ca o lumină care mai zboară o clipă după el; sub cel nou stau în spate, ca
   el să rămână curat. */
function urmeleVerbului(f) {
  return [["#5cf2ff", 0.42], ["#ff6fae", 0.24]].map(([c, o], i) => {
    const u = f.cloneNode(true);
    u.classList.add("vrb-urma");
    u.style.setProperty("--urma", i + 1);
    u.style.setProperty("--urma-c", c);
    u.style.setProperty("--urma-o", o);
    const pleaca = () => u.remove();
    u.addEventListener("animationend", (e) => { if (e.target === u && e.animationName === "vrb-pleaca") pleaca(); });
    setTimeout(pleaca, 1300);
    return u;
  });
}

/* Verbul care sosește se îngroașă cât se apropie (Exo 2 e variabil; vrb-gros, în joc-verb.css); la verbul de aur,
   numele timpului. Literele groase sunt mai late, iar scrisul stă la mijloc: ca să nu se miște nimic în pagină,
   fiecare bucată (pronumele, forma, numele timpului) stă, cât se îngroașă, în cutia ei, cât va fi la capăt, și crește
   în ea; apoi cutiile pleacă. Numai scrisul de pe un rând și numai cu litera venită (altfel cutiile s-ar măsura pe
   altă literă). */
function seIngroasa(loc) {
  const v = loc.querySelector(":scope > :is(.vrb-verb, .vrb-descriere):not(.vrb-fantoma)");
  const verb = v?.matches(".vrb-verb"), parti = v ? [...v.querySelectorAll(verb ? ":scope > span, :scope > b" : ":scope > b")] : [];
  if (!parti.length || calm() || !literaVenita()) return;
  v.classList.add("e-masor"); // fără animații: cum va fi la capăt
  const rand = (e) => { const s = getComputedStyle(e); return s.lineHeight.endsWith("px") ? parseFloat(s.lineHeight) : parseFloat(s.lineHeight) * parseFloat(s.fontSize); };
  if ((verb ? [v] : parti).some((e) => !rand(e) || e.offsetHeight > rand(e) * 1.5)) return void v.classList.remove("e-masor");
  v.classList.add("e-gros"); // cutiile, încă fără lățime: cât cer literele groase
  const lat = parti.map((p) => getComputedStyle(p).width); // cu zecimale și fără transformări
  parti.forEach((p, k) => { p.style.width = lat[k]; });
  v.classList.remove("e-masor");
  const gata = () => { v.classList.remove("e-gros"); parti.forEach((p) => { p.style.width = ""; }); };
  v.addEventListener("animationend", (e) => { if (e.animationName === "vrb-gros" && e.target === parti.at(-1)) gata(); });
  setTimeout(gata, 1600); // cu fila în spate, animația nu se termină
}

/* A venit Exo 2 aplecat? Cu litera de rezervă, cutiile s-ar măsura greșit. */
const literaVenita = () => [...(document.fonts ?? [])].some((f) => /Exo 2/.test(f.family) && f.style === "italic" && f.status === "loaded");

/* Saltul scenei la verbul nou, amânat cât se strânge verbul vechi. Un răspuns dat până atunci îl face pe loc. */
let saltul = null;
function sari(f, dupa) {
  gataSaltul();
  if (!dupa) return void f();
  saltul = { f, t: setTimeout(gataSaltul, dupa) };
}
function gataSaltul() {
  if (!saltul) return;
  clearTimeout(saltul.t);
  const { f } = saltul;
  saltul = null;
  f();
}
/* Scena se oprește ori se face din nou: saltul amânat nu mai are unde să se facă. */
function lasaSaltul() {
  clearTimeout(saltul?.t);
  saltul = null;
}

// ---------- verdictul ----------

const semnalareHtml = (q) => (J.semnalate.has(q.id)
  ? `<span class="tgame-report vrb-semnalat">⚑ semnalat</span>`
  : `<button type="button" class="tgame-report" data-vrb="semnaleaza" data-id="${q.id}">⚑ Semnalează o greșeală</button>`);

/* Ce a ales, spus limpede: „viitor” e „noi vom pleca”. La verbul de aur, invers. */
function greseala(q) {
  const r = q.raspuns;
  if (!r.ales) return "A trecut timpul.";
  if (q.afirmatie) return `Ai ales „${r.ales.cod ? "Adevărat" : "Fals"}”.`;
  return q.aur ? `Ai ales „${esc(r.ales.forma)}”: e la ${esc(numele(r.ales.cod))}.`
    : `Ai ales ${esc(numele(r.ales.cod))}: ar fi fost „${esc(r.ales.forma)}”.`;
}

/* Tot timpul conjugat, cu forma întrebată scoasă în față. Fiecare formă, cu părțile ei colorate ca pe cer: se vede ce
   rămâne la toate persoanele (auxiliarul, „să”, „-se-”) și ce se schimbă (terminația). Două forme („a / b”), fiecare. */
function randulHtml(r) {
  const g = timpul(r.cod);
  const cap = g <= 11 ? PRONUME.slice(1) : g === 12 ? ["tu", "voi", "tu", "voi"] : ["infinitiv prezent", "infinitiv perfect", "gerunziu", "participiu", "supin"];
  const acum = loculInRand(r.cod);
  const cod = (i) => (g <= 11 ? (g - 1) * 6 + i + 1 : g === 12 ? 67 + i : 71 + i); // căsuța fiecărei forme din rând
  return `<ul class="vrb-rand${g > 12 ? " vrb-rand--nepers" : ""}">${r.rand.map((f, i) => (f == null ? "" : `<li class="${i === acum ? "acum" : ""}"><small>${cap[i]}</small> ${f.split(" / ").map((x) => cuSemn(x, cod(i))).join(" / ")}</li>`)).join("")}</ul>`;
}

/* Terminațiile nu se rup de liniuța lor: „-am” rămâne pe același rând. */
const lipite = (t) => esc(t).replace(/(^|[\s(„])-(?=\p{L})/gu, "$1\u2011");

/* Regula timpului, cu aceleași culori ca părțile formei de pe cer: o legendă, fără cuvinte în plus. Se colorează numai
   bucățile știute ale fiecărei reguli din TIMPURI (auxiliarele, terminațiile, „să”, „fi”, „-se-”, „a”, prepozițiile
   supinului), niciodată în mijlocul unui cuvânt, și exemplele cu pronume („eu plecam”), despărțite ca forma de pe cer.
   O regulă rescrisă altfel rămâne, pur și simplu, necolorată. „marca fi”: două cuvinte, fiecare cu partea lui. */
const IN_REGULA = {
  2: { "-am, -ai, -a, -am, -ați, -au": "term" }, 3: { "am, ai, a, am, ați, au": "aux" }, 4: { "-i, -și, -răm, -răți, -ră": "term" },
  5: { "-se-": "se" }, 6: { "voi, vei, va, vom, veți, vor": "aux" }, 7: { "voi, vei, va, vom, veți, vor": "aux", "„fi”": "fi" },
  8: { "„să”": "marca" }, 9: { "„să fi”": "marca fi" }, 10: { "aș, ai, ar, am, ați, ar": "aux" },
  11: { "aș, ai, ar, am, ați, ar": "aux", "„fi”": "fi" }, 13: { "„a”": "marca" }, 14: { "„a fi”": "marca fi" },
  15: { "-ând": "term", "-ind": "term" }, 16: { "-t": "term", "-s": "term" }, 17: { "„de”": "marca", "„la”": "marca", "„pentru”": "marca" },
};
const PERS_EX = { eu: 1, tu: 2, el: 3, ea: 3, noi: 4, voi: 5, ei: 6, ele: 6 };
function regulaHtml(g) {
  const text = TIMPURI[g]?.regula || "", ale = IN_REGULA[g] || {};
  const chei = Object.keys(ale).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const re = new RegExp(`${chei ? `(?<!\\p{L})(?<bucata>${chei})(?!\\p{L})|` : ""}„(?<pron>${Object.keys(PERS_EX).join("|")}) (?<forma>[^„”]+)”`, "gu");
  let h = "", de = 0;
  for (const m of text.matchAll(re)) {
    const { bucata, pron, forma } = m.groups;
    h += lipite(text.slice(de, m.index));
    if (bucata) {
      const g2 = bucata.startsWith("„") ? 1 : 0, miez = bucata.slice(g2, bucata.length - g2), parti = ale[bucata].split(" ");
      const bucati = parti.length > 1 ? miez.split(" ").map((c, k) => [c, parti[k]]) : [[miez, parti[0]]];
      h += (g2 ? "„" : "") + bucati.map(([c, p]) => `<mark class="vrb-p vrb-p--${p}">${lipite(c)}</mark>`).join(" ") + (g2 ? "”" : "");
    } else {
      const p = PERS_EX[pron], cod = g <= 11 ? (g - 1) * 6 + p : g === 12 && (p === 2 || p === 5) ? (p === 5 ? 68 : 67) : 0;
      h += `„${pron} ${cod ? cuSemn(forma, cod) : esc(forma)}”`;
    }
    de = m.index + m[0].length;
  }
  return h + lipite(text.slice(de));
}

function explicatiaHtml(q) {
  if (q.afirmatie) return q.raspuns.af?.deCe ? `<p class="vrb-regula">${lipite(q.raspuns.af.deCe)}</p>` : "";
  const r = q.raspuns, note = deStiut(r.cod, r.infinitiv, cuPronume(r.forma)[1], r.rand);
  return `<p class="vrb-regula">${regulaHtml(timpul(r.cod))}</p>
    ${note ? `<p class="vrb-nota">${lipite(note)}</p>` : ""}
    ${explicatieHtml(q) /* nota profesorului, numai după verdict (joc-verb-note.js) */}`;
}

function verdictHtml(q) {
  const r = q.raspuns, gata = eUltimul(), urmeaza = !gata && J.runda[J.loc + 1].aur ? `<p class="vrb-urmeaza">${STEA} Urmează verbul de aur!</p>` : "";
  const inainte = `<button type="button" class="tgame-btn tgame-btn--primary vrb-inainte" data-vrb="urmatorul">${gata ? "Vezi punctele" : "Următorul verb"} →</button>`;
  if (r.bun) {
    const ce = q.afirmatie ? verdictAf(r) : q.aur ? `„${esc(r.forma)}”` : esc(numele(r.cod)); // pe telefonul strâns, poarta bună poate fi departe de verdict
    return `<p class="tgame-verdict ok">${BRAVO[(q.id + J.loc) % BRAVO.length]} <b>+${r.castigat}</b>${r.viteza ? ` <span class="vrb-timp" title="Pentru timpul rămas">+${r.viteza} viteză</span>` : ""} <em>${ce}</em>${inmultitor(r.sir ?? J.sir) > 1 ? ` <span>${J.sir} la rând, puncte ×${inmultitor(J.sir)}</span>` : ""}${r.viata ? ` <span class="vrb-viata">+1 viață</span>` : ""}${r.putere ? ` <span class="vrb-putere">Ai câștigat: ${NUME_PUTERI[r.putere]}</span>` : ""}</p>
      ${explicatiaHtml(q)}${urmeaza}
      <div class="vrb-mers">${semnalareHtml(q)}<button type="button" class="tgame-btn vrb-stai" data-vrb="stai" hidden>Stai puțin</button>${inainte}</div>`;
  }
  return `<p class="tgame-verdict no">${r.ales ? "Nu" : "A trecut timpul"}: ${q.afirmatie ? `afirmația este ${r.af?.adevarat ? "adevărată" : "falsă"}` : q.aur ? `forma bună era „${esc(r.forma)}”` : `e la ${esc(numele(r.cod))}`}.</p>
    ${r.scut ? `<p class="vrb-scutit">Scutul te-a apărat: viața și șirul rămân.</p>` : ""}
    ${r.ales && !q.afirmatie ? `<p class="vrb-ales">${greseala(q)}</p>` : ""}
    ${explicatiaHtml(q)}
    ${q.afirmatie ? "" : randulHtml(r)}${urmeaza}
    <div class="vrb-mers">${semnalareHtml(q)}${inainte}</div>`;
}

function arataVerdictul(q) {
  const joc = root.querySelector(".vrb-joc");
  if (!joc) return;
  const r = q.raspuns, g = timpul(r.cod), x = inmultitor(J.sir);
  arataBordul(r.bun ? (r.viata ? "data" : "") : r.scut ? "" : "luata");
  const scena = joc.querySelector(".vrb-scena"), lume = joc.querySelector(".vrb-lume");
  scena.classList.add(r.bun ? "is-bun" : "is-gresit");
  scena.querySelector(".vrb-scena__in").innerHTML = scenaHtml(q);
  const cutie = joc.querySelector(".vrb-variante"), aleasa = !r.bun && poza(cutie.querySelector(".opt-picked"));
  cutie.className = "vrb-variante is-gata";
  imbracaPortile(cutie, q);
  potrivestePortile(cutie); // abia acum: vârtejul porții bune se învârte de-a binelea, al celorlalte se oprește
  const verdict = joc.querySelector(".vrb-verdict");
  verdict.innerHTML = verdictHtml(q);
  // După un răspuns bun se merge singur mai departe; „Stai puțin” oprește, ca să poți citi. Cu o explicație a
  // profesorului (0159) nu: se citește întâi, apoi se trece mai departe de mână.
  const singurMaiDeparte = r.bun && !calm() && !r.explicatie;
  if (singurMaiDeparte) verdict.querySelector('[data-vrb="stai"]').hidden = false;
  joc.querySelector(".vrb-ceas")?.classList.add("is-oprit");
  incapeRunda(r.bun ? "bun" : "gresit"); // înaintea efectelor: ele măsoară unde stau porțile

  // După răspuns, lumea timpului: înainte la viitor, înapoi la trecut.
  cer?.raspuns({ g, x: inmultitor(J.sir), sir: J.sir, bun: r.bun });
  mascota?.lumina(cer ? cer.lumina(lumeaTimpului(g)) : luminaLumii(lumeaTimpului(g))); // astronautul prinde lumina lumii noi

  const puncte = joc.querySelector(".vrb-puncte b");
  intensitate(x);
  mascota.foc((x - 1) / 3);
  if (r.bun) {
    // La fiecare răspuns bun la rând, sunetul urcă o treaptă: șirul se și aude.
    if (q.aur || r.urcat) efect(q.aur ? "aur" : "treapta"); else efect("bun", J.sir);
    rotesteContorul(puncte, J.puncte - r.viteza); // cifrele se rotesc ca la un contor mecanic (joc-contor.js)
    plusPuncte(joc.querySelector(".vrb-puncte"), `+${r.castigat}`, "vrb-plus");
    if (r.viteza) aduceTimpul(joc, r.viteza);
    if (q.aur) confetti(scena, { cate: 30, culori: AUR });
    mascota.trepte(treaptaBuna(J.sir), 0); // gesturile cresc cu șirul
    // Pe ecranele late (tablă, videoproiector, laptop), astronautul stă mereu în stânga: dansează pe loc.
    if (r.urcat) { arataTreapta(scena); if (ecran.lat) mascota.stare("dans", 2600); else mascota.zboara("dans"); } else mascota.stare(q.aur || r.viata ? "dans" : "bucurie", q.aur ? 1800 : undefined);
    vibreaza(q.aur ? "aur" : r.urcat ? "treapta" : "bun");
    impinge(lume, r.urcat ? 1.022 : 1.01);
    scantei(cutie.querySelector(".opt-correct"), { cate: 14 + x * 5, departe: 70 + x * 18, culori: q.aur ? AUR : undefined, urma: true });
    if (eUltimul() && J.vieti === VIETI && J.runda.every((y) => y.raspuns.bun)) setTimeout(() => incetinitor(900), 200); // ultimul, și nicio greșeală
    if (r.putere) setTimeout(() => castigaPuterea(r.putere), 600);
    else {
      // Astronautul spune ceva din cer, pe trepte după șir (joc-verb-vorbe.js); la treaptă nouă, după ce a zburat dincolo.
      const bune = raspunse().filter((y) => y.raspuns.bun).length, n = J.sir, treapta = n >= 10 ? 4 : n >= 5 ? 3 : n >= 3 ? 2 : 1;
      const fel = r.viata ? "viata" : q.aur ? "aur" : r.urcat ? "treapta" : bune === 1 ? "primul" : `t${treapta}`;
      // de cele mai multe ori, o vorbă cu întâmplarea ei din cer, pe cele șapte trepte ale bucuriei (joc-verb-cer.js)
      const c = fel === `t${treapta}` ? alegeCer("bun", treaptaBuna(n)) : null;
      if (c) { vorbeste(140, c.text, { fel, sir: n, x, treapta: c.treapta, forma: c.forma, paleta: c.paleta }); cerul(c, 140); }
      else vorbeste(r.urcat ? 800 : 140, null, { fel, sir: n, x, treapta: q.aur ? Math.max(treapta, 3) : treapta });
    }
  } else if (r.scut) {
    // greșeala rămâne greșeală, dar scutul ține viața și șirul
    efect("rau");
    tresare(lume, 0.5, 360);
    if (aleasa) spargePoarta(cutie, aleasa);
    setTimeout(() => scutul(root, joc.querySelector(".vrb-vieti"), "verb"), 260);
    mascota.stare("scut", undefined, "bine"); // ridică palma, iar în jurul lui se aprinde scutul
    vorbeste(500, null, { fel: "scut" });
  } else {
    const moarta = J.vieti === 0;
    efect(moarta ? "cadere" : "rau");
    vibreaza(moarta ? "pierdut" : "rau");
    tresare(lume, moarta ? 1.7 : 1, moarta ? 700 : 440);
    if (aleasa) spargePoarta(cutie, aleasa);
    if (moarta) { mascota.stare("gata"); setTimeout(() => incetinitor(1100), 130); }
    else {
      // supărarea crește cu greșelile la rând: de la un „hopa!” la cizmele desprinse de podea; apoi te încurajează
      const rau = treaptaRea();
      mascota.trepte(0, rau);
      mascota.stare("frica", undefined, "trist");
      // supărarea din cer crește și ea; din când în când, ironică (mai des cu cât sunt mai multe la rând)
      const c = alegeCer(r.ales ? "gresit" : "expirat", rau, releLaRand());
      if (c) { vorbeste(420, c.text, { fel: "gresit", cat: 3700, forma: c.forma, paleta: c.paleta }); cerul(c, 420); }
      else vorbeste(420, null, { fel: "gresit", cat: 3700 });
    }
  }

  const buton = joc.querySelector('[data-vrb="urmatorul"]');
  buton.focus({ preventScroll: true });
  arataJos(verdict); // numai unde runda nu încape toată pe ecran (un browser vechi)
  if (singurMaiDeparte) {
    // când vorba vine mai târziu (după zborul de partea cealaltă ori după o putere câștigată), se așteaptă și ea
    const singur = r.urcat || r.putere ? Math.max(SINGUR, 4100) : SINGUR;
    buton.style.setProperty("--cat", `${singur}ms`);
    buton.classList.add("se-umple");
    // Cu fila în spate nu începe un verb nou, cu tot cu ceasul lui: așteaptă să te întorci.
    J.singur = setTimeout(() => (document.hidden ? stai() : maiDeparte()), singur);
  }
}

// ---------- puterile (0155) ----------

/* Ce se poate câștiga în runda asta, după cronometru și câte variante are un verb. */
const feluri = () => felurile("verbgame", J.ceas, J.runda[0]?.variante.length || NIVELURI[J.nivel].variante);

/* Locurile din bord: câte are și ce se poate folosi acum. */
function arataDock() {
  const q = J.runda[J.loc], deschis = J.ecran === "joc" && q && !q.raspuns;
  arataPuterile(root, "verb", J.puteri, feluri(), {
    j: deschis && !J.folosite.j && q.variante.length >= 3,
    t: deschis && !J.folosite.t && !!J.ceas && !J.ingheatDe,
  });
}

const SPUNE = { j: { rezerva: "Ai un 50:50!" }, t: { paleta: "gheata", rezerva: "Poți îngheța timpul!" }, s: { rezerva: "Ai un scut!" } };
function castigaPuterea(ce) {
  if (J.ecran !== "joc") return;
  vinePuterea(root, ce, root.querySelector(".vrb-sir"), "verb");
  vorbeste(250, null, { fel: `putere_${ce}`, ...SPUNE[ce] });
}

/* O putere apăsată: 50:50 (j) ori timpul înghețat (t). În cont, întâi spune serverul. */
async function folosestePuterea_(ce) {
  const q = J.runda[J.loc];
  if (J.ecran !== "joc" || !q || q.raspuns || J.seVerifica || J.cerePutere || !(J.puteri[ce] > 0)) return;
  if (ce === "j" && (J.folosite.j || q.variante.length < 3)) return;
  pornesteAcum(); // cerută înainte să înceapă să vină verbul: cronometrul și anunțul pornesc acum
  if (ce === "t" && (J.folosite.t || !J.ceas || !J.tic)) return;
  J.cerePutere = true;
  const bilet = J.bilet, loc = J.loc;
  const r = J.id ? await folosestePuterea(J.id, loc + 1, ce) : ce === "j" ? await jumatateVerb(q) : { ascunse: [] };
  J.cerePutere = false;
  if (bilet !== J.bilet || loc !== J.loc || q.raspuns || J.seVerifica) return;
  if (!r || (ce === "j" && !r.ascunse.length)) {
    showToast(`${NUME_PUTERI[ce]} n-a mers acum. Mai încearcă o dată.`, { kind: "error", duration: 3500 });
    return;
  }
  J.puteri = r.puteri || { ...J.puteri, [ce]: J.puteri[ce] - 1 };
  if (ce === "j") {
    J.folosite.j = r.ascunse;
    efect("jumatate");
    const butoane = r.ascunse.map((k) => root.querySelector(`.vrb-joc .vrb-variante [data-i="${k}"]`)).filter(Boolean);
    // astronautul le ține pe rând în bătaia laserului
    butoane.forEach((b, k) => setTimeout(() => {
      if (!b.isConnected || !mascota) return;
      const t = b.getBoundingClientRect(), x = t.left + t.width / 2, y = t.top + t.height / 2;
      laser(...mascota.tinteste([x, y]), x, y);
    }, k * 170));
    // vârtejul porților stinse se oprește, pe rând, cum se sting ele
    const cutie = root.querySelector(".vrb-joc .vrb-variante");
    potrivestePortile(cutie);
    stinge(butoane).then(() => potrivestePortile(cutie));
    vibreaza([10, 40, 10]);
  } else {
    J.folosite.t = true;
    opresteCeasul();
    J.ingheatDe = performance.now();
    ingheata(root.querySelector(".vrb-ceas"), INGHETAT);
    root.querySelector(".vrb-lume")?.classList.add("e-ger");
    subApa(INGHETAT);
    root.querySelector(".vrb-ceas")?.classList.remove("is-putin");
    mascota?.stare("frig", undefined, "atent"); // îi e frig: tremură, își freacă palmele, iar pe lângă cască cad fulgi
    vorbeste(200, "Brrr! Timpul stă pe loc.", { forma: "bula", paleta: "gheata" });
    J.dezgheata = setTimeout(topeste, INGHETAT);
  }
  arataDock();
}

/* Gheața s-a topit: cronometrul merge mai departe de unde a rămas. */
function topeste() {
  if (!opresteGheata(true)) return;
  const q = J.runda[J.loc];
  if (J.ecran === "joc" && q && !q.raspuns && !J.seVerifica) pornesteCeasul(J.ramas);
  arataDock();
}
/* Oprește gheața, dacă e. Întoarce dacă era. */
function opresteGheata(cuSunet = false) {
  clearTimeout(J.dezgheata);
  J.dezgheata = null;
  if (!J.ingheatDe) return false;
  J.ingheatDe = 0;
  dezgheata(root?.querySelector(".vrb-ceas"), cuSunet);
  root?.querySelector(".vrb-lume")?.classList.remove("e-ger");
  return true;
}

/* O rază de laser, din degetul astronautului până la o variantă. */
function laser(x0, y0, x1, y1) {
  if (calm()) return;
  const l = document.createElement("i");
  l.className = "vrb-laser";
  l.setAttribute("aria-hidden", "true");
  l.style.cssText = `left:${x0}px;top:${y0}px;width:${Math.hypot(x1 - x0, y1 - y0)}px;transform:rotate(${Math.atan2(y1 - y0, x1 - x0)}rad)`;
  document.body.append(l);
  setTimeout(() => l.remove(), 560);
}

/* Ce a rămas din cronometru curge în puncte. Fără cronometru, curge din verdict. */
function aduceTimpul(joc, cat) {
  const puncte = joc.querySelector(".vrb-puncte"), ceas = joc.querySelector(".vrb-ceas"), pana = J.puncte, loc = J.loc;
  setTimeout(() => {
    if (!puncte.isConnected) return;
    curge(ceas ? ceas.firstElementChild : joc.querySelector(".vrb-timp"), puncte, { lume: "verb", cate: 4 + Math.round(cat / 2), laSosire() {
      efect("timp");
      // Dacă între timp a mai răspuns bine o dată (foarte repede), contorul e deja mai sus: roțile nu se întorc.
      const b = puncte.querySelector("b");
      if (Number(b.textContent) < pana) rotesteContorul(b, pana);
      plusPuncte(puncte, `+${cat}`, "vrb-plus vrb-plus--timp");
    } });
    if (J.loc === loc) ceas?.classList.add("e-golit"); // dacă a trecut deja la verbul următor, bara lui rămâne plină
  }, 520);
}

/* Oprește trecerea automată, dacă e pornită: la un răspuns greșit ori fără mișcare nu e. */
function stai() {
  clearTimeout(J.singur);
  const oprire = root.querySelector('[data-vrb="stai"]');
  if (!oprire || oprire.hidden) return;
  oprire.hidden = true;
  const b = root.querySelector('[data-vrb="urmatorul"]');
  b.classList.remove("se-umple");
  b.focus({ preventScroll: true });
  incapeIar(); // în locul butonului a venit „Semnalează o greșeală”
}

/* „×2!” vine de la orizont, când punctele încep să se înmulțească. */
function arataTreapta(scena) {
  if (calm()) return;
  const n = document.createElement("span");
  n.className = "vrb-treapta";
  n.setAttribute("aria-hidden", "true");
  n.textContent = `puncte ×${inmultitor(J.sir)}!`;
  scena.append(n);
  setTimeout(() => n.remove(), 1300);
}

// ---------- ecranul de la sfârșit ----------

/* Ce a făcut runda cu rezervorul: socoteala serverului ori, fără cont, aceeași, pornind de la gol. */
const rezervorulRundei = () => J.final?.rezervor || rezervorDeProba("verbgame", J.viteza, raspunse().filter((q) => q.raspuns.bun).length, J.runda.length);
function rezervorulHtml() {
  if (cuCont() && !J.final) return ""; // runda nu s-a salvat: nu se știe ce e în el
  const rez = rezervorulRundei(), deLa = Math.ceil((J.runda.length * INTRA_DE_LA) / 10);
  const spus = !rez.intra ? `Viteza rundei intră în rezervor numai de la ${deLa} verbe știute în sus, din ${J.runda.length}.`
    : !rez.plus ? "Timpul rămas umple rezervorul: răspunde mai repede."
    : rez.piese ? "S-a umplut! Ce a trecut peste margine rămâne pentru data viitoare."
    : `+${rez.plus} din runda aceasta. Plin, aduce o piesă pentru album.`;
  return rezervorHtml("verb", { are: rez.inainte, din: rez.din }, spus + (J.final ? "" : isAdmin() ? " La elevi se adună de la o rundă la alta." : " Cu un cont, viteza se adună de la o rundă la alta."), drumulHtml("verb", !!rez.piese));
}

const raspunse = () => J.runda.filter((q) => q.raspuns);
/* Treptele bucuriei și ale supărării (1–7): după ele își alege astronautul gesturile, tot mai ample, și vorbele.
   Bucuria: după câte bune sunt la rând (1, 2, 3–4, 5–6, 7–9, 10–14, 15+). Supărarea: după câte greșeli sunt la rând;
   cu trei vieți, a treia la rând încheie de obicei runda, așa că la prima contează și cât de lung era șirul pierdut. */
const PRAG_BUN = [1, 2, 3, 5, 7, 10, 15];
const treaptaBuna = (n) => Math.max(1, PRAG_BUN.filter((p) => n >= p).length);
const releLaRand = () => { const l = raspunse(); let n = 0; for (let i = l.length - 1; i >= 0 && !l[i].raspuns.bun; i--) n++; return n; };
function treaptaRea() {
  const l = raspunse();
  let i = l.length - 1, rele = 0, pierdut = 0;
  for (; i >= 0 && !l[i].raspuns.bun; i--) rele++;
  for (; i >= 0 && l[i].raspuns.bun; i--) pierdut++;
  if (rele >= 3) return Math.min(7, rele + 3);
  if (rele === 2) return J.vieti <= 1 ? 5 : 4;
  return pierdut >= 10 ? 3 : pierdut >= 5 ? 2 : 1;
}

function salvareHtml() {
  if (J.final) return `<p class="vrb-salvat is-da">✓ Runda e salvată în contul tău. <a href="/comunitate/#jocuri">Vezi toate rundele</a></p>`;
  if (isAdmin()) return `<p class="vrb-salvat">Rundele tale, de profesor, nu se salvează. <a href="/comunitate/#admin/jocuri">Punctajele elevilor</a></p>`;
  if (cuCont()) return `<p class="vrb-salvat">Runda aceasta nu s-a putut salva în cont.</p>`;
  return `<p class="vrb-salvat">Fără cont, punctele nu se salvează. ${CONT} pentru rundele următoare.</p>`;
}

/* Timpurile întâlnite, pe moduri: verde = știute, galben = știute în parte, roșu = de reluat. */
const MODURI = [["Indicativ", 1, 7], ["Conjunctiv", 8, 9], ["Condițional-optativ", 10, 11], ["Imperativ", 12, 12], ["Moduri nepersonale", 13, 17]];
function peTimpuri() {
  const peTimp = new Map();
  for (const q of raspunse()) {
    const g = timpul(q.raspuns.cod), t = peTimp.get(g) || { n: 0, bune: 0 };
    t.n += 1; t.bune += q.raspuns.bun ? 1 : 0;
    peTimp.set(g, t);
  }
  return peTimp;
}
/* Concluzia rundei: timpul cu cele mai multe greșeli. */
const CU_ARTICOL = ["", "prezentul indicativ", "imperfectul", "perfectul compus", "perfectul simplu", "mai-mult-ca-perfectul", "viitorul", "viitorul anterior",
  "conjunctivul prezent", "conjunctivul perfect", "condiționalul prezent", "condiționalul perfect", "imperativul", "infinitivul prezent", "infinitivul perfect", "gerunziul", "participiul", "supinul"];
function concluziaHtml() {
  const [slab] = [...peTimpuri()].filter(([, x]) => x.bune < x.n).sort(([, a], [, b]) => (b.n - b.bune) - (a.n - a.bune) || a.bune / a.n - b.bune / b.n);
  return slab ? `<p class="vrb-concluzie"><b>Reia ${CU_ARTICOL[slab[0]]}:</b> ai știut ${slab[1].bune} din ${slab[1].n}.</p>` : "";
}
function hartaHtml() {
  const peTimp = peTimpuri();
  return `<section class="vrb-harta"><h2 class="tgame-cfg-lab">Harta timpurilor</h2>
    <p class="vrb-legenda">Câte forme ai știut din fiecare timp: <span class="ok">pe toate</span> <span class="mix">numai o parte</span> <span class="no">niciuna</span></p>
    ${MODURI.map(([nume, de, la]) => {
      const t = [...peTimp].filter(([g]) => g >= de && g <= la).sort((a, b) => a[0] - b[0]);
      return t.length ? `<div><h3>${nume}</h3><ul>${t.map(([g, x]) => {
        const { mod, timp } = TIMPURI[g], scurt = de === 13 ? `${mod} ${timp}` : timp || mod;
        return `<li class="${x.bune === x.n ? "ok" : x.bune ? "mix" : "no"}">${esc(scurt)} <b>${x.bune}/${x.n}</b></li>`;
      }).join("")}</ul></div>` : "";
    }).join("")}</section>`;
}

function recapHtml(q) {
  if (q.afirmatie) {
    return `<li class="vrb-recap ${q.raspuns.bun ? "ok" : "no"}">
      <p class="vrb-recap__f vrb-recap__f--af">${esc(q.afirmatie)}</p>
      <p>${verdictAf(q.raspuns)}</p>
      ${q.raspuns.bun ? "" : `${q.raspuns.ales ? "" : `<p class="vrb-recap__t">${greseala(q)}</p>`}${explicatiaHtml(q)}`}
      ${semnalareHtml(q)}
    </li>`;
  }
  const r = q.raspuns, [pron, verb] = cuPronume(r.forma);
  return `<li class="vrb-recap ${r.bun ? "ok" : "no"}">
      <p class="vrb-recap__f">${pron ? `${pron} ` : ""}<b>${cuSemn(verb, r.cod)}</b>${q.aur ? ` <span title="Verbul de aur">★</span>` : ""}</p>
      <p>${esc(numele(r.cod))}</p>
      ${r.bun ? "" : `<p class="vrb-recap__t">${greseala(q)}</p>${explicatiaHtml(q)}`}
      ${semnalareHtml(q)}
    </li>`;
}

/* „50:50 ×1 · scut ×1”: ce puteri a folosit în rundă. */
function puteriFolosite() {
  const n = { j: 0, t: 0, s: 0 };
  for (const q of raspunse()) { n.j += q.raspuns.folosite?.j ? 1 : 0; n.t += q.raspuns.folosite?.t ? 1 : 0; n.s += q.raspuns.scut ? 1 : 0; }
  return Object.entries(n).filter(([, x]) => x).map(([ce, x]) => `<span>${NUME_PUTERI[ce]} ×${x}</span>`).join(" · ");
}

function gataHtml() {
  const jucate = raspunse(), bune = jucate.filter((q) => q.raspuns.bun), gresite = jucate.filter((q) => !q.raspuns.bun);
  const capat = J.vieti > 0, laNivel = `la ${NIVELURI[J.nivel].nume}`;
  const titlu = !capat ? `Ai rămas fără vieți la verbul ${J.loc + 1}.` : gresite.length ? "Ai ajuns la capăt!" : "Fără nicio greșeală!";
  const altul = capat && J.vieti >= 2 && J.nivel < 3 ? J.nivel + 1 : !capat && J.nivel > 1 ? J.nivel - 1 : 0;
  const iuti = bune.filter((q) => q.raspuns.ms), medie = iuti.length && (iuti.reduce((n, q) => n + q.raspuns.ms, 0) / iuti.length / 1000).toLocaleString("ro-RO", { maximumFractionDigits: 1 });
  const randuri = [["Răspunsuri bune", `${bune.length} din ${J.runda.length}`, J.puncte - J.bonus - J.viteza],
    ...(J.viteza ? [["Viteză", medie ? `${medie} s pe verb, în medie` : "", J.viteza, "e-timp"]] : []),
    ["Vieți rămase", capat ? `${J.vieti} × ${bonusulVietii(J.nivel)}` : "niciuna", J.bonus], ["Cel mai lung șir", `${J.sirMax} la rând`],
    ...(puteriFolosite() ? [["Puteri folosite", puteriFolosite(), null, "e-puteri"]] : [])];
  return `<div class="vrb vrb-gata">
    <header class="vrb-final">
      <div class="vrb-total${capat ? "" : " is-pierdut"}" role="img" aria-label="${cuDe(J.puncte)}">
        <div class="vrb-mascota"></div>
        <span class="vrb-inimi" aria-hidden="true">${inimi(J.vieti)}</span>
        <b class="joc-contor">${contorHtml(J.puncte)}</b><small>${countNoun(J.puncte, "punct", "puncte").replace(/^\d+ /, "")} · ${esc(NIVELURI[J.nivel].nume)}</small>
      </div>
      <div>
        <h1 class="vrb-titlu">${titlu}</h1>
        <p class="vrb-sub">${J.recordNou ? `<b class="vrb-recordnou">Record nou ${laNivel}!</b> Cel vechi era ${cuDe(J.recordVechi)}.`
          : J.recordVechi == null ? `E prima ta rundă ${laNivel}.` : `Recordul tău ${laNivel}: ${cuDe(J.recordVechi)}.`}</p>
        ${concluziaHtml()}
        <dl class="vrb-socoteala">${randuri.map(([ce, cat, p, cls]) => `<div${cls ? ` class="${cls}"` : ""}><dt>${ce}</dt><dd>${cat}</dd><dd>${p == null ? "" : `+${p}`}</dd></div>`).join("")}</dl>
        <div class="vrb-final__acte">
          <button type="button" class="tgame-btn tgame-btn--primary" data-vrb="porneste">Încă o rundă</button>
          ${altul ? `<button type="button" class="tgame-btn" data-vrb="nivel" data-v="${altul}">${altul > J.nivel ? "Treci la" : "Încearcă la"} ${NIVELURI[altul].nume}</button>` : ""}
          <button type="button" class="tgame-btn" data-vrb="acasa">Schimbă runda</button>
        </div>
        ${salvareHtml()}
        ${rezervorulHtml()}
        ${bune.length === J.runda.length || rezervorulRundei().piese ? RASPLATA : ""}${ALBUM}
      </div>
    </header>
    ${hartaHtml()}
    ${gresite.length ? `<section class="vrb-lista"><h2 class="tgame-cfg-lab">De reținut (${gresite.length})</h2><ul>${gresite.map(recapHtml).join("")}</ul></section>` : ""}
    ${bune.length ? `<details class="vrb-lista"><summary class="tgame-cfg-lab">Răspunsurile bune (${bune.length})</summary><ul>${bune.map(recapHtml).join("")}</ul></details>` : ""}
  </div>`;
}

// ---------- „semnalează o greșeală” ----------

function intreabaCeNuEBine(id) {
  const q = J.runda.find((x) => x.id === id);
  if (!q || J.semnalate.has(id)) return;
  const r = q.raspuns || {};
  cereSemnalarea(root, {
    titlu: `Ce nu e în regulă la „${r.forma || q.forma}”?`,
    exemplu: "de pildă: și a doua variantă se potrivește, fiindcă…",
    trimite: (motiv) => semnaleazaVerbul(id, motiv, r.ales ? numeleFormei(r.ales.cod) : null),
    gata: () => {
      J.semnalate.add(id);
      root.querySelectorAll(`[data-vrb="semnaleaza"][data-id="${id}"]`).forEach((b) => { b.outerHTML = semnalareHtml(q); });
      incapeIar();
    },
  });
}

// ---------- evenimente ----------

async function ieseDinRunda() {
  if (await confirmDialog(...IESIRE)) location.hash = "#jocuri";
}

function peApasare(e) {
  const p = e.target.closest("button[data-put]");
  if (p && root.contains(p)) return void folosestePuterea_(p.dataset.put);
  const b = e.target.closest("[data-vrb]");
  if (!b || !root.contains(b)) return;
  switch (b.dataset.vrb) {
    case "porneste": return void pornesteRunda();
    case "reia": return void continuaRunda();
    case "nivel":
      J.ales = Number(b.dataset.v);
      J.persoane = false; // nivelul de alături e mereu unul fără bifă
      asazaNivelul();
      tineAlegerile();
      return void pornesteRunda();
    case "acasa": return mergiLa(2); // „Schimbă runda”: direct acolo unde se alege
    case "pas": return b.dataset.v === "1" && pasulDinIstorie() === 2 ? history.back() : mergiLa(Number(b.dataset.v));
    case "cum": return void import("./joc-verb-cum.js").then((m) => { if (b.isConnected) m.arataCum(root, { inimi: inimi(2), proba: arataProba }); })
      .catch((e) => console.warn("cum se joacă:", e.message));
    case "proba": case "proba-iar":
      arataProba(b.dataset.vrb === "proba" ? Number(b.dataset.i) : null);
      return (root.querySelector('.vrb-proba [data-vrb="proba-iar"]') || root.querySelector(".vrb-proba__loc")).focus({ preventScroll: true }); // butonul apăsat nu mai e
    case "alege": return void raspunde(Number(b.dataset.i));
    case "urmatorul": return maiDeparte();
    case "stai": return stai();
    case "semnaleaza": stai(); return intreabaCeNuEBine(Number(b.dataset.id));
    case "cont": return intoarceAiciDupaConectare(); // legătura își vede de drum
    case "iesire":
      if (!raspunse().length || J.ecran === "zbor") return; // nimic de pierdut: merge legătura
      e.preventDefault();
      if (eIncheiata()) return maiDeparte(); // runda s-a încheiat: întâi punctele
      stai();
      return void ieseDinRunda();
    default: return;
  }
}

const tineAlegerile = () => punLocal(CHEIE_ALEGERI, { tema: J.tema, nivel: J.ales, persoane: J.persoane, ceas: J.ceas });

/* O alegere din „Pregătește runda”: se schimbă pe loc explicațiile și rezumatul. */
function peAlegere(e) {
  const ce = /^vrb-(nivel|persoane|tema|ceas)$/.exec(e.target.name || "")?.[1];
  if (!ce) return;
  if (ce === "persoane") J.persoane = e.target.checked;
  else if (ce === "tema") J.tema = e.target.value || null;
  else J[ce === "nivel" ? "ales" : "ceas"] = Number(e.target.value);
  asazaNivelul();
  tineAlegerile();
  subPornire();
}

/* 1–4 alege varianta, Enter merge mai departe. */
function peTasta(e) {
  if (J.ecran !== "joc" || !root?.querySelector(".vrb-joc") || e.ctrlKey || e.altKey || e.metaKey) return;
  if (document.querySelector("dialog[open], .confirm-modal") || scrieAltundeva(e, root)) return;
  // Enter ținut apăsat ar sări peste verdict, pe care nu l-a citit încă nimeni.
  if (e.repeat) { if (e.key === "Enter") e.preventDefault(); return; }
  const raspuns = J.runda[J.loc]?.raspuns;
  if (e.key === "Enter" && raspuns) {
    if (e.target.closest?.('a, [data-vrb]:not([data-vrb="urmatorul"])')) return; // Enter pe alt buton e al lui
    e.preventDefault();
    return maiDeparte();
  }
  if (raspuns || !/^[1-4]$/.test(e.key)) return;
  e.preventDefault();
  raspunde(Number(e.key) - 1);
}

function leagaEvenimente() {
  addEventListener("popstate", dinIstorie);
  leagaPortile(root); // vârtejul din porți, înclinarea și luciul de sub cursor ori deget (joc-verb-porti.js)
  root.addEventListener("click", peApasare);
  root.addEventListener("change", peAlegere);
  document.addEventListener("keydown", peTasta);
}
