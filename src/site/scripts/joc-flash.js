// =========================================================
// FLASHGAME (Teste → Clasa a 8-a → bila „Jocuri” → FlashGame).
//
// O rundă = 10 întrebări, de trei feluri:
//   grilă       – alegi varianta corectă din patru;
//   completare  – scrii cuvântul care lipsește, chiar în propoziție;
//   intrusul    – trei variante se potrivesc, una nu: pe aceea o elimini.
// Zece puncte pentru fiecare răspuns corect, deci punctajul final e din 100.
//
// ÎNTREBĂRILE SPECIALE (0151): cel mult două de rundă, printre cele zece, mai grele. Una nimerită
// aduce BONUS puncte peste sută; una greșită nu schimbă nimic: nici punctajul, nici șirul, nici runda
// fără greșeală. Vin cu anunț, pagina se face mov, iar în baterie au locul lor, ca stele.
//
// SCÂNTEILE (0154): la un răspuns bun, timpul rămas se face scântei, până la 10 de întrebare la cronometrul
// cel mai scurt. Intră în punctaj și în record, iar în cont se strâng într-un borcan: la 100, o piesă pentru
// album, chiar dacă runda a avut greșeli (joc-rezervor.js). Le socotește serverul, care măsoară și el timpul.
//
// PORNIREA are două ecrane, fiecare cât să încapă fără derulare (J.pas): 1, „De unul singur” și „Cu colegii” (un cod
// ori o cameră nouă, joc-camera-usa.js); 2, „Alege runda”: tema și cronometrul, ori raftul. Al doilea are locul lui
// în istoria browserului (`fls: 2`), ca „Înapoi” de pe telefon să ducă la primul, nu afară din joc. Explicațiile
// lungi stau în „Cum se joacă” (joc-flash-cum.js).
//
// TEXTELE STUDIATE (0152): pe al doilea ecran de pornire e raftul lor. Elevul citește prezentarea unui text,
// apoi joacă o rundă numai despre el (J.text). La orice întrebare despre un text se poate deschide
// prezentarea: fără cronometru, și înainte de răspuns; cu cronometru, numai după. joc-flash-text.js.
//
// CINE CORECTEAZĂ: serverul (flash_da, cu cont; flash_raspuns, fără). Întrebările vin fără răspunsuri,
// iar numerele lor sunt cifrate (0169), deci în pagină nu e nimic de găsit înainte de a răspunde.
//
// CE SE ȚINE MINTE. Cu cont de elev, fiecare rundă terminată rămâne în cont, cu
// punctajul scris de server (jocuri_runde, 0143): de acolo vin și recordurile, pe
// orice dispozitiv. Elevul le vede la Comunitate → Jocuri, profesorul pe ale tuturor.
// Fără cont, recordul și ultimele întrebări jucate stau numai în browser.
//
// CE NU SE PIERDE (0169, joc-tura.js): o rundă întreruptă se poate continua o zi, de pe ecranul de pornire
// (J.neterminata); o întrebare greșită se întoarce, din două în două runde, până o știi de trei ori la rând; o dată
// pe rundă, cronometrul te așteaptă un minut, cât pagina stă ascunsă; cuvântul scris și netrimis pleacă singur când
// trece timpul. Întrebarea la care se reia runda pornește cu tot timpul ei, dar nu mai aduce scântei.
//
// DESENUL e de bandă desenată: fiecare răspuns bun aduce un fulger, care trece prin variantă
// și încarcă o celulă a bateriei, cu zgomot de curent. Intrusul nimerit se rupe în două.
// Cronometrul e un fitil. La fiecare răspuns se strigă ceva („Haț!”, „Wow!”…), tot mai tare cu
// cât sunt mai multe răspunsuri bune la rând: joc-strigate.js.
//
// MAI DEPARTE se merge singur după un răspuns bun; „Stai puțin” oprește, ca să poți citi explicația.
// După unul greșit, jocul așteaptă, ca și la cine a cerut mai puțină mișcare.
//
// MASCOTA (joc-mascota.js): în rundă stă lângă foaie ori, pe ecran îngust, se uită peste marginea ei; tot ea
// trimite fulgerul.
// Muzica prinde câte un instrument la 3, la 5 și la 8 răspunsuri bune la rând.
//
// PUTERI (0155, joc-puteri.js): tot la 3, la 5 și la 8 la rând vine câte una: 50:50 (fulgerul arde două
// variante greșite), timpul înghețat (fitilul stă zece secunde) și scutul, care la prima greșeală dă a doua
// încercare, fără să spună răspunsul. Fără cronometru, în loc de timp vine încă un 50:50. Stau în bara de sus.
//
// Stilurile: joc-flash.css. Ecranul cu toate jocurile: jocuri.js.
// =========================================================
import { aduRunda, verificaRaspuns, semnaleazaIntrebarea, aduTextele } from "../../shared/scripts/flash-repo.js";
import { jocurileMele, TEME_FLASH, TEME_FLASH_12 } from "../../shared/scripts/jocuri-repo.js";
import { puncteViteza, anuntaIntrebarea, rezervorDeProba, REZERVOR, INTRA_DE_LA } from "../../shared/scripts/joc-viteza.js";
import { piesePeRunda } from "../../shared/scripts/puzzle-repo.js";
import { puterePrag, felurile, folosestePuterea, jumatateFlash, incercareFlash, INGHETAT } from "../../shared/scripts/puteri-repo.js";
import { rundaNeterminata, reiaRunda, caIntrebari, verdictulFlash } from "../../shared/scripts/runda-repo.js";
import { iaLocal, punLocal, isLoggedIn, isAdmin } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { showToast } from "../../shared/scripts/toast.js";
import { confirmDialog } from "../../shared/scripts/confirm.js";
import { plural, countNoun } from "../../shared/scripts/format.js";
import { inRunda, incape, incapeIar, treptele } from "./joc-incape.js";
import { esc, calm, aduSus, arataJos, scrieAltundeva, amesteca, confetti, urcaCifra, cereSemnalarea, arataAlbumul, ALBUM, RASPLATA } from "./joc-comun.js";
import { efect, fanfara, muzica, intensitate, butoaneSunet, pregatesteSunetul, deblocheazaSunetul, subApa } from "./joc-sunet.js";
import { butonSetari, ecran } from "./joc-ecran.js";
import { poza, vibreaza } from "./joc-simt.js";
import { lumina, mijlocul, trasneste, curentMic, instrumente, chipul, greseala, lovitura, vorbaPunctajului, laSfarsit } from "./joc-flash-simt.js";
import { eticheta } from "./joc-flash-eticheta.js";
import { cuLamuriri } from "./joc-lamuriri.js";
import { plutesc, pocneste } from "./joc-flash-baloane.js";
import { faMascota } from "./joc-mascota.js";
import { raftHtml, citeste, CARTE } from "./joc-flash-text.js";
import { rezervorHtml, arataRezervorul, umpleRezervorul, curge, drumulHtml } from "./joc-rezervor.js";
import { tineEcranul, pauzaLaAscundere, rundaTinuta, tineRunda, uitaRunda, reiaHtml, greselileDeAici, spuneNesalvata, NESALVATA, IESIRE, pasulRundei, inapoiInRunda, pauzaAjunsa } from "./joc-tura.js";
import { puteriHtml, arataPuterile, vinePuterea, stinge, scutul, ingheata, dezgheata, NUME as NUME_PUTERI } from "./joc-puteri.js";

const fara = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

const PUNCTE = 10;
const BONUS = 20;    // de întrebare specială; aceeași cifră e în bază (flash_raspunde)
const SINGUR = 3400; // ms până la întrebarea următoare, după un răspuns bun; un strigăt lung mai cere puțin
const CHEIE_RECORD = "flash:record";   // { toate: 90, gramatica: 100, "text:oracolul": 80, … }
const CHEIE_ALEGERI = "flash:alegeri"; // { domeniu, ceas }
const CHEIE_VAZUTE = "flash:vazute";   // id-uri, de la cea mai veche la cea mai nouă
const CATE_VAZUTE = 500;               // peste atâtea, cele mai vechi pot reveni

const NUME_DOMENIU = { gramatica: "Gramatică", narativ: "Textul narativ", liric: "Textul liric", dramatic: "Textul dramatic", nonliterar: "Textul nonliterar", redactare: "Redactare",
  ...Object.fromEntries(TEME_FLASH_12.filter((t) => t.key !== "liceu").map((t) => [t.key, t.nume])) };

/* Clasa paginii (0160): la a 12-a, alte teme, fără raftul cu texte, iar alegerile se țin minte separat. */
let TEME = TEME_FLASH;
const cheiaAlegerilor = () => (J.clasa === 12 ? `${CHEIE_ALEGERI}:12` : CHEIE_ALEGERI);

/** Felurile de întrebări. */
const FELURI = {
  grila: { nume: "Grilă", indemn: "Alege varianta corectă.", scurt: "o variantă corectă din patru",
    desen: `<i></i><i></i><i></i><i></i>` },
  completare: { nume: "Completare", indemn: "Scrie cuvântul care lipsește.", scurt: "un singur cuvânt lipsește",
    desen: `cuv<u><span>â</span></u>nt` },
  intrus: { nume: "Intrusul", indemn: "Trei variante se potrivesc, una nu. Apasă pe cea pe care o elimini.", scurt: "elimini varianta care nu se potrivește",
    desen: `<i></i><i></i><i class="x"></i><i></i>` },
  adevarat: { nume: "Adevărat sau fals", indemn: "Citește afirmația. Este adevărată sau falsă?", scurt: "hotărăști dacă afirmația e adevărată",
    desen: `<i></i><i class="x"></i>` },
};
const FULGER = `<svg viewBox="0 0 60 96" aria-hidden="true"><path d="M36 3 6 54h19l-7 39 37-55H35L47 3z" fill="#fff27a" stroke="#1a1033" stroke-width="7" stroke-linejoin="round"/></svg>`;

const CEASURI = [
  { s: 0, nume: "Fără", scurt: "Fără cronometru" },
  { s: 45, nume: "45 s", scurt: "45 s" },
  { s: 25, nume: "25 s", scurt: "25 s" },
];

const BRAVO = ["Corect!", "Exact!", "Așa e!", "Foarte bine!"];
const SCANTEIE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.6 7.1 7.4 3.4-7.4 3.4L12 22.5l-2.6-7.1L2 12l7.4-3.4z"/></svg>`;
const STEA = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3.5L24.7 14.5L36.6 15.6L27.6 23.5L30.3 35.2L20 29L9.7 35.2L12.4 23.5L3.4 15.6L15.3 14.5z"/></svg>`;

/* Strigătele (joc-strigate.js) vin cât stă jucătorul pe ecranul de pornire; vocea lor (joc-voce.js), abia
   după ce a început runda. */
let strigate = null, voce = null;

