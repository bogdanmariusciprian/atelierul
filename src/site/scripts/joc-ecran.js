// =========================================================
// ECRANUL JOCURILOR: pe ce fel de ecran se joacă. Se alege din „Setări” (rotița de lângă
// „Sunet” și „Muzică”, la FlashGame și la VerbGame) și se ține minte pe aparat, nu în cont:
// calculatorul de lângă tablă rămâne pe „Tablă smart”, oricine s-ar conecta la el.
//
//   auto       după ecranul pe care joci, ca până acum
//   tabla      tablă smart 16:9: tot jocul pe un ecran, mare, de atins cu degetul
//   proiector  videoproiector UHD: și mai mare, cu contrast tare, de citit din fundul clasei
//   laptop     monitorul laptopului: runda încape toată, fără derulare
//   tableta    tabletă: butoane mari, pentru deget
//   telefon    telefonul ținut drept
//   culcat     telefonul ținut culcat
// La cele late (tablă, videoproiector, laptop), astronautul stă mereu în stânga.
//
// CUM. Fiecare dispunere are un ecran „de referință”. Regulile @media din foile jocurilor se
// socotesc pentru el, nu pentru ecranul adevărat: le rescriem pe loc, în foile încărcate
// (CSSOM), cu „all” ori „not all” în locul lățimilor și înălțimilor. Așa, „Telefon” arată la
// fel pe tablă ca pe un telefon. Apoi totul se mărește (litera de pe <html>, de care țin toate
// „rem”-urile) cât să umple ecranul adevărat. Peste ele, joc-ecran.css așază fiecare
// dispunere în felul ei, după `html[data-ecran]`. Cât nu e deschis niciun joc, nimic din
// toate astea nu se vede: pagina e ca înainte.
// =========================================================

/* `w`, `h`: ecranul de referință, în pixeli CSS; `cat`: cât se poate mări ori micșora;
   `lat`: e 16:9 (astronautul nu-și schimbă locul); `deget`: se joacă atingând ecranul. */
export const ECRANE = [
  { cheie: "auto", nume: "Automat", spune: "După ecranul pe care joci.",
    semn: `<rect x="2.5" y="4" width="13" height="9.5" rx="1.2"/><path d="M6 17h6M9 13.5V17"/><rect x="15.5" y="9" width="6" height="11" rx="1.3"/><path d="M18 17.6h1"/>` },
  { cheie: "tabla", nume: "Tablă smart 16:9", spune: "Tot jocul pe un ecran, mare, de atins cu degetul.", w: 1280, h: 720, cat: [0.6, 4], lat: true, deget: true,
    semn: `<rect x="2" y="3.5" width="20" height="12.5" rx="1.2"/><path d="M8 20l2-4M16 20l-2-4M6.5 12.5l3-3 2.5 2 4-4.5"/>` },
  { cheie: "proiector", nume: "Videoproiector UHD", spune: "Și mai mare, cu contrast tare, pentru fundul clasei.", w: 1280, h: 720, cat: [0.6, 4], lat: true,
    semn: `<rect x="2.5" y="9" width="13" height="8" rx="2"/><circle cx="12" cy="13" r="2.2"/><path d="M15.5 11.5 21.5 7M15.5 14.5l6 4.5M5.5 17v2M12.5 17v2"/>` },
  { cheie: "laptop", nume: "Monitor de laptop", spune: "Runda încape toată, fără derulare.", w: 1366, h: 768, cat: [0.8, 1.6], lat: true,
    semn: `<rect x="4.5" y="5" width="15" height="10" rx="1.2"/><path d="M2 18.5h20l-1.6-3.5H3.6Z"/>` },
  { cheie: "tableta", nume: "Tabletă", spune: "Butoane mari, pentru deget.", w: 1180, h: 820, cat: [0.75, 1.6], deget: true, intoarce: true,
    semn: `<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M18.2 12h.1"/>` },
  { cheie: "telefon", nume: "Telefon vertical", spune: "Ca pe telefonul ținut drept.", w: 390, h: 844, cat: [1, 4], deget: true,
    semn: `<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>` },
  { cheie: "culcat", nume: "Telefon orizontal", spune: "Ca pe telefonul ținut culcat.", w: 844, h: 390, cat: [1, 4], deget: true,
    semn: `<rect x="2.5" y="7" width="19" height="10" rx="2"/><path d="M18.5 11v2"/>` },
];
const DUPA_CHEIE = Object.fromEntries(ECRANE.map((e) => [e.cheie, e]));
const CHEIE = "joc:ecran"; // pe aparat, ca „joc:treapta” (joc-calitate.js)

