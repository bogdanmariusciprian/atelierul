// =========================================================
// FLASHGAME (Teste → Clasa a 8-a → bila „Jocuri” → FlashGame).
//
// O rundă = 10 întrebări, de trei feluri:
//   grilă       – alegi varianta corectă din patru;
//   completare  – scrii cuvântul care lipsește, chiar în propoziție;
//   intrusul    – trei variante se potrivesc, una nu: pe aceea o elimini.
// Zece puncte pentru fiecare răspuns corect, deci punctajul final e din 100.
//
// CINE CORECTEAZĂ: serverul (flash_raspuns). Întrebările vin fără răspunsuri, deci
// în pagină nu e nimic de găsit înainte de a răspunde.
//
// CE SE ȚINE MINTE. Cu cont de elev, fiecare rundă terminată rămâne în cont, cu
// punctajul scris de server (jocuri_runde, 0143): de acolo vin și recordurile, pe
// orice dispozitiv. Elevul le vede la Comunitate → Jocuri, profesorul pe ale tuturor.
// Fără cont, recordul și ultimele întrebări jucate stau numai în browser.
//
// DESENUL e de bandă desenată: fiecare răspuns bun aduce un fulger, care trece prin variantă
// și încarcă o celulă a bateriei, cu zgomot de curent. Intrusul nimerit se rupe în două.
// Cronometrul e un fitil. La fiecare răspuns se strigă ceva („Haț!”, „Wow!”…), tot mai tare cu
// cât sunt mai multe răspunsuri bune la rând: joc-strigate.js.
//
// MAI DEPARTE se merge singur după un răspuns bun; „Stai puțin” oprește, ca să poți citi explicația.
// După unul greșit, jocul așteaptă, ca și la cine a cerut mai puțină mișcare.
//
// Stilurile: joc-flash.css. Ecranul cu toate jocurile: jocuri.js.
// =========================================================
import { aduRunda, verificaRaspuns, semnaleazaIntrebarea } from "../../shared/scripts/flash-repo.js";
import { jocurileMele, TEME_FLASH } from "../../shared/scripts/jocuri-repo.js";
import { piesePeRunda } from "../../shared/scripts/puzzle-repo.js";
import { iaLocal, punLocal, isLoggedIn, isAdmin } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { showToast } from "../../shared/scripts/toast.js";
import { confirmDialog } from "../../shared/scripts/confirm.js";
import { plural, countNoun } from "../../shared/scripts/format.js";
import { esc, calm, inRunda, aduSus, scrieAltundeva, amesteca, plusPuncte, confetti, urcaCifra, drumDeFulger, cereSemnalarea, arataAlbumul, ALBUM, RASPLATA } from "./joc-comun.js";
import { efect, fanfara, muzica, butoaneSunet, pregatesteSunetul, sunetPornit } from "./joc-sunet.js";

const fara = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

const PUNCTE = 10;
const SINGUR = 2600; // ms până la întrebarea următoare, după un răspuns bun; un strigăt lung mai cere puțin
const CHEIE_RECORD = "flash:record";   // { toate: 90, gramatica: 100, … }
const CHEIE_ALEGERI = "flash:alegeri"; // { domeniu, ceas }
const CHEIE_VAZUTE = "flash:vazute";   // id-uri, de la cea mai veche la cea mai nouă
const CATE_VAZUTE = 500;               // peste atâtea, cele mai vechi pot reveni

const NUME_DOMENIU = { gramatica: "Gramatică", narativ: "Textul narativ", liric: "Textul liric", dramatic: "Textul dramatic" };

/** Cele trei feluri de întrebări. */
const FELURI = {
  grila: { nume: "Grilă", indemn: "Alege varianta corectă.", scurt: "o variantă corectă din patru",
    desen: `<i></i><i></i><i></i><i></i>` },
  completare: { nume: "Completare", indemn: "Scrie cuvântul care lipsește.", scurt: "un singur cuvânt lipsește",
    desen: `cuv<u><span>â</span></u>nt` },
  intrus: { nume: "Intrusul", indemn: "Trei variante se potrivesc, una nu. Apasă pe cea pe care o elimini.", scurt: "elimini varianta care nu se potrivește",
    desen: `<i></i><i></i><i class="x"></i><i></i>` },
};
const FULGER = `<svg viewBox="0 0 60 96" aria-hidden="true"><path d="M36 3 6 54h19l-7 39 37-55H35L47 3z" fill="#fff27a" stroke="#1a1033" stroke-width="7" stroke-linejoin="round"/></svg>`;