let root = null;
let legat = false;
const J = {
  ecran: "start",      // start | incarc | eroare | joc | gata
  pas: 1,              // ecranul de pornire: 1 = „De unul singur” și „Cu colegii”, 2 = „Alege runda”
  fila: "teme",        // în al doilea: teme | raft
  clasa: 8,            // clasa paginii: 8 ori 12 (0160)
  domeniu: null,
  text: null,          // textul studiat despre care e toată runda; null = runda e din `domeniu`
  texte: null,         // textele de pe raft; null = încă se aduc
  ceas: 0,
  runda: [],           // întrebările, fiecare cu `ordine` (variantele amestecate) și `raspuns`
  id: null,            // runda din cont; null = nu se salvează
  final: null,         // ce a scris serverul la sfârșit: { punctaj, corecte, record de dinainte }
  loc: 0,
  seVerifica: false,
  bilet: 0,            // a câta rundă cerută: un răspuns întârziat al alteia nu se mai ia în seamă
  ramas: 0,            // milisecunde rămase la întrebarea de acum
  deLa: 0,             // de când se numără timpul ei, și fără cronometru
  anuntat: null,       // i s-a spus și serverului că e pe ecran (numai la o rundă din cont)
  anunt: null,         // ceasul unei întrebări speciale pornește după ce trece anunțul
  tic: null,
  singur: null,        // trecerea automată la întrebarea următoare
  puteri: { j: 0, t: 0, s: 0 }, // câte are (0155); ce s-a folosit stă pe întrebare: ascunse, inghetat, incercata
  cerePutere: false,
  ingheatDe: 0, dezgheata: null, // de când stă fitilul înghețat și când se topește
  semnalate: new Set(),
  recordNou: false,
  pauza: false,        // cronometrul a așteptat deja o dată, cât pagina era ascunsă
  neterminata: null,   // runda întreruptă: { id (din cont) ori date (din browser), tema, ceas, raspunse, total }
  deCe: "",            // ecranul „eroare”: "" = n-au venit întrebările; reia = nici runda întreruptă; incheiata = nu mai poate continua
};

// ---------- intrarea și ieșirea (le cheamă jocuri.js) ----------

export function initJocFlash(mountEl, cat = null) {
  root = mountEl;
  if (!legat) { leagaEvenimente(); legat = true; }
  const clasa = cat?.slug === "clasa-12" ? 12 : 8;
  // Pagina se redesenează și când se află cine e conectat: runda începută rămâne.
  if (J.ecran === "joc" && J.clasa === clasa && root.querySelector(".fls-joc")) return;
  J.clasa = clasa;
  TEME = clasa === 12 ? TEME_FLASH_12 : TEME_FLASH;
  const tinute = iaLocal(cheiaAlegerilor(), {}) || {};
  J.domeniu = TEME.some((d) => d.key === tinute.domeniu) ? tinute.domeniu : TEME[0].key;
  J.ceas = CEASURI.some((c) => c.s === tinute.ceas) ? tinute.ceas : 0;
  J.ecran = "start";
  J.pas = pasulDinIstorie();
  J.text = null;
  pregatesteSunetul("flash");
  J.neterminata = null;
  deseneaza();
  aduRecordurile();
  aduNeterminata();
  J.texte = null;
  // Raftul: la gimnaziu, textele studiate (clasele 5–8); la liceu, operele (clasele 9–12, 0164).
  aduTextele().then((t) => { if (J.clasa !== clasa) return; J.texte = t.filter((x) => (x.clasa > 8) === (clasa === 12)); puneRaftul(); punePornirea(); });
  import("./joc-strigate.js").then((m) => { strigate = m; }).catch((e) => console.warn("strigătele:", e.message));
}

export function plecDinFlash() {
  opresteCeasul();
  opresteGheata();
  tineEcranul(false);
  lumina(false);
  clearTimeout(J.singur);
  strigate?.stingeStrigatul();
  voce?.opresteVocile();
  muzica(null);
  mascota?.opreste(); mascota = null;
  J.bilet += 1;
  J.ecran = "start";
  J.pas = 1; J.fila = "teme";
  J.text = null;
  J.runda = [];
  inRunda(false);
}

// ---------- recordurile ----------

const cuCont = () => isLoggedIn() && !isAdmin(); // numai elevilor li se salvează rundele

/* Recordurile contului, pe teme. undefined = încă se aduc; null = fără cont ori nu
   s-au putut aduce, și atunci rămân cele din browser. */
let alContului;
let borcan = { are: 0, din: REZERVOR.flashgame }; // câte scântei s-au strâns în cont
const dinBrowser = () => iaLocal(CHEIE_RECORD, {}) || {};
/* Din ce e runda: cum o știu serverul și recordurile. null = din toate. */
const temaRundei = () => (J.text ? `text:${J.text}` : J.domeniu);
const recorduri = () => alContului || dinBrowser();
const recordulTemei = () => recorduri()[temaRundei() || "toate"] ?? null;

async function aduRecordurile() {
  const mele = cuCont() ? await jocurileMele() : null;
  alContului = mele && (mele.flashgame?.recorduri || {});
  if (mele?.flashgame) borcan = mele.flashgame.rezervor;
  if (J.ecran === "start") arataRezervorul(root, borcan);
  const loc = J.ecran === "start" && root.querySelector(".fls-record");
  if (loc) loc.innerHTML = subPornireHtml();
  puneRaftul();
}

// ---------- textele studiate ----------

/* Raftul, pe al doilea ecran de pornire. Se umple din nou când vin textele ori recordurile, cu el derulat unde era. */
function puneRaftul() {
  const loc = J.ecran === "start" && root.querySelector(".fls-raft");
  if (!loc) return;
  const unde = loc.querySelector("ul")?.scrollLeft || 0;
  loc.innerHTML = !J.texte ? `<p role="status">Se aduc prezentările…</p>`
    : raftHtml(J.texte, recorduri()) || `<p role="status">N-am putut aduce prezentările. Verifică internetul și deschide jocul din nou.</p>`;
  const ul = loc.querySelector("ul");
  if (ul) ul.scrollLeft = unde;
}

const titlulTextului = (slug) => J.texte?.find((t) => t.slug === slug)?.titlu || J.runda.find((q) => q.text === slug)?.tema || "Text studiat";

/* Prezentarea unui text. De la o întrebare la care nu s-a răspuns, drumul duce înapoi la ea; din altă
   parte, la o rundă despre text. */
function deschideTextul(slug) {
  const laIntrebare = J.ecran === "joc";
  const jos = () => (laIntrebare ? `<button type="button" class="tgame-btn tgame-btn--primary" data-flt="inchide">Înapoi la întrebare</button>`
    : `<div class="tgame-chips" role="group" aria-label="Cronometru la fiecare întrebare">${pastile(CEASURI.map((c) => ({ s: c.s, nume: c.scurt })), "ceas", J.ceas, (c) => c.s, "flt")}</div>
      <button type="button" class="tgame-btn tgame-btn--primary" data-flt="joaca">Joacă o rundă despre ${J.clasa === 12 ? "această operă" : "acest text"}</button>`);
  citeste(root.closest("main") || document.body, slug, {
    titlu: titlulTextului(slug), jos: jos(),
    laClic(ce, v) {
      if (ce === "ceas") { J.ceas = Number(v); tineAlegerile(); return jos(); }
      if (ce !== "joaca") return false;
      J.text = slug;
      pornesteRunda();
      return true;
    },
    laInchidere() {
      if (J.ecran === "joc") return void campulGata();
      if (J.ecran !== "start") return;
      puneRaftul(); // poate a citit-o până la capăt
      root.querySelector(`.fls-coperta[data-v="${slug}"]`)?.focus({ preventScroll: true });
    },
  });
}

/* Butonul care deschide prezentarea textului despre care e întrebarea. */
const butonulTextului = (q) => `<button type="button" class="fls-citeste" data-fls="text" data-v="${esc(q.text)}">${CARTE}Citește prezentarea</button>`;

/** Pentru cartonașul din „Jocuri”: recordul, ca HTML, ori "" dacă n-a jucat încă.
 *  Câte runde a jucat se știe numai din cont. */
export async function bilantFlash() {
  const mele = cuCont() ? await jocurileMele() : null;
  const f = mele?.flashgame;
  const record = mele ? f?.record : Math.max(...Object.values(dinBrowser()).filter((n) => Number.isFinite(n)));
  if (!Number.isFinite(record)) return "";
  return `Recordul tău: <b>${countNoun(record, "punct", "puncte")}</b>${f ? ` · ${countNoun(f.runde, "rundă", "runde")}` : ""}`;
}

// ---------- socoteli ----------

/* Cele zece obișnuite: din ele se face punctajul. */
const obisnuite = () => J.runda.filter((q) => !q.special);
const bune = (lista = obisnuite()) => lista.filter((q) => q.raspuns?.bun).length;
const bonus = () => bune(J.runda.filter((q) => q.special)) * BONUS;
/* Câte răspunsuri bune la rând, cu tot cu cel de acum. O greșeală o ia de la capăt, dar nu una la o
   întrebare specială. */
const sirul = () => J.runda.slice(0, J.loc + 1).reduce((n, q) => (q.raspuns?.bun ? n + 1 : q.special ? n : 0), 0);
/* Câte greșeli la rând, cu tot cu cea de acum (cele speciale nu se socotesc): după câteva, vine mai des
   un mesaj ironic, ca să mai destindă. */
const greselile = () => { let n = 0; for (let i = J.loc; i >= 0; i--) { const q = J.runda[i]; if (q.special) continue; if (!q.raspuns || q.raspuns.bun) break; n++; } return n; };
/* Zece puncte de întrebare. Dacă din tema aleasă au rămas sub zece întrebări
   active, runda e mai scurtă, dar punctajul se dă tot din 100. */
const punctaj = () => obisnuite().length === 10 ? bune() * PUNCTE : Math.round((bune() / obisnuite().length) * 100);
/* Scânteile: timpul rămas la răspunsurile bune. */
const scanteile = () => J.runda.reduce((n, q) => n + (q.raspuns?.viteza || 0), 0);
const cuBonus = () => punctaj() + bonus() + scanteile(); // recordul se ține cu tot cu ele
/* Fără nicio greșeală: tot punctajul, fără ajutorul scutului. */
const perfecta = () => punctaj() === 100 && !J.runda.some((q) => q.raspuns?.scut);
/* La o întrebare specială e de gândit mai mult: 70 de secunde în loc de 45, 40 în loc de 25. */
const secunde = (q) => (q?.special ? Math.round((J.ceas * 1.6) / 10) * 10 : J.ceas);
/* A câta dintre cele zece e întrebarea de pe ecran. */
const aCata = () => J.runda.slice(0, J.loc + 1).filter((q) => !q.special).length;

const tineAlegerile = () => punLocal(cheiaAlegerilor(), { domeniu: J.domeniu, ceas: J.ceas });

/* {cuvânt} din enunț = cuvântul subliniat la care se referă întrebarea. */
/* [[fragment]] = un text citat (la liceu, 0160): în enunț, pe rândul lui, deasupra întrebării; în variante, cursiv. */
const text = (t) => esc(t).replace(/\{([^{}]+)\}/g, "<u>$1</u>").replace(/\[\[([\s\S]+?)\]\]/g, '<i class="fls-pasaj">$1</i>');