const citeste = () => { try { const x = localStorage.getItem(CHEIE); return DUPA_CHEIE[x] ? x : "auto"; } catch { return "auto"; } };
let ales = citeste();
let deschis = false; // e un joc pe ecran
let acum = { cheie: "auto", k: 1, w: 0, h: 0 };

/** Ce dispunere e acum (cât e un joc deschis) și cât e de mărită. Pentru scripturile care
 *  socotesc singure mărimi în pixeli (baloanele, strigătele, întâmplările din cer). */
export const ecran = {
  get ales() { return ales; },
  /** Dispunerea de acum: „auto” cât nu e niciun joc deschis. */
  get cheie() { return acum.cheie; },
  /** De câte ori e mărit totul față de ecranul de referință (1 la „Automat”). */
  get k() { return acum.k; },
  /** E una dintre cele late, 16:9 (astronautul nu-și schimbă locul). */
  get lat() { return !!DUPA_CHEIE[acum.cheie].lat; },
  /** Lățimea pe care o „vede” jocul, în pixeli CSS de referință. */
  latime: () => (acum.cheie === "auto" ? innerWidth : acum.w),
};

// ---------- regulile @media, socotite pentru ecranul de referință ----------

const FOI = /\/src\/site\/styles\/(tests|jocuri|joc-[\w-]+|album[\w-]*)\.css(\?|$)/;
const originale = new WeakMap(); // regula @media → textul ei de la început

/* O mărime din @media, în pixeli: „680px”, „42.5em”, „40rem”. */
function pixeli(v) {
  const m = /^(-?[\d.]+)(px|em|rem)?$/.exec(v.trim());
  return m ? Number(m[1]) * (m[2] === "em" || m[2] === "rem" ? 16 : 1) : NaN;
}

/* O condiție de lățime ori înălțime, pentru ecranul W×H; null dacă nu e de felul ăsta. */
function conditie(text, W, H) {
  const m = /^\(\s*(min-|max-)?(width|height|aspect-ratio|orientation)\s*:\s*([^)]+)\)$/.exec(text.trim());
  if (!m) return null;
  const [, pre, ce, val] = m;
  if (ce === "orientation") return val.trim() === (H >= W ? "portrait" : "landscape");
  const x = ce === "aspect-ratio" ? W / H : ce === "width" ? W : H;
  const y = ce === "aspect-ratio" ? ((a, b) => a / (b || 1))(...val.split("/").map(Number)) : pixeli(val);
  if (Number.isNaN(y)) return null;
  return pre === "min-" ? x >= y : pre === "max-" ? x <= y : Math.abs(x - y) < 0.5;
}

/* Textul unei reguli @media, cu lățimile și înălțimile socotite pentru W×H. Ce nu ține de
   mărimea ecranului (hover, pointer, prefers-reduced-motion) rămâne cum era. */
function virtual(text, W, H) {
  const ramase = [];
  for (const q of text.split(",").map((x) => x.trim()).filter(Boolean)) {
    if (/^not\s/i.test(q)) { ramase.push(q); continue; } // nu le avem; rămân ale ecranului adevărat
    let fals = false;
    const parti = q.split(/\s+and\s+/i).filter((p) => {
      const c = conditie(p, W, H);
      if (c === false) fals = true;
      return c === null && !/^(all|screen|only screen)$/i.test(p.trim());
    });
    if (fals) continue;
    if (!parti.length) return "all";
    ramase.push(parti.join(" and "));
  }
  return ramase.length ? ramase.join(", ") : "not all";
}

function parcurge(regula, W, H) {
  if (typeof CSSMediaRule !== "undefined" && regula instanceof CSSMediaRule) {
    if (!originale.has(regula)) originale.set(regula, regula.media.mediaText);
    const nou = W ? virtual(originale.get(regula), W, H) : originale.get(regula);
    if (regula.media.mediaText !== nou) try { regula.media.mediaText = nou; } catch { /* browser vechi: rămâne a ecranului */ }
  }
  if (regula.cssRules) for (const x of regula.cssRules) parcurge(x, W, H);
}

/* W×H: ecranul de referință; nimic: regulile de la început. */
function rescrie(W, H) {
  for (const foaie of document.styleSheets) {
    if (!FOI.test(foaie.href || "")) continue;
    let reguli = null;
    try { reguli = foaie.cssRules; } catch { /* altă origine */ }
    if (reguli) for (const r of reguli) parcurge(r, W, H);
  }
}