const CEASURI = [
  { s: 0, nume: "Fără" },
  { s: 45, nume: "45 de secunde" },
  { s: 25, nume: "25 de secunde" },
];

const BRAVO = ["Corect!", "Exact!", "Așa e!", "Foarte bine!"];

/* Strigătele (joc-strigate.js) vin cât stă jucătorul pe ecranul de pornire. */
let strigate = null;

let root = null;
let legat = false;
const J = {
  ecran: "start",      // start | incarc | eroare | joc | gata
  domeniu: null,
  ceas: 0,
  runda: [],           // întrebările, fiecare cu `ordine` (variantele amestecate) și `raspuns`
  id: null,            // runda din cont; null = nu se salvează
  final: null,         // ce a scris serverul la sfârșit: { punctaj, corecte, record de dinainte }
  loc: 0,
  seVerifica: false,
  bilet: 0,            // a câta rundă cerută: un răspuns întârziat al alteia nu se mai ia în seamă
  ramas: 0,            // milisecunde rămase la întrebarea de acum
  tic: null,
  singur: null,        // trecerea automată la întrebarea următoare
  semnalate: new Set(),
  recordNou: false,
};

// ---------- intrarea și ieșirea (le cheamă jocuri.js) ----------

export function initJocFlash(mountEl) {
  root = mountEl;
  if (!legat) { leagaEvenimente(); legat = true; }
  // Pagina se redesenează și când se află cine e conectat: runda începută rămâne.
  if (J.ecran === "joc" && root.querySelector(".fls-joc")) return;
  const tinute = iaLocal(CHEIE_ALEGERI, {}) || {};
  J.domeniu = TEME_FLASH.some((d) => d.key === tinute.domeniu) ? tinute.domeniu : null;
  J.ceas = CEASURI.some((c) => c.s === tinute.ceas) ? tinute.ceas : 0;
  J.ecran = "start";
  pregatesteSunetul("flash");
  deseneaza();
  aduRecordurile();
  import("./joc-strigate.js").then((m) => { strigate = m; }).catch((e) => console.warn("strigătele:", e.message));
}

export function plecDinFlash() {
  opresteCeasul();
  clearTimeout(J.singur);
  strigate?.stingeStrigatul();
  muzica(null);
  J.bilet += 1;
  J.ecran = "start";
  J.runda = [];
  inRunda(false);
}

// ---------- recordurile ----------

const cuCont = () => isLoggedIn() && !isAdmin(); // numai elevilor li se salvează rundele

/* Recordurile contului, pe teme. undefined = încă se aduc; null = fără cont ori nu
   s-au putut aduce, și atunci rămân cele din browser. */
let alContului;
const dinBrowser = () => iaLocal(CHEIE_RECORD, {}) || {};
const cheiaRecordului = () => J.domeniu || "toate";
const recordulTemei = () => (alContului || dinBrowser())[cheiaRecordului()] ?? null;

async function aduRecordurile() {
  const mele = cuCont() ? await jocurileMele() : null;
  alContului = mele && (mele.flashgame?.recorduri || {});
  const loc = J.ecran === "start" && root.querySelector(".fls-record");
  if (loc) loc.innerHTML = subPornireHtml();
}

/** Pentru cartonașul din „Jocuri”: recordul, ca HTML, ori "" dacă n-a jucat încă.
 *  Câte runde a jucat se știe numai din cont. */
export async function bilantFlash() {
  const mele = cuCont() ? await jocurileMele() : null;
  const f = mele?.flashgame;
  const record = mele ? f?.record : Math.max(...Object.values(dinBrowser()).filter((n) => Number.isFinite(n)));
  if (!Number.isFinite(record)) return "";
  return `Recordul tău: <b>${record}</b> din 100${f ? ` · ${countNoun(f.runde, "rundă", "runde")}` : ""}`;
}

// ---------- socoteli ----------

const bune = (lista = J.runda) => lista.filter((q) => q.raspuns?.bun).length;
/* Câte răspunsuri bune la rând, cu tot cu cel de acum. O greșeală o ia de la capăt. */
const sirul = () => J.runda.slice(0, J.loc + 1).reduce((n, q) => (q.raspuns?.bun ? n + 1 : 0), 0);
/* Zece puncte de întrebare. Dacă din tema aleasă au rămas sub zece întrebări
   active, runda e mai scurtă, dar punctajul se dă tot din 100. */
const punctaj = () => J.runda.length === 10 ? bune() * PUNCTE : Math.round((bune() / J.runda.length) * 100);