function tineMinteVazuta(id) {
  const vazute = (iaLocal(CHEIE_VAZUTE, []) || []).filter((x) => x !== id);
  vazute.push(id);
  punLocal(CHEIE_VAZUTE, vazute.slice(-CATE_VAZUTE));
}

// ---------- runda ----------

/* Se stinge ce mergea și se golește tabla: de aici pornește și runda nouă, și cea continuată. */
function pregatesteRunda() {
  const bilet = ++J.bilet;
  opresteCeasul();
  opresteGheata();
  clearTimeout(J.singur);
  efect("pornit");
  intensitate(1);
  muzica("flash");
  Object.assign(J, { ecran: "incarc", deCe: "", puteri: { j: 0, t: 0, s: 0 }, cerePutere: false, id: null, final: null, loc: 0, seVerifica: false, recordNou: false, pauza: false, duPauza: null });
  deseneaza();
  return bilet;
}
function nuMerge(deCe = "") {
  J.ecran = "eroare";
  J.deCe = deCe;
  muzica(null);
  deseneaza();
}
function intraInRunda(bilet) {
  J.ecran = "joc";
  J.neterminata = null;
  pasulRundei("fls");
  deseneaza();
  if (cuCont() && !J.id) spuneNesalvata();
  // Vocea strigătelor: abia acum, cu prima întrebare pe ecran, ca nimic să nu aștepte după ea.
  import("./joc-voce.js").then((m) => { voce = m; if (bilet === J.bilet) m.pregatesteVocile(); }).catch((e) => console.warn("vocea:", e.message));
}
const cuOrdine = (q) => ({ ...q, ordine: q.tip === "adevarat" ? [0, 1] : q.variante ? amesteca(q.variante.map((_, i) => i)) : null, raspuns: null });

async function pornesteRunda() {
  const bilet = pregatesteRunda();
  const noua = await aduRunda(temaRundei(), iaLocal(CHEIE_VAZUTE, []) || [], J.ceas, cuCont() ? [] : greseli().deReluat());
  if (bilet !== J.bilet) return;
  if (!noua?.intrebari.length) return nuMerge();
  J.runda = noua.intrebari.map(cuOrdine);
  J.id = noua.id;
  intraInRunda(bilet);
}

// ---------- runda întreruptă ----------

const cheieJoc = () => (J.clasa === 12 ? "flash12" : "flash8");
const greseli = () => greselileDeAici(cheieJoc()); // greșelile care se întorc, fără cont

async function aduNeterminata() {
  const { clasa } = J, dinCont = cuCont() ? await rundaNeterminata("flashgame", clasa) : null;
  if (J.clasa !== clasa || J.ecran !== "start") return;
  const deAici = rundaTinuta(cheieJoc());
  J.neterminata = dinCont ? { id: dinCont.runda, tema: dinCont.tema, ceas: dinCont.ceas, raspunse: dinCont.raspunse, total: dinCont.total }
    : deAici ? { date: deAici, tema: deAici.tema, ceas: deAici.ceas, raspunse: deAici.loc, total: deAici.runda.length } : null;
  if (J.neterminata) punePornirea();
}

/* Tot ce știa runda întreruptă se pune la loc, iar întrebarea la care a rămas pornește din nou. */
async function continuaRunda() {
  const n = J.neterminata;
  if (!n) return pornesteRunda();
  const bilet = pregatesteRunda(), r = n.id ? await reiaRunda(n.id) : n.date;
  if (bilet !== J.bilet) return;
  if (!r) return nuMerge("reia");
  if (r.error) { J.neterminata = null; return nuMerge("incheiata"); }
  J.text = r.tema?.startsWith("text:") ? r.tema.slice(5) : null;
  if (!J.text) J.domeniu = TEME.some((d) => d.key === r.tema) ? r.tema : TEME[0].key;
  Object.assign(J, { ceas: r.ceas, puteri: r.puteri, pauza: !!r.pauza });
  if (n.id) {
    J.id = r.runda;
    J.loc = r.loc - 1; // baza numără de la 1
    J.runda = caIntrebari(r.intrebari).map(cuOrdine);
    for (const v of r.raspunsuri) {
      const q = J.runda[v.loc - 1], d = verdictulFlash(v), scris = q.tip === "completare";
      q.raspuns = { ...d, viteza: d.viteza ?? 0, i: scris || d.trimis === "" ? null : Number(d.trimis), scris: scris ? d.trimis : "", expirat: d.trimis === "" };
      if (v.pj) q.ascunse = v.pj; // puterile folosite până atunci, pentru lista de la final
      if (v.pt != null) q.inghetat = true;
    }
    const acum = J.runda[J.loc];
    if (r.ascunse?.length) acum.ascunse = r.ascunse;
    if (r.incercat != null) { acum.incercata = r.incercat; if (acum.tip === "completare") acum.incercataScris = r.incercat; }
  } else {
    J.runda = r.runda;
    J.loc = r.loc;
  }
  J.runda[J.loc].reluata = true;
  intraInRunda(bilet);
  showToast("Continui de unde ai rămas. Întrebarea aceasta nu mai aduce scântei.", { duration: 4500 });
}

/* Butonul de pornire de pe primul ecran, ori „Continui runda de adineauri?”, dacă a rămas una. */
function punePornirea() {
  const loc = J.ecran === "start" && root.querySelector(".fls-pornit");
  if (loc) loc.innerHTML = pornitHtml();
}

/** `i`: numărul variantei apăsate; `scris`: cuvântul, la completare. */
async function raspunde({ i = null, scris = "", expirat = false }) {
  const q = J.runda[J.loc];
  if (J.ecran !== "joc" || !q || q.raspuns || J.seVerifica) return;
  if (i != null && (q.ascunse?.includes(i) || String(i) === q.incercata)) return; // stinsă de 50:50 ori încercată deja
  if (q.tip === "completare" && !expirat && q.incercata != null && scris.trim() === q.incercata) {
    // același cuvânt ca la prima încercare: nu se trimite din nou
    const c = root.querySelector(".fls-card");
    c?.classList.remove("tgame-shake"); void c?.offsetWidth; c?.classList.add("tgame-shake");
    return;
  }
  J.seVerifica = true;
  // secundele înghețate nu se socotesc
  const ms = J.deLa ? Math.round(performance.now() - J.deLa - (J.ingheatDe ? performance.now() - J.ingheatDe : 0)) : 0;
  opresteCeasul();
  opresteGheata();
  const card = root.querySelector(".fls-card");
  card?.classList.add("is-verific");
  card?.querySelector(`[data-i="${i}"]`)?.classList.add("opt-picked");
  const bilet = J.bilet;
  // Timpul a trecut cu un cuvânt scris: pleacă și el. Nu și cel încercat deja, cu scutul.
  const trimis = q.tip === "completare" ? (expirat && scris.trim() === q.incercata ? "" : scris.trim()) : expirat ? "" : String(i);
  // Fără cont, cu scutul pregătit: întâi se întreabă numai dacă e bine, fără să se afle răspunsul.
  if (!J.id && J.puteri.s > 0 && !q.special && q.tip !== "adevarat" && trimis && !expirat && q.incercata == null) {
    const bun = await incercareFlash(q.id, trimis);
    if (bilet !== J.bilet) return;
    if (bun === false) {
      J.puteri = { ...J.puteri, s: J.puteri.s - 1 };
      return primaIncercare(q, i, scris, trimis);
    }
  }
  await Promise.race([J.anuntat, new Promise((gata) => setTimeout(gata, 1500))]); // întâi să afle că a apărut
  await pauzaAjunsa(J);
  if (bilet !== J.bilet) return;
  const v = await verificaRaspuns(q.id, trimis, J.id, ms, true, expirat && !!trimis);
  if (bilet !== J.bilet) return;
  J.seVerifica = false;
  if (v?.incheiata) { J.neterminata = null; return nuMerge("incheiata"); }
  if (v?.incearca) {
    if (v.puteri) J.puteri = v.puteri;
    return primaIncercare(q, i, scris, trimis);
  }
  if (!v) {
    card?.classList.remove("is-verific");
    card?.querySelector(".opt-picked")?.classList.remove("opt-picked");
    // Dacă timpul a trecut, nu mai e nimic de apăsat pe foaie: se retrimite din mesaj.
    showToast("N-am putut verifica răspunsul: nu merge netul.", expirat ? { kind: "error", duration: 60000, action: { label: "Mai încearcă", onClick: () => { if (bilet === J.bilet && J.runda[J.loc] === q) raspunde({ scris, expirat }); } } } : { kind: "error", duration: 5000 });
    if (J.ramas > 0) pornesteCeasul(J.ramas);
    return;
  }
  /* Contează răspunsul scris în cont. E altul decât cel de acum numai dacă netul a
     înghițit verdictul celui dintâi, iar elevul a încercat apoi altceva. */
  if (v.trimis !== trimis) {
    expirat = v.trimis === "";
    if (q.tip === "completare") scris = v.trimis; else i = expirat ? null : Number(v.trimis);
  }
  const scut = v.salvat ? v.scut : q.incercata != null; // a doua încercare: fără scântei
  q.raspuns = { ...v, i, scris: scris.trim(), expirat, scut, viteza: v.viteza ?? (v.bun && !scut && !expirat && !q.reluata ? puncteViteza("flashgame", J.ceas, ms, q.special) : 0) };
  if (v.salvat) { if (v.puteri) J.puteri = v.puteri; }
  else {
    // fără cont, aceeași regulă ca în bază: la 3, la 5 și la 8 la rând vine câte o putere
    q.raspuns.putere = v.bun ? puterePrag("flashgame", J.ceas, 4, sirul()) : null;
    if (q.raspuns.putere) J.puteri = { ...J.puteri, [q.raspuns.putere]: J.puteri[q.raspuns.putere] + 1 };
  }
  if (v.final) J.final = v.final;
  tineMinteVazuta(q.id);
  if (!J.id) { // ce ar ține baza, ține browserul
    if (!cuCont()) greseli().noteaza(q.id, v.bun, J.runda.filter((x) => x.raspuns).length === 1);
    if (J.loc < J.runda.length - 1) tineRunda(cheieJoc(), { runda: J.runda, loc: J.loc + 1, puteri: J.puteri, tema: temaRundei(), ceas: J.ceas, pauza: J.pauza });
    else uitaRunda(cheieJoc()); // ultima: nu mai e nimic de continuat
  }
  arataVerdictul(q);
}

const eGata = () => J.loc === J.runda.length - 1 && !!J.runda[J.loc]?.raspuns; // verdictul ultimei întrebări