// ---------- aplicarea ----------

const html = document.documentElement;
/* Litera de pe <html>, de care țin toate „rem”-urile: mărită după dispunere (k) și, dacă runda tot nu încape pe
   ecran, micșorată (joc-incape.js). */
let mic = 1;
function puneMarimea() {
  if (acum.cheie !== "auto") html.style.setProperty("font-size", `${Math.round(16 * acum.k * mic * 100) / 100}px`);
  else if (mic !== 1) html.style.setProperty("font-size", `calc(var(--font-size-base) * ${mic})`);
  else html.style.removeProperty("font-size");
  // ferestrele mici de peste joc își țin litera întreagă (joc-incape.css)
  if (mic !== 1) html.style.setProperty("--litera-mic", String(mic)); else html.style.removeProperty("--litera-mic");
}
/** Micșorează tot ce e pe ecran, de `m` ori (1 = la loc). */
export function micsoreaza(m) { if (m !== mic) { mic = m; puneMarimea(); } }

const scena = () => ({ W: html.clientWidth || innerWidth, H: html.clientHeight || innerHeight });

function aplica() {
  const e = deschis ? DUPA_CHEIE[ales] : DUPA_CHEIE.auto;
  const inainte = acum;
  if (e.cheie === "auto") {
    acum = { cheie: "auto", k: 1, w: 0, h: 0 };
    delete html.dataset.ecran; delete html.dataset.ecranLat; delete html.dataset.ecranDeget; delete html.dataset.ecranSta;
    puneMarimea();
    for (const x of ["--ecran-w", "--ecran-h", "--ecran-px"]) html.style.removeProperty(x);
    rescrie();
  } else {
    const { W, H } = scena();
    // Tableta se întoarce: ținută drept, ecranul de referință e și el drept.
    const [rw, rh] = e.intoarce && H > W ? [e.h, e.w] : [e.w, e.h];
    // Telefonul ținut drept umple toată lățimea, oricât de lat se dă drept (în browser, cu „Site pentru computer”
    // pornit, un telefon spune că are 980 ori chiar 1960 de pixeli): altfel rămâneau dungi albe în stânga și în dreapta.
    const plin = e.cheie === "telefon" && H > W * 1.45 ? Math.max(e.cat[0], W / rw) : Math.min(e.cat[1], Math.max(e.cat[0], Math.min(W / rw, H / rh)));
    const k = Math.round(plin * 100) / 100;
    const w = Math.round(Math.min(rw, W / k)), h = Math.round(Math.min(rh, H / k));
    acum = { cheie: e.cheie, k, w, h };
    html.dataset.ecran = e.cheie;
    if (e.lat) html.dataset.ecranLat = ""; else delete html.dataset.ecranLat;
    if (e.deget) html.dataset.ecranDeget = ""; else delete html.dataset.ecranDeget;
    if (e.intoarce && H > W) html.dataset.ecranSta = ""; else delete html.dataset.ecranSta;
    puneMarimea();
    html.style.setProperty("--ecran-w", `${w / 16}rem`); html.style.setProperty("--ecran-h", `${h / 16}rem`);
    html.style.setProperty("--ecran-px", `${Math.ceil(w * acum.k)}px`); // lățimea adevărată: nu se îngustează când se micșorează litera
    rescrie(w, h);
  }
  if (inainte.cheie !== acum.cheie || inainte.k !== acum.k || inainte.w !== acum.w || inainte.h !== acum.h) {
    document.dispatchEvent(new CustomEvent("joc-ecran", { detail: { ...acum, schimbat: inainte.cheie !== acum.cheie } }));
  }
}

/** Un joc a intrat pe ecran (jocuri.js): se pune dispunerea aleasă. */
export function pornesteEcranul() { deschis = true; aplica(); }
/** Jocul a plecat de pe ecran: pagina revine cum era. */
export function opresteEcranul() { deschis = false; inchideMeniul(); aplica(); }

let asteapta = 0;
const laMarime = () => { clearTimeout(asteapta); asteapta = setTimeout(() => { if (deschis) aplica(); }, 140); };
addEventListener("resize", laMarime);
addEventListener("orientationchange", laMarime);
// O foaie venită după ce s-a pus dispunerea (albumul, strigătele): și regulile ei se socotesc la fel.
document.addEventListener("load", (ev) => {
  const l = ev.target;
  if (deschis && acum.cheie !== "auto" && l?.tagName === "LINK" && FOI.test(l.href || "")) rescrie(acum.w, acum.h);
}, true);