/* {cuvânt} din enunț = cuvântul subliniat la care se referă întrebarea. */
const text = (t) => esc(t).replace(/\{([^{}]+)\}/g, "<u>$1</u>");

function tineMinteVazuta(id) {
  const vazute = (iaLocal(CHEIE_VAZUTE, []) || []).filter((x) => x !== id);
  vazute.push(id);
  punLocal(CHEIE_VAZUTE, vazute.slice(-CATE_VAZUTE));
}

// ---------- runda ----------

async function pornesteRunda() {
  const bilet = ++J.bilet;
  opresteCeasul();
  clearTimeout(J.singur);
  efect("pornit");
  muzica("flash");
  J.ecran = "incarc";
  deseneaza();
  const noua = await aduRunda(J.domeniu, iaLocal(CHEIE_VAZUTE, []) || [], J.ceas);
  if (bilet !== J.bilet) return;
  if (!noua?.intrebari.length) { J.ecran = "eroare"; muzica(null); return deseneaza(); }
  J.runda = noua.intrebari.map((q) => ({ ...q, ordine: q.variante ? amesteca([0, 1, 2, 3]) : null, raspuns: null }));
  J.id = noua.id;
  J.final = null;
  J.loc = 0;
  J.seVerifica = false;
  J.recordNou = false;
  J.ecran = "joc";
  deseneaza();
}

/** `i`: numărul variantei apăsate; `scris`: cuvântul, la completare. */
async function raspunde({ i = null, scris = "", expirat = false }) {
  const q = J.runda[J.loc];
  if (J.ecran !== "joc" || !q || q.raspuns || J.seVerifica) return;
  J.seVerifica = true;
  opresteCeasul();
  const card = root.querySelector(".fls-card");
  card?.classList.add("is-verific");
  card?.querySelector(`[data-i="${i}"]`)?.classList.add("opt-picked");
  const bilet = J.bilet;
  const trimis = expirat ? "" : q.tip === "completare" ? scris.trim() : String(i);
  const v = await verificaRaspuns(q.id, trimis, J.id);
  if (bilet !== J.bilet) return;
  J.seVerifica = false;
  if (!v) {
    card?.classList.remove("is-verific");
    card?.querySelector(".opt-picked")?.classList.remove("opt-picked");
    showToast("N-am putut verifica răspunsul. Mai încearcă o dată.", { kind: "error", duration: 4000 });
    if (J.ramas > 0) pornesteCeasul(J.ramas);
    return;
  }
  /* Contează răspunsul scris în cont. E altul decât cel de acum numai dacă netul a
     înghițit verdictul celui dintâi, iar elevul a încercat apoi altceva. */
  if (v.trimis !== trimis) {
    expirat = v.trimis === "";
    if (q.tip === "completare") scris = v.trimis; else i = expirat ? null : Number(v.trimis);
  }
  q.raspuns = { ...v, i, scris: scris.trim(), expirat };
  if (v.final) J.final = v.final;
  tineMinteVazuta(q.id);
  arataVerdictul(q);
}

function maiDeparte() {
  const q = J.runda[J.loc];
  clearTimeout(J.singur);
  if (J.ecran !== "joc" || !q?.raspuns) return;
  strigate?.stingeStrigatul();
  if (J.loc < J.runda.length - 1) {
    J.loc += 1;
    return deseneaza();
  }
  const acum = punctaj(), cheie = cheiaRecordului();
  const inainte = J.final ? J.final.record : recordulTemei();
  // O rundă de elev care nu s-a putut salva nu se laudă cu record: în cont n-ar fi.
  J.recordNou = inainte != null && acum > inainte && (!!J.final || !cuCont());
  if (J.final) alContului = { ...alContului, [cheie]: Math.max(acum, inainte ?? 0) };
  punLocal(CHEIE_RECORD, { ...dinBrowser(), [cheie]: Math.max(acum, dinBrowser()[cheie] ?? 0) });
  J.ecran = "gata";
  deseneaza();
}

// ---------- ceasul (numai dacă l-a ales) ----------

function opresteCeasul() {
  clearInterval(J.tic);
  J.tic = null;
}