function maiDeparte() {
  const q = J.runda[J.loc];
  clearTimeout(J.singur);
  opresteGheata();
  if (J.ecran !== "joc" || !q?.raspuns) return;
  strigate?.stingeStrigatul();
  if (J.loc < J.runda.length - 1) {
    J.loc += 1;
    return deseneaza();
  }
  const acum = cuBonus(), cheie = temaRundei() || "toate";
  const inainte = J.final ? J.final.record : recordulTemei();
  // O rundă de elev care nu s-a putut salva nu se laudă cu record: în cont n-ar fi.
  J.recordNou = inainte != null && acum > inainte && (!!J.final || !cuCont());
  if (J.final) {
    const { inainte: era, plus, din } = J.final.rezervor;
    alContului = { ...alContului, [cheie]: Math.max(acum, inainte ?? 0) };
    borcan = { are: (era + plus) % din, din };
  }
  punLocal(CHEIE_RECORD, { ...dinBrowser(), [cheie]: Math.max(acum, dinBrowser()[cheie] ?? 0) });
  uitaRunda(cheieJoc());
  J.ecran = "gata";
  deseneaza();
}

// ---------- ceasul (numai dacă l-a ales) ----------

function opresteCeasul() {
  clearInterval(J.tic);
  clearTimeout(J.anunt);
  J.tic = null;
}

/* Un apel, altă filă: o dată pe rundă, fitilul așteaptă (joc-tura.js). */
const ascundeCeasul = pauzaLaAscundere(J, { opreste: opresteCeasul, porneste: pornesteCeasul, topeste: () => topeste() });

function pornesteCeasul(ms = secunde(J.runda[J.loc]) * 1000) {
  opresteCeasul();
  const tot = secunde(J.runda[J.loc]) * 1000;
  J.ramas = ms;
  J.deLa = performance.now() - (tot - ms);
  if (ms === tot) J.anuntat = J.id && anuntaIntrebarea(J.id, J.loc + 1);
  if (!J.ceas) return;
  const capat = performance.now() + ms;
  const bara = root.querySelector(".fls-ceas");
  let secunda = Math.ceil(ms / 1000);
  const pas = () => {
    J.ramas = Math.max(0, capat - performance.now());
    if (!bara?.isConnected) return opresteCeasul();
    bara.firstElementChild.style.transform = `scaleX(${J.ramas / tot})`;
    bara.style.setProperty("--k", J.ramas / tot); // unde e scânteia fitilului
    bara.classList.toggle("is-putin", J.ramas < 8000);
    const s = Math.ceil(J.ramas / 1000);
    bara.lastElementChild.firstChild.data = s;
    if (s < secunda && s <= 5 && s > 0) { efect("tic"); vibreaza("tic"); }
    if (J.ramas < 8000 && mascota && mascota.acum !== "panica") mascota.stare("panica");
    secunda = s;
    if (J.ramas > 0) return;
    opresteCeasul();
    raspunde({ scris: root.querySelector(".fls-camp")?.value || "", expirat: true });
  };
  J.tic = setInterval(pas, 100);
  pas();
  arataDock();
  if (document.hidden) ascundeCeasul();
}

// ---------- ecranele ----------

/* „Întrebare specială!”, iar ceasul pornește abia după ce se vede cartea. */
function anunta() {
  const a = strigate?.alegeStrigatul("anunt"), cat = a ? strigate.catTine(a) : 0;
  if (a) fanfara(a, false);
  if (!cat) return pornesteCeasul();
  strigate.striga(a, { langa: root.querySelector(".fls-card"), masa: root.querySelector(".fls-masa") });
  opresteCeasul();
  J.ramas = secunde(J.runda[J.loc]) * 1000;
  J.deLa = 0; J.anuntat = null;
  J.anunt = setTimeout(() => pornesteCeasul(), cat - 250);
}

/* Mascota. Pe ecranul de pornire și la sfârșit se vede întreagă; în rundă, aceeași de la prima întrebare
   la ultima, deși foaia se schimbă. */
let mascota = null, primaOara = true;
const vorbeste = (dupa, text) => { const m = mascota; setTimeout(() => { if (mascota === m) m.spune(text, 3400); }, dupa); };
function puneMascota() {
  const loc = root.querySelector(".fls-mascota");
  if (loc && mascota?.ecran === J.ecran) return mascota.muta(loc);
  mascota?.opreste();
  mascota = loc && Object.assign(faMascota(loc, "flash"), { ecran: J.ecran });
  if (loc && J.ecran === "start") { mascota.stare("salut"); mascota.spune(primaOara ? "Salut!" : "Facem scântei?"); primaOara = false; }
}

const TREPTE_LOC = treptele({ q: [0.86, 0.68] });
/* La dispunerile din „Setări”, unde jocul are înălțimea ecranului: textul iese din foaie (la „Tablă” și la
   „Proiector” foaia nu crește), ori foaia iese de sub marginea jocului. */
const foaiaIese = (joc) => {
  const foaie = joc.querySelector(".fls-card"), ultimul = foaie.querySelector(".fls-jos"); // nu ultimul copil: la verdict, peste foaie stă o clipă stratul efectului
  if (ultimul.offsetTop + ultimul.offsetHeight > foaie.clientHeight - parseFloat(getComputedStyle(foaie).paddingBottom) + 1) return true;
  let jos = foaie.offsetHeight; // nu getBoundingClientRect: foaia nouă vine printr-o animație care o micșorează
  for (let e = foaie; e && e !== joc; e = e.offsetParent) jos += e.offsetTop;
  return jos > joc.offsetHeight + 1;
};
/* Runda încape pe ecran, cu tot cu explicație (joc-incape.js). Strângerea scenei se ține minte după orice răspuns:
   întrebările au lungimi diferite, dar foaia începe mereu din același loc. */
const incapeRunda = (fel) => incape(root.querySelector(".fls-joc"), { fel, trepte: TREPTE_LOC, iese: foaiaIese, tine: ["intrebare", "bun", "gresit"] });

function deseneaza() {
  root.className = "fls-wrap";
  inRunda(J.ecran === "joc");
  tineEcranul(J.ecran === "joc" && !!J.ceas);
  lumina(J.ecran === "joc" && J.runda[J.loc].special);
  if (J.ecran === "start") { root.innerHTML = startHtml(); arataAlbumul(root); puneRaftul(); puneMascota(); }
  else if (J.ecran === "incarc") root.innerHTML = `<div class="fls fls-stare" role="status"><span class="fls-fulger">${FULGER}</span><p>Se amestecă întrebările…</p></div>`;
  else if (J.ecran === "eroare") root.innerHTML = eroareHtml();
  else if (J.ecran === "joc") {
    const { special } = J.runda[J.loc];
    root.innerHTML = `<div class="fls fls-joc">${baraHtml()}<div class="fls-masa">${baterieHtml()}
      <div>${J.ceas ? `<div class="fls-ceas" aria-hidden="true"><i></i><b>${secunde(J.runda[J.loc])}<small>s</small></b></div>` : ""}
        <div class="fls-asaza"><div class="fls-mascota"></div>${cardHtml(J.runda[J.loc], true)}</div></div></div></div>`;
    incapeRunda("intrebare");
    if (J.runda[J.loc].tip === "intrus" && !J.runda[J.loc].raspuns) plutesc(root.querySelector(".fls-variante"), J.runda[J.loc].id); // baloanele
    puneMascota();
    mascota.poateDormi(!J.ceas);
    mascota.priveste(root.querySelector(".fls-q"));
    mascota.stare(special ? "uimit" : "atent", special ? 2200 : 0, "atent");
    if (special) anunta(); else pornesteCeasul();
    aduSus(root.querySelector(".fls-bara"));
    campulGata();
  } else {
    root.innerHTML = gataHtml();
    puneMascota();
    const p = punctaj();
    laSfarsit(mascota, p, vorbeste);
    window.scrollTo({ top: 0 });
    muzica(null);
    efect(punctaj() >= 50 ? "fanfara" : "pierdut");
    urcaPunctajul();
    if (punctaj() === 100 || J.recordNou) confetti(root.querySelector(".fls-scor"));
    const rez = rezervorulRundei(), plin = umpleRezervorul(root, root.querySelector(".fls-scor__scantei"), rez);
    arataAlbumul(root, { cate: perfecta() ? piesePeRunda.flash(J.ceas) : 0, pline: rez.piese, vas: "borcanul", asteapta: plin, salvata: !!J.final });
  }
}

/* La completare. Pe telefon, tastatura să nu sară singură peste întrebare: acolo câmpul așteaptă
   atingerea. Cu mouse și tastatură, cursorul e deja în el. */
function campulGata() {
  if (window.matchMedia?.("(pointer: fine)").matches) root.querySelector(".fls-camp")?.focus({ preventScroll: true });
}

const CONT = `<a href="/comunitate/login/" data-fls="cont">Intră în cont</a>`;

/* Rândul de sub „Începe runda”: recordul la tema aleasă și dacă punctajul se salvează. */
function subPornireHtml() {
  if (isAdmin()) return "Rundele tale, de profesor, nu se salvează. Ale elevilor, da.";
  if (cuCont() && alContului === undefined) return "";
  const rec = recordulTemei();
  const spus = rec == null ? "" : `Recordul tău aici: <b>${countNoun(rec, "punct", "puncte")}</b>.`;
  return cuCont() ? spus
    : `${spus} Fără cont, punctajul nu se salvează. ${CONT}`;
}

const pastile = (lista, ce, ales, val, unde = "fls") => lista.map((x) => `
    <button type="button" class="tgame-chip${val(x) === ales ? " on" : ""}" aria-pressed="${val(x) === ales}"
      data-${unde}="${ce}" data-v="${val(x) ?? ""}">${esc(x.nume)}</button>`).join("");

/* Ce rundă e: „Toate temele, fără cronometru”. */
const cumE = (tema, ceas) => {
  const desprE = tema?.startsWith("text:") && (J.texte?.find((t) => t.slug === tema.slice(5))?.titlu || "un text studiat");
  return `${desprE ? `Despre „${desprE}”` : tema === TEME[0].key ? "Toate temele" : TEME.find((d) => d.key === tema)?.nume || "Toate temele"}, ${ceas ? `${ceas} de secunde la întrebare` : "fără cronometru"}`;
};
/* Pe primul ecran: pornirea, ori runda de adineauri. */
const pornitHtml = () => { const n = J.neterminata; return n ? reiaHtml("data-fls", `${cumE(n.tema, n.ceas)}: ai răspuns la ${n.raspunse} din ${n.total}.`)
  : `<button type="button" class="tgame-btn tgame-btn--primary tgame-btn--lg" data-fls="porneste">Începe runda</button>
    <p class="fls-acum">${esc(cumE(J.domeniu, J.ceas))}.</p>`; };

/* Camera în care era pe aparatul acesta (joc-camera.js o ține minte): butonul îl duce înapoi în ea. */
function cameraTinuta() {
  const c = cuCont() || isAdmin() ? iaLocal("camera:acum") : null;
  return c?.cod && Date.now() - (Number(c.la) || 0) < 4 * 3600e3 ? c.cod : null;
}

const startHtml = () => `<div class="fls fls-start fls-start--${J.pas}">${J.pas === 2 ? alegeHtml() : joacaHtml()}</div>`;

