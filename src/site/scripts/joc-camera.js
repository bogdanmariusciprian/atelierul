// =========================================================
// „CU COLEGII”: camera de joc cu un cod din 5 cifre (Teste → Clasa a 8-a ori a 12-a → Jocuri → FlashGame → „Cu colegii”,
// ori scurt: atelierulderomana.ro/camera). Planul întreg: Documente/Planuri/LOBBY-PROIECT.md; baza: migrările 0156, 0157.
//
//   #camera          intrarea: „Am un cod” ori „Fac o cameră”; apoi camera, cu toate fazele ei
//   #camera=48217    la fel, cu codul pus în câmp (doar pus: intrarea cere mereu o apăsare)
//
// Gazda face o cameră și primește un cod din 5 cifre; colegii îl scriu pe telefon și intră, din cont. Toți
// primesc aceeași întrebare în aceeași clipă: tabla arată întrebarea și câți au răspuns, apoi răspunsul corect,
// cum s-au împărțit răspunsurile și primii cinci; la sfârșit vine podiumul.
//
// CINE CE VEDE. Tabla (st.tabla: gazda care nu joacă) e scena: 16:9, mare, cu codul, întrebarea, rezultatul și
// clasamentul. Telefonul (oricine joacă) e jocul întreg, ca de unul singur: variantele mari, punctele și bateria lui,
// aceleași sunete, strigăte, voci și animații, cu mascotă cu tot, plus o vibrație scurtă la fiecare întrebare nouă;
// numai muzica o cântă tabla (pe telefoane se aude în camera fără tablă). Gazda care joacă (doi prieteni) are telefonul și, pe lângă el,
// butoanele gazdei, dar nu grăbește întrebarea, nu scoate pe nimeni în rundă și pune pauză numai pe rezultat;
// profesorul intrat în camera unor elevi le are pe toate.
//
// BAZA ȚINE TOT (camere-repo.js): ceasul, întrebările, răspunsurile, punctele. Pagina întreabă la interval (faza
// 1, fără sonerie) și la momentele știute, merge după ceasul bazei, nu după al telefonului, și desenează ce i se
// spune. Nu vede niciodată id-ul unei întrebări și nici răspunsul corect înainte să se închidă întrebarea.
//
// NUMELE vin din profiluri, deci le scrie oricine: în HTML stă numai un loc gol (data-n), umplut apoi cu
// textContent. Niciun nume nu trece prin innerHTML (nici prin fereastra de confirmare).
//
// Randatorii jocurilor: joc-camera-flash.js, cu viața rundei în joc-camera-flash-viu.js (VerbGame vine în faza 2, cu
// aceeași interfață). Nicio animație nu ține camera pe loc: la faza următoare, ce era pornit se stinge. Stilurile:
// joc-camera.css. Butoanele au numai data-cam: jocurile de unul singur ascultă pe aceeași rădăcină.
// =========================================================
import {
  creeazaCamera, intraCuCodul, stareaCuCeasul, comandaCamerei, recapitularea, semnaleazaInCamera,
  trimiteRaspunsul, ceasulBazei, urmatoareaCerere, cheiaErorii, ePierduta,
} from "../../shared/scripts/camere-repo.js";
import { isLoggedIn, iaLocal, punLocal, stergLocal } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { showToast } from "../../shared/scripts/toast.js";
import { confirmDialog } from "../../shared/scripts/confirm.js";
import { countNoun } from "../../shared/scripts/format.js";
import { inRunda, incape, incapeIar, elibereaza, treptele } from "./joc-incape.js";
import { esc, calm, aduSus, scrieAltundeva, cereSemnalarea, puneLitera } from "./joc-comun.js";
import { butoaneSunet, deblocheazaSunetul } from "./joc-sunet.js";
import { butonSetari, ecran } from "./joc-ecran.js";
import { vibreaza } from "./joc-simt.js";

/* Randatorii: fiecare joc își desenează întrebarea și setările lui. */
const RANDATORI = { flashgame: () => import("./joc-camera-flash.js") };
const NUME_JOC = { flashgame: "FlashGame", verbgame: "VerbGame" };

const CHEIE_ACUM = "camera:acum";                           // { camera, cod, nr, joc, la }: pe cont, cel mult 4 ore
const cheiaSetarilor = (joc) => `camera:setari:${joc}${K.clasa === 12 ? ":12" : ""}`; // ultimele setări alese, pe cont și pe clasă
const PREGATIT = "camera:pregatit";                         // sessionStorage, pus de joc-camera-usa.js
const PATRU_ORE = 4 * 3600e3;
const CAMERA_MICA = 8;                                       // până la atâția jucători, „a răspuns!” se aude și se citește
const FAZE_RUNDA = ["numaratoare", "intrebare", "timp", "rezultate", "pauza"];

const MESAJE = {
  forma: "Codul are 5 cifre și nu începe cu 0.",
  nu_e: "Nu e nicio cameră deschisă cu acest cod. Verifică cifrele.",
  inchisa: "Camera cu acest cod s-a închis.",
  incuiata: "Camera e încuiată acum. Cere să fie descuiată, apoi apasă din nou „Intră”.",
  scos: "Nu mai poți intra în camera aceasta.",
  plina: "Camera e plină: are deja 60 de locuri ocupate.",
  prea_multe: "Ai făcut multe camere în ultima vreme. Mai încearcă puțin mai târziu.",
  retea: "Nu s-a putut trimite. Verifică internetul și mai încearcă o dată.",
  setari: "Setările nu sunt bune. Alege din nou.",
  fara_cod: "Nu s-a putut face camera acum. Mai încearcă o dată.",
};
/* Când baza nu face o comandă: { ok:false, motiv }. */
const MOTIVE = {
  faza: "Între timp, camera a trecut mai departe.",
  gol: "Încă n-a intrat nimeni care să joace.",
  fara_intrebari: "Tema aleasă n-are încă întrebări. Alege alta.",
  joci: "Cât joci și tu, asta nu se poate în timpul rundei.",
  nu: "Asta nu se poate.",
  inchisa: "Camera s-a închis.",
};

const K = {
  root: null, imbraca: null, dezbraca: null,
  clasa: 8, jocuri: null, // clasa paginii (8 ori 12, 0160) și jocurile ei (cat.jocuri), din jocuri.js
  viu: false,          // ecranul camerei e deschis (altfel nu se întreabă nimic)
  bilet: 0,            // ultima pornire; un răspuns venit pentru una mai veche nu mai desenează
  ecran: "",           // cont | incarc | intrare | fa | camera | iesit
  lume: "hol",         // lumea pusă acum: „hol” ori jocul camerei (jocuri.js o pune pe a holului la intrare)
  joc: null, randator: null, ajutor: {},
  camera: null, cod: null,
  st: null, v: 0,      // ultima stare întreagă și versiunea ei
  ceas: ceasulBazei(),
  timer: 0, tic: 0, moment: 0, greseli: 0, plinLa: 0, cere: false, dinNou: null,
  cheie: "", parti: {}, fazaDesenata: "",
  trimis: null,        // răspunsul meu la întrebarea de acum: { loc, ales, stare: trimite | trimis | nu | tarziu }
  ocupat: false,       // o comandă e pe drum
  intra: false,        // un cod e pe drum
  schimb: false,       // gazda schimbă setările, în așteptare
  recap: null,         // recapitularea de la podium, odată adusă: { runda, pasi }
  oprita: 0,           // runda oprită devreme de pe acest ecran
  judecate: null,      // runda oprită devreme: recapitularea, adusă la podium pentru „din câte” (dinCate): { runda, pasi }
  vazute: null,        // câte întrebări a văzut judecate pagina în runda de acum: { runda, n }
  aflu: 0,             // runda pentru care recapitularea e pe drum (aflaJudecatele)
  semnalate: new Set(),
  vibratLa: "", ultimulNumar: "",
  anuntat: "",         // ultima veste spusă cititorului de ecran (anunta)
  wake: null, aprinde: false, // Wake Lock: ținut acum; o cerere pe drum
  alesOm: null,        // numărul celui atins în lista gazdei: lângă numele lui apare „×”
  xNr: null,           // „×” din listă la care se ajunge cu Tab (ultimul pe care a stat focul); vezi potrivesteX
  deget: false,        // ultima apăsare a fost cu degetul (ori cu creionul), nu cu mausul
  redim: 0,            // potrivirea numelor de pe trepte, după o schimbare de mărime
  auzit: null,         // { cheie: „camera:runda:loc”, nr: Set }: cine se știe deja că a răspuns la întrebarea de acum
  veste: 0,            // ceasul care stinge „Laura T. a răspuns!”
  pauzaApoi: 0,        // runda în care gazda care joacă a cerut pauza în numărătoare: vine la rezultatul următor (amanaPauza)
};
const PREGATIRE = 3000; // ms: numărătoarea dintre rezultat și întrebarea următoare (0168)

const la = (iso) => (iso ? Date.parse(iso) : NaN);
const somn = (ms) => new Promise((r) => setTimeout(r, ms));
/* Ecran scund (telefonul culcat): antetul site-ului ar lua jumătate din el, deci se retrage în toate fazele. */
const SCUND = "(max-height: 520px)";
const scund = () => !!window.matchMedia?.(SCUND).matches;
const eSef = (st = K.st) => !!(st?.eu?.gazda || st?.eu?.profesor);
/* Gazda care joacă: fără „Arată răspunsul”, fără scos în rundă, pauză numai pe rezultat (0157). */
const limitat = (st = K.st) => !!(st?.eu?.joaca && !st?.eu?.profesor);

// ---------- numele: numai ca text ----------