function pornesteCeasul(ms = J.ceas * 1000) {
  opresteCeasul();
  J.ramas = ms;
  if (!J.ceas) return;
  const capat = performance.now() + ms;
  const bara = root.querySelector(".fls-ceas");
  let secunda = Math.ceil(ms / 1000);
  const pas = () => {
    J.ramas = Math.max(0, capat - performance.now());
    if (!bara?.isConnected) return opresteCeasul();
    bara.firstElementChild.style.transform = `scaleX(${J.ramas / (J.ceas * 1000)})`;
    bara.style.setProperty("--k", J.ramas / (J.ceas * 1000)); // unde e scânteia fitilului
    bara.classList.toggle("is-putin", J.ramas < 8000);
    const s = Math.ceil(J.ramas / 1000);
    if (s < secunda && s <= 5 && s > 0) efect("tic");
    secunda = s;
    if (J.ramas <= 0) raspunde({ scris: root.querySelector(".fls-camp")?.value || "", expirat: true });
  };
  pas();
  J.tic = setInterval(pas, 100);
}

// ---------- ecranele ----------

function deseneaza() {
  root.className = "fls-wrap";
  inRunda(J.ecran === "joc");
  if (J.ecran === "start") { root.innerHTML = startHtml(); arataAlbumul(root); }
  else if (J.ecran === "incarc") root.innerHTML = `<div class="fls fls-stare" role="status"><span class="fls-fulger">${FULGER}</span><p>Se amestecă întrebările…</p></div>`;
  else if (J.ecran === "eroare") root.innerHTML = eroareHtml();
  else if (J.ecran === "joc") {
    root.innerHTML = `<div class="fls fls-joc">${baraHtml()}<div class="fls-masa">${baterieHtml()}
      <div>${J.ceas ? `<div class="fls-ceas" aria-hidden="true"><i></i></div>` : ""}${cardHtml(J.runda[J.loc], true)}</div></div></div>`;
    pornesteCeasul();
    aduSus(root.querySelector(".fls-bara"));
    /* Pe telefon, tastatura să nu sară singură peste întrebare: acolo câmpul
       așteaptă atingerea. Cu mouse și tastatură, cursorul e deja în el. */
    if (window.matchMedia?.("(pointer: fine)").matches) root.querySelector(".fls-camp")?.focus({ preventScroll: true });
  } else {
    root.innerHTML = gataHtml();
    window.scrollTo({ top: 0 });
    muzica(null);
    efect(punctaj() >= 50 ? "fanfara" : "pierdut");
    urcaPunctajul();
    if (punctaj() === 100 || J.recordNou) confetti(root.querySelector(".fls-scor"));
    arataAlbumul(root, { cate: piesePeRunda.flash(J.ceas), salvata: !!J.final });
  }
}

const CONT = `<a href="/comunitate/login/" data-fls="cont">Intră în cont</a>`;

/* Rândul de sub „Începe runda”: recordul la tema aleasă și dacă punctajul se salvează. */
function subPornireHtml() {
  if (isAdmin()) return "Rundele tale, de profesor, nu se salvează. Ale elevilor, da.";
  if (cuCont() && alContului === undefined) return "";
  const rec = recordulTemei();
  const spus = rec == null ? "" : `Recordul tău aici: <b>${rec}</b> din 100.`;
  return cuCont() ? spus || "Punctajul fiecărei runde rămâne în contul tău."
    : `${spus} Fără cont, punctajul nu se salvează. ${CONT}`;
}

function startHtml() {
  const pastile = (lista, ce, ales, val) => lista.map((x) => `
    <button type="button" class="tgame-chip${val(x) === ales ? " on" : ""}" aria-pressed="${val(x) === ales}"
      data-fls="${ce}" data-v="${val(x) ?? ""}">${esc(x.nume)}</button>`).join("");
  return `<div class="fls fls-start">
    <header class="fls-cap">
      <h1 class="fls-titlu" aria-label="FlashGame"><span>Flash</span><i>${FULGER}</i><span>Game</span></h1>
      <p class="fls-sub">10 întrebări. Fiecare răspuns bun încarcă bateria cu ${PUNCTE}, iar după fiecare vezi și explicația.</p>
      ${ALBUM}
    </header>
    <ul class="fls-feluri">${Object.entries(FELURI).map(([k, f]) => `
      <li><span class="fls-mini fls-mini--${k}" aria-hidden="true">${f.desen}</span><b>${esc(f.nume)}</b><small>${esc(f.scurt)}</small></li>`).join("")}
    </ul>
    <div class="fls-panou">
      <div>
        <section class="fls-alegere" aria-labelledby="fls-tema">
          <h2 class="tgame-cfg-lab" id="fls-tema">Din ce joci?</h2>
          <div class="tgame-chips">${pastile(TEME_FLASH, "domeniu", J.domeniu, (d) => d.key)}</div>
        </section>
        <section class="fls-alegere" aria-labelledby="fls-ceasul">
          <h2 class="tgame-cfg-lab" id="fls-ceasul">Cu cronometru la fiecare întrebare?</h2>
          <div class="tgame-chips">${pastile(CEASURI, "ceas", J.ceas, (c) => c.s)}</div>
          <p class="fls-piese">O baterie plină, fără nicio greșeală, aduce <b>${["o piesă", "două piese", "trei piese"][piesePeRunda.flash(J.ceas) - 1]}</b> pentru album.</p>
        </section>
      </div>
      <div class="fls-pornire">
        <button type="button" class="tgame-btn tgame-btn--primary tgame-btn--lg" data-fls="porneste">Începe runda</button>
        <p class="fls-record">${subPornireHtml()}</p>
        ${butoaneSunet()}
      </div>
    </div>
  </div>`;
}