/* Primul ecran: runda de unul singur pornește dintr-o apăsare, cu alegerile de data trecută; lângă ea, colegii. */
function joacaHtml() {
  const opere = J.clasa === 12 ? "opera" : "textul", tinuta = cameraTinuta();
  return `<header class="fls-cap"><div class="fls-mascota"></div>
      <h1 class="fls-titlu" aria-label="FlashGame"><span>Flash</span><i>${FULGER}</i><span>Game</span></h1>
    </header>
    <div class="fls-moduri">
      <section class="fls-panou fls-singur" aria-labelledby="fls-singur">
        <h2 id="fls-singur">De unul singur</h2>
        <div class="fls-pornit">${pornitHtml()}</div>
        <button type="button" class="tgame-btn" data-fls="pas" data-v="2">Alege tema sau ${opere} <span aria-hidden="true">→</span></button>
        <p class="fls-record">${subPornireHtml()}</p>
      </section>
      <section class="fls-panou fls-colegi" aria-labelledby="fls-colegi">
        <h2 id="fls-colegi">Cu colegii</h2>
        <form class="fls-cod" novalidate>
          <label for="fls-cod">Am un cod:</label>
          <input id="fls-cod" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="•••••" aria-describedby="fls-cod-spune" />
          <button type="submit" class="tgame-btn tgame-btn--primary">Intră</button>
          <p id="fls-cod-spune" role="alert"></p>
        </form>
        <p class="fls-sau" aria-hidden="true"><span>sau</span></p>
        <button type="button" class="tgame-btn" data-fls="colegi">${tinuta ? `Înapoi în camera ${esc(tinuta)}` : "Fac o cameră"}</button>
        <p class="fls-colegi__spune">Răspundeți deodată, fiecare de pe telefonul lui. Tabla arată întrebările și clasamentul.</p>
      </section>
    </div>
    <footer class="fls-unelte">
      ${ALBUM}${rezervorHtml("flash", borcan)}
      <button type="button" class="joc-sunet fls-cum-buton" data-fls="cum" aria-haspopup="dialog" title="Cum se joacă"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 9a3.6 3.6 0 1 1 5.4 3.1c-1.3.8-1.9 1.5-1.9 2.9M12 18.7v.1"/></svg><span>Cum se joacă</span></button>
      ${butoaneSunet(butonSetari({ voce: true }))}
    </footer>`;
}

/* Al doilea: din ce e runda. Ori pe teme, ori despre un singur text. */
function alegeHtml() {
  const teme = J.fila === "teme", pornire = `<button type="button" class="tgame-btn tgame-btn--primary tgame-btn--lg" data-fls="porneste">Începe runda</button>`;
  const file = [["teme", "Pe teme"], ["raft", J.clasa === 12 ? "Opere studiate" : "Un text studiat"]]; // „Texte studiate” e una dintre teme
  return `<header class="fls-sus"><button type="button" class="tgame-btn" data-fls="pas" data-v="1">← Înapoi</button>
      <h1 class="fls-ascuns" tabindex="-1">Alege runda</h1>
      <div class="fls-file" role="group" aria-label="Din ce joci?">${file.map(([k, nume]) => `<button type="button" aria-pressed="${k === J.fila}" data-fls="fila" data-v="${k}">${nume}</button>`).join("")}</div>
      <div class="fls-mascota"></div></header>
    <div class="fls-panou fls-alege">
      ${teme ? `<section class="fls-alegere" aria-labelledby="fls-tema">
        <h2 class="tgame-cfg-lab" id="fls-tema">Din ce joci?</h2>
        <div class="tgame-chips">${pastile(TEME, "domeniu", J.domeniu, (d) => d.key)}</div>
      </section>
      <section class="fls-alegere" aria-labelledby="fls-ceasul">
        <h2 class="tgame-cfg-lab" id="fls-ceasul">Cronometru la fiecare întrebare</h2>
        <div class="tgame-chips">${pastile(CEASURI, "ceas", J.ceas, (c) => c.s)}</div>
      </section>
      <div class="fls-pornire">${pornire}<p class="fls-record">${subPornireHtml()}</p></div>`
      : `<section class="fls-raft" aria-label="${file[1][1]}"></section>`}
    </div>`;
}

/* Ecranul nou intră dinspre partea unde se află, iar cititorul de ecran și tastele pornesc de la capătul lui. */
function mergiLa(pas) {
  if (pas === 2 && pasulDinIstorie() !== 2) history[history.state?.fls === "joc" ? "replaceState" : "pushState"]({ fls: 2 }, ""); // de la sfârșitul rundei, în locul pasului ei
  J.pas = pas;
  deseneaza();
  root.querySelector(".fls-start").classList.add(pas === 2 ? "vine-dreapta" : "vine-stanga");
  if (root.getBoundingClientRect().top < 0) window.scrollTo({ top: 0, behavior: "instant" });
  root.querySelector(pas === 2 ? "h1" : '[data-fls="pas"]').focus({ preventScroll: true });
}

const pasulDinIstorie = () => (history.state?.fls === 2 ? 2 : 1);

/* „Înapoi” și „Înainte” ale browserului, între cele două ecrane; de la sfârșitul rundei, la fel. În timpul rundei, întreabă. */
function dinIstorie() {
  if (location.hash === "#flashgame" && J.ecran === "joc") {
    return void inapoiInRunda("fls", { inceputa: J.runda.some((q) => q.raspuns), gata: eGata(), maiDeparte, iesi: () => { stai(); ieseDinRunda(); } });
  }
  if (location.hash !== "#flashgame" || (J.ecran !== "eroare" && !root.querySelector(".fls-start, .fls-gata"))) return;
  const pas = pasulDinIstorie();
  if (J.ecran === "start" && J.pas === pas) return;
  root.closest("main")?.querySelectorAll("dialog[open]").forEach((d) => d.close()); // albumul, regulile, textul: țin de ecranul care pleacă
  J.ecran = "start"; J.text = null;
  mergiLa(pas);
}

function eroareHtml() {
  const [spune, ce, buton] = J.deCe === "incheiata" ? ["Runda aceasta nu mai poate continua: ai ieșit din cont ori ai terminat-o în altă parte.", "porneste", "Rundă nouă"]
    : ["N-am putut aduce întrebările. Verifică internetul și mai încearcă o dată.", J.deCe === "reia" ? "reia" : "porneste", "Încearcă din nou"];
  return `<div class="fls fls-stare">
    <p>${spune}</p>
    <button type="button" class="tgame-btn tgame-btn--primary" data-fls="${ce}">${buton}</button>
  </div>`;
}

/* Sus: ieșirea, numele și punctajul. */
function baraHtml() {
  const tema = J.text ? titlulTextului(J.text) : J.domeniu && J.domeniu !== "liceu" && TEME.find((d) => d.key === J.domeniu)?.nume;
  return `<div class="fls-bara">
      <a class="tgame-back" href="#jocuri" data-fls="iesire">← Ieși</a>
      <span class="fls-bara__nume">${tema ? `<i>FlashGame · </i>${esc(tema)}` : "FlashGame"}</span>
      ${cuCont() && !J.id ? NESALVATA : ""}
      ${butoaneSunet(butonSetari({ voce: true }))}
      ${puteriHtml("flash", J.puteri, feluri(), poate())}
      <span class="fls-puncte">Punctaj <b>${bune() * PUNCTE}</b>${bonus() ? `<em title="Bonus, din întrebările speciale">+${bonus()}</em>` : ""}${scanteile() ? `<em class="sc" title="Scântei, din timpul rămas">${SCANTEIE}<span>${scanteile()}</span></em>` : ""}</span>
    </div>`;
}

/* Bateria: o celulă de fiecare întrebare; cele speciale sunt stele. */
function baterieHtml() {
  const raspunse = obisnuite().filter((q) => q.raspuns).length, acum = J.runda[J.loc];
  return `<div class="fls-baterie" role="img" aria-label="${acum.special ? "Întrebare specială" : `Întrebarea ${aCata()} din ${obisnuite().length}`}. ${bune()} ${plural(bune(), "corectă", "corecte")} din ${raspunse}.">
      ${J.runda.map((q, i) => `<i class="${q.special ? "stea " : ""}${q.raspuns ? (q.raspuns.bun ? "ok" : "no") : i === J.loc ? "acum" : ""}">${q.special ? STEA : ""}</i>`).join("")}
    </div>`;
}

function semnalareHtml(q) {
  return J.semnalate.has(q.id)
    ? `<span class="tgame-report fls-semnalat">⚑ semnalată</span>`
    : `<button type="button" class="tgame-report" data-fls="semnaleaza" data-id="${q.id}">⚑ Semnalează o greșeală</button>`;
}

/** Cartea întrebării. Înainte de răspuns: variantele ori câmpul. După: verdictul. */
function cardHtml(q, noua = false) {
  const f = FELURI[q.tip] || FELURI.grila;
  const r = q.raspuns;
  return `<article class="tgame-card fls-card${q.special ? " is-speciala" : ""}${noua ? " is-noua" : ""}${r ? (r.bun ? " is-bun" : " is-gresit") : ""}">
      <div class="fls-meta${q.text ? " fls-meta--text" : ""}">
        <span class="fls-fel fls-fel--${q.tip}">${esc(f.nume)}</span>
        <span class="fls-tema">${esc(eticheta(q))}</span>
        ${q.revenit ? `<span class="fls-revenit">↻ Ai greșit-o altă dată</span>` : ""}
        ${q.text && (r ? r.bun : !J.ceas) ? butonulTextului(q) : ""}
        ${q.special ? `<span class="fls-special">${STEA}Specială <b>+${BONUS}</b></span>` : `<span class="fls-nr">${aCata()} din ${obisnuite().length}</span>`}
      </div>
      ${q.tip === "completare" ? completareHtml(q) : variantaHtml(q)}
      <div class="fls-jos" aria-live="polite">${r ? verdictHtml(q) : `<p class="fls-indemn">${esc(f.indemn)}${q.special ? ` Dacă nimerești, primești ${BONUS} de puncte în plus. Dacă nu, punctajul rămâne cum e.` : ""}</p>`}</div>
    </article>`;
}