// ---------- „Setări”: butonul și foaia cu alegeri ----------

const ROTITA = `<circle cx="12" cy="12" r="3.1"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.85 1.85M7.35 16.65 5.5 18.5M18.5 18.5l-1.85-1.85M7.35 7.35 5.5 5.5"/><circle cx="12" cy="12" r="6.6"/>`;
const TOT = `<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>`;
const GURA = `<path d="M4 4.5h9.5a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-3.5 3.2v-3.2H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z"/><path d="M8.75 7.2v3.3M8.75 12.3v.1M18.2 8.4a4.1 4.1 0 0 1 0 5.2M20.7 6.1a7.6 7.6 0 0 1 0 9.8"/>`;

/* Vocea strigătelor (joc-voce.js): pe aparat, ca ecranul. Se vede în „Setări” numai la jocurile care o
   au: butonul lor e făcut cu { voce: true } (acum, FlashGame). */
const CHEIE_VOCE = "joc:voce"; // „0” = fără voce; altfel, cu ea
let voce = (() => { try { return localStorage.getItem(CHEIE_VOCE) !== "0"; } catch { return true; } })();
/** Vocea strigătelor e pornită (nu s-a oprit din „Setări”). */
export const vocePornita = () => voce;
/** Pornește ori oprește vocea strigătelor (din foaia „Setări” ori din probe). Cine vorbește află din
 *  evenimentul „joc-voce” al documentului. */
export function alegeVocea(pornita) {
  voce = !!pornita;
  try { localStorage.setItem(CHEIE_VOCE, voce ? "1" : "0"); } catch { /* fără loc: ține cât e pagina deschisă */ }
  document.dispatchEvent(new CustomEvent("joc-voce", { detail: { pornita: voce } }));
}

/** Butonul „Setări”, de pus lângă „Sunet” și „Muzică” (butoaneSunet din joc-sunet.js). `voce`: în
 *  foaie apare și „Vocea strigătelor”. */
export const butonSetari = ({ voce: cuVoce = false } = {}) => `<button type="button" class="joc-sunet joc-setari" data-ecran-deschide${cuVoce ? " data-ecran-voce" : ""} aria-label="Setări" aria-haspopup="dialog" aria-expanded="false" title="Setări: ecranul pe care joci (acum: ${DUPA_CHEIE[ales].nume})"><svg viewBox="0 0 24 24" aria-hidden="true">${ROTITA}</svg><span>Setări</span></button>`;

let meniu = null, deLa = null;
const arePopover = typeof HTMLElement !== "undefined" && Object.prototype.hasOwnProperty.call(HTMLElement.prototype, "popover");

function faMeniul() {
  const el = document.createElement("div");
  el.className = "joc-ecran";
  el.id = "joc-ecran";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Setări"); // titlul de sus numește numai ecranele; foaia are și vocea
  if (arePopover) el.popover = "auto"; else el.hidden = true;
  el.innerHTML = `<div class="joc-ecran__cap"><p class="joc-ecran__t" id="joc-ecran-t">Pe ce ecran joci?</p>
      <button type="button" class="joc-ecran__x" data-ecran-inchide aria-label="Închide setările">×</button></div>
    <div class="joc-ecran__ops" role="radiogroup" aria-labelledby="joc-ecran-t">${ECRANE.map((e) => `
      <label class="joc-ecran__op"><input type="radio" name="joc-ecran" value="${e.cheie}" />
        <svg viewBox="0 0 24 24" aria-hidden="true">${e.semn}</svg><span><b>${e.nume}</b><small>${e.spune}</small></span></label>`).join("")}</div>
    <label class="joc-ecran__op joc-ecran__voce" hidden><input type="checkbox" name="joc-voce" />
      <svg viewBox="0 0 24 24" aria-hidden="true">${GURA}</svg><span><b>Vocea strigătelor</b><small>Unele strigăte se aud și rostite.</small></span><i class="joc-ecran__bifa" aria-hidden="true"></i></label>
    <button type="button" class="joc-ecran__tot" data-ecran-tot hidden><svg viewBox="0 0 24 24" aria-hidden="true">${TOT}</svg><span></span></button>`;
  el.addEventListener("change", (ev) => {
    if (ev.target.name === "joc-ecran") alegeEcranul(ev.target.value);
    else if (ev.target.name === "joc-voce") alegeVocea(ev.target.checked); // foaia rămâne deschisă
  });
  el.addEventListener("toggle", (ev) => { if (ev.newState === "closed") dupaInchidere(); });
  return el;
}