function eroareHtml() {
  return `<div class="fls fls-stare">
    <p>N-am putut aduce întrebările. Verifică internetul și mai încearcă o dată.</p>
    <button type="button" class="tgame-btn tgame-btn--primary" data-fls="porneste">Încearcă din nou</button>
  </div>`;
}

/* Sus: ieșirea, numele și punctajul. */
function baraHtml() {
  const tema = TEME_FLASH.find((d) => d.key === J.domeniu);
  return `<div class="fls-bara">
      <a class="tgame-back" href="#jocuri" data-fls="iesire">← Ieși</a>
      <span class="fls-bara__nume">FlashGame${tema?.key ? ` · ${esc(tema.nume)}` : ""}</span>
      ${butoaneSunet()}
      <span class="fls-puncte">Punctaj <b>${bune() * PUNCTE}</b></span>
    </div>`;
}

/* Bateria: o celulă de fiecare întrebare. */
function baterieHtml() {
  const raspunse = J.runda.filter((q) => q.raspuns).length;
  return `<div class="fls-baterie" role="img" aria-label="Întrebarea ${J.loc + 1} din ${J.runda.length}. ${bune()} ${plural(bune(), "corectă", "corecte")} din ${raspunse}.">
      ${J.runda.map((q, i) => `<i class="${q.raspuns ? (q.raspuns.bun ? "ok" : "no") : i === J.loc ? "acum" : ""}"></i>`).join("")}
    </div>`;
}

function semnalareHtml(q) {
  return J.semnalate.has(q.id)
    ? `<span class="tgame-report fls-semnalat">⚑ semnalată</span>`
    : `<button type="button" class="tgame-report" data-fls="semnaleaza" data-id="${q.id}">⚑ Semnalează o greșeală</button>`;
}

/** Cartea întrebării. Înainte de răspuns: variantele ori câmpul. După: verdictul. */
function cardHtml(q, noua = false) {
  const f = FELURI[q.tip];
  const r = q.raspuns;
  return `<article class="tgame-card fls-card${noua ? " is-noua" : ""}${r ? (r.bun ? " is-bun" : " is-gresit") : ""}">
      <div class="fls-meta">
        <span class="fls-fel fls-fel--${q.tip}">${esc(f.nume)}</span>
        <span class="fls-tema">${esc(q.tema)}</span>
        <span class="fls-nr">${J.loc + 1} din ${J.runda.length}</span>
      </div>
      ${q.tip === "completare" ? completareHtml(q) : variantaHtml(q)}
      <div class="fls-jos" aria-live="polite">${r ? verdictHtml(q) : `<p class="fls-indemn">${esc(f.indemn)}</p>`}</div>
    </article>`;
}

function variantaHtml(q) {
  const r = q.raspuns;
  const intrus = q.tip === "intrus";
  const butoane = q.ordine.map((i, k) => {
    const cls = ["tgame-opt", "fls-opt"];
    let eticheta = "";
    if (r) {
      const eRaspunsul = i === r.varianta, aleasa = i === r.i;
      if (eRaspunsul) {
        cls.push("opt-correct");
        if (intrus) { cls.push("is-scoasa"); eticheta = "intrusul"; }
      } else if (aleasa) {
        cls.push("opt-wrong");
        if (intrus) eticheta = "se potrivea";
      } else cls.push("is-stinsa");
    } else if (intrus) cls.push("fls-opt--taie");
    return `<button type="button" class="${cls.join(" ")}" style="--i:${k}" data-fls="alege" data-i="${i}"${r ? " disabled" : ""}>
        <span class="tgame-opt__k">${k + 1}</span>
        <span class="tgame-opt__t">${text(q.variante[i])}</span>
        ${eticheta ? `<span class="fls-opt__spune">${eticheta}</span>` : ""}
      </button>`;
  }).join("");
  return `<p class="tgame-q fls-q">${text(q.enunt)}</p>
    <div class="fls-variante">${butoane}</div>`;
}