function variantaHtml(q) {
  const r = q.raspuns;
  const intrus = q.tip === "intrus";
  const butoane = q.ordine.map((i, k) => {
    const cls = ["tgame-opt", "fls-opt"];
    let eticheta = "";
    const stinsa = !r && q.ascunse?.includes(i), incercata = String(i) === q.incercata; // 50:50; scutul
    if (r) {
      const eRaspunsul = i === r.varianta, aleasa = i === r.i;
      if (eRaspunsul) {
        cls.push("opt-correct");
        eticheta = aleasa ? "răspunsul tău, corect" : "răspunsul corect";
        if (intrus) cls.push("is-scoasa");
      } else if (aleasa || incercata) {
        cls.push("opt-wrong");
        eticheta = aleasa ? "răspunsul tău" : "prima încercare";
      } else cls.push("is-stinsa");
    } else {
      if (intrus) cls.push("fls-opt--taie");
      if (stinsa) cls.push("is-ascunsa");
      if (incercata) cls.push("is-incercata");
    }
    return `<button type="button" class="${cls.join(" ")}" style="--i:${k}" data-fls="alege" data-i="${i}"${r || stinsa || incercata ? " disabled" : ""}${stinsa ? ` aria-hidden="true" tabindex="-1"` : ""}>
        <span class="tgame-opt__k">${k + 1}</span>
        <span class="tgame-opt__t">${text(q.variante[i])}</span>
        ${eticheta ? `<span class="fls-opt__spune ${i === r.varianta ? "is-corecta" : "is-gresita"}">${eticheta}</span>` : ""}
      </button>`;
  }).join("");
  return `<p class="tgame-q fls-q">${text(q.enunt)}</p>
    <div class="fls-variante${q.tip === "adevarat" ? " fls-variante--af" : ""}${r ? " is-aratata" : ""}">${butoane}</div>`;
}

/* Se primește și fără diacritice, cu litere mari ori mici (_flash_curat, în bază), deci câmpul n-are butoane cu „ă”, „ț”. */
function completareHtml(q) {
  const r = q.raspuns;
  if (r) return `<p class="tgame-q fls-q">${propozitiaPlina(q)}</p>`;
  const camp = `<input class="fls-camp" name="cuvant" type="text" size="15" maxlength="40" autocomplete="off"
      autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Răspunsul tău..." aria-label="Cuvântul care lipsește" />`;
  return `<form class="fls-form">
      <p class="tgame-q fls-q">${text(q.enunt).replace("___", () => camp)}</p>
      <div class="fls-taste">
        <button type="submit" class="tgame-btn tgame-btn--primary">Verifică</button>
      </div>
    </form>`;
}

/* Propoziția cu locul completat, mereu cu răspunsul model: se primesc și sinonime, și
   forme neacordate („propriu”), dar în propoziție trebuie să se vadă forma bună. */
function propozitiaPlina(q) {
  const r = q.raspuns;
  return text(q.enunt).replace("___", () => `<b class="fls-cuvant${r.bun ? "" : " is-corectat"}">${esc(r.raspuns)}</b>`);
}

function verdictHtml(q) {
  const r = q.raspuns;
  const ultima = J.loc === J.runda.length - 1;
  let spus;
  if (r.bun) {
    spus = q.special ? `Corect! +${BONUS} de puncte.` : r.scut ? "Corect, din a doua încercare!" : r.expirat ? "Corect, în ultima clipă!" : BRAVO[q.nr % BRAVO.length];
    if (q.tip === "completare" && r.scris.toLowerCase() !== r.raspuns.toLowerCase()) {
      const faraSemne = fara(r.scris) === fara(r.raspuns), forma = r.aproape && r.forma || r.raspuns; // cea cu care s-a potrivit, dacă nu e modelul
      spus += ` <span class="fls-nota">${r.aproape ? "Ai o literă greșită. Se scrie" : faraSemne ? "Cu diacritice" : "Răspunsul model"}: „${esc(forma)}”.</span>`;
    }
  } else if (r.tarziu) spus = "A trecut timpul: răspunsul a ajuns prea târziu.";
  else if (r.expirat) spus = `A trecut timpul.${r.scris ? ` Nu e „${esc(r.scris)}”.` : ""}`;
  else if (q.tip === "completare") spus = `Nu e „${esc(r.scris)}”.`;
  else spus = q.tip === "intrus" ? "Ai greșit. Intrusul era altul." : q.tip === "adevarat" ? `Ai greșit. Afirmația este ${r.varianta === 0 ? "adevărată" : "falsă"}.` : "Nu e varianta corectă.";
  if (r.viteza) spus += ` <span class="fls-scantei" title="Pentru timpul rămas">${SCANTEIE}+${countNoun(r.viteza, "scânteie", "scântei")}</span>`;
  if (q.special && !r.bun) spus += ` <span class="fls-nota">Punctajul rămâne neatins.</span>`;
  if (r.scut) spus += ` <span class="fls-nota">${q.incercataScris ? `Prima încercare: „${esc(q.incercataScris)}”. ` : ""}${r.bun ? "Te-a apărat scutul, dar runda nu mai e fără greșeală." : "Nici a doua încercare."}</span>`;
  if (r.putere) spus += ` <span class="fls-putere">Ai câștigat: ${NUME_PUTERI[r.putere]}</span>`;
  return `<p class="tgame-verdict ${r.bun ? "ok" : "no"}">${spus}</p>
    ${r.explicatie ? `<p class="fls-explicatie">${cuLamuriri(text(r.explicatie))}</p>` : ""}
    ${q.text && !r.bun ? `<p class="fls-explicatie fls-explicatie--text">${J.clasa === 12 ? "" : "Răspunsul se află în prezentarea textului. "}${butonulTextului(q)}</p>` : ""}
    <div class="fls-mers">
      ${semnalareHtml(q)}
      ${r.bun ? `<button type="button" class="tgame-btn fls-stai" data-fls="stai" hidden>Stai puțin</button>` : ""}
      <button type="button" class="tgame-btn tgame-btn--primary fls-inainte" data-fls="urmatoarea">${ultima ? "Vezi punctajul" : "Următoarea →"}</button>
    </div>`;
}

function arataVerdictul(q) {
  const joc = root.querySelector(".fls-joc");
  if (!joc) return;
  joc.querySelector(".fls-bara").outerHTML = baraHtml();
  joc.querySelector(".fls-baterie").outerHTML = baterieHtml();
  const inalta = joc.querySelector(".fls-card").offsetHeight; // foaia nu se scurtează când pleacă literele
  const aleasa = !q.raspuns.bun && poza(joc.querySelector(".fls-opt.opt-picked")); // cum arăta înainte: din ea se fac cioburile
  joc.querySelector(".fls-card").outerHTML = cardHtml(q);
  joc.querySelector(".fls-card").style.minHeight = `${inalta}px`;
  const singur = q.raspuns.bun && !calm();
  if (singur) joc.querySelector('[data-fls="stai"]').hidden = false;
  incapeRunda(q.raspuns.bun ? "bun" : "gresit"); // înaintea efectelor: ele măsoară unde stau variantele
  const pocnit = q.tip === "intrus" && pocneste(joc.querySelector(".fls-card")); // balonul intrusului se sparge
  joc.querySelector(".fls-ceas")?.classList.add("is-oprit");
  const buton = joc.querySelector('[data-fls="urmatoarea"]');
  buton?.focus({ preventScroll: true });
  const sir = sirul(), strigat = strigate?.alegeStrigatul(q.special ? (q.raspuns.bun ? "special" : "special-gresit") : q.raspuns.bun ? "bun" : q.raspuns.expirat ? "expirat" : "gresit", sir, greselile());
  if (strigat) fanfara(strigat, q.raspuns.bun);
  const asteapta = Math.max(SINGUR, strigat ? strigate.catTine(strigat) + 450 : 0);
  if (singur) {
    curentMic(sir);
    buton.style.setProperty("--cat", `${asteapta}ms`);
    buton.classList.add("se-umple");
    // Cu fila în spate nu începe o întrebare nouă, cu tot cu ceasul ei: așteaptă să te întorci.
    J.singur = setTimeout(() => (document.hidden ? stai() : maiDeparte()), asteapta);
  }
  intensitate(instrumente(sir));
  chipul(mascota, { bun: q.raspuns.bun, special: q.special, sir, greseli: greselile(), asteapta });
  if (q.raspuns.putere) setTimeout(() => castigaPuterea(q.raspuns.putere, joc.querySelectorAll(".fls-baterie i")[J.loc]), 600);
  const urca = arataJos(joc.querySelector(".fls-jos"));
  if (calm()) return;
  const card = joc.querySelector(".fls-card"), tinta = card.querySelector(q.raspuns.bun ? ".opt-correct, .fls-cuvant" : ".opt-wrong, .fls-cuvant") || card;
  const masa = joc.querySelector(".fls-masa");
  if (strigat) strigate.striga(strigat, { langa: tinta, masa, sir: q.raspuns.bun ? sir : 0, urca });
  if (!q.raspuns.bun) return greseala({ card, masa, expirat: q.raspuns.expirat, poza: aleasa, pocnit });
  lovitura({
    masa, tinta, celula: joc.querySelectorAll(".fls-baterie i")[J.loc], puncte: joc.querySelector(".fls-puncte"), plus: `+${q.special ? BONUS : PUNCTE}`,
    cine: () => mascota, asteapta,
    perfect: J.loc === J.runda.length - 1 && !J.runda.some((x) => (!x.raspuns.bun && !x.special) || x.raspuns.scut), // ultima, și nicio greșeală
    rupe: q.tip === "intrus" && !pocnit, // fără baloane (browser vechi), ca înainte
    laPuncte: () => { if (q.raspuns.viteza) strangeScanteile(joc, q.raspuns.viteza); },
  });
}

// ---------- puterile (0155) ----------

/* Ce se poate câștiga: la FlashGame, întrebările cu variante au patru. */
const feluri = () => felurile("flashgame", J.ceas, 4);

/* Ce se poate folosi acum, la întrebarea de pe ecran. */
function poate() {
  const q = J.runda[J.loc], deschis = J.ecran === "joc" && q && !q.raspuns && !J.seVerifica;
  return {
    j: deschis && q.tip !== "completare" && q.tip !== "adevarat" && !q.ascunse && (q.incercata == null || q.variante.length > 3),
    t: deschis && !!J.ceas && !q.inghetat && !!J.tic && !J.ingheatDe,
  };
}
const arataDock = () => { if (J.ecran === "joc") arataPuterile(root, "flash", J.puteri, feluri(), poate()); };

const SPUNE = { j: "Ai un 50:50!", t: "Poți îngheța fitilul!", s: "Ai un scut!" };
function castigaPuterea(ce, din) {
  if (J.ecran !== "joc") return;
  vinePuterea(root, ce, din || root.querySelector(".fls-puncte"), "flash");
  vorbeste(250, SPUNE[ce]);
}