let nume = [];
const numele = (s) => `<span class="cam-n" data-n="${nume.push(String(s ?? "")) - 1}"></span>`;
function scrieNumele(el, lista) {
  for (const x of el.querySelectorAll("[data-n]")) {
    const t = lista[Number(x.dataset.n)] ?? "";
    x.textContent = t;
    if (x.classList.contains("cam-n")) x.title = t; // un nume lung se taie cu „…” în cipuri
    x.removeAttribute("data-n");
  }
  // „×” de lângă nume: eticheta, tot ca text (setAttribute), niciodată prin HTML
  for (const x of el.querySelectorAll("[data-na]")) {
    x.setAttribute("aria-label", `Scoate din cameră: ${lista[Number(x.dataset.na)] ?? ""}`);
    x.removeAttribute("data-na");
  }
}
/* Pune HTML-ul făcut de `fa` în `el`, apoi numele, ca text. */
function puneIn(el, fa) {
  nume = [];
  const html = fa();
  const lista = nume;
  el.innerHTML = html;
  scrieNumele(el, lista);
}
/* Culoarea din profil, numai dacă e chiar o culoare; altfel violetul site-ului. */
const culoare = (c) => (/^#[0-9a-f]{6}$/i.test(String(c || "")) ? c : "#7c3aed");
const bulina = (c) => `<i class="cam-bulina" style="--c:${culoare(c)}" aria-hidden="true"></i>`;
const TOCA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5 1.8 9.2 12 13.9l10.2-4.7z"/><path d="M6.2 11.3v4.4c1.6 1.5 3.5 2.3 5.8 2.3s4.2-.8 5.8-2.3v-4.4"/><path d="M21.2 9.8v5.4"/></svg>`;
/* Semnul profesorului: după câmpul `profesor` din bază, niciodată după nume. */
const semnProf = (j) => (j?.profesor ? `<span class="cam-prof" title="Profesorul">${TOCA}<span class="cam-ascuns"> (profesorul)</span></span>` : "");
const omHtml = (j) => `${bulina(j.culoare)}${numele(j.nume)}${semnProf(j)}`;

// ---------- intrarea și ieșirea (le cheamă jocuri.js) ----------

let legatPe = null, legatDoc = false;

/** Deschide ecranul camerei în `root`. `cod`: din adresă (doar se pune în câmp). `cat`: categoria paginii (clasa
 *  ei alege temele din „Fă o cameră”). `imbraca(joc)`, `dezbraca()`: din jocuri.js (lumea jocului, foile,
 *  dispunerea din „Setări”; înapoi la hol). */
export function intraInCamera(root, { cod = "", cat = null, imbraca = async () => {}, dezbraca = () => {} } = {}) {
  const acelasi = K.root === root && K.viu;
  K.root = root; K.imbraca = imbraca; K.dezbraca = dezbraca;
  K.clasa = cat?.slug === "clasa-12" ? 12 : 8;
  K.jocuri = Array.isArray(cat?.jocuri) ? cat.jocuri : null;
  leaga(root);
  cod = /^\d{1,5}$/.test(String(cod)) ? String(cod) : "";
  // Același ecran, desenat din nou (s-a aflat cine e conectat ori s-a schimbat adresa): ce era rămâne.
  if (acelasi && K.ecran === "camera" && K.camera && root.querySelector(".cam-scena")) return void reiaBucla();
  if (acelasi && K.ecran === "fa" && root.querySelector(".cam-fa")) return;
  if (acelasi && K.ecran === "intrare" && root.querySelector(".cam-intra")) { if (cod) puneCodul(cod); return; }
  if (!acelasi) K.lume = "hol";
  K.viu = true;
  porneste(cod);
}

/** Ai plecat de pe ecran (alt hash): se opresc ceasurile, sunetul și Wake Lock. NU ieși din cameră: la
 *  întoarcere, camera se reia din memoria contului. */
export function plecDinCamera() {
  K.viu = false;
  K.bilet += 1;
  opresteBucla();
  lasaStins();
  inRunda(false);
  K.ecran = "";
  K.cheie = "";
  K.lume = "hol"; // jocuri.js pune holul la următoarea intrare
}

function leaga(root) {
  if (legatPe !== root) {
    legatPe = root;
    root.addEventListener("pointerdown", (e) => {
      K.deget = e.pointerType !== "mouse";
      if (K.ecran === "camera") deblocheazaSunetul(); // pagina reîncărcată: sunetul cere o atingere
    }, { passive: true });
    root.addEventListener("focusin", (e) => { // Tab se întoarce în listă pe „×”-ul de unde a plecat
      const x = e.target.closest?.(".cam-om__x");
      if (x) { K.xNr = Number(x.dataset.nr); potrivesteX(); }
    });
    root.addEventListener("click", peApasare);
    root.addEventListener("click", peMuzica);
    root.addEventListener("submit", peTrimitere);
    root.addEventListener("beforeinput", peInainteDeScriere);
    root.addEventListener("input", peScriere);
    root.addEventListener("change", peSchimbare);
  }
  if (!legatDoc) {
    legatDoc = true;
    document.addEventListener("keydown", peTasta);
    document.addEventListener("visibilitychange", laVedere);
    window.matchMedia?.(SCUND)?.addEventListener?.("change", laRotire);
    const dinNou = () => { clearTimeout(K.redim); K.redim = setTimeout(() => { potrivesteTreptele(); potrivesteLaturile(); strangeTabla(); incapeIar(); }, 160); };
    addEventListener("resize", dinNou);
    document.addEventListener("joc-ecran", dinNou); // altă dispunere din „Setări”: alte mărimi
  }
}

async function porneste(cod = "") {
  const bilet = ++K.bilet;
  opresteBucla();
  if (!isLoggedIn()) return arataCont();
  // 1. Camera în care erai (după o reîncărcare, ori după ce ai fost pe alt ecran).
  // Un alt cod, scris acum în joc, trece înaintea ei.
  const p = iaPregatit();
  const tinuta = iaLocal(CHEIE_ACUM);
  if (tinuta?.camera && Date.now() - (Number(tinuta.la) || 0) < PATRU_ORE && (!p?.cod || p.cod === String(tinuta.cod))) {
    arataIncarc();
    for (let i = 0; i < 2; i++) {
      try {
        const st = await stareaCuCeasul(tinuta.camera, 0, K.ceas);
        if (bilet !== K.bilet) return;
        if (st?.membru && st.faza !== "inchisa" && !st.eu?.plecat) {
          showToast(`Te-ai întors în camera ${st.cod}.`);
          return void intraInStare(st, bilet);
        }
        break; // nu mai ești în ea, ori s-a închis
      } catch (e) {
        if (bilet !== K.bilet) return;
        const ch = cheiaErorii(e);
        if (ch === "cont") return arataCont();
        if (!ePierduta(e)) break;
        if (i === 0) { await somn(1500); if (bilet !== K.bilet) return; continue; }
        // Nu s-a putut afla acum: codul rămâne în câmp; cine e deja înăuntru intră din nou fără pază.
        return arataIntrarea(String(tinuta.cod || cod), "Legătura cu camera s-a pierdut. Apasă „Intră” ca să te întorci în ea.");
      }
    }
    stergLocal(CHEIE_ACUM);
    if (p && !p.cod) return arataIntrarea("", `Camera ${tinuta.cod} s-a închis ori nu mai ești în ea.`); // „Înapoi în camera…”, din joc
  }
  // 2. Din joc („Cu colegii”): cu codul scris acolo ori cu jocul și tema alese acolo.
  if (p?.cod) { arataIntrarea(p.cod); return void intraCuCod(p.cod); }
  if (p && RANDATORI[p.joc]) return arataFa(p.joc, p.setari);
  // 3. Intrarea.
  arataIntrarea(cod);
}

function iaPregatit() {
  try {
    const x = JSON.parse(sessionStorage.getItem(PREGATIT) || "null");
    sessionStorage.removeItem(PREGATIT);
    return x && Date.now() - (Number(x.la) || 0) < 10 * 60e3 ? x : null;
  } catch { return null; }
}

// ---------- lumea ----------

function inHol() {
  if (K.lume !== "hol") { K.dezbraca?.(); K.lume = "hol"; }
}
async function inLumeaJocului(joc) {
  if (K.lume !== joc) { await K.imbraca?.(joc); K.lume = joc; }
}

// ---------- ecranele holului: fără cont, intrarea, „Fă o cameră”, ieșit ----------

const capulHolului = `<header class="cam-hol__cap">
    <h1 class="cam-hol__titlu">Cu colegii</h1>
    <p class="cam-hol__sub">O cameră de joc pentru toată clasa ori pentru câțiva prieteni. Fiecare joacă de pe telefon, iar tabla arată întrebările și clasamentul.</p>
  </header>`;
const inapoiLaJoc = `<p class="cam-hol__inapoi"><a class="tgame-back" href="#flashgame">← Înapoi la FlashGame</a></p>`;

function holul(html) {
  inHol();
  inRunda(false);
  puneLitera("Bangers"); // titlul holului și cartonașul FlashGame (aceeași legătură ca la jocuri.js)
  K.root.className = "cam-wrap";
  K.root.innerHTML = `<div class="cam cam--hol">${html}</div>`;
}

function arataCont() {
  opresteBucla();
  K.ecran = "cont";
  holul(`${capulHolului}
    <section class="cam-carte cam-carte--cont">
      <p class="cam-carte__sub">Camerele cer un cont pe site: așa știm cine e în cameră.</p>
      <a class="tgame-btn tgame-btn--primary" href="/comunitate/login/" data-cam="cont">Intră în cont</a>
    </section>
    ${inapoiLaJoc}`);
}

function arataIncarc() {
  K.ecran = "incarc";
  if (K.lume === "hol") holul(`<p class="cam-incarc" role="status">Se deschide camera…</p>`);
  else { K.root.className = "cam-wrap"; K.root.innerHTML = `<div class="cam ${esc(K.randator?.CLASA || "")}"><p class="cam-incarc" role="status">Se deschide camera…</p></div>`; }
}

function arataIntrarea(cod = "", mesaj = "") {
  opresteBucla();
  K.ecran = "intrare";
  holul(`${capulHolului}
    <div class="cam-hol">
      <section class="cam-carte cam-carte--cod" aria-labelledby="cam-am-cod">
        <h2 class="cam-carte__t" id="cam-am-cod">Am un cod</h2>
        <form class="cam-intra" novalidate>
          <label class="cam-eticheta" for="cam-cod">Codul camerei</label>
          <input id="cam-cod" class="cam-cod-camp" name="cam-cod" type="text" inputmode="numeric" autocomplete="off"
            pattern="[0-9]*" maxlength="5" enterkeyhint="go" autocapitalize="off" autocorrect="off" spellcheck="false"
            aria-describedby="cam-cod-ajutor cam-cod-mesaj" value="${esc(cod)}" />
          <p class="cam-ajutor" id="cam-cod-ajutor">Are 5 cifre și se vede pe tablă ori pe ecranul celui care a făcut camera.</p>
          <p class="cam-mesaj" id="cam-cod-mesaj" role="alert">${esc(mesaj)}</p>
          <button type="submit" class="tgame-btn tgame-btn--primary tgame-btn--lg cam-intra__buton">Intră</button>
        </form>
      </section>
      <section class="cam-carte cam-carte--fac" aria-labelledby="cam-fac">
        <h2 class="cam-carte__t" id="cam-fac">Fac o cameră</h2>
        <p class="cam-carte__sub">Alege jocul:</p>
        <div class="cam-jocuri">
          <button type="button" class="cam-joc cam-joc--flashgame" data-cam="fa" data-joc="flashgame"><span>FlashGame</span></button>
          ${!K.jocuri || K.jocuri.includes("verbgame") ? `<button type="button" class="cam-joc cam-joc--verbgame" disabled aria-describedby="cam-verb-curand"><span>VerbGame</span><small id="cam-verb-curand">în curând</small></button>` : ""}
        </div>
      </section>
    </div>
    ${inapoiLaJoc}`);
  if (!cod && window.matchMedia?.("(pointer: fine)").matches) K.root.querySelector("#cam-cod")?.focus({ preventScroll: true });
}

function puneCodul(cod) {
  const c = K.root?.querySelector("#cam-cod");
  if (c) c.value = cod;
}

function mesajLaIntrare(r) {
  if (r?.motiv === "nu_e") {
    const ramase = Number(r.ramase);
    const apoi = ramase === 0 ? " Pentru câteva minute nu mai poți încerca alt cod."
      : ramase === 1 ? " Mai ai o încercare." : ramase === 2 ? " Mai ai 2 încercări." : "";
    return MESAJE.nu_e + apoi;
  }
  if (r?.motiv === "asteapta") {
    const min = Math.max(1, Math.ceil((Number(r.secunde) || 60) / 60));
    return `Prea multe coduri greșite. Mai poți încerca peste ${countNoun(min, "minut", "minute")}.`;
  }
  return MESAJE[r?.motiv] || MESAJE.retea;
}

async function intraCuCod(cod) {
  const form = K.root?.querySelector(".cam-intra");
  if (!form || K.intra) return;
  const spune = (t) => { const m = form.querySelector(".cam-mesaj"); if (m) m.textContent = t; };
  if (!/^\d{5}$/.test(cod) || cod[0] === "0") return spune(MESAJE.forma);
  const bilet = K.bilet, buton = form.querySelector("button[type=submit]");
  deblocheazaSunetul(); // cât ține apăsarea (ori a cincea cifră): runda pornește mai târziu, fără nicio apăsare aici
  K.intra = true;
  form.classList.add("is-trimite");
  buton.disabled = true;
  spune("");
  try {
    const r = await intraCuCodul(cod);
    if (bilet !== K.bilet) return;
    if (r?.ok) {
      const st = await stareaCuCeasul(r.camera, 0, K.ceas);
      if (bilet !== K.bilet) return;
      if (st?.membru) return void intraInStare(st, bilet);
      return spune(MESAJE.scos);
    }
    spune(mesajLaIntrare(r));
    form.querySelector("#cam-cod")?.select();
  } catch (e) {
    if (bilet !== K.bilet) return;
    if (cheiaErorii(e) === "cont") return arataCont();
    spune(MESAJE.retea);
  } finally {
    K.intra = false;
    if (form.isConnected) { form.classList.remove("is-trimite"); buton.disabled = false; }
  }
}

async function arataFa(joc, setari = null) {
  const bilet = ++K.bilet;
  opresteBucla();
  K.schimb = false;
  arataIncarc();
  let R;
  try { [R] = await Promise.all([RANDATORI[joc](), inLumeaJocului(joc)]); }
  catch { if (bilet === K.bilet) arataIntrarea("", "Jocul nu s-a încărcat. Mai încearcă o dată."); return; }
  if (bilet !== K.bilet) return;
  K.joc = joc; K.randator = R;
  K.ajutor = (await R.pregateste?.().catch(() => ({}))) || {};
  if (bilet !== K.bilet) return;
  K.ecran = "fa";
  const tinute = { ...(iaLocal(cheiaSetarilor(joc)) || {}), ...(setari || {}) };
  const lat = window.matchMedia?.("(min-width: 1100px)").matches; // ecran lat: tabla clasei; îngust: telefonul cu care joci
  K.root.className = "cam-wrap";
  K.root.innerHTML = `<div class="cam ${esc(R.CLASA)} cam-fa">
      <header class="cam-cap">
        <a class="tgame-back cam-inapoi" href="#${joc}">← Înapoi la ${esc(NUME_JOC[joc])}</a>
        <span class="cam-cap__unelte">${butonSetari()}</span>
      </header>
      <form class="cam-setari cam-foaie" novalidate aria-labelledby="cam-fa-t">
        <h1 class="cam-fa__t" id="cam-fa-t">Fă o cameră <span>${esc(R.NUME)}</span></h1>
        ${R.setariHtml(tinute, { ...K.ajutor, clasa: K.clasa })}
        <label class="cam-bifa"><input type="checkbox" name="cam-joaca"${lat ? "" : " checked"} /><span>Joc și eu de pe acest aparat</span></label>
        <p class="cam-mesaj" role="alert"></p>
        <button type="submit" class="tgame-btn tgame-btn--primary tgame-btn--lg">Deschide camera</button>
      </form>
    </div>`;
  window.scrollTo({ top: 0, behavior: "instant" });
}

async function faCamera(form, noua = false) {
  if (K.ocupat || !K.randator) return;
  const spune = (t) => { const m = form.querySelector(".cam-mesaj"); if (m) m.textContent = t; };
  const setari = K.randator.citesteSetari(form);
  const joaca = !!form.querySelector('[name="cam-joaca"]')?.checked;
  punLocal(cheiaSetarilor(K.joc), setari);
  deblocheazaSunetul();
  const bilet = K.bilet, buton = form.querySelector("button[type=submit]");
  K.ocupat = true;
  buton.disabled = true;
  spune("");
  try {
    const r = await creeazaCamera(K.joc, setari, { joaca, noua });
    if (bilet !== K.bilet) return;
    if (r?.ok) {
      const st = await stareaCuCeasul(r.camera, 0, K.ceas);
      if (bilet === K.bilet && st?.membru) intraInStare(st, bilet);
      return;
    }
    if (r?.motiv === "are") {
      K.ocupat = false;
      const nou = await confirmDialog(`Camera ${esc(r.cod)} e încă deschisă. Dacă faci una nouă, cea veche se închide.`,
        { title: "Ai deja o cameră deschisă", okLabel: "Fac una nouă", cancelLabel: "Mă întorc în ea" });
      if (bilet !== K.bilet) return;
      if (nou) return await faCamera(form, true); // așteptat: abia apoi „Deschide camera” se descuie (finally)
      const st = await stareaCuCeasul(r.camera, 0, K.ceas);
      if (bilet === K.bilet && st?.membru) intraInStare(st, bilet);
      return;
    }
    spune(MESAJE[r?.motiv] || MESAJE.retea);
  } catch (e) {
    if (bilet !== K.bilet) return;
    const ch = cheiaErorii(e);
    if (ch === "cont") return arataCont();
    spune(ch === "setari" || ch === "joc" ? MESAJE.setari : ch === "fara_cod" ? MESAJE.fara_cod : MESAJE.retea);
  } finally {
    K.ocupat = false;
    if (form.isConnected) buton.disabled = false;
  }
}

/** Nu mai ești în cameră: scos, plecat ori camera închisă. */
function iesi(motiv) {
  opresteBucla();
  lasaStins();
  stergLocal(CHEIE_ACUM);
  K.camera = null; K.st = null; K.trimis = null; K.recap = null;
  K.ecran = "iesit";
  const spus = motiv === "inchisa" ? "Camera s-a închis."
    : motiv === "plecat" ? "Ai ieșit din cameră. Poți intra din nou cu același cod, cât timp camera e deschisă."
    : "Nu mai ești în camera aceasta.";
  holul(`<section class="cam-carte cam-iesit" role="status">
      <h1 class="cam-iesit__t">${esc(spus)}</h1>
      <div class="cam-butoane">
        <a class="tgame-btn tgame-btn--primary" href="#flashgame">Înapoi la FlashGame</a>
        <button type="button" class="tgame-btn" data-cam="intrare">Intră cu un cod</button>
      </div>
    </section>`);
}

// ---------- în cameră ----------

async function intraInStare(st, bilet = K.bilet) {
  const incarca = RANDATORI[st.joc];
  K.camera = st.camera; K.cod = st.cod; K.joc = st.joc;
  K.st = null; K.v = 0; K.trimis = null; K.cheie = ""; K.greseli = 0; K.recap = null; K.schimb = false; K.alesOm = null; K.anuntat = "";
  K.oprita = 0; K.judecate = null; K.vazute = null; K.pauzaApoi = 0; // rundele altei camere au aceleași numere (1, 2 …)
  punLocal(CHEIE_ACUM, { camera: st.camera, cod: st.cod, nr: st.eu?.nr ?? null, joc: st.joc, la: Date.now() });
  if (/^#camera=/.test(location.hash)) history.replaceState(null, "", "#camera"); // codul iese din adresă, fără alt desen
  if (!incarca) {
    holul(`<section class="cam-carte cam-iesit" role="status">
        <h1 class="cam-iesit__t">Camera e de ${esc(NUME_JOC[st.joc] || "alt joc")}, care vine în curând aici.</h1>
        <div class="cam-butoane"><button type="button" class="tgame-btn tgame-btn--primary" data-cam="plec">Ies din cameră</button>
          <a class="tgame-btn" href="#jocuri">Înapoi la jocuri</a></div>
      </section>`);
    K.ecran = "iesit";
    return;
  }
  try { [K.randator] = await Promise.all([incarca(), inLumeaJocului(st.joc)]); }
  catch { if (bilet === K.bilet) arataIntrarea(String(st.cod), "Jocul nu s-a încărcat. Mai încearcă o dată."); return; }
  if (bilet !== K.bilet) return;
  K.ecran = "camera";
  K.root.className = "cam-wrap";
  K.root.innerHTML = `<div class="cam ${esc(K.randator.CLASA)}" data-joc="${esc(st.joc)}">
      <p class="cam-banda" role="status" hidden>Legătura cu camera <span class="cam-nb">s-a</span> pierdut.<span class="cam-rupe"> </span>Încerc din nou…</p>
      <p class="cam-ascuns" aria-live="polite" data-anunt></p>
      <p class="cam-ascuns" aria-live="polite" data-anunt-colegi></p>
      <div class="cam-scena"></div>
    </div>`;
  K.randator.pregateste?.().then((a) => { if (K.camera === st.camera) { K.ajutor = a || {}; K.cheie = ""; deseneaza(); } }).catch(() => {});
  K.randator.viu?.pregateste(K.root, st, { acum: K.ceas.acum });
  tineAprins();
  primeste(st);
  reiaBucla();
}

function reiaBucla() {
  K.viu = true;
  clearInterval(K.tic);
  K.tic = setInterval(ticaie, 200);
  tineAprins();
  planifica();
}

/* Se opresc ceasurile camerei și tot ce e viu în ea (sunetul, mascota, strigătul). */
function opresteBucla() {
  K.randator?.viu?.pleaca();
  clearTimeout(K.timer); clearInterval(K.tic); clearTimeout(K.moment); clearTimeout(K.veste);
  K.timer = K.tic = K.moment = K.veste = 0;
}

/* Când se cere din nou starea (6.3): după faza camerei și la momentele știute. Cu fila ascunsă, nimic.
   urmatoareaCerere socotește singură întrebarea deschisă după ceas (starea ținută spune „numaratoare” până vine
   rezultatul: deschiderea nu schimbă versiunea); de aici află numai dacă răspunsul meu a plecat deja. */
function planifica() {
  clearTimeout(K.timer);
  if (!K.viu || !K.camera || K.ecran !== "camera" || document.hidden) return;
  const loc = K.st?.pas?.loc, raspuns = loc != null && K.trimis?.loc === loc && K.trimis.stare === "trimis";
  const { peste, plin } = urmatoareaCerere(K.st, { acum: K.ceas.acum(), greseli: K.greseli, plinLa: K.plinLa, raspuns });
  K.timer = setTimeout(() => cere({ plin }), peste);
}

/* O cerere de stare; una singură pe drum (dacă se mai cere între timp, pleacă imediat după ea). */
async function cere({ plin = false } = {}) {
  clearTimeout(K.timer);
  if (!K.camera || !K.viu) return;
  if (K.cere) { K.dinNou = (K.dinNou || false) || plin; return; }
  const bilet = K.bilet, camera = K.camera;
  K.cere = true;
  try {
    const st = await stareaCuCeasul(camera, plin ? 0 : K.v, K.ceas);
    if (bilet !== K.bilet || camera !== K.camera) return;
    if (K.greseli >= 2) showToast("Legătura a revenit.");
    K.greseli = 0;
    banda(false);
    primeste(st);
  } catch (e) {
    if (bilet !== K.bilet || camera !== K.camera) return;
    const ch = cheiaErorii(e);
    if (ch === "cont") return arataCont();
    if (ch === "nu_esti") return iesi("afara");
    K.greseli += 1;
    if (K.greseli >= 2) banda(true);
  } finally {
    K.cere = false;
    if (bilet === K.bilet && K.camera === camera) {
      if (K.dinNou !== null) { const p = K.dinNou; K.dinNou = null; cere({ plin: p }); }
      else planifica();
    }
  }
}

function banda(da) {
  const b = K.root?.querySelector(".cam-banda");
  if (b && b.hidden === da) b.hidden = !da;
}

function primeste(st) {
  if (!st) return;
  if (st.membru === false) return iesi(st.scos ? "scos" : "afara");
  if (!("faza" in st)) { // răspunsul scurt: aceeași versiune, doar numărătorile
    if (K.st) Object.assign(K.st, { raspunsuri: st.raspunsuri, activi: st.activi, au_raspuns: st.au_raspuns });
    return potriveste();
  }
  const inainte = K.st;
  K.st = st; K.v = st.v; K.plinLa = K.ceas.acum();
  if (st.faza === "inchisa") return iesi("inchisa");
  if (st.eu?.plecat) return iesi("plecat");
  if (inainte && inainte.runda !== st.runda) { K.recap = null; K.semnalate.clear(); }
  // Câte întrebări s-au judecat, după ce vede pagina: rezultatul uneia, ori următoarea pe drum (vezi dinCate).
  const judecate = st.faza === "rezultate" ? st.loc : st.faza === "numaratoare" || st.faza === "intrebare" ? st.loc - 1 : st.trecut?.loc ?? -1;
  if (judecate >= 0 && !(K.vazute?.runda === st.runda && K.vazute.n >= judecate)) K.vazute = { runda: st.runda, n: judecate };
  // Ce am trimis la întrebarea de acum: baza îl ține minte (și după o reîncărcare). Ea are dreptate.
  if (st.pas?.ales != null) K.trimis = { loc: st.pas.loc, ales: String(st.pas.ales), stare: "trimis" };
  else if (K.trimis && (K.trimis.loc !== st.loc || st.runda !== inainte?.runda)) K.trimis = null;
  if (st.faza !== "asteapta") K.schimb = false;
  deseneaza();
  planificaMomente();
  if (K.pauzaApoi && st.faza === "rezultate" && !K.ocupat) { const a = K.pauzaApoi === st.runda; K.pauzaApoi = 0; if (a) comanda("pauza"); }
}

/* Faza camerei, după ceasul bazei: întrebarea se arată exact la deschisa_la (venise dinainte), iar după
   termen, „Timpul s-a terminat.” până vine rezultatul. Deschiderea nu schimbă versiunea, deci starea venită în
   numărătoare (cu întrebarea în ea) rămâne cea ținută toată întrebarea: după deschisa_la e „intrebare”, iar după
   termen „timp”, ca o stare venită cu faza „intrebare”. */
function fazaLocala(st = K.st) {
  const t = K.ceas.acum();
  if (st.faza === "numaratoare" && (!st.pas || !(t >= la(st.deschisa_la)))) return "numaratoare";
  if (st.faza === "numaratoare" || st.faza === "intrebare") return t > la(st.termen) ? "timp" : "intrebare";
  return st.faza;
}

/* Ce se vede: { st, faza }. De la judecată până la întrebarea următoare, pe ecran stă rezultatul: 2 secunde cât ține faza
   „rezultate”, apoi cele 3 de numărătoare și pauza pusă în tot acest timp, când starea e deja a întrebării următoare, dar
   aduce și întrebarea dinainte, cu rezultatul ei (`trecut`, 0168). `st.urmeaza`: clipa (ms, ceasul bazei) în care vine
   întrebarea următoare ori podiumul; NaN în pauză. Prima numărătoare și o bază fără `trecut` au scena lor. */
function peEcran(st = K.st) {
  const faza = fazaLocala(st), tine = /^(numaratoare|pauza)$/.test(faza) && !!st.trecut?.rezultat;
  const urmeaza = faza === "rezultate" ? la(st.urmatoarea_la) + (laUltima(st) ? 0 : PREGATIRE) : faza === "numaratoare" ? la(st.deschisa_la) : NaN;
  return { faza: tine ? "rezultate" : faza, st: { ...st, urmeaza, ...(tine ? { loc: st.trecut.loc, pas: st.trecut } : {}) } };
}

/* Ceasurile exacte: întrebarea apare la deschisa_la, cuvântul rămas în câmp pleacă înainte de termen, apoi se încuie. */
function planificaMomente() {
  clearTimeout(K.moment);
  const st = K.st;
  if (!st || K.ecran !== "camera") return;
  const t = K.ceas.acum();
  const urm = [la(st.deschisa_la), la(st.termen) - SCRIS_INAINTE, la(st.termen) + 1].filter((m) => m > t).sort((a, b) => a - b)[0];
  if (urm) K.moment = setTimeout(() => { trimiteScrisul(); ticaie(); planificaMomente(); }, Math.min(urm - t + 4, 2 ** 31 - 1));
}

function ticaie() {
  if (!K.st || K.ecran !== "camera") return;
  const { st, faza } = peEcran();
  if (faza !== K.fazaDesenata) return deseneaza();
  potriveste();
  K.randator?.viu?.tic({ st, faza, tabla: !!st.tabla, trimis: trimisulMeu(st) });
}

// ---------- desenul ----------

function deseneaza() {
  const cam = K.root?.querySelector(".cam"), scena = cam?.querySelector(".cam-scena");
  if (!K.st || !scena || K.ecran !== "camera") return;
  const { st, faza } = peEcran();
  const tabla = !!st.tabla;
  const altaFaza = faza !== K.fazaDesenata;
  K.fazaDesenata = faza;
  cam.classList.toggle("cam--tabla", tabla);
  cam.classList.toggle("cam--telefon", !tabla);
  cam.classList.toggle("cam--sef", eSef(st));
  cam.dataset.faza = faza;
  // Tabla e scena: ecranul e al ei în toate fazele. Pe telefon, numai în rundă; când e culcat, în sala de așteptare și
  // la podium se retrage doar antetul (altfel ar lua jumătate din ecran).
  const plin = tabla || FAZE_RUNDA.includes(faza);
  inRunda(plin || scund(), plin);
  const v = tabla ? vedereaTablei(st, faza) : vedereaTelefonului(st, faza);
  const nou = v.cheie !== K.cheie;
  if (nou) {
    const scris = scena.querySelector(".cam-camp:not(:disabled)")?.value || "";
    K.randator.viu?.inainte();
    K.cheie = v.cheie;
    K.parti = {};
    puneIn(scena, () => v.scena(scris));
  }
  potrivesteParti(v.parti || {});
  marcheazaAles();
  potrivesteX();
  if (faza === "podium") potrivesteTreptele();
  if (faza === "podium" && !tabla) aflaJudecatele(st);
  potrivesteLaturile();
  if (tabla) strangeTabla();
  strangeTelefonul(st, faza, tabla, nou);
  if (nou) dupaScena(st, faza, tabla, altaFaza); // după părți: scena are deja înălțimea ei când se aduce sus
  if (!tabla && (faza === "intrebare" || faza === "timp")) { // vestea răspunsului meu, pe aceeași carte
    const carte = scena.querySelector(".cam-card");
    if (carte) K.randator.potrivesteCartea?.(carte, st.pas, { faza, trimis: trimisulMeu(st) });
  }
  const din = scena.querySelector("[data-din]"); // runda oprită: din câte, se află abia după recapitulare
  if (din && din.textContent !== String(dinCate(st))) din.textContent = dinCate(st);
  potriveste();
  K.randator.viu?.dupa({ st, faza, tabla, noua: nou, trimis: trimisulMeu(st), din: faza === "podium" ? dinCate(st) : 0, pauza: fazaLocala() === "pauza" });
}

/* Răspunsul meu la întrebarea de acum, ori null. La un rezultat venit prin `trecut`, îl știe baza (`ales`). */
const trimisulMeu = (st) => (K.trimis && K.trimis.loc === st.loc ? K.trimis
  : st.pas === st.trecut && st.pas?.ales != null ? { loc: st.loc, ales: String(st.pas.ales), stare: "trimis" } : null);

function potrivesteParti(parti) {
  for (const [p, fa] of Object.entries(parti)) {
    nume = [];
    const html = fa();
    const semn = `${html}\u0000${nume.join("\u0001")}`;
    if (K.parti[p] === semn) continue;
    const locuri = K.root.querySelectorAll(`[data-parte="${p}"]`);
    if (!locuri.length) continue;
    const lista = nume;
    K.parti[p] = semn;
    for (const el of locuri) {
      // Focul de pe un buton din parte (un „×” din listă, „Primește înapoi”) rămâne pe același buton după desen
      // (intră cineva nou cât gazda umblă cu tastele prin listă); dacă omul a ieșit, trece pe primul „×”.
      const f = document.activeElement, urma = f && el.contains(f) && f.dataset?.cam ? f : null;
      el.innerHTML = html;
      scrieNumele(el, lista);
      if (urma) {
        const sel = `[data-cam="${CSS.escape(urma.dataset.cam)}"]${urma.dataset.nr != null ? `[data-nr="${CSS.escape(urma.dataset.nr)}"]` : ""}`;
        // „Pauză” și „Continuă” își iau locul una alteia: focul rămâne pe butonul acela
        const pereche = urma.matches(".cam-om__x") ? ".cam-om__x" : { pauza: '[data-cam="continua"]', continua: '[data-cam="pauza"]' }[urma.dataset.cam];
        (el.querySelector(sel) || (pereche ? el.querySelector(pereche) : null))?.focus({ preventScroll: true });
      }
    }
  }
}

/* Lista gazdei: cel atins are „×” lângă nume (9.3: pe atingere ori trecere apare „×”). Clasa nu stă în HTML-ul
   listei, ca lista să nu se deseneze din nou (cu intrarea fiecărui nume) la fiecare atingere. */
function marcheazaAles() {
  for (const li of K.root?.querySelectorAll(".cam-om[data-nr]") || []) li.classList.toggle("is-ales", Number(li.dataset.nr) === K.alesOm);
}

/* Cu tastatura, lista e o singură oprire a lui Tab (P11): un singur „×” are tabindex 0 (ultimul pe care a stat
   focul ori primul), iar săgețile, Home și End trec de la un nume la altul. Altfel, cu 30 de nume, „Pornește
   runda” ar veni abia după 30 de opriri. Și tabindex-ul stă în afara HTML-ului listei, ca la marcheazaAles. */
function potrivesteX() {
  for (const lista of K.root?.querySelectorAll(".cam-oameni") || []) {
    const toate = [...lista.querySelectorAll(".cam-om__x")];
    const ales = toate.find((x) => Number(x.dataset.nr) === K.xNr) || toate[0];
    for (const x of toate) x.tabIndex = x === ales ? 0 : -1;
  }
}
function mutaX(x, tasta) {
  const toate = [...(x.closest(".cam-oameni")?.querySelectorAll(".cam-om__x") || [])];
  const i = toate.indexOf(x);
  if (i < 0) return;
  let j = tasta === "Home" ? 0 : tasta === "End" ? toate.length - 1 : tasta === "ArrowLeft" ? i - 1 : tasta === "ArrowRight" ? i + 1 : i;
  if (tasta === "ArrowUp" || tasta === "ArrowDown") {
    // în grila numelor: cel de pe rândul de deasupra ori de dedesubt, cât mai drept sub (ori peste) cel de acum
    const r = x.closest(".cam-om").getBoundingClientRect(), mij = r.left + r.width / 2, jos = tasta === "ArrowDown";
    let d0 = Infinity;
    toate.forEach((y, k) => {
      const q = y.closest(".cam-om").getBoundingClientRect();
      if (jos ? q.top < r.bottom - 1 : q.bottom > r.top + 1) return;
      const d = Math.abs(q.top - r.top) * 10 + Math.abs(q.left + q.width / 2 - mij);
      if (d < d0) { d0 = d; j = k; }
    });
  }
  j = Math.max(0, Math.min(toate.length - 1, j));
  if (j !== i) toate[j].focus();
}
function alegeOm(nr) {
  K.alesOm = K.alesOm === nr ? null : nr;
  marcheazaAles();
  K.root?.querySelector(".cam-om.is-ales")?.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
}

/* Numele de pe trepte stau pe un rând: unul lung se micșorează până încape (cel mult cu o treime), abia apoi se
   taie cu „…” (întreg rămâne în title și pentru cititorul de ecran). Lățimile se iau cu zecimale: scrollWidth e
   rotunjit, iar „…” apare și când numele iese doar cu o fracțiune de pixel. */
function potrivesteTreptele() {
  if (K.ecran !== "camera") return;
  for (const om of K.root?.querySelectorAll(".cam-treapta__om") || []) {
    const n = om.querySelector(".cam-n");
    if (!n) continue;
    om.style.removeProperty("font-size");
    const mare = parseFloat(getComputedStyle(om).fontSize) || 16;
    const text = document.createRange();
    text.selectNodeContents(n);
    const iese = () => text.getBoundingClientRect().width > n.getBoundingClientRect().width + 0.05;
    for (let f = mare; iese() && f > mare * 0.67;) {
      f -= 0.5;
      om.style.fontSize = `${f}px`; // se socotește din nou la orice schimbare de mărime (leaga)
    }
  }
}

/* Pe un ecran lat (laptopul celui care joacă), colegii stau pe laturile cărții: cine a răspuns deja, apoi cine a
   răspuns corect (în stânga) și cine a greșit (în dreapta). Unde nu e loc de amândouă părțile, stau sub ea ori în ea.
   Se măsoară, nu se întreabă @media: joc-ecran.js mărește literele paginii (rem), deci și coloanele. La rezultat,
   cartea e cel puțin cât foaia cea mai lungă, ca numele unei clase întregi să nu iasă pe sub marginea jocului. */
function potrivesteLaturile() {
  const cam = K.root?.querySelector(".cam--telefon");
  if (!cam || K.ecran !== "camera") return;
  const pagina = document.documentElement, { left, right } = cam.getBoundingClientRect();
  const m = (cam.closest("main") || pagina).getBoundingClientRect(); // ce iese din <main> se taie: la „Telefon” și „Tabletă”, el e mai îngust decât ecranul
  const lat = Math.min(left - Math.max(0, m.left), Math.min(pagina.clientWidth, m.right) - right) >= 15.6 * (parseFloat(getComputedStyle(pagina).fontSize) || 16) / (Number(cam.style.getPropertyValue("--lit")) || 1); // litera paginii, ca și cum nu s-ar fi strâns
  cam.classList.toggle("are-laturi", lat);
  const masa = cam.querySelector(".cam-masa"), foi = lat && masa ? [...masa.querySelectorAll(".cam-latura")].map((x) => x.offsetHeight) : [];
  if (masa) masa.style.minHeight = foi.length ? `${(Math.max(...foi) + 8) / (parseFloat(getComputedStyle(pagina).fontSize) || 16)}rem` : ""; // în rem: se strânge odată cu pagina (joc-incape.js)
}

/* Tabla e scena: totul pe un ecran, fără derulare. O întrebare lungă ar împinge butoanele gazdei sub ecran; atunci
   literele întrebării (enunț, variante, explicație) se strâng pas cu pas, prin --cam-strans, până încape scena,
   cel mult la jumătate: nimic nu se caută derulând, nici pe un laptop scund. Sub 0,7 (greu de citit din ultima bancă)
   se ajunge numai la întrebările cele mai lungi. */
function strangeTabla() {
  const cam = K.root?.querySelector(".cam--tabla");
  if (!cam || K.ecran !== "camera") return;
  cam.classList.remove("is-plina", "is-taiata");
  cam.style.removeProperty("--cam-strans"); // se socotește din nou la fiecare desen și la orice mărime nouă
  if (!cam.querySelector(".cam-card .cam-q")) return;
  const cs = getComputedStyle(cam);
  let loc = parseFloat(cs.minHeight) || window.innerHeight;
  if (cs.boxSizing !== "border-box") loc += ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((s, p) => s + (parseFloat(cs[p]) || 0), 0);
  // cu numele sub variante („cine ce a răspuns”) se strâng întâi spațiile, ca numele să rămână citețe din bancă
  if (cam.querySelector(".cam-variante.are-nume") && cam.offsetHeight > loc + 1) cam.classList.add("is-plina");
  let k = 1, h = cam.offsetHeight;
  while (h > loc + 1 && k > 0.501) {
    const k2 = Math.round((k - 0.05) * 100) / 100;
    cam.style.setProperty("--cam-strans", String(k2));
    const h2 = cam.offsetHeight;
    if (h2 >= h - 0.5) { // nu mai ajută (scena e ținută înaltă de altceva): rămâne pasul de dinainte
      if (k === 1) cam.style.removeProperty("--cam-strans");
      else cam.style.setProperty("--cam-strans", String(k));
      break;
    }
    k = k2; h = h2;
  }
  // tot nu încape: la rezultat se strâng spațiile, apoi pasajul citat, deja citit, rămâne pe două rânduri (joc-camera.css)
  if (h > loc + 1) {
    cam.classList.add("is-plina");
    if (cam.offsetHeight > loc + 1) cam.classList.add("is-taiata");
  }
}

/* Telefonul, în rundă: tot pe un ecran, fără derulare, cu tot cu explicație și cu numele colegilor (joc-incape.js). */
const TREPTE_LOC = treptele({ q: [0.88, 0.72] });
function strangeTelefonul(st, faza, tabla, nou = true) {
  const cam = K.root?.querySelector(".cam--telefon");
  if (tabla || !cam || !FAZE_RUNDA.includes(faza)) return elibereaza();
  if (!nou) return incapeIar(); // a venit un nume, o veste: numai dacă nu mai încape
  const fel = faza !== "rezultate" ? "intrebare" : st.pas?.rezultat?.bun ? "bun" : "gresit";
  incape(cam, { fel, trepte: TREPTE_LOC, mereu: true, tine: ["intrebare", "bun", "gresit"] });
}

/* Telefonul s-a întors: antetul site-ului se retrage (culcat) ori revine (drept), în sala de așteptare și la
   podium; în rundă stă retras oricum. */
function laRotire() {
  const st = K.st;
  if (K.ecran !== "camera" || !st || st.tabla || FAZE_RUNDA.includes(fazaLocala(st))) return;
  const culcat = scund(), cam = K.root?.querySelector(".cam");
  inRunda(culcat, false);
  if (culcat && cam) aduSus(cam);
  else window.scrollTo({ top: 0, behavior: "instant" });
}

/* După o scenă nouă: sus pe ecran în rundă, vibrația telefonului la o întrebare nouă, anunțul rezultatului. */
function dupaScena(st, faza, tabla, altaFaza) {
  const cam = K.root.querySelector(".cam");
  if (tabla || FAZE_RUNDA.includes(faza) || scund()) aduSus(cam);
  // telefonul, în așteptare ori la podium: pagina de sus, cu antetul ei (ca la sfârșitul rundei de unul singur),
  // dar numai la o fază nouă („Vezi răspunsurile” ori „Schimbă setările” rămân pe loc și duc ele la ce s-a deschis)
  else if (altaFaza) window.scrollTo({ top: 0, behavior: "instant" });
  if (faza === "intrebare" && !tabla && st.eu?.joaca) {
    const aceasta = `${st.runda}:${st.loc}`;
    if (K.vibratLa !== aceasta) { K.vibratLa = aceasta; vibreaza(40); }
    if (window.matchMedia?.("(pointer: fine)").matches) K.root.querySelector(".cam-camp:not(:disabled)")?.focus({ preventScroll: true });
  }
  const spus = faza === "rezultate" && st.pas?.rezultat ? (tabla ? "Rezultatul întrebării." : K.randator.verdict?.(st.pas)?.[1] || "")
    : faza === "intrebare" ? `${K.randator.aCata(st.loc, st.n)}.` // a venit singură, peste rezultat
    : faza === "pauza" ? "Pauză. Jocul continuă în curând." : faza === "podium" ? `Runda s-a terminat.${!tabla && loculLaSfarsit(st) ? ` ${loculLaSfarsit(st)}.` : ""}` : "";
  anunta(`${st.runda}:${st.loc}:${faza}`, spus);
}

/* Ce aude cititorul de ecran. Scena se desenează din nou la fiecare veste, deci o regiune aria-live din ea s-ar
   naște plină și n-ar fi citită; [data-anunt] stă în pagină cât ești în cameră. Fiecare veste (`cheie`) se spune o
   dată: o scenă desenată iar (după „Semnalează”, „Vezi răspunsurile”) n-o mai spune. Același text ca vestea de
   dinainte (rezultatul fiecărei întrebări, pe tablă) se golește întâi, ca să fie citit din nou. */
function anunta(cheie, text) {
  const a = K.root?.querySelector("[data-anunt]");
  if (!a || !text || K.anuntat === cheie) return;
  K.anuntat = cheie;
  if (a.textContent !== text) { a.textContent = text; return; }
  a.textContent = "";
  setTimeout(() => { if (K.anuntat === cheie && a.isConnected) a.textContent = text; }, 150);
}

/* Ce se schimbă fără o scenă nouă: numărătorile, ceasurile, butoanele, rândul de stare. */
function potriveste() {
  const st = K.st, r = K.root;
  if (!st || !r || K.ecran !== "camera") return;
  const t = K.ceas.acum();
  const scrie = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  const raspunsuri = Number(st.raspunsuri) || 0, activi = Math.max(Number(st.activi) || 0, raspunsuri);
  const cati = r.querySelector('[data-c="au-raspuns"]'), scrisi = `${raspunsuri} din ${activi} ${raspunsuri === 1 ? "a răspuns" : "au răspuns"}`;
  if (cati && cati.textContent !== scrisi && !(K.fazaDesenata === "rezultate" && st.trecut && st.trecut.loc !== st.loc)) { // rezultatul, cât merge numărătoarea: cifrele sunt deja ale întrebării următoare
    if (cati.textContent && raspunsuri && !calm()) { cati.classList.remove("e-nou"); void cati.offsetWidth; cati.classList.add("e-nou"); }
    cati.textContent = scrisi;
  }
  // numărătoarea de dinaintea întrebării
  const numar = r.querySelector('[data-c="numar"]');
  if (numar) {
    const s = Math.max(0, Math.ceil((la(st.deschisa_la) - t) / 1000));
    const text = s > 0 ? String(s) : "…";
    if (numar.textContent !== text) {
      numar.textContent = text;
      if (!calm()) { numar.classList.remove("e-nou"); void numar.offsetWidth; numar.classList.add("e-nou"); }
    }
  }
  // cercul timpului
  for (const c of r.querySelectorAll("[data-ceas]")) {
    const { k, putin, cifra } = timpulRamas(Number(c.dataset.ceas), st, t);
    c.style.setProperty("--k", k);
    c.classList.toggle("is-putin", putin);
    scrie(c.querySelector("b"), cifra);
  }
  numaraPana(r.querySelector('[data-c="urmeaza"]'), t);
  // butoanele gazdei
  const porn = r.querySelector('[data-cam="porneste"]');
  if (porn) porn.disabled = !(st.jucatori || []).some((j) => j.joaca);
  const inc = r.querySelector('[data-cam="incuie"], [data-cam="descuie"]');
  if (inc) { inc.dataset.cam = st.incuiata ? "descuie" : "incuie"; scrie(inc, st.incuiata ? "Descuie camera" : "Încuie camera"); }
  for (const b of r.querySelectorAll(".cam-gazda button, .cam-gazda__mic button")) b.toggleAttribute("aria-busy", K.ocupat);
  // rândul de sub întrebare, pe telefon: vestea răspunsului meu (spusă și cititorului de ecran), ori îndemnul
  const stare = r.querySelector('[data-c="stare"]');
  if (stare) {
    const veste = vesteaRaspunsului(st), scris = stare.textContent;
    scrie(stare, veste || K.randator?.indemn?.(st.pas) || "");
    if (stare.textContent !== scris) incapeIar(); // vestea poate ține două rânduri
    if (veste) anunta(`${st.runda}:${st.loc}:${veste}`, veste);
  }
  vesteaColegilor(st);
}

/* Sub rezultat: „Întrebarea următoare în 5”, 4, apoi „Pregătește-te!” 3, 2, 1. După ultima întrebare, „Podiumul în 5”. */
function numaraPana(el, t) {
  if (!el) return;
  const { st } = peEcran(), sta = fazaLocala() === "pauza", s = Math.ceil((st.urmeaza - t) / 1000);
  const gata = s <= PREGATIRE / 1000, merge = s > 0 && s <= 10; // peste atât (o bază mai veche), nu se numără nimic
  const text = sta ? "Pauză. Jocul continuă în curând." : !merge ? "" : laUltima(st) ? "Podiumul în" : gata ? "Pregătește-te!" : "Întrebarea următoare în";
  if (sta) anunta(`${st.runda}:${st.loc}:pauza`, text);
  const [spus, cifra] = el.children, scris = sta || !merge ? "" : String(s);
  el.classList.toggle("is-gol", !text);
  el.classList.toggle("is-gata", !!scris && gata);
  if (spus.textContent !== text) spus.textContent = text;
  if (cifra.textContent === scris) return;
  cifra.textContent = scris;
  if (scris && !calm()) { cifra.classList.remove("e-nou"); void cifra.offsetWidth; cifra.classList.add("e-nou"); }
}
/* Gazda are „Pauză” lângă numărătoare: numai 5 secunde s-o găsească, deci e și ea mereu pe ecran. Pe tablă, unde scena
   se vede toată, stă dedesubt, cu „Oprește runda”. */
const urmeazaHtml = (cuPauza) => `<div class="cam-urmeaza-loc"><p class="cam-urmeaza is-gol" data-c="urmeaza" aria-live="off"><span></span><b></b></p>${
  cuPauza ? `<span class="cam-gazda__mic" data-parte="pauza"></span>` : ""}</div>`;
const butonulPauzei = (st) => (!eSef(st) ? "" : fazaLocala(st) === "pauza" ? `<button type="button" class="tgame-btn tgame-btn--primary" data-cam="continua">Continuă</button>`
  : `<button type="button" class="tgame-btn" data-cam="pauza">Pauză</button>`);

/* Cine a răspuns deja la întrebarea deschisă (`au_raspuns`, de la 0167: numai cine, nu și ce ori dacă e bine). Cei noi
   se anunță o clipă deasupra cărții, cu un sunet scurt, iar numele lor rămân în rândul „Au răspuns”. La prima stare a
   unei întrebări (pagina reîncărcată la mijlocul ei) lista se ia ca știută, fără anunțuri. Cineva intrat chiar acum
   n-are încă nume aici: se anunță când vine lista întreagă. */
function vesteaColegilor(st) {
  if (!Array.isArray(st.au_raspuns)) return; // baza de dinainte de 0167
  const oameni = new Map((st.jucatori || []).map((j) => [j.nr, j])), cheie = `${st.camera}:${st.runda}:${st.loc}`;
  const acum = st.au_raspuns.filter((nr) => oameni.has(nr));
  if (K.auzit?.cheie !== cheie) K.auzit = { cheie, nr: new Set(acum) };
  const noi = acum.filter((nr) => !K.auzit.nr.has(nr));
  for (const nr of noi) K.auzit.nr.add(nr);
  if (!/^(intrebare|timp)$/.test(K.fazaDesenata)) return;
  const din = Math.max(Number(st.activi) || 0, st.au_raspuns.length);
  const rand = K.root.querySelector('[data-c="colegi"]'), semn = `${acum.join()}/${din}`;
  const ascuns = rand?.hidden;
  if (rand) rand.hidden = !cuColegii(st); // primul coleg poate intra în mijlocul întrebării
  if (rand && rand.dataset.semn !== semn) {
    rand.dataset.semn = semn;
    puneIn(rand, () => raspunseraHtml(st, acum.map((nr) => oameni.get(nr)).reverse(), din, noi));
  }
  if (rand && rand.hidden !== ascuns) incapeIar(); // rândul apărut ia și el din ecran
  const altii = noi.filter((nr) => nr !== st.eu?.nr).map((nr) => oameni.get(nr));
  if (altii.length) spuneVestea(st, altii, din);
}

/* „Laura T. a răspuns!”, o clipă. Un anunț nou îl ia pe cel dinainte. Cititorul de ecran îl spune numai într-o cameră
   mică (într-o clasă ar vorbi fără oprire peste întrebare) și din regiunea lui, ca vestea răspunsului meu, din
   [data-anunt], să nu fie luată de la capăt după fiecare coleg. */
function spuneVestea(st, cine, din) {
  const loc = K.root.querySelector(".cam-vesti"), spus = K.root.querySelector("[data-anunt-colegi]"), n = cine.length, [a, b] = cine;
  if (!loc) return;
  puneIn(loc, () => `<span class="cam-veste${n === 2 ? " is-doi" : ""}">${bulina(a.culoare)}${numele(a.nume)}${n === 2 ? ` și ${numele(b.nume)}`
    : n > 2 ? ` și încă ${countNoun(n - 1, "coleg", "colegi")}` : ""} <b>${n === 1 ? "a răspuns!" : "au răspuns!"}</b></span>`);
  clearTimeout(K.veste);
  K.veste = setTimeout(() => loc.replaceChildren(), 2800);
  if (spus && !st.tabla && din <= CAMERA_MICA) spus.textContent = `Întrebarea ${st.loc}: ${cine.map((j) => j.nume).join(", ")} ${n === 1 ? "a răspuns" : "au răspuns"}.`;
  K.randator?.viu?.coleg?.({ st, tabla: !!st.tabla, cati: st.au_raspuns.length, din, mic: din <= CAMERA_MICA, chip: loc.firstElementChild });
}

/* Rândul „Au răspuns 2 din 5”, cu numele, cel mai nou primul. Pe telefon e un singur rând, mereu la fel de înalt (și
   gol), ca butoanele de sub el să nu se mute când mai răspunde cineva; pe ecranul lat, o foaie în stânga cărții. */
const CATI_IN_RAND = 12;
function raspunseraHtml(st, cine, din, noi) {
  if (!cine.length) return `<p class="cam-raspunsera__t">Încă n-a răspuns nimeni.</p>`;
  const n = st.au_raspuns.length, rest = n - Math.min(cine.length, CATI_IN_RAND);
  return `<p class="cam-raspunsera__t">${n === 1 ? "A răspuns" : "Au răspuns"} <b>${n} din ${din}</b></p>
    <p class="cam-raspunsera__nume">${cine.slice(0, CATI_IN_RAND).map((j) => `<span class="cam-ales${j.nr === st.eu?.nr ? " is-eu" : ""}${noi.includes(j.nr) ? " is-nou" : ""}">${omHtml(j)}</span>`).join(" ")}${
      rest > 0 ? ` <span class="cam-ales cam-ales--rest">+${rest}</span>` : ""}</p>`;
}

/* Ce s-a întâmplat cu răspunsul meu la întrebarea de acum; "" cât n-am răspuns și mai e timp. */
function vesteaRaspunsului(st) {
  const faza = fazaLocala(st);
  const tr = trimisulMeu(st);
  if (tr?.stare === "trimite") return "Se trimite…";
  if (tr?.stare === "trimis") return tr.laSfarsit ? "Timpul s-a terminat: cuvântul scris a plecat." : "Trimis. Așteaptă rezultatul.";
  if (faza === "timp" || tr?.stare === "tarziu") return "Timpul s-a terminat.";
  if (tr?.stare === "nu") return "Nu s-a putut trimite. Încearcă din nou.";
  return "";
}

// ---------- tabla ----------

function codHtml(cod) {
  const c = String(cod ?? "");
  return `<div class="cam-cod" role="img" aria-label="Codul camerei: ${esc(c.split("").join(" "))}">${c.split("").map((x, i) =>
    `<span class="cam-cod__cifra" style="--i:${i}" aria-hidden="true">${esc(x)}</span>`).join("")}</div>`;
}

const rezumatul = (st) => `${NUME_JOC[st.joc] || ""} · ${K.randator.rezumat(st.setari, K.ajutor)}`;
/* Rezumatul ca HTML: pe tablă, fiecare bucată („30 de secunde”) rămâne întreagă pe un rând; pe telefon se poate
   rupe (altfel primul rând ar rămâne scurt și s-ar întinde cu goluri mari), dar numărul nu se desparte de cuvântul
   de după el (.cam-nb, fără spațiu special în text). „·” rămâne la capătul rândului, lângă bucata dinaintea lui. */
const rezumatHtml = (st) => rezumatul(st).split(" · ")
  .map((x) => `<span class="cam-bucata">${esc(x).replace(/(\d+) (\S+)/g, '<span class="cam-nb">$1 $2</span>')}</span>`).join("\u00a0· ");
/* Ai cu cine juca? Altfel, rândul „Au răspuns” de lângă carte stă ascuns. */
const cuColegii = (st) => (st.jucatori || []).filter((j) => j.joaca).length > 1;
const LOCUL_VESTII = `<span class="cam-vesti" aria-hidden="true"></span>`; // cititorul de ecran o are din [data-anunt-colegi]

/* Cei care joacă, fără tabla însăși (gazda care nu joacă). */
const jucatorii = (st) => (st.jucatori || []).filter((j) => !(j.gazda && !j.joaca));

function capulTablei(st, mijloc = "") {
  return `<header class="cam-cap cam-cap--tabla">
      <span class="cam-cap__joc">${esc(NUME_JOC[st.joc] || "")}</span>
      ${mijloc}
      <span class="cam-cap__cod">Codul <b>${esc(st.cod)}</b></span>
      <span class="cam-cap__unelte">${butoaneSunet(butonSetari({ voce: true }))}</span>
    </header>`;
}

/* Bara de sus a rundei: „Întrebarea 3 din 12”, cercul timpului, „17 din 28 au răspuns”. */
function bordulTablei(st, { ceas = true, raspunsuri = true } = {}) {
  const secunde = Number(st.pas?.intrebare?.secunde) || 0;
  return `<div class="cam-bord cam-bord--tabla">
      <span class="cam-bord__loc">${esc(K.randator.aCata(st.loc, st.n))}</span>
      ${ceas && secunde ? ceasHtml(secunde, st) : `<span class="cam-bord__gol"></span>`}
      ${raspunsuri ? `<span class="cam-bord__raspunsuri">${LOCUL_VESTII}<span class="cam-bord__cati" data-c="au-raspuns" aria-live="off"></span></span>` : `<span class="cam-bord__gol"></span>`}
    </div>`;
}

/* Cât arată cercul timpului acum: arcul (--k, de la 1 la 0), roșu pe ultimele 8 secunde (ca fitilul jocului de unul
   singur), cifra din mijloc. */
function timpulRamas(secunde, st, t = K.ceas.acum()) {
  const tot = secunde * 1000, ramas = Math.max(0, Math.min(tot, la(st?.termen) - t));
  const bun = Number.isFinite(ramas);
  return { k: (bun && tot ? ramas / tot : 0).toFixed(3), putin: bun && ramas < 8000, cifra: bun ? String(Math.ceil(ramas / 1000)) : "" };
}
/* Cercul se desenează de la început cu timpul de acum: altfel, la o scenă nouă (de pildă „Timpul s-a terminat.”),
   arcul ar porni plin și s-ar goli vizibil (are tranziție) până la cât trebuie. */
function ceasHtml(secunde, st) {
  const { k, putin, cifra } = timpulRamas(secunde, st);
  return `<span class="cam-ceas${putin ? " is-putin" : ""}" data-ceas="${secunde}" style="--k:${k}" role="timer" aria-label="Timpul rămas">
    <svg viewBox="0 0 44 44" aria-hidden="true"><circle class="cam-ceas__fond" cx="22" cy="22" r="18.5"/><circle class="cam-ceas__arc" cx="22" cy="22" r="18.5" pathLength="100"/></svg>
    <b aria-hidden="true">${cifra}</b></span>`;
}

function vedereaTablei(st, faza) {
  const R = K.randator;
  if (faza === "asteapta") {
    return {
      cheie: `t:asteapta:${st.runda}:${K.schimb ? 1 : 0}`,
      scena: () => `${capulTablei(st)}
        <div class="cam-sala">
          <section class="cam-sala__cod" aria-label="Codul camerei">
            <div class="cam-sala__cifre">
              <p class="cam-mic">Codul camerei</p>
              ${codHtml(st.cod)}
            </div>
            <div class="cam-sala__cum">
              <p class="cam-adresa">Intră pe <b>atelierulderomana.ro/camera</b><br /> și scrie codul.</p>
              <p class="cam-rezumat" data-parte="rezumat"></p>
              <p class="cam-sfat" data-parte="sfat"></p>
            </div>
          </section>
          <section class="cam-sala__lista" aria-labelledby="cam-au-intrat">
            <div class="cam-sala__rand"><h2 class="cam-sala__t" id="cam-au-intrat" data-parte="cati"></h2><div data-parte="incuiata"></div></div>
            <ul class="cam-oameni" data-parte="jucatori"></ul>
            ${sfatulListei(st)}
            <div data-parte="scosi"></div>
          </section>
        </div>
        ${K.schimb ? setariDeSchimbat(st) : ""}
        ${butoaneleGazdei(st, faza)}`,
      parti: partileSalii(st),
    };
  }
  if (faza === "numaratoare") {
    return {
      cheie: `t:numar:${st.runda}:${st.loc}`,
      scena: () => `${capulTablei(st)}
        <div class="cam-numaratoare">
          <p class="cam-numaratoare__loc">${esc(R.aCata(st.loc, st.n))}</p>
          <p class="cam-numaratoare__vine" id="cam-vine">${esc(R.vineIn(st.loc))}</p>
          <p class="cam-numaratoare__cifra" data-c="numar" aria-live="polite" aria-describedby="cam-vine"></p>
        </div>
        ${butoaneleGazdei(st, faza)}`,
    };
  }
  if (faza === "intrebare" || faza === "timp") {
    // Pe tablă, întrebarea și „Timpul s-a terminat.” au aceeași scenă (variantele neutre și butoanele gazdei sunt
    // aceleași): la termen apare numai rândul de stare, fără un desen nou (variantele nu mai sar, focul rămâne).
    return {
      cheie: `t:q:${st.runda}:${st.loc}`,
      scena: () => `${capulTablei(st)}
        ${bordulTablei(st)}
        <div class="cam-masa ${R.MASA || ""}">${R.pasHtml(st.pas, { tabla: true, faza })}</div>
        <p class="cam-stare cam-stare--tabla" role="status" data-parte="timp"></p>
        ${butoaneleGazdei(st, faza)}`,
      parti: { timp: () => (faza === "timp" ? "Timpul s-a terminat." : "") },
    };
  }
  if (faza === "rezultate") {
    return {
      cheie: `t:rez:${st.runda}:${st.loc}`,
      scena: () => `${capulTablei(st)}
        ${bordulTablei(st, { ceas: false })}
        <div class="cam-rezultat">
          <div class="cam-masa ${R.MASA || ""}">${R.pasHtml(st.pas, { tabla: true, faza, om: omHtml, eu: st.eu?.nr })}</div>
          <div class="cam-rezultat__dreapta">
            <section class="cam-clasament-loc" aria-labelledby="cam-clas-t">
              <h2 class="cam-clasament__t" id="cam-clas-t">Clasamentul</h2>
              <div data-parte="clasament"></div>
            </section>
            ${urmeazaHtml(false)}
            <div data-parte="butoane"></div>
          </div>
        </div>`,
      parti: { clasament: () => clasamentHtml(st), butoane: () => butoaneleGazdei(K.st, faza) },
    };
  }
  if (faza === "pauza") {
    return {
      cheie: `t:pauza:${st.runda}:${st.loc}`,
      scena: () => `${capulTablei(st)}
        <div class="cam-pauza" role="status"><p class="cam-pauza__t">Pauză.</p> <p>Jocul continuă în curând.</p></div>
        ${butoaneleGazdei(st, faza)}`,
    };
  }
  // podium
  return {
    cheie: `t:podium:${st.runda}:${K.recap ? 1 : 0}:${cateTabele(st)}`,
    scena: () => `${capulTablei(st)}
      <section class="cam-podium-loc" aria-labelledby="cam-podium-t">
        <div class="fls-mascota"></div>
        <h1 class="cam-podium__t" id="cam-podium-t">Podiumul</h1>
        <div class="cam-podium__grila" data-tabele="${cateTabele(st)}">
          <div data-parte="podium"></div>
          <div class="cam-podium__dreapta">
            <div data-parte="scoruri"></div>
            ${butoaneleGazdei(st, faza)}
          </div>
        </div>
        ${oprita(st) ? `<p class="cam-nota">Runda <span class="cam-nb">s-a</span> oprit înainte de sfârșit, deci nu intră în istoric.</p>` : ""}
      </section>
      ${recapHtml()}`,
    parti: { podium: () => podiumHtml(st), scoruri: () => scoruriHtml(st) },
  };
}

/* Runda s-a oprit devreme („Oprește runda”, deci nu intră în istoric): podiumul a venit înainte de ultima întrebare.
   Baza nu trimite că s-a oprit, ci numai unde era; de aceea „Oprește runda” nu e la ultima întrebare (butoaneleGazdei,
   termina), ca toate ecranele să afle la fel. */
const laUltima = (st) => (Number(st?.loc) || 0) >= (Number(st?.n) || 0);
const oprita = (st) => K.oprita === st.runda || !laUltima(st);

function partileSalii(st) {
  return {
    rezumat: () => rezumatHtml(st),
    sfat: () => (ecran.ales === "auto" && window.matchMedia?.("(min-width: 1100px)").matches
      ? "Pe tabla din clasă: Setări › Tablă smart 16:9." : ""),
    cati: () => { const n = jucatorii(st).length; return n ? `Au intrat: <b>${n}</b>` : "Încă n-a intrat nimeni."; },
    incuiata: () => (st.incuiata ? `<p class="cam-incuiata">Încuiată: nu mai intră nimeni nou.</p>` : ""),
    jucatori: () => listaOamenilor(st),
    scosi: () => scosiHtml(st),
  };
}

/* Numele, fiecare cu bulina lui. Gazda (ori profesorul) atinge un nume (ori trece cu mausul peste el) și lângă el
   apare „×”, ca să-l scoată; cu tastatura, Tab ajunge la un „×”, iar săgețile la celelalte (potrivesteX). */
function listaOamenilor(st, { cuMine = false } = {}) {
  const eu = st.eu || {};
  const poateScoate = eSef(st) && !(limitat(st) && FAZE_RUNDA.includes(fazaLocala(st)));
  return jucatorii(st).map((j) => {
    const scos = poateScoate && !j.gazda && j.nr !== eu.nr && !(j.profesor && !eu.profesor);
    return `<li class="cam-om${j.activ === false ? " is-departe" : ""}${cuMine && j.nr === eu.nr ? " is-eu" : ""}"${scos ? ` data-cam="om" data-nr="${Number(j.nr)}"` : ""}${j.activ === false ? ` title="De câteva clipe nu mai e pe pagină"` : ""}>
        <span class="cam-om__nume">${omHtml(j)}</span>
        ${scos ? `<button type="button" class="cam-om__x" data-cam="scoate" data-nr="${Number(j.nr)}" data-na="${nume.push(String(j.nume ?? "")) - 1}" tabindex="-1" aria-describedby="cam-x-sfat"><span aria-hidden="true">×</span></button>` : ""}
      </li>`;
  }).join("");
}
/* Sub listă: cum se trece de la un nume la altul cu tastele. Se vede numai cât stă focul pe un „×” (joc-camera.css). */
const sfatulListei = (st) => (eSef(st) ? `<p class="cam-x-sfat" id="cam-x-sfat">Cu săgețile treci de la un nume la altul.</p>` : "");

function scosiHtml(st) {
  const scosi = st.scosi || [];
  if (!scosi.length || !eSef(st)) return "";
  const poate = !(limitat(st) && FAZE_RUNDA.includes(fazaLocala(st)));
  return `<div class="cam-scosi"><h3 class="cam-scosi__t">Scoși din cameră</h3><ul>${scosi.map((j) => `<li>
      <span>${numele(j.nume)}${semnProf(j)}</span>
      ${poate ? `<button type="button" class="tgame-btn cam-mic-btn" data-cam="primeste" data-nr="${Number(j.nr)}">Primește înapoi<span class="cam-ascuns">: ${numele(j.nume)}</span></button>` : ""}
    </li>`).join("")}</ul></div>`;
}

function setariDeSchimbat(st) {
  return `<form class="cam-setari cam-foaie cam-schimb" novalidate aria-labelledby="cam-schimb-t">
      <h2 class="cam-fa__t" id="cam-schimb-t">Schimbă setările</h2>
      ${K.randator.setariHtml(st.setari, K.ajutor)}
      ${st.eu?.gazda ? `<label class="cam-bifa"><input type="checkbox" name="cam-joaca"${st.eu.joaca ? " checked" : ""} /><span>Joc și eu de pe acest aparat</span></label>` : ""}
      <div class="cam-butoane">
        <button type="submit" class="tgame-btn tgame-btn--primary">Păstrează setările</button>
        <button type="button" class="tgame-btn" data-cam="renunt">Renunț</button>
      </div>
    </form>`;
}

/* Butoanele gazdei, pe faze (`faza`: cea de pe ecran; `st`: starea camerei, neschimbată de peEcran). Pe tabla de atins (Setări › Tablă smart) sunt mari, de deget. */
function butoaneleGazdei(st, faza) {
  if (!eSef(st)) return "";
  const lim = limitat(st);
  const b = (ce, text, cls = "") => `<button type="button" class="tgame-btn ${cls}" data-cam="${ce}">${text}</button>`;
  const lista = [];
  if (faza === "asteapta") {
    lista.push(b("porneste", "Pornește runda", "tgame-btn--primary tgame-btn--lg"), b(st.incuiata ? "descuie" : "incuie", st.incuiata ? "Descuie camera" : "Încuie camera"));
    if (!K.schimb) lista.push(b("setari", "Schimbă setările"));
    lista.push(b("inchide", "Închide camera"));
    return `<div class="cam-gazda">${lista.join("")}</div>`;
  }
  if (faza === "podium") {
    lista.push(b("iar", "Încă o rundă", "tgame-btn--primary tgame-btn--lg"), b("recap", K.recap ? "Ascunde răspunsurile" : "Vezi răspunsurile"), b("inchide", "Închide camera"));
    return `<div class="cam-gazda">${lista.join("")}</div>`;
  }
  // „Oprește runda” nu e la ultima întrebare (nici la numărătoarea, pauza ori rezultatul ei):
  // oprită acolo, runda n-ar intra în istoric, dar baza nu spune că s-a oprit, iar podiumul de pe celelalte ecrane ar
  // arăta ca la o rundă întreagă, fără nota „Runda s-a oprit înainte de sfârșit…” (vezi oprita).
  const ultima = laUltima(st);
  const opreste = ultima ? "" : b("termina", "Oprește runda");
  // Pe rezultat, camera merge singură mai departe; cine vrea să explice are „Pauză” lângă numărătoare (butonulPauzei).
  if (faza === "rezultate") return `<div class="cam-gazda cam-gazda__mic">${st.tabla ? butonulPauzei(st) : ""}${opreste}</div>`;
  if (faza === "pauza") return `<div class="cam-gazda">${b("continua", "Continuă", "tgame-btn--primary tgame-btn--lg")}${opreste ? `<span class="cam-gazda__mic">${opreste}</span>` : ""}</div>`;
  // numărătoarea și întrebarea: gazda care joacă nu grăbește întrebarea și nu pune pauză cu ea deschisă
  if (!lim) lista.push(b("pauza", "Pauză"));
  if (!lim && (faza === "intrebare" || faza === "timp")) lista.push(b("arata", "Arată răspunsul"));
  if (opreste) lista.push(opreste);
  return lista.length ? `<div class="cam-gazda cam-gazda__mic">${lista.join("")}</div>` : "";
}

/* Primii cinci (7.4). Baza îi trimite pe toți cei cu locul cel mult 5, deci la egalitate pot fi mai mulți: pe ecran
   stau cinci rânduri, iar ceilalți, care au toți locul celui de-al cincilea rând, se spun dedesubt, într-un rând. */
function clasamentHtml(st) {
  const toti = st.clasament || [];
  if (!toti.length) return `<p class="cam-nota">Încă nu e nimeni în clasament.</p>`;
  const top = toti.slice(0, 5), rest = toti.length - top.length;
  return `<table class="cam-clasament">
      <thead><tr><th scope="col">Locul</th><th scope="col">Numele</th><th scope="col">Punctele</th></tr></thead>
      <tbody>${top.map((j) => `<tr${j.nr === st.eu?.nr ? ` class="is-eu"` : ""}>
          <td class="cam-cifra">${Number(j.locul)}</td>
          <td class="cam-clasament__nume">${omHtml(j)}</td>
          <td class="cam-cifra">${Number(j.puncte) || 0}</td>
        </tr>`).join("")}</tbody>${rest > 0 ? `
      <tfoot><tr class="cam-clasament__rest"><td colspan="3">+ ${rest}, tot pe locul ${Number(top[top.length - 1].locul)}</td></tr></tfoot>` : ""}
    </table>`;
}

/* La sfârșit, toate ecranele au același tabel: toți cei care au jucat, cu răspunsurile corecte și punctele (`scoruri`,
   de la 0167; fără el, clasamentul de dinainte, cu primii cinci). Profesorul care joacă apare după punctele lui, dar
   fără loc: el știe răspunsurile, iar primul trebuie să poată fi un elev. Pe tablă, o clasă întreagă se împarte în
   două ori trei tabele alăturate, ca să se vadă toată deodată. */
const cateTabele = (st) => { const n = st.tabla ? (st.scoruri || []).length : 0; return n > 20 ? 3 : n > 7 ? 2 : 1; };
function scoruriHtml(st) {
  const toti = st.scoruri, tabele = cateTabele(st);
  if (!Array.isArray(toti)) return clasamentHtml(st);
  if (!toti.length) return `<p class="cam-nota">Nu a jucat nimeni runda aceasta.</p>`;
  const pe = Math.ceil(toti.length / tabele), rand = (j, i) => `<tr class="${j.nr === st.eu?.nr ? "is-eu" : ""}" style="--i:${i}">
          <td class="cam-cifra">${j.locul == null ? `<span aria-hidden="true">–</span><span class="cam-ascuns">fără loc</span>` : Number(j.locul)}</td>
          <td class="cam-clasament__nume"><span class="cam-scoruri__om">${omHtml(j)}${j.nr === st.eu?.nr ? ` <span class="cam-tu">tu</span>` : ""}</span></td>
          <td class="cam-cifra cam-clasament__bune">${Number(j.bune) || 0}</td>
          <td class="cam-cifra">${Number(j.puncte) || 0}</td>
        </tr>`;
  return `<div class="cam-scoruri">${Array.from({ length: tabele }, (_, t) => `<table class="cam-clasament">
      <caption class="cam-ascuns">Rezultatele tuturor${tabele > 1 ? `, partea ${t + 1} din ${tabele}` : ""}</caption>
      <thead><tr><th scope="col">Locul</th><th scope="col">Numele</th><th scope="col" class="cam-clasament__bune">Corecte</th><th scope="col">Punctele</th></tr></thead>
      <tbody>${toti.slice(t * pe, (t + 1) * pe).map((j, i) => rand(j, t * pe + i)).join("")}</tbody>
    </table>`).join("")}</div>
    ${toti.some((j) => j.profesor) ? `<p class="cam-nota cam-nota--prof">Profesorul joacă în afara clasamentului: i se văd punctele, dar nu ocupă niciun loc.</p>` : ""}`;
}

/* Trei trepte: locul 1 la mijloc, 2 în stânga, 3 în dreapta (în pagină stau în ordinea locurilor). */
function podiumHtml(st) {
  const trei = (st.clasament || []).slice(0, 3);
  if (!trei.length) return "";
  return `<ol class="cam-podium" aria-label="Primii trei">${trei.map((j, i) => `<li class="cam-treapta cam-treapta--${i + 1}">
      <span class="cam-treapta__om">${omHtml(j)}</span>
      <span class="cam-treapta__p">${countNoun(Number(j.puncte) || 0, "punct", "puncte")}</span>
      <span class="cam-treapta__bloc" aria-hidden="true"><b>${Number(j.locul)}</b></span>
      <span class="cam-ascuns">, locul ${Number(j.locul)}</span>
    </li>`).join("")}</ol>`;
}

/* Pe tablă (gazda care nu joacă) recapitularea n-are rândul personal („Ai ales…”), ci câți au ales fiecare variantă. */
function recapHtml() {
  if (!K.recap) return "";
  const pasi = K.recap.pasi || [], tabla = !!K.st?.tabla;
  return `<section class="cam-recap-loc" aria-labelledby="cam-recap-t">
      <h2 class="tgame-cfg-lab" id="cam-recap-t">Răspunsurile rundei</h2>
      <ol class="cam-recap-lista">${pasi.map((p) => K.randator.recapHtml(p, { tabla })).join("")}</ol>
    </section>`;
}

// ---------- telefonul ----------

function capulTelefonului(st) {
  return `<header class="cam-cap cam-cap--telefon">
      <span class="cam-cap__cod">Camera <b>${esc(st.cod)}</b></span>
      <span class="cam-cap__eu" data-parte="eu"></span>
      <span class="cam-cap__unelte">${butoaneSunet(butonSetari({ voce: true }))}</span>
    </header>`;
}

function bordulTelefonului(st, faza) {
  const secunde = Number(st.pas?.intrebare?.secunde) || 0;
  return `<div class="cam-bord">
      <span class="cam-bord__loc">${esc(K.randator.aCata(st.loc, st.n, true))}</span>
      ${faza === "intrebare" || faza === "timp" ? ceasHtml(secunde, st) : `<span class="cam-bord__gol"></span>`}
      <span class="cam-bord__p" data-parte="puncte"></span>
    </div>`;
}

function vedereaTelefonului(st, faza) {
  const R = K.randator, eu = st.eu || {};
  const parti = {
    eu: () => `${bulina(eu.culoare)}${numele(eu.nume)}${semnProf(eu)}`,
    puncte: () => `<b>${Number(eu.puncte) || 0}</b> p`,
  };
  if (faza === "asteapta") {
    const gazda = !!eu.gazda;
    return {
      cheie: `p:asteapta:${st.runda}:${K.schimb ? 1 : 0}:${eSef(st) ? 1 : 0}`,
      scena: () => `${capulTelefonului(st)}
        <section class="cam-foaie cam-asteapta">
          <p class="cam-asteapta__t">Ești în camera <b>${esc(st.cod)}</b>.</p>
          ${gazda ? `<div class="cam-asteapta__cod">${codHtml(st.cod)}<p class="cam-adresa">Colegii intră pe<br /> <b>atelierulderomana.ro/camera</b><br /> și scriu codul.</p></div>` : ""}
          <p class="cam-apari">Apari ca: <span class="cam-apari__nume" data-parte="eu"></span></p>
          <p class="cam-rezumat" data-parte="rezumat"></p>
          <p class="cam-minus" data-parte="minus"></p>
          <p class="cam-asteapta__spus" data-parte="spus"></p>
          <h2 class="cam-sala__t" data-parte="cati"></h2>
          <div data-parte="incuiata"></div>
          <ul class="cam-oameni cam-oameni--mici" data-parte="jucatori"></ul>
          ${sfatulListei(st)}
          <div data-parte="scosi"></div>
        </section>
        ${K.schimb ? setariDeSchimbat(st) : ""}
        ${eSef(st) ? butoaneleGazdei(st, faza) : `<div class="cam-butoane cam-butoane--jos"><button type="button" class="tgame-btn" data-cam="plec">Ies din cameră</button></div>`}`,
      parti: {
        ...parti,
        rezumat: () => rezumatHtml(st),
        minus: () => esc(R.despreMinus?.(st.setari) || ""),
        // Doi prieteni (gazda joacă de pe telefon): nu e nicio tablă, runda o pornește gazda.
        spus: () => (eSef(st) ? "Pornește runda când au intrat toți. Ține pagina deschisă."
          : (st.jucatori || []).some((j) => j.gazda && j.joaca) ? "Runda pornește când o pornește gazda. Ține pagina deschisă."
          : "Runda pornește de pe tablă. Ține pagina deschisă."),
        cati: () => { const n = jucatorii(st).length; return n ? `În cameră: <b>${n}</b>` : "Încă n-a intrat nimeni."; },
        incuiata: () => (eSef(st) && st.incuiata ? `<p class="cam-incuiata">Încuiată: nu mai intră nimeni nou.</p>` : ""),
        jucatori: () => listaOamenilor(st, { cuMine: true }),
        scosi: () => scosiHtml(st),
      },
    };
  }
  if (faza === "numaratoare") {
    return {
      cheie: `p:numar:${st.runda}:${st.loc}`,
      scena: () => `${capulTelefonului(st)}
        ${bordulTelefonului(st, faza)}
        <div class="cam-numaratoare">
          <p class="cam-numaratoare__vine" id="cam-vine">${esc(R.vineIn(st.loc))}</p>
          <p class="cam-numaratoare__cifra" data-c="numar" aria-live="polite" aria-describedby="cam-vine"></p>
        </div>
        ${eSef(st) ? butoaneleGazdei(st, faza) : ""}`,
      parti,
    };
  }
  if (faza === "intrebare" || faza === "timp") {
    const tr = trimisulMeu(st);
    // O singură scenă de la deschidere până la rezultat: vestea răspunsului („Se trimite…”, „Trimis…”) și „Timpul s-a
    // terminat.” se pun pe aceeași carte (potrivesteCartea), ca intrarea, baloanele și apăsarea să nu o ia de la capăt.
    // Rândul de stare nu e o regiune aria-live: vestea se spune prin [data-anunt] (potriveste).
    return {
      cheie: `p:q:${st.runda}:${st.loc}`,
      scena: (scris) => `${capulTelefonului(st)}
        ${bordulTelefonului(st, faza)}
        ${R.deasupra?.(st, faza, tr) || ""}
        <div class="cam-masa ${R.MASA || ""}">${R.pasHtml(st.pas, { tabla: false, faza, trimis: tr, scris })}
          <p class="cam-stare" data-c="stare"></p>
          ${Array.isArray(st.au_raspuns) ? `${LOCUL_VESTII}<div class="cam-raspunsera" data-c="colegi"${cuColegii(st) ? "" : " hidden"}></div>` : ""}
        </div>
        ${eSef(st) ? butoaneleGazdei(st, faza) : ""}`,
      parti,
    };
  }
  if (faza === "rezultate") {
    const cheieSemnal = `${st.runda}:${st.loc}`;
    return {
      cheie: `p:rez:${st.runda}:${st.loc}:${K.semnalate.has(cheieSemnal) ? 1 : 0}`,
      scena: () => `${capulTelefonului(st)}
        ${bordulTelefonului(st, faza)}
        ${R.deasupra?.(st, faza, trimisulMeu(st)) || ""}
        <div class="cam-masa ${R.MASA || ""}">${R.pasHtml(st.pas, { tabla: false, faza, om: omHtml, eu: st.eu?.nr })}</div>
        ${urmeazaHtml(true)}
        <div class="cam-coada"><p class="cam-locul" data-parte="locul"></p>
        ${st.pas?.rezultat && !st.pas.rezultat.anulata ? `<p class="cam-semnal">${K.semnalate.has(cheieSemnal)
          ? `<span class="tgame-report">⚑ semnalată</span>` : `<button type="button" class="tgame-report" data-cam="semnaleaza">⚑ Semnalează o greșeală</button>`}</p>` : ""}</div>
        <div data-parte="butoane"></div>`,
      parti: { ...parti, locul: () => loculMeu(st), pauza: () => butonulPauzei(K.st), butoane: () => butoaneleGazdei(K.st, faza) },
    };
  }
  if (faza === "pauza") {
    return {
      cheie: `p:pauza:${st.runda}:${st.loc}`,
      scena: () => `${capulTelefonului(st)}
        <div class="cam-pauza" role="status"><p class="cam-pauza__t">Pauză.</p> <p>Jocul continuă în curând.</p></div>
        ${eSef(st) ? butoaneleGazdei(st, faza) : ""}`,
      parti,
    };
  }
  // podium: rezultatul meu, apoi ce văd toți (podiumul și tabelul întreg). Într-o clasă mare, butoanele stau înaintea
  // tabelului: altfel ar trebui coborât peste treizeci de rânduri până la ele.
  const lung = (st.scoruri || []).length > 10, jucat = !Array.isArray(st.scoruri) || st.scoruri.some((j) => j.nr === st.eu?.nr);
  return {
    cheie: `p:podium:${st.runda}:${K.recap ? 1 : 0}:${lung ? 1 : 0}:${jucat ? 1 : 0}`,
    scena: () => {
      const butoane = `${eSef(st) ? butoaneleGazdei(st, faza) : `<div class="cam-butoane">
          <button type="button" class="tgame-btn tgame-btn--primary" data-cam="recap">${K.recap ? "Ascunde răspunsurile" : "Vezi răspunsurile"}</button>
          <button type="button" class="tgame-btn" data-cam="plec">Ies din cameră</button>
        </div>`}
        ${eSef(st) ? "" : `<p class="cam-nota">Poate urmează încă o rundă: rămâi pe pagină.</p>`}`;
      return `${capulTelefonului(st)}
      <section class="cam-foaie cam-final" aria-labelledby="cam-final-t">
        <h1 class="cam-final__t" id="cam-final-t">Runda s-a terminat.</h1>
        <div class="cam-final__grila">
          <section class="cam-final__eu" aria-labelledby="cam-final-eu">
            <h2 class="cam-final__s" id="cam-final-eu">Rezultatul tău</h2>
            ${jucat ? `${R.scorHtml?.(st, dinCate(st)) || ""}
            <p class="cam-final__cifre" data-parte="cifre"></p>
            <p class="cam-final__loc" data-parte="locul-final"></p>` : `<p class="cam-nota">N-ai jucat runda aceasta.</p>`}
            ${oprita(st) ? `<p class="cam-nota">Runda <span class="cam-nb">s-a</span> oprit înainte de sfârșit, deci nu intră în istoric.</p>` : ""}
            ${lung ? butoane : ""}
          </section>
          <section class="cam-final__toti" aria-labelledby="cam-final-toti">
            <h2 class="cam-final__s" id="cam-final-toti">Rezultatele tuturor</h2>
            <div data-parte="podium"></div>
            <div data-parte="scoruri"></div>
          </section>
        </div>
        ${lung ? "" : butoane}
      </section>
      ${recapHtml()}`;
    },
    parti: {
      ...parti,
      cifre: () => cifreleMele(st),
      "locul-final": () => loculLaSfarsit(st),
      podium: () => podiumHtml(st),
      scoruri: () => scoruriHtml(st),
    },
  };
}

/* „7 răspunsuri corecte din 12 · 640 de puncte” (pe telefonul ținut drept, pe două rânduri: joc-camera.css). La o
   rundă oprită înainte să se judece vreo întrebare rămân numai punctele. */
function cifreleMele(st) {
  const eu = st.eu || {}, din = dinCate(st);
  const puncte = `<b class="cam-bucata">${countNoun(Number(eu.puncte) || 0, "punct", "puncte")}</b>`;
  if (!(din > 0)) return puncte;
  return `${esc(K.randator.bune(Number(eu.bune) || 0, din)).replace(/ (\S+)$/, "\u00a0$1")}<span class="cam-rupe"> · </span>${puncte}`;
}

/* Din câte întrebări se socotesc răspunsurile corecte. Runda întreagă: din toate (n). Runda oprită devreme: numai
   din cele judecate (cu rezultat ori anulate), cum le are recapitularea; până vine ea, din cele pe care le-a văzut
   judecate pagina, iar fără nicio urmă (pagina reîncărcată la podium), din cea la care s-a oprit. */
function dinCate(st) {
  if (!oprita(st)) return Number(st.n) || 0;
  if (K.judecate?.runda === st.runda) return K.judecate.pasi.length;
  if (K.vazute?.runda === st.runda) return K.vazute.n;
  return Number(st.loc) || 0;
}

/* Runda oprită devreme: recapitularea se aduce o dată, la podium, ca să se știe câte întrebări s-au judecat
   (baza spune numai unde s-a oprit runda); rămâne și pentru „Vezi răspunsurile”. Dacă nu vine, se mai încearcă
   la următoarea stare. */
async function aflaJudecatele(st) {
  const runda = st.runda, camera = K.camera;
  if (!oprita(st) || K.judecate?.runda === runda || K.aflu === runda) return;
  K.aflu = runda;
  try {
    const r = await recapitularea(camera);
    if (camera !== K.camera || !r?.ok || r.runda !== runda) return;
    K.judecate = { runda, pasi: r.pasi || [] };
    deseneaza();
  } catch { /* rămâne ce a văzut pagina */ }
  finally { if (K.aflu === runda) K.aflu = 0; }
}

function loculMeu(st) {
  const p = countNoun(Number(st.eu?.puncte) || 0, "punct", "puncte");
  return st.locul_meu != null ? `Locul ${Number(st.locul_meu)} din ${Number(st.in_clasament) || 0} · ${p}` : p;
}

/* La podium, din tabelul tuturor (`scoruri`), unde oricum se văd toate locurile; altfel, ce spune baza despre mine. */
function loculLaSfarsit(st) {
  const eu = st.scoruri?.find((j) => j.nr === st.eu?.nr), locul = eu?.locul ?? st.locul_meu;
  if (eu?.profesor) return "În afara clasamentului";
  return locul != null ? `Locul ${Number(locul)} din ${st.scoruri?.filter((j) => !j.profesor).length ?? (Number(st.in_clasament) || 0)}` : "";
}

/* „Muzică”, apăsată pe un telefon din camera cu tablă: alegerea se ține minte, dar aici nu cântă nimic, deci se spune. */
function peMuzica(e) {
  if (K.ecran !== "camera" || !K.st || K.st.tabla || !e.target.closest?.('[data-sunet="muzica"]')) return;
  if (K.randator?.viu?.areMuzica?.() === false) showToast("În camera aceasta, muzica se aude de pe tablă.");
}

// ---------- răspunsul (6.4) ----------

/* Cuvântul scris, dar netrimis, pleacă singur înainte să se termine timpul: cine l-a scris n-ar trebui să piardă întrebarea
   fiindcă n-a mai ajuns la „Trimite”. Pleacă din vreme (SCRIS_INAINTE), ca să ajungă și pe o rețea înceată: baza îl
   primește o secundă după termen. Dacă ceasul paginii a întârziat (filă în fundal), se mai încearcă în secunda aceea. */
const SCRIS_INAINTE = 250;
function trimiteScrisul(st = K.st) {
  const camp = K.root?.querySelector(".cam-camp"), peste = K.ceas.acum() - la(st?.termen);
  if (!camp || !camp.value.trim() || st.tabla || !(peste >= -SCRIS_INAINTE && peste < 700)) return;
  raspunde(camp.value.trim(), { laSfarsit: true });
}

async function raspunde(ales, { laSfarsit = false } = {}) {
  const st = K.st, pas = st?.pas;
  if (!pas || st.tabla || !st.eu?.joaca || !(fazaLocala(st) === "intrebare" || (laSfarsit && fazaLocala(st) === "timp"))) return;
  if (K.trimis && K.trimis.loc === pas.loc && K.trimis.stare !== "nu") return; // un singur răspuns
  const loc = pas.loc, camera = K.camera;
  K.trimis = { loc, ales: String(ales), stare: "trimite", laSfarsit };
  deseneaza();
  try {
    const r = await trimiteRaspunsul(camera, loc, ales, { termen: st.termen, acum: K.ceas.acum });
    if (camera !== K.camera || K.trimis?.loc !== loc) return;
    if (r?.primit) {
      K.trimis = { loc, ales: String(r.ales ?? ales), stare: "trimis", laSfarsit };
      if (r.toti) cere({ plin: true }); // ai fost ultimul: rezultatul vine pentru toți
      else if (!K.cere) planifica();     // după răspuns, starea se cere mai des (6.3), ca rezultatul să vină repede
    } else if (!r) K.trimis.stare = "nu";
    else if (r.motiv === "tarziu") K.trimis.stare = "tarziu";
    else if (r.motiv === "pauza" || r.motiv === "nu_joci") { K.trimis = null; cere({ plin: true }); }
    else K.trimis.stare = "nu";
  } catch (e) {
    if (camera !== K.camera) return;
    const ch = cheiaErorii(e);
    if (ch === "cont") return arataCont();
    if (ch === "nu_esti") return iesi("afara");
    if (K.trimis?.loc === loc) K.trimis.stare = "nu";
  }
  deseneaza();
}

// ---------- comenzile gazdei ----------

async function comanda(ce, cu = {}) {
  if (!K.camera || K.ocupat) return null;
  const bilet = K.bilet, camera = K.camera;
  K.ocupat = true;
  potriveste();
  let r = null;
  try {
    r = await comandaCamerei(camera, ce, cu);
    if (bilet !== K.bilet || camera !== K.camera) return null;
    if (!r?.ok && !(ce === "pauza" && r?.motiv === "joci" && amanaPauza())) showToast(MOTIVE[r?.motiv] || MOTIVE.nu, { kind: "error", duration: 4200 });
  } catch (e) {
    if (bilet !== K.bilet || camera !== K.camera) return null;
    const ch = cheiaErorii(e);
    if (ch === "cont") { arataCont(); return null; }
    if (ch === "nu_esti") { iesi("afara"); return null; }
    showToast(ch === "nu_poti" ? "Asta o poate face numai cine a făcut camera." : MESAJE.retea, { kind: "error", duration: 4200 });
  } finally {
    K.ocupat = false;
    if (bilet === K.bilet && K.camera === camera) { potriveste(); cere({ plin: true }); }
  }
  return r;
}

/* Gazda care joacă nu poate opri camera când întrebarea următoare e aproape (0157: ar avea timp de gândit în plus). Pauza
   cerută atunci, cu rezultatul încă pe ecran, se ține minte și vine singură la rezultatul următor. */
function amanaPauza() {
  if (!K.st?.trecut && K.st?.faza !== "rezultate") return false; // pagina poate afla mai târziu că numărătoarea a pornit
  K.pauzaApoi = K.st.runda;
  showToast("Pauza vine după întrebarea următoare.");
  return true;
}
const pauza = () => (limitat() && fazaLocala() === "numaratoare" && amanaPauza() ? null : comanda("pauza"));

/* Confirmarea cu un nume în mesaj: fereastra îl pune ca HTML, deci textul se scrie după aceea, ca text. */
function confirmaCuNume(text, optiuni) {
  if (document.querySelector(".confirm-modal")) return Promise.resolve(false); // una deschisă: asta nu se mai arată
  const p = confirmDialog("", optiuni);
  const loc = document.querySelector(".confirm-modal__text");
  if (loc) loc.textContent = text;
  return p;
}

async function scoate(nr) {
  const j = (K.st?.jucatori || []).find((x) => x.nr === nr);
  K.alesOm = null;
  marcheazaAles();
  if (!j) return;
  const da = await confirmaCuNume(`${j.nume} nu va mai putea intra cu acest cod.`, { title: "Scoți din cameră?", okLabel: "Scot", cancelLabel: "Renunț" });
  if (da) comanda("scoate", { nr });
}

async function inchide() {
  const da = await confirmDialog("Camera se închide pentru toată lumea.", { title: "Închizi camera?", okLabel: "Închid", cancelLabel: "Mai stau", danger: true });
  if (!da) return;
  const r = await comanda("inchide");
  if (r?.ok) { iesiDeBunaVoie(); showToast("Camera s-a închis."); }
}

async function plec() {
  const gazda = !!K.st?.eu?.gazda;
  if (gazda) return inchide(); // gazda care pleacă închide camera
  const da = await confirmDialog("Poți intra din nou cu același cod, cât timp camera e deschisă.", { title: "Ieși din cameră?", okLabel: "Ies", cancelLabel: "Rămân" });
  if (!da) return;
  if (!K.camera) return void arataIntrarea();
  const r = await comanda("plec");
  if (r?.ok) { iesiDeBunaVoie(); showToast("Ai ieșit din cameră."); }
}

function iesiDeBunaVoie() {
  opresteBucla();
  lasaStins();
  stergLocal(CHEIE_ACUM);
  K.camera = null; K.st = null; K.trimis = null; K.recap = null;
  arataIntrarea();
}

async function termina() {
  const da = await confirmDialog("Clasamentul rămâne cel de până acum, dar runda nu intră în istoric.", { title: "Oprești runda acum?", okLabel: "Opresc", cancelLabel: "Continuăm" });
  if (!da) return;
  // Cât a stat fereastra deschisă, runda a putut ajunge la ultima întrebare (ori la podium), unde nu se mai oprește.
  const st = K.st;
  if (!st || K.ecran !== "camera") return;
  if (!FAZE_RUNDA.includes(fazaLocala(st)) || laUltima(st)) return void showToast(MOTIVE.faza, { kind: "error", duration: 4200 });
  const runda = st.runda;
  const r = await comanda("termina");
  if (r?.ok) K.oprita = runda;
}

async function veziRaspunsurile() {
  if (K.recap) { K.recap = null; return deseneaza(); }
  try {
    const adusa = K.judecate?.runda === K.st?.runda ? K.judecate : null; // runda oprită: e deja aici (aflaJudecatele)
    const r = adusa ? { ok: true, ...adusa } : await recapitularea(K.camera);
    if (!r?.ok) return void showToast("Răspunsurile se pot vedea la sfârșitul rundei.");
    K.recap = { runda: r.runda, pasi: r.pasi || [] };
    deseneaza();
    K.root.querySelector(".cam-recap-loc")?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
  } catch (e) {
    const ch = cheiaErorii(e);
    if (ch === "nu_esti") return iesi("afara");
    showToast(MESAJE.retea, { kind: "error" });
  }
}

function semnaleaza() {
  if (!K.st) return;
  const { st } = peEcran(), loc = st.pas?.loc, camera = K.camera, cheie = `${st.runda}:${loc}`; // cea al cărei rezultat se vede
  if (!loc || K.semnalate.has(cheie)) return;
  cereSemnalarea(K.root, {
    titlu: "Ce nu e în regulă la această întrebare?",
    exemplu: "de pildă: și a doua variantă se potrivește, fiindcă…",
    trimite: (motiv) => semnaleazaInCamera(camera, loc, motiv).catch(() => false),
    gata: () => { K.semnalate.add(cheie); deseneaza(); },
  });
}

// ---------- evenimente ----------

function peApasare(e) {
  // o atingere în afara numelui ales îi ascunde „×”
  if (K.alesOm != null && !e.target.closest?.(".cam-om.is-ales")) { K.alesOm = null; marcheazaAles(); }
  const b = e.target.closest?.("[data-cam]");
  if (!b || !K.root?.contains(b) || !b.closest(".cam")) return;
  if (b.disabled) return;
  const ce = b.dataset.cam;
  switch (ce) {
    case "om": return alegeOm(Number(b.dataset.nr));
    case "cont": return void intoarceAiciDupaConectare(); // legătura își vede de drum
    case "intrare": e.preventDefault(); K.bilet += 1; return void arataIntrarea();
    case "fa": return void arataFa(b.dataset.joc);
    case "alege": return void raspunde(Number(b.dataset.k));
    case "pauza": return void pauza();
    case "porneste": case "incuie": case "descuie": case "arata": case "continua": case "iar":
      return void comanda(ce);
    case "setari": {
      K.schimb = true;
      deseneaza();
      const f = K.root.querySelector(".cam-schimb");
      f?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
      return void f?.querySelector("input:checked, input")?.focus({ preventScroll: true });
    }
    case "renunt": K.schimb = false; return deseneaza();
    case "scoate": {
      // Cu degetul, „×” nu se vede până nu atingi numele: o atingere pe locul lui, la un nume neales, doar îl alege.
      // Mausul (care l-a arătat trecând peste nume) și tastatura (Enter pe „×”) îl folosesc pe loc.
      const li = b.closest(".cam-om");
      const cuDegetul = e.detail > 0 && (e.pointerType ? e.pointerType !== "mouse" : K.deget);
      if (li?.dataset.nr && cuDegetul && !li.classList.contains("is-ales")) return alegeOm(Number(li.dataset.nr));
      return void scoate(Number(b.dataset.nr));
    }
    case "primeste": return void comanda("primeste", { nr: Number(b.dataset.nr) });
    case "inchide": return void inchide();
    case "plec": return void plec();
    case "termina": return void termina();
    case "recap": return void veziRaspunsurile();
    case "semnaleaza": return semnaleaza();
    default:
  }
}

function peTrimitere(e) {
  const f = e.target;
  if (!f.closest?.(".cam")) return;
  if (f.matches(".cam-intra")) { e.preventDefault(); return void intraCuCod(f.querySelector("#cam-cod").value); }
  if (f.matches(".cam-form")) {
    e.preventDefault();
    const c = f.querySelector(".cam-camp");
    if (!c || c.disabled) return;
    if (!c.value.trim()) return c.focus();
    return void raspunde(c.value.trim());
  }
  if (f.matches(".cam-setari")) {
    e.preventDefault();
    if (K.ecran === "fa") return void faCamera(f);
    if (K.ecran === "camera") {
      const cu = { setari: K.randator.citesteSetari(f) };
      const j = f.querySelector('[name="cam-joaca"]');
      if (j) cu.joaca = j.checked;
      punLocal(cheiaSetarilor(K.joc), cu.setari);
      K.schimb = false;
      comanda("setari", cu);
    }
  }
}

/* Codul lipit ori scris deodată, cu altceva decât cifre („ 48217 ”, „48 217”): maxlength l-ar tăia înainte ca
   peScriere să scoată ce nu e cifră, deci se curăță aici, întâi. Un cod întreg (5 cifre ori mai multe) ia locul
   celui din câmp. Numai cifrele trec mai departe, la câmp, ca de obicei. */
function peInainteDeScriere(e) {
  const c = e.target;
  if (c.id !== "cam-cod" || !c.closest?.(".cam-intra")) return;
  if (!/^insert(Text|FromPaste|FromDrop|ReplacementText)$/.test(e.inputType || "")) return;
  const venit = e.data ?? e.dataTransfer?.getData("text/plain") ?? "";
  const cifre = venit.replace(/\D+/g, "");
  if (!/\D/.test(venit) && cifre.length < 5) return;
  e.preventDefault();
  const a = c.selectionStart ?? c.value.length, b = c.selectionEnd ?? c.value.length;
  const nou = cifre.length >= 5 ? cifre.slice(0, 5) : (c.value.slice(0, a) + cifre + c.value.slice(b)).replace(/\D+/g, "").slice(0, 5);
  c.value = nou;
  const loc = cifre.length >= 5 ? nou.length : Math.min(nou.length, a + cifre.length);
  c.setSelectionRange(loc, loc);
  dupaCod(c, e.isTrusted);
}

function peScriere(e) {
  const c = e.target;
  if (c.id !== "cam-cod" || !c.closest(".cam-intra")) return;
  const curat = c.value.replace(/\D+/g, "").slice(0, 5);
  if (curat !== c.value) c.value = curat;
  dupaCod(c, e.isTrusted);
}

/* După fiecare schimbare din câmpul codului: mesajul de dinainte pleacă, iar a cincea cifră scrisă (ori lipită)
   intră singură; un cod venit în adresă doar stă în câmp. */
function dupaCod(c, deLaOm) {
  const m = c.form?.querySelector(".cam-mesaj");
  if (m?.textContent) m.textContent = "";
  if (c.value.length === 5 && deLaOm) intraCuCod(c.value);
}

function peSchimbare(e) {
  // „Un text studiat”: alegerea din listă bifează și pastila ei
  if (e.target.matches?.(".cam .cam-text")) {
    const p = e.target.closest("fieldset")?.querySelector('input[name="cam-tema"][value="text"]');
    if (p) p.checked = true;
  }
}

/* Tastele: la gazdă, P = „Pauză” / „Continuă”; pe telefon (ori pe
   un laptop cu care joci), 1–4 aleg varianta. */
function peTasta(e) {
  if (K.ecran !== "camera" || !K.st || !K.viu || e.ctrlKey || e.altKey || e.metaKey) return;
  if (document.querySelector("dialog[open], .confirm-modal") || scrieAltundeva(e, K.root)) return;
  if (e.key === "Escape" && K.alesOm != null) { K.alesOm = null; return void marcheazaAles(); }
  const tinta = e.target;
  if (tinta.closest?.("input, textarea, select, [contenteditable]")) return;
  // în lista gazdei, de pe un „×”: săgețile, Home și End trec la alt nume (și ținute apăsat)
  if (tinta.matches?.(".cam-om__x") && /^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(e.key) && !e.shiftKey) {
    e.preventDefault();
    return void mutaX(tinta, e.key);
  }
  const st = K.st, faza = fazaLocala(st);
  // Space, la gazdă, cu focul pe pagină (un buton ori o legătură au tasta lor), nu face nimic, dar nici nu derulează: pe
  // tablă, codul ori întrebarea ar fugi de sub ochii clasei până la scena următoare. Derulează numai unde pagina chiar
  // se derulează.
  if (eSef(st) && (e.key === " " || e.key === "Enter") && !tinta.closest?.("button, a, summary")) {
    if (e.key === " " && !seDeruleaza(st, faza)) e.preventDefault();
    return;
  }
  if (e.repeat) { if (e.key === "Enter" || e.key === " ") e.preventDefault(); return; }
  if (eSef(st) && /^[pP]$/.test(e.key)) {
    if (faza === "pauza") { e.preventDefault(); return void comanda("continua"); }
    if (FAZE_RUNDA.includes(faza) && (!limitat(st) || peEcran().faza === "rezultate")) { e.preventDefault(); return void pauza(); }
    return;
  }
  if (!st.tabla && st.eu?.joaca && faza === "intrebare" && /^[1-4]$/.test(e.key)) {
    const b = K.root.querySelectorAll('.cam-variante [data-cam="alege"]')[Number(e.key) - 1];
    if (b && !b.disabled) { e.preventDefault(); raspunde(Number(b.dataset.k)); }
  }
}

/* Unde pagina gazdei chiar se derulează (și Space o derulează): la podium, unde vine recapitularea, și în sala de
   așteptare cu foaia „Schimbă setările” deschisă ori pe telefonul (laptopul) gazdei care joacă. Tabla, în sală și în
   rundă, e o scenă cât ecranul. */
const seDeruleaza = (st, faza) => faza === "podium" || (faza === "asteapta" && (K.schimb || !st.tabla));

function laVedere() {
  if (K.ecran !== "camera" || !K.viu) return;
  if (document.hidden) { clearTimeout(K.timer); return; }
  tineAprins();
  cere({ plin: true }); // la întoarcere, pe loc
}

// ---------- ecranul rămâne aprins (Wake Lock) ----------

async function tineAprins() {
  if (!K.viu || K.ecran !== "camera" || document.hidden || K.wake || K.aprinde || !navigator.wakeLock?.request) return;
  K.aprinde = true; // o singură cerere pe drum: altfel a doua ar lăsa-o pe prima neeliberată
  try {
    const w = await navigator.wakeLock.request("screen");
    if (!K.viu || K.ecran !== "camera") { w?.release?.().catch(() => {}); return; }
    K.wake = w;
    w?.addEventListener?.("release", () => { if (K.wake === w) K.wake = null; });
  } catch { K.wake = null; }
  finally { K.aprinde = false; }
}

function lasaStins() {
  const w = K.wake;
  K.wake = null;
  w?.release?.().catch(() => {});
}