function completareHtml(q) {
  const r = q.raspuns;
  if (r) return `<p class="tgame-q fls-q">${propozitiaPlina(q)}</p>`;
  const camp = `<input class="fls-camp" name="cuvant" type="text" size="11" maxlength="40" autocomplete="off"
      autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Cuvântul care lipsește" />`;
  return `<form class="fls-form">
      <p class="tgame-q fls-q">${text(q.enunt).replace("___", () => camp)}</p>
      <div class="fls-taste">
        <span class="fls-litere" role="group" aria-label="Litere cu diacritice">${["ă", "â", "î", "ș", "ț"].map((l) =>
          `<button type="button" class="fls-litera" data-fls="litera" data-v="${l}">${l}</button>`).join("")}</span>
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
    spus = BRAVO[q.nr % BRAVO.length];
    if (q.tip === "completare" && r.scris.toLowerCase() !== r.raspuns.toLowerCase()) {
      const faraSemne = fara(r.scris) === fara(r.raspuns);
      spus += ` <span class="fls-nota">${faraSemne ? "Cu diacritice" : "Răspunsul model"}: „${esc(r.raspuns)}”.</span>`;
    }
  } else if (r.expirat) spus = "A trecut timpul.";
  else if (q.tip === "completare") spus = `Nu e „${esc(r.scris)}”.`;
  else spus = q.tip === "intrus" ? "Nu aceasta era intrusul." : "Nu e varianta corectă.";
  return `<p class="tgame-verdict ${r.bun ? "ok" : "no"}">${spus}</p>
    ${r.explicatie ? `<p class="fls-explicatie">${text(r.explicatie)}</p>` : ""}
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
  joc.querySelector(".fls-card").outerHTML = cardHtml(q);
  joc.querySelector(".fls-card").style.minHeight = `${inalta}px`;
  joc.querySelector(".fls-ceas")?.classList.add("is-oprit");
  const buton = joc.querySelector('[data-fls="urmatoarea"]');
  buton?.focus({ preventScroll: true });
  const sir = sirul(), strigat = strigate?.alegeStrigatul(q.raspuns.bun ? "bun" : q.raspuns.expirat ? "expirat" : "gresit", sir);
  if (strigat) fanfara(strigat, q.raspuns.bun);
  const asteapta = Math.max(SINGUR, strigat ? strigate.catTine(strigat) + 450 : 0);
  if (q.raspuns.bun && !calm()) {
    if (sunetPornit()) navigator.vibrate?.([14, 22, 14, 170, 30, 18, 30, 18, 46 + sir * 24]); // ca un curent mic
    buton.style.setProperty("--cat", `${asteapta}ms`);
    buton.classList.add("se-umple");
    joc.querySelector('[data-fls="stai"]').hidden = false;
    // Cu fila în spate nu începe o întrebare nouă, cu tot cu ceasul ei: așteaptă să te întorci.
    J.singur = setTimeout(() => (document.hidden ? stai() : maiDeparte()), asteapta);
  }
  // Pe telefon verdictul poate cădea sub marginea ecranului.
  joc.querySelector(".fls-jos")?.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
  if (calm()) return;
  const card = joc.querySelector(".fls-card"), tinta = card.querySelector(q.raspuns.bun ? ".opt-correct, .fls-cuvant" : ".opt-wrong, .fls-cuvant") || card;
  const masa = joc.querySelector(".fls-masa");
  if (strigat) strigate.striga(strigat, { langa: tinta, masa, sir });
  if (!q.raspuns.bun) return void card.classList.add("tgame-shake");
  plusPuncte(joc.querySelector(".fls-puncte"), `+${PUNCTE}`, "fls-plus");
  if (q.tip === "intrus") rupeInDoua(tinta);
  // Întâi lovește varianta, apoi trece în baterie.
  const [x, y] = mijlocul(tinta), celula = joc.querySelectorAll(".fls-baterie i")[J.loc];
  trasneste(x + 60, -20, x, y);
  setTimeout(() => {
    if (!celula.isConnected) return;
    trasneste(...mijlocul(tinta), ...mijlocul(celula));
    celula.classList.add("vine");
  }, 230);
}