/* O putere apăsată: 50:50 (j) ori timpul înghețat (t). În cont, întâi spune serverul. */
async function folosestePuterea_(ce) {
  const q = J.runda[J.loc];
  if (J.cerePutere || !(J.puteri[ce] > 0) || !poate()[ce]) return;
  J.cerePutere = true;
  const bilet = J.bilet, loc = J.loc;
  const r = J.id ? await folosestePuterea(J.id, loc + 1, ce) : ce === "j" ? await jumatateFlash(q.id, q.incercata) : { ascunse: [] };
  J.cerePutere = false;
  if (bilet !== J.bilet || loc !== J.loc || q.raspuns || J.seVerifica) return;
  if (!r || (ce === "j" && !r.ascunse.length)) {
    showToast(`${NUME_PUTERI[ce]} n-a mers acum. Mai încearcă o dată.`, { kind: "error", duration: 3500 });
    return;
  }
  J.puteri = r.puteri || { ...J.puteri, [ce]: J.puteri[ce] - 1 };
  if (ce === "j") {
    q.ascunse = r.ascunse;
    efect("jumatate");
    const butoane = r.ascunse.map((k) => root.querySelector(`.fls-card [data-i="${k}"]`)).filter(Boolean);
    // fulgerul arde pe rând variantele greșite
    butoane.forEach((b, k) => setTimeout(() => {
      if (!b.isConnected || calm()) return;
      const [x, y] = mijlocul(b);
      trasneste(...(mascota ? mascota.tinteste([x, y]) : [x, y - 80]), x, y);
    }, k * 170));
    stinge(butoane);
    vibreaza([10, 40, 10]);
  } else {
    q.inghetat = true;
    opresteCeasul();
    J.ingheatDe = performance.now();
    ingheata(root.querySelector(".fls-ceas"), INGHETAT);
    root.querySelector(".fls-masa")?.classList.add("e-ger");
    subApa(INGHETAT);
    mascota?.stare("frig", undefined, "atent"); // îi e frig: tremură, își freacă palmele, iar pe lângă cap cad fulgi
    vorbeste(200, "Brrr! Fitilul a înghețat.");
    J.dezgheata = setTimeout(topeste, INGHETAT);
  }
  arataDock();
}

/* Gheața s-a topit: fitilul arde mai departe de unde a rămas. */
function topeste() {
  if (!opresteGheata(true)) return;
  const q = J.runda[J.loc];
  if (J.ecran === "joc" && q && !q.raspuns && !J.seVerifica) pornesteCeasul(J.ramas);
}
/* Oprește gheața, dacă e. Întoarce dacă era. */
function opresteGheata(cuSunet = false) {
  clearTimeout(J.dezgheata);
  J.dezgheata = null;
  if (!J.ingheatDe) return false;
  J.ingheatDe = 0;
  dezgheata(root?.querySelector(".fls-ceas"), cuSunet);
  root?.querySelector(".fls-masa")?.classList.remove("e-ger");
  return true;
}

/* Scutul a apărat prima greșeală: varianta încercată se stinge, iar întrebarea rămâne deschisă, fără să se
   spună răspunsul. Fitilul primește cel puțin șase secunde. */
function primaIncercare(q, i, scris, trimis) {
  J.seVerifica = false;
  q.incercata = trimis;
  if (q.tip === "completare") q.incercataScris = scris.trim();
  const card = root.querySelector(".fls-joc .fls-card");
  if (!card) return;
  card.classList.remove("is-verific");
  card.querySelector(".opt-picked")?.classList.remove("opt-picked");
  const b = q.tip === "completare" ? null : card.querySelector(`[data-i="${i}"]`);
  if (b) { b.classList.add("is-incercata"); b.disabled = true; }
  const camp = card.querySelector(".fls-camp");
  if (camp) camp.value = "";
  card.querySelector(".fls-jos").innerHTML = `<p class="fls-scutit"><b>Scutul te-a apărat!</b> ${q.tip === "completare" ? `Nu e „${esc(scris.trim())}”.` : q.tip === "intrus" ? "Aceasta se potrivea." : "Nu e aceasta."} Mai ai o încercare.</p>`;
  incapeIar(); // rândul despre scut
  scutul(root, b || card, "flash");
  card.classList.remove("tgame-shake");
  void card.offsetWidth;
  card.classList.add("tgame-shake");
  mascota?.stare("scut", undefined, "atent"); // ridică palma, iar în jurul lui se aprinde scutul
  vorbeste(250, "Mai încearcă!");
  if (J.ceas) pornesteCeasul(Math.max(J.ramas, 6000)); else arataDock();
  (camp || card.querySelector(".fls-opt:not([disabled])"))?.focus({ preventScroll: true });
}

/* „50:50 ×1 · Scut ×1”: ce puteri a folosit în rundă. */
function puteriFolosite() {
  const n = { j: 0, t: 0, s: 0 };
  for (const q of J.runda) { n.j += q.ascunse ? 1 : 0; n.t += q.inghetat ? 1 : 0; n.s += q.raspuns?.scut ? 1 : 0; }
  return Object.entries(n).filter(([, x]) => x).map(([ce, x]) => `<span>${NUME_PUTERI[ce]} ×${x}</span>`).join(" · ");
}

/* Ce a rămas din fitil se face scântei și curge lângă punctaj. Fără cronometru, curg din verdict. */
function strangeScanteile(joc, cate) {
  const loc = joc.querySelector(".fls-puncte .sc"), cifra = loc.lastElementChild, fitil = joc.querySelector(".fls-ceas"), toate = scanteile();
  cifra.textContent = toate - cate;
  loc.classList.toggle("is-gol", toate === cate); // primele: locul lor apare odată cu ele
  setTimeout(() => {
    if (!loc.isConnected) return;
    curge(fitil ? fitil.firstElementChild : joc.querySelector(".fls-scantei"), loc, { lume: "flash", cate: 5 + cate, laSosire() {
      loc.classList.remove("is-gol");
      loc.classList.add("vine");
      efect("timp");
      urcaCifra(cifra, toate, { dela: toate - cate, cat: 340 });
    } });
    fitil?.classList.add("e-golit");
  }, 560);
}

/* Oprește trecerea automată, dacă e pornită. */
function stai() {
  clearTimeout(J.singur);
  strigate?.stingeStrigatul(); // vrea să citească ori să iasă: strigătul ar sta peste fereastra de confirmare
  const oprire = root.querySelector('[data-fls="stai"]');
  if (!oprire || oprire.hidden) return;
  oprire.hidden = true;
  const b = root.querySelector('[data-fls="urmatoarea"]');
  b.classList.remove("se-umple");
  if (!document.activeElement?.matches(".lam")) b.focus({ preventScroll: true }); // cine citește o lămurire rămâne la ea
  incapeIar(); // în locul butonului a venit „Semnalează o greșeală”
}

// ---------- ecranul de la sfârșit ----------

/* Ce a făcut runda cu borcanul: socoteala serverului ori, fără cont, aceeași, pornind de la gol. */
const rezervorulRundei = () => J.final?.rezervor || rezervorDeProba("flashgame", scanteile(), bune(), obisnuite().length);
function borcanulHtml() {
  if (cuCont() && !J.final) return ""; // runda nu s-a salvat: nu se știe ce e în el
  const rez = rezervorulRundei(), deLa = Math.ceil((obisnuite().length * INTRA_DE_LA) / 10);
  const spus = !rez.intra ? `Scânteile rundei intră în borcan numai de la ${deLa} răspunsuri bune în sus.`
    : !rez.plus ? "Timpul rămas se face scântei: răspunde mai repede și borcanul se umple."
    : rez.piese ? "S-a umplut! Ce a trecut peste margine rămâne pentru data viitoare."
    : `${countNoun(rez.plus, "scânteie", "scântei")} din runda aceasta.`;
  return rezervorHtml("flash", { are: rez.inainte, din: rez.din }, spus + (J.final ? "" : isAdmin() ? " La elevi se adună de la o rundă la alta." : " Cu un cont, scânteile se adună de la o rundă la alta."), drumulHtml("flash", !!rez.piese));
}

function vorbaDeLaSfarsit(p) {
  if (p === 100 && !perfecta()) return "Toate, cu ajutorul scutului!";
  if (p === 100) return bonus() ? "Perfect, și cu bonus!" : "Fără nicio greșeală!";
  return vorbaPunctajului(p);
}

/* Tema la care ai greșit cel mai mult din rundă, ca să știi ce ai de făcut mai departe. */
function deReluatHtml() {
  const [slaba] = temele().map(([nume, l]) => [nume, bune(l), l.length]).filter(([, b, n]) => b < n).sort((a, b) => b[2] - b[1] - (a[2] - a[1]) || a[1] / a[2] - b[1] / b[2]);
  return slaba ? `<p class="fls-dereluat"><b>De reluat:</b> ${esc(slaba[0])}. Ai știut ${slaba[1]} din ${slaba[2]}.</p>` : "";
}

/* Câte ai nimerit, pe feluri de întrebări și pe teme. */
function socotealaHtml(titlu, grupe) {
  return `<section class="fls-socoteala"><h2 class="tgame-cfg-lab">${esc(titlu)}</h2><ul>${grupe.map(([nume, lista]) => `
    <li><span>${esc(nume)}</span><span class="fls-buline" aria-hidden="true">${lista.map((q) => `<i class="${q.raspuns.bun ? "ok" : "no"}"></i>`).join("")}</span><b>${bune(lista)} din ${lista.length}</b></li>`).join("")}</ul></section>`;
}

function grupeaza(dupa, ordine, nume) {
  return ordine.map((k) => [nume(k), obisnuite().filter((q) => dupa(q) === k)]).filter(([, l]) => l.length);
}

/* Runda din toate: pe părți (gramatică, textul narativ…). Runda dintr-o singură parte: pe temele ei. Cea
   despre un text are o temă singură, deci nimic de socotit. */
function temele() {
  const domenii = grupeaza((q) => q.domeniu, Object.keys(NUME_DOMENIU), (k) => NUME_DOMENIU[k]);
  return domenii.length > 1 ? domenii : grupeaza((q) => q.tema, [...new Set(J.runda.map((q) => q.tema))].sort((a, b) => a.localeCompare(b, "ro")), (k) => k);
}
function peTemeHtml() {
  const pe = temele();
  return pe.length > 1 ? socotealaHtml("Pe teme", pe) : "";
}

/* O întrebare din rundă, cu răspunsul corect și cu al tău. */
function recapitulareHtml(q) {
  const r = q.raspuns;
  const aTa = q.tip === "completare" ? r.scris : r.i == null ? "" : q.variante[r.i];
  const enunt = q.tip === "completare" ? propozitiaPlina(q) : text(q.enunt);
  return `<li class="fls-recap ${r.bun ? "ok" : "no"}">
      ${q.special ? `<p class="fls-recap__s">${STEA}Specială${r.bun ? `, +${BONUS}` : ": punctajul n-a scăzut"}</p>` : ""}
      <p class="fls-recap__q">${enunt}</p>
      ${q.tip === "completare" ? "" : `<p class="fls-recap__r">${q.tip === "intrus" ? "Intrusul" : q.tip === "adevarat" ? "Răspunsul" : "Corect"}: <b>${text(r.raspuns)}</b></p>`}
      ${r.bun ? "" : `<p class="fls-recap__t">${aTa ? `Tu ai ${q.tip === "completare" ? "scris" : q.tip === "intrus" ? "eliminat" : "ales"}: ${text(aTa)}` : "N-ai răspuns la timp."}</p>`}
      ${r.explicatie ? `<p class="fls-recap__e">${cuLamuriri(text(r.explicatie))}</p>` : ""}
      ${q.text && !r.bun && !J.text ? butonulTextului(q) : ""}
      ${semnalareHtml(q)}
    </li>`;
}