function potrivesteMeniul() {
  if (!meniu) return;
  for (const i of meniu.querySelectorAll('input[name="joc-ecran"]')) i.checked = i.value === ales;
  meniu.querySelector(".joc-ecran__voce").hidden = !deLa?.hasAttribute("data-ecran-voce");
  meniu.querySelector('input[name="joc-voce"]').checked = voce;
  const tot = meniu.querySelector("[data-ecran-tot]");
  tot.hidden = !document.fullscreenEnabled;
  tot.querySelector("span").textContent = document.fullscreenElement ? "Ieși din ecranul complet" : "Ecran complet";
}

/* Foaia stă lângă butonul care a deschis-o, cât încape în ecran. */
function aseaza() {
  if (!meniu || !deLa?.isConnected) return;
  const b = deLa.getBoundingClientRect(), m = meniu.getBoundingClientRect(), W = html.clientWidth, H = innerHeight, d = 8;
  let x = Math.min(Math.max(d, b.right - m.width), W - m.width - d), y = b.bottom + d;
  if (y + m.height > H - d) y = Math.max(d, b.top - m.height - d);
  meniu.style.left = `${Math.round(x)}px`; meniu.style.top = `${Math.round(y)}px`;
}

function deschideMeniul(buton) {
  const main = buton.closest("main") || document.body;
  meniu ??= faMeniul();
  if (meniu.parentNode !== main) main.append(meniu); // în <main>: ia culorile lumii jocului
  deLa = buton;
  potrivesteMeniul();
  if (arePopover) { if (!meniu.matches(":popover-open")) meniu.showPopover(); } else meniu.hidden = false;
  aseaza();
  buton.setAttribute("aria-expanded", "true");
  (meniu.querySelector("input:checked") || meniu.querySelector("input"))?.focus({ preventScroll: true });
}

function dupaInchidere() {
  document.querySelectorAll("[data-ecran-deschide]").forEach((b) => b.setAttribute("aria-expanded", "false"));
  if (deLa?.isConnected && meniu?.contains(document.activeElement)) deLa.focus({ preventScroll: true });
}

function inchideMeniul() {
  if (!meniu) return;
  if (arePopover) { if (meniu.matches(":popover-open")) meniu.hidePopover(); }
  else if (!meniu.hidden) { meniu.hidden = true; dupaInchidere(); }
}

/** Alege o dispunere (din foaia „Setări” ori din probe). */
export function alegeEcranul(cheie) {
  if (!DUPA_CHEIE[cheie]) return;
  ales = cheie;
  try { localStorage.setItem(CHEIE, cheie); } catch { /* fără loc */ }
  document.querySelectorAll("[data-ecran-deschide]").forEach((b) => { b.title = `Setări: ecranul pe care joci (acum: ${DUPA_CHEIE[ales].nume})`; });
  inchideMeniul();
  aplica();
}

document.addEventListener("click", (ev) => {
  const t = ev.target;
  const b = t.closest?.("[data-ecran-deschide]");
  if (b) {
    if (meniu && (arePopover ? meniu.matches(":popover-open") : !meniu.hidden) && deLa === b) inchideMeniul();
    else deschideMeniul(b);
    return;
  }
  if (t.closest?.("[data-ecran-inchide]")) { inchideMeniul(); return; }
  if (t.closest?.("[data-ecran-tot]")) {
    const p = document.fullscreenElement ? document.exitFullscreen() : html.requestFullscreen?.({ navigationUI: "hide" });
    Promise.resolve(p).catch(() => {}).finally(() => setTimeout(potrivesteMeniul, 120));
    return;
  }
  // Fără popover (browsere vechi): un clic în afara foii o închide.
  if (!arePopover && meniu && !meniu.hidden && !meniu.contains(t)) inchideMeniul();
});
document.addEventListener("keydown", (ev) => { if (!arePopover && ev.key === "Escape" && meniu && !meniu.hidden) inchideMeniul(); });
document.addEventListener("fullscreenchange", potrivesteMeniul);
addEventListener("resize", () => { if (meniu && (arePopover ? meniu.matches(":popover-open") : !meniu.hidden)) aseaza(); });