/* Oprește trecerea automată, dacă e pornită. */
function stai() {
  clearTimeout(J.singur);
  const oprire = root.querySelector('[data-fls="stai"]');
  if (!oprire || oprire.hidden) return;
  strigate?.stingeStrigatul(); // vrea să citească
  oprire.hidden = true;
  const b = root.querySelector('[data-fls="urmatoarea"]');
  b.classList.remove("se-umple");
  b.focus({ preventScroll: true });
}

const mijlocul = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

function trasneste(x0, y0, x1, y1) {
  const d = drumDeFulger(x0, y0, x1, y1);
  document.body.insertAdjacentHTML("beforeend", `<svg class="fls-trasnet" aria-hidden="true">${`<path d="${d}"/>`.repeat(3)}</svg>`);
  const s = document.body.lastElementChild;
  setTimeout(() => s.remove(), 560);
}

/* Intrusul nimerit: două copii, tăiate pieziș, cad de pe foaie. */
function rupeInDoua(opt) {
  for (const parte of ["st", "dr"]) {
    const c = opt.cloneNode(true);
    c.querySelector(".fls-opt__spune")?.remove();
    c.classList.remove("opt-correct", "is-scoasa");
    c.classList.add("fls-jumatate", `fls-jumatate--${parte}`);
    c.setAttribute("aria-hidden", "true");
    c.removeAttribute("data-fls");
    c.style.cssText += `;--o:${getComputedStyle(opt).getPropertyValue("--o")};left:${opt.offsetLeft}px;top:${opt.offsetTop}px;width:${opt.offsetWidth}px;height:${opt.offsetHeight}px`;
    opt.closest(".fls-card").appendChild(c);
    setTimeout(() => c.remove(), 1150);
  }
}

// ---------- ecranul de la sfârșit ----------

function vorbaDeLaSfarsit(p) {
  if (p === 100) return "Fără nicio greșeală!";
  if (p >= 80) return "Foarte bine!";
  if (p >= 50) return "Bine! Mai ai puțin până sus.";
  return "Citește explicațiile și mai joacă o rundă.";
}

/* Câte ai nimerit, pe feluri de întrebări și pe teme. */
function socotealaHtml(titlu, grupe) {
  return `<section class="fls-socoteala"><h2 class="tgame-cfg-lab">${esc(titlu)}</h2><ul>${grupe.map(([nume, lista]) => `
    <li><span>${esc(nume)}</span><span class="fls-buline" aria-hidden="true">${lista.map((q) => `<i class="${q.raspuns.bun ? "ok" : "no"}"></i>`).join("")}</span><b>${bune(lista)} din ${lista.length}</b></li>`).join("")}</ul></section>`;
}

function grupeaza(dupa, ordine, nume) {
  return ordine.map((k) => [nume(k), J.runda.filter((q) => dupa(q) === k)]).filter(([, l]) => l.length);
}

/* O întrebare din rundă, cu răspunsul corect și cu al tău. */
function recapitulareHtml(q) {
  const r = q.raspuns;
  const aTa = q.tip === "completare" ? r.scris : r.i == null ? "" : q.variante[r.i];
  const enunt = q.tip === "completare" ? propozitiaPlina(q) : text(q.enunt);
  return `<li class="fls-recap ${r.bun ? "ok" : "no"}">
      <p class="fls-recap__q">${enunt}</p>
      ${q.tip === "completare" ? "" : `<p class="fls-recap__r">${q.tip === "intrus" ? "Intrusul" : "Corect"}: <b>${text(r.raspuns)}</b></p>`}
      ${r.bun ? "" : `<p class="fls-recap__t">${aTa ? `Tu ai ${q.tip === "completare" ? "scris" : q.tip === "intrus" ? "eliminat" : "ales"}: ${text(aTa)}` : "N-ai răspuns la timp."}</p>`}
      ${r.explicatie ? `<p class="fls-recap__e">${text(r.explicatie)}</p>` : ""}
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
  const p = punctaj();
  const gresite = J.runda.filter((q) => !q.raspuns.bun);
  const corecte = J.runda.filter((q) => q.raspuns.bun);
  const rec = recordulTemei();
  return `<div class="fls fls-gata">
    <header class="fls-final">
      <div class="fls-scor" style="--p:${p}" role="img" aria-label="Punctaj: ${p} din 100">
        <b class="fls-scor__n">${p}</b><span>din 100</span>
      </div>
      <div class="fls-final__spus">
        <h1 class="fls-titlu">${vorbaDeLaSfarsit(p)}</h1>
        <p class="fls-sub">${corecte.length} ${plural(corecte.length, "răspuns corect", "răspunsuri corecte")} din ${J.runda.length}.
          ${J.recordNou ? `<b class="fls-recordnou">Record nou!</b>` : rec != null ? `Recordul tău aici: ${rec}.` : ""}</p>
        <div class="fls-final__acte">
          <button type="button" class="tgame-btn tgame-btn--primary" data-fls="porneste">Încă o rundă</button>
          <button type="button" class="tgame-btn" data-fls="acasa">Schimbă tema</button>
        </div>
        ${salvareHtml()}
        ${gresite.length ? "" : RASPLATA}${ALBUM}
      </div>
    </header>
    <div class="fls-socoteli">
      ${socotealaHtml("Pe feluri", grupeaza((q) => q.tip, Object.keys(FELURI), (k) => FELURI[k].nume))}
      ${socotealaHtml("Pe teme", grupeaza((q) => q.domeniu, Object.keys(NUME_DOMENIU), (k) => NUME_DOMENIU[k]))}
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
    },
  });
}