/* Unde a rămas punctajul. */
function salvareHtml() {
  if (J.final) return `<p class="fls-salvat is-da">✓ Punctajul e salvat în contul tău. <a href="/comunitate/#jocuri">Vezi toate rundele</a></p>`;
  if (isAdmin()) return `<p class="fls-salvat">Rundele tale, de profesor, nu se salvează. <a href="/comunitate/#admin/jocuri">Punctajele elevilor</a></p>`;
  if (cuCont()) return `<p class="fls-salvat">Runda aceasta nu s-a putut salva în cont.</p>`;
  return `<p class="fls-salvat">Fără cont, punctajul nu se salvează. ${CONT} pentru rundele următoare.</p>`;
}

function gataHtml() {
  const p = punctaj(), b = bonus(), sc = scanteile(), speciale = J.runda.filter((q) => q.special);
  const gresite = J.runda.filter((q) => !q.raspuns.bun);
  const corecte = J.runda.filter((q) => q.raspuns.bun);
  const rec = recordulTemei();
  const aduse = [`${bune()} ${plural(bune(), "răspuns corect", "răspunsuri corecte")} din ${obisnuite().length}`, b && `${b} de puncte bonus`, sc && countNoun(sc, "scânteie", "scântei")].filter(Boolean);
  return `<div class="fls fls-gata">
    <header class="fls-final">
      <div class="fls-scor" style="--p:${p}" role="img" aria-label="Punctaj: ${p} din 100${b ? `, plus ${b} bonus` : ""}${sc ? `, plus ${countNoun(sc, "scânteie", "scântei")}` : ""}">
        <b class="fls-scor__n">${p}</b><span>din 100</span>${b ? `<i class="fls-scor__bonus">+${b}</i>` : ""}${sc ? `<i class="fls-scor__scantei">${SCANTEIE}+${sc}</i>` : ""}
        <div class="fls-mascota"></div>
      </div>
      <div class="fls-final__spus">
        <h1 class="fls-titlu">${vorbaDeLaSfarsit(p)}</h1>
        <p class="fls-sub">${aduse.length > 1 ? `${aduse.slice(0, -1).join(", ")} și ${aduse.at(-1)}: <b>${countNoun(p + b + sc, "punct", "puncte")}</b> în total` : aduse[0]}.
          ${J.recordNou ? `<b class="fls-recordnou">Record nou!</b>` : rec != null ? `Recordul tău aici: ${rec}.` : ""}</p>
        ${deReluatHtml()}
        ${puteriFolosite() ? `<p class="fls-folosite">Puteri folosite: ${puteriFolosite()}.</p>` : ""}
        <div class="fls-final__acte">
          <button type="button" class="tgame-btn tgame-btn--primary" data-fls="porneste">Încă o rundă</button>
          ${J.text ? `<button type="button" class="tgame-btn" data-fls="text" data-v="${esc(J.text)}">Recitește prezentarea</button>` : ""}
          <button type="button" class="tgame-btn" data-fls="acasa">${J.text ? "Alt text" : "Schimbă tema"}</button>
        </div>
        ${salvareHtml()}
        ${borcanulHtml()}
        ${perfecta() || rezervorulRundei().piese ? RASPLATA : ""}${ALBUM}
      </div>
    </header>
    <div class="fls-socoteli">
      ${socotealaHtml("Pe feluri", [...grupeaza((q) => q.tip, Object.keys(FELURI), (k) => FELURI[k].nume), ...(speciale.length ? [["Speciale, cu bonus", speciale]] : [])])}
      ${peTemeHtml()}
    </div>
    ${gresite.length ? `<section class="fls-lista"><h2 class="tgame-cfg-lab">De reținut (${gresite.length})</h2><ul>${gresite.map(recapitulareHtml).join("")}</ul></section>` : ""}
    ${corecte.length ? `<details class="fls-lista"><summary class="tgame-cfg-lab">Răspunsurile corecte (${corecte.length})</summary><ul>${corecte.map(recapitulareHtml).join("")}</ul></details>` : ""}
  </div>`;
}

// ---------- efecte ----------

/* Punctajul urcă de la 0 la cât e, odată cu inelul. */
function urcaPunctajul() {
  const cerc = root.querySelector(".fls-scor");
  urcaCifra(root.querySelector(".fls-scor__n"), punctaj(), { laPas: (v) => cerc.style.setProperty("--p", v) });
}

// ---------- „semnalează o greșeală” ----------

function intreabaCeNuEBine(id) {
  const q = J.runda.find((x) => x.id === id);
  if (!q || J.semnalate.has(id)) return;
  const r = q.raspuns || {};
  const ales = q.tip === "completare" ? r.scris : r.i == null ? "" : q.variante[r.i];
  cereSemnalarea(root, {
    titlu: "Ce nu e în regulă la această întrebare?",
    exemplu: "de pildă: și a doua variantă se potrivește, fiindcă…",
    trimite: (motiv) => semnaleazaIntrebarea(id, motiv, ales || null),
    gata: () => {
      J.semnalate.add(id);
      root.querySelectorAll(`[data-fls="semnaleaza"][data-id="${id}"]`).forEach((b) => { b.outerHTML = semnalareHtml(q); });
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
  const b = e.target.closest("[data-fls]");
  if (!b || !root.contains(b)) return;
  const v = b.dataset.v;
  switch (b.dataset.fls) {
    case "domeniu":
    case "ceas": {
      if (b.dataset.fls === "domeniu") J.domeniu = v || null; else J.ceas = Number(v);
      tineAlegerile();
      const [ce, val] = [b.dataset.fls, v];
      deseneaza();
      root.querySelector(`[data-fls="${ce}"][data-v="${val}"]`)?.focus();
      return;
    }
    case "pas": return v === "1" && pasulDinIstorie() === 2 ? history.back() : mergiLa(Number(v));
    case "fila":
      J.fila = v;
      deseneaza();
      return root.querySelector(`[data-fls="fila"][data-v="${v}"]`).focus({ preventScroll: true });
    case "raft": { // săgețile: cât se vede deodată, mai puțin o copertă
      const ul = root.querySelector(".fls-raft ul");
      return void ul.scrollBy({ left: Number(v) * Math.max(200, ul.clientWidth - 220), behavior: calm() ? "auto" : "smooth" });
    }
    case "cum": return void import("./joc-flash-cum.js").then((m) => m.arataCum(root.closest("main") || document.body, {
      feluri: [...Object.entries(FELURI).map(([cheie, x]) => ({ cheie, ...x })), { cheie: "speciala", nume: "Specială", scurt: "e mai grea: aduce bonus, iar dacă greșești, nu pierzi nimic", desen: `<i>${STEA}</i><u>+${BONUS}</u>` }],
      puncte: PUNCTE, ceas: J.ceas, cont: cuCont() || isAdmin() })).catch((e) => console.warn("cum se joacă:", e.message));
    case "text": stai(); return deschideTextul(v);
    case "porneste": return void pornesteRunda();
    case "reia": return void continuaRunda();
    case "colegi": deblocheazaSunetul(); return void import("./joc-camera-usa.js") // „Cu colegii”: camera, cu tema aleasă aici
      .then((m) => m.spreCamera("flashgame", { tema: temaRundei() })).catch(() => { location.hash = "camera"; });
    case "acasa": // „Schimbă tema” ori „Alt text”: direct acolo unde se aleg
      J.ecran = "start"; J.fila = J.text ? "raft" : "teme"; J.text = null;
      return mergiLa(2);
    case "alege": return void raspunde({ i: Number(b.dataset.i) });
    case "urmatoarea": return maiDeparte();
    case "stai": return stai();
    case "semnaleaza": stai(); return intreabaCeNuEBine(b.dataset.id);
    case "cont": return intoarceAiciDupaConectare(); // legătura își vede de drum
    case "iesire":
      if (!J.runda.some((q) => q.raspuns)) return; // nimic de pierdut: merge legătura
      e.preventDefault();
      if (eGata()) return maiDeparte(); // runda s-a încheiat: întâi punctajul
      stai();
      return void ieseDinRunda();
    default: return;
  }
}

/* Codul unei camere, scris aici: camera se deschide direct (joc-camera.js). */
function intraCuCod(cod) {
  if (!/^[1-9]\d{4}$/.test(cod)) {
    root.querySelector("#fls-cod-spune").textContent = "Codul are 5 cifre și nu începe cu 0.";
    return root.querySelector("#fls-cod").focus();
  }
  deblocheazaSunetul(); // cât ține apăsarea: pe iPhone, mai târziu nu se mai poate
  import("./joc-camera-usa.js").then((m) => m.spreCod(cod)).catch(() => { location.hash = `camera=${cod}`; });
}

/* 1–4 alege varianta, Enter merge mai departe. */
function peTasta(e) {
  if (J.ecran !== "joc" || !root?.querySelector(".fls-joc") || e.ctrlKey || e.altKey || e.metaKey) return;
  if (document.querySelector("dialog[open], .confirm-modal") || scrieAltundeva(e, root)) return;
  // Enter ținut apăsat ar sări peste explicație, pe care nu a citit-o încă nimeni.
  if (e.repeat) { if (e.key === "Enter") e.preventDefault(); return; }
  const q = J.runda[J.loc];
  if (e.key === "Enter" && q?.raspuns) {
    if (e.target.closest?.('a, [data-fls="semnaleaza"], [data-fls="stai"], [data-fls="iesire"], [data-fls="text"], .lam')) return; // Enter pe alt buton e al lui
    e.preventDefault();
    return maiDeparte();
  }
  if (!q || q.raspuns || q.tip === "completare" || !/^[1-4]$/.test(e.key) || !(Number(e.key) <= q.ordine.length)) return;
  e.preventDefault();
  raspunde({ i: q.ordine[Number(e.key) - 1] }); // cele stinse de 50:50 ori încercate deja nu se iau
}

function leagaEvenimente() {
  addEventListener("popstate", dinIstorie);
  root.addEventListener("click", peApasare);
  root.addEventListener("lamurire", stai); // cine citește o lămurire nu e trecut singur la întrebarea următoare
  root.addEventListener("input", (e) => { // codul unei camere: numai cifre, cel mult 5; a cincea intră singură
    const c = e.target;
    if (c.id !== "fls-cod") return;
    const curat = c.value.replace(/\D+/g, "").slice(0, 5);
    if (curat !== c.value) c.value = curat;
    root.querySelector("#fls-cod-spune").textContent = "";
    if (curat.length === 5 && e.isTrusted) intraCuCod(curat);
  });
  root.addEventListener("submit", (e) => {
    if (e.target.matches(".fls-cod")) {
      e.preventDefault();
      return intraCuCod(root.querySelector("#fls-cod").value);
    }
    if (!e.target.matches(".fls-form")) return;
    e.preventDefault();
    const c = root.querySelector(".fls-camp");
    if (!c.value.trim()) { c.focus(); return; }
    raspunde({ scris: c.value });
  });
  document.addEventListener("keydown", peTasta);
}