// ---------- evenimente ----------

async function ieseDinRunda() {
  const da = await confirmDialog("Runda începută se pierde, cu tot cu punctaj.", {
    title: "Ieși din joc?", okLabel: "Ies", cancelLabel: "Rămân" });
  if (da) location.hash = "#jocuri";
}

function peApasare(e) {
  const b = e.target.closest("[data-fls]");
  if (!b || !root.contains(b)) return;
  const v = b.dataset.v;
  switch (b.dataset.fls) {
    case "domeniu":
    case "ceas": {
      if (b.dataset.fls === "domeniu") J.domeniu = v || null; else J.ceas = Number(v);
      punLocal(CHEIE_ALEGERI, { domeniu: J.domeniu, ceas: J.ceas });
      const [ce, val] = [b.dataset.fls, v];
      deseneaza();
      root.querySelector(`[data-fls="${ce}"][data-v="${val}"]`)?.focus();
      return;
    }
    case "porneste": return void pornesteRunda();
    case "acasa": J.ecran = "start"; return deseneaza();
    case "alege": return void raspunde({ i: Number(b.dataset.i) });
    case "urmatoarea": return maiDeparte();
    case "stai": return stai();
    case "semnaleaza": stai(); return intreabaCeNuEBine(b.dataset.id);
    case "cont": return intoarceAiciDupaConectare(); // legătura își vede de drum
    case "litera": return puneLitera(v);
    case "iesire":
      if (!J.runda.some((q) => q.raspuns)) return; // nimic de pierdut: merge legătura
      e.preventDefault();
      stai();
      return void ieseDinRunda();
    default: return;
  }
}

function puneLitera(l) {
  const c = root.querySelector(".fls-camp");
  if (!c) return;
  c.focus({ preventScroll: true });
  c.setRangeText(l, c.selectionStart ?? c.value.length, c.selectionEnd ?? c.value.length, "end");
}

/* 1–4 alege varianta, Enter merge mai departe. */
function peTasta(e) {
  if (J.ecran !== "joc" || !root?.querySelector(".fls-joc") || e.ctrlKey || e.altKey || e.metaKey) return;
  if (document.querySelector("dialog[open], .confirm-modal") || scrieAltundeva(e, root)) return;
  // Enter ținut apăsat ar sări peste explicație, pe care nu a citit-o încă nimeni.
  if (e.repeat) { if (e.key === "Enter") e.preventDefault(); return; }
  const q = J.runda[J.loc];
  if (e.key === "Enter" && q?.raspuns) {
    if (e.target.closest?.('a, [data-fls="semnaleaza"], [data-fls="stai"], [data-fls="iesire"]')) return; // Enter pe alt buton e al lui
    e.preventDefault();
    return maiDeparte();
  }
  if (!q || q.raspuns || q.tip === "completare" || !/^[1-4]$/.test(e.key)) return;
  e.preventDefault();
  raspunde({ i: q.ordine[Number(e.key) - 1] });
}

function leagaEvenimente() {
  root.addEventListener("click", peApasare);
  root.addEventListener("submit", (e) => {
    if (!e.target.matches(".fls-form")) return;
    e.preventDefault();
    const c = root.querySelector(".fls-camp");
    if (!c.value.trim()) { c.focus(); return; }
    raspunde({ scris: c.value });
  });
  document.addEventListener("keydown", peTasta);
}
