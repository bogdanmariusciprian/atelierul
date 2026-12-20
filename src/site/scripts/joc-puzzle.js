// =========================================================
// PUZZLE (Teste → Clasa a 8-a → bila „Jocuri” → Puzzle): masa pe care elevul își așază piesele
// câștigate.
//
// O RUNDĂ FĂRĂ NICIO GREȘEALĂ, la oricare joc, aduce o piesă. O dă serverul (migrarea 0148), iar
// elevul o trage aici la locul ei. Titlul imaginii se află abia când e pusă ultima.
//
// TREI FELURI DE A FI AICI:
//   elev       piesele lui; ce așază rămâne așezat în cont;
//   invitat    un puzzle de încercare, desenat de site (puzzle-scena.js); nimic nu se salvează;
//   profesor   alege o imagine și o încearcă, exact cum o vede elevul; nimic nu se salvează.
//
// Piesele și fizica lor: puzzle-masa.js, cu puzzle-3d.js. Fără WebGL2 se joacă pe o masă
// simplă, cu apăsat (puzzle-simplu.js). Stilurile: joc-puzzle.css.
// =========================================================
import { puzzleleMele, asazaPiesa, aduImaginea, tabelulPuzzle } from "../../shared/scripts/puzzle-repo.js";
import { isLoggedIn, isAdmin } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { countNoun } from "../../shared/scripts/format.js";
import { showToast } from "../../shared/scripts/toast.js";
import { esc, calm, amesteca } from "./joc-comun.js";
import { efect, muzica, butoaneSunet, pregatesteSunetul, sunetPornit } from "./joc-sunet.js";
import { taie, drum } from "./puzzle-piese.js";
import { scena } from "./puzzle-scena.js";
import { faMasa } from "./puzzle-masa.js";

const IN_TAVA = 3; // la încercare, câte piese stau deodată în tavă
const CONT = `<a href="/comunitate/login/" data-pzl="cont">Intră în cont</a>`;
const DE_UNDE = `<a class="pzl-joc pzl-joc--verb" href="#verbgame">VerbGame</a> <a class="pzl-joc pzl-joc--flash" href="#flashgame">FlashGame</a>`;
const SCENA = { id: 0, coloane: 5, randuri: 4, cate: 20, raport: 0.8, titlu: "Balonul de la răsărit", piese: [], scena: true };

let root = null;
let legat = false;
let masa = null;       // masa 3D (ori cea simplă) de pe ecran
let bilet = 0;         // ultima cerere: una veche, venită târziu, nu mai desenează
const J = {
  mod: null,           // elev | invitat | profesor
  total: 0, lista: [], // puzzle-urile mele; la profesor, toate cele din joc
  p: null,             // cel de pe masă
  proba: null,         // piesele care mai vin, când doar se încearcă; null = de-adevăratelea
  puse: 0,
};

// ---------- intrarea și ieșirea (le cheamă jocuri.js) ----------

export async function initJocPuzzle(mountEl) {
  root = mountEl;
  if (!legat) { leagaEvenimente(); legat = true; }
  const mod = isAdmin() ? "profesor" : isLoggedIn() ? "elev" : "invitat";
  // Pagina se redesenează și când se află cine e conectat: masa de pe ecran rămâne.
  if (J.mod === mod && root.querySelector(".pzl-masa")) return;
  J.mod = mod;
  pregatesteSunetul("puzzle");
  await incarca();
}

export function plecDinPuzzle() {
  bilet += 1;
  oprestemasa();
  muzica(null);
  J.mod = null;
}

function oprestemasa() { masa?.opreste(); masa = null; }

/** Pentru cartonașul din „Jocuri”: cât a strâns, ca HTML, ori "" dacă încă nimic. */
export async function bilantPuzzle() {
  if (!isLoggedIn() || isAdmin()) return "";
  const d = await puzzleleMele(), lucru = d?.lista.filter((p) => p.piese.length && !p.gata) || [];
  if (!d) return "";
  const gata = d.lista.filter((p) => p.gata).length, tava = lucru.reduce((n, p) => n + p.piese.filter((x) => !x.pusa).length, 0), acum = lucru.at(-1);
  return [tava && `<b>${countNoun(tava, "piesă de așezat", "piese de așezat")}</b>`,
    acum && `${acum.piese.length} din ${acum.cate} de piese strânse`, gata && countNoun(gata, "puzzle terminat", "puzzle-uri terminate")].filter(Boolean).join(" · ");
}

// ---------- ce e pe masă ----------

async function incarca(id = null) {
  const acesta = ++bilet;
  oprestemasa();
  root.className = "pzl-wrap";
  root.innerHTML = `<div class="pzl pzl-stare" role="status">${titluHtml()}<p>Se caută piesele…</p></div>`;
  if (J.mod === "invitat") { J.lista = [SCENA]; J.total = 1; } else {
    const d = J.mod === "elev" ? await puzzleleMele() : await tabelulPuzzle();
    if (acesta !== bilet) return;
    if (!d) return eroare("N-am putut aduce piesele. Verifică internetul și mai încearcă o dată.");
    J.lista = d.lista || d.imagini.filter((x) => x.activ);
    J.total = d.total ?? J.lista.length;
  }
  const p = J.lista.find((x) => x.id === id) || celDeAcum();
  if (!p) return eroare(J.mod === "profesor" ? `Încă nicio imagine. <a href="#puzzle-imagini">Adaugă prima</a>.` : "Încă nu e niciun puzzle pregătit. Mai treci pe aici.", false);
  pune(p);
}

/* Cel cu piese în tavă; altfel cel neterminat; altfel ultimul. */
const deAsezat = (p) => p.piese.some((x) => !x.pusa);
const celDeAcum = () => J.lista.find(deAsezat) || J.lista.find((p) => !p.gata) || J.lista.at(-1);

/** Pune un puzzle pe masă. `proba`: se încearcă, fără să se salveze nimic. */
async function pune(p, { proba = J.mod !== "elev" } = {}) {
  const acesta = ++bilet;
  oprestemasa();
  J.p = p;
  J.proba = proba ? amesteca(Array.from({ length: p.cate }, (_, i) => i)) : null;
  J.puse = proba ? 0 : p.piese.filter((x) => x.pusa).length;
  J.taiere = taie({ coloane: p.coloane, randuri: p.randuri, raport: p.raport, samanta: p.id });
  root.innerHTML = ecranHtml(p);
  deseneazaDreapta();
  aduTablourile();
  const poza = p.scena ? await scena() : p.fisier ? await aduImaginea(p.fisier) : null;
  if (acesta !== bilet) return;
  if (!poza) { if (p.fisier) spune(`Imaginea n-a putut fi adusă. <button type="button" class="pzl-leg" data-pzl="reia">Mai încearcă</button>`); return; }
  const $ = (s) => root.querySelector(s);
  const ce = { masa: $(".pzl-masa"), plan: $(".pzl-plan"), canvas: $(".pzl-panza"), plansa: $(".pzl-plansa"), tava: $(".pzl-tava"),
    taiere: J.taiere, poza: poza.harta, url: poza.url, liniste: calm(), la: LA };
  masa = faMasa(ce);
  if (!masa) {
    const { faMasaSimpla } = await import("./puzzle-simplu.js");
    if (acesta !== bilet) return;
    masa = faMasaSimpla(ce);
  }
  const asezate = proba ? [] : p.piese.filter((x) => x.pusa).map((x) => x.i), vin = proba ? [] : p.piese.filter((x) => !x.pusa).map((x) => x.i);
  masa.incepe({ asezate, toata: !proba && !!p.gata });
  if (proba) return maiAdu();
  // Piesele neașezate cad în tavă, pe rând; cele mai noi, ultimele, deci în față.
  vin.forEach((i, k) => setTimeout(() => { if (acesta !== bilet) return; masa.soseste(i); if (!k) efect("piesa"); deseneazaDreapta(); }, 250 + k * 170));
  if (vin.length) aduMasa();
}

const aduMasa = () => root.querySelector(".pzl-masa")?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });

/* La încercare, tava se umple singură. */
function maiAdu() {
  const acesta = bilet;
  for (let k = masa.inTava.length; k < IN_TAVA && J.proba.length; k++) {
    const i = J.proba.pop();
    setTimeout(() => { if (acesta === bilet && masa) { masa.soseste(i); deseneazaDreapta(); } }, 260 + k * 190);
  }
}

/* Ce anunță masa. */
const LA = {
  apucare() { efect("apuca"); cantecul(); ajutor(null); },
  aproape(i) {
    const loc = root.querySelector(".pzl-loc");
    if (!loc || (i == null && loc.classList.contains("aici"))) return loc?.classList.remove("aproape");
    if (i != null) loc.setAttribute("d", drum(J.taiere.piese[i].contur, true));
    loc.classList.toggle("aproape", i != null);
  },
  gresit(i, n) {
    efect("nu");
    if (n < 2) return spune("Nu e acolo. Uită-te la forma ei și la culori.");
    ajutor(i);
    spune("Locul ei e cel luminat.");
  },
  asezare(i) {
    J.puse += 1;
    ajutor(null);
    efect("clic", Math.round((J.puse / J.p.cate) * 9));
    if (sunetPornit() && !calm()) navigator.vibrate?.(14);
    if (J.proba) { if (J.proba.length) maiAdu(); } else {
      J.p.piese.find((x) => x.i === i).pusa = true;
      const salvat = asazaPiesa(J.p.id, i);
      if (J.puse === J.p.cate) J.titlul = salvat;
      salvat.then((r) => { if (!r) showToast("Piesa n-a putut fi salvată ca așezată. O găsești iar în tavă data viitoare.", { kind: "error", duration: 5000 }); });
    }
    deseneazaDreapta();
    if (J.puse < J.p.cate && masa.inTava.length) spune(["Bine!", "Exact acolo!", "Se potrivește!", "Așa!"][J.puse % 4]);
  },
  async gata() {
    efect("gata");
    const p = J.p;
    if (!J.proba) { p.titlu = (await J.titlul)?.titlu || p.titlu; p.gata = Date.now(); }
    if (J.p !== p) return;
    J.terminat = true;
    deseneazaDreapta();
    if (J.proba) return;
    // Ce urmează: de la server, odată cu puzzle-ul următor.
    const d = await puzzleleMele();
    if (!d || J.p !== p) return;
    J.lista = d.lista; J.total = d.total;
    const g = root.querySelector(".pzl-perete");
    if (g) { g.outerHTML = pereteHtml(); aduTablourile(); }
    deseneazaDreapta();
  },
  tava({ ascunse }) {
    const t = root.querySelector(".pzl-tava");
    if (t) t.dataset.ascunse = ascunse > 0 ? `+${ascunse}` : "";
  },
};

/* Muzica pornește la prima piesă luată în mână. */
function cantecul() { muzica("puzzle"); }

/* După două încercări greșite, locul piesei se luminează. */
function ajutor(i) {
  const loc = root.querySelector(".pzl-loc");
  if (!loc) return;
  if (i != null) loc.setAttribute("d", drum(J.taiere.piese[i].contur, true));
  loc.classList.toggle("aici", i != null);
  if (i == null) loc.classList.remove("aproape");
}

/* `indemn`: rândul de la început, care ține pasul cu câte piese sunt în tavă. */
function spune(html, indemn = false) {
  const s = root.querySelector(".pzl-spune");
  if (s && s.innerHTML !== html) s.innerHTML = html;
  J.indemn = indemn;
}

// ---------- ce se desenează ----------

const CULORI_TITLU = ["#ef5b5b", "#f7a325", "#f5cf3d", "#4fb477", "#3f9fd8", "#9a6fd8"];
/* „Puzzle”, din șase piese care se prind una de alta. */
const TITLU = (() => {
  const t = taie({ coloane: 6, randuri: 1, raport: 0.21, samanta: 12 });
  return `<svg class="pzl-titlu__desen" viewBox="-14 -14 1028 246" aria-hidden="true">${t.piese.map((p, i) => `<g style="--i:${i}"><path d="${drum(p.contur, true)}" fill="${CULORI_TITLU[i]}"/><text x="${p.cx * 1000}" y="${p.cy * 1000 + 8}">${"PUZZLE"[i]}</text></g>`).join("")}</svg>`;
})();
function titluHtml() { return `<h1 class="pzl-titlu" aria-label="Puzzle">${TITLU}</h1>`; }

function eroare(text, cuReluare = true) {
  root.innerHTML = `<div class="pzl pzl-stare">${titluHtml()}<p>${text}</p>${cuReluare ? `<button type="button" class="tgame-btn tgame-btn--primary" data-pzl="reia">Încearcă din nou</button>` : ""}</div>`;
}

function subtitlu() {
  if (J.mod === "invitat") return `Acesta e un puzzle de încercare. Cu un cont, fiecare rundă fără nicio greșeală îți aduce o piesă din puzzle-urile adevărate. ${CONT}`;
  if (J.mod === "profesor") return `Așa arată masa elevului. Alege o imagine și încearcă; nimic nu se salvează. <a href="#puzzle-imagini">Imaginile și elevii</a>`;
  return "Fiecare rundă fără nicio greșeală îți aduce o piesă. Trage-o la locul ei și vezi ce se ascunde în imagine.";
}

function ecranHtml(p) {
  const h = p.raport * 1000;
  J.terminat = !J.proba && !!p.gata;
  return `<div class="pzl">
    <header class="pzl-cap">${titluHtml()}<p class="pzl-sub">${subtitlu()}</p></header>
    <div class="pzl-masa" style="--raport:${p.raport.toFixed(4)}">
      <div class="pzl-plan">
        <div class="pzl-rama"><div class="pzl-plansa">
          <svg viewBox="0 0 1000 ${h.toFixed(1)}" preserveAspectRatio="none" aria-hidden="true">
            <text class="pzl-semn" x="500" y="${(h / 2).toFixed(0)}">?</text>
            <g class="pzl-sant">${J.taiere.muchii.map((m) => `<path d="${drum(m)}"/>`).join("")}</g>
            <path class="pzl-loc" d=""/>
          </svg></div></div>
        <div class="pzl-dreapta">
          <div class="pzl-cate"></div>
          <div class="pzl-tava"><div class="pzl-tava__in"></div></div>
          <p class="pzl-spune" aria-live="polite"></p>
          <div class="pzl-acte"></div>
        </div>
      </div>
      <canvas class="pzl-panza" aria-hidden="true"></canvas>
    </div>
    ${pereteHtml()}
  </div>`;
}

/* Coloana din dreapta: cât s-a strâns, ce e în tavă, ce se poate face. Cutia tavei rămâne aceeași,
   fiindcă masa o ține minte; se schimbă numai ce scrie în ea. */
function deseneazaDreapta() {
  const { p } = J, $ = (s) => root.querySelector(s);
  if (!p || !$(".pzl-cate")) return;
  const stranse = J.proba ? J.puse : p.piese.length, inTava = masa?.inTava.length || 0, joaca = J.proba && J.mod === "elev";
  const al = J.mod === "elev" ? J.lista.findIndex((x) => x.id === p.id) + 1 : 0;
  const pline = J.proba ? J.puse : p.piese.filter((x) => x.pusa).length;
  $(".pzl-cate").innerHTML = `<p><b>${stranse}</b> din ${p.cate} de piese${J.proba ? " așezate" : ""}${al && J.total > 1 ? `<small>puzzle-ul ${al} din ${J.total}</small>` : ""}</p>
    <div class="pzl-pline" style="--col:${Math.ceil(p.cate / 2)}" aria-hidden="true">${Array.from({ length: p.cate }, (_, i) => `<i class="${i < pline ? "da" : i < stranse ? "tava" : ""}"></i>`).join("")}</div>`;
  const plansa = $(".pzl-plansa");
  plansa.classList.toggle("e-gata", !!J.terminat);
  plansa.style.setProperty("--ascuns", Math.max(0, 1 - pline / (p.cate * 0.5)).toFixed(2));
  $(".pzl-tava").classList.toggle("e-gata", !!J.terminat);
  const tava = $(".pzl-tava__in"), acte = $(".pzl-acte");
  const f = acte.contains(document.activeElement) && document.activeElement.dataset; // butoanele se refac: focusul rămâne
  if (J.terminat) {
    const urmeaza = J.mod === "elev" && J.lista.find((x) => !x.gata);
    tava.innerHTML = `<p class="pzl-gata__sus">${J.proba && !joaca ? "Gata!" : "Puzzle terminat"}</p>${p.titlu ? `<p class="pzl-gata__titlu">${titlulSarit(p.titlu)}</p>` : ""}`;
    acte.innerHTML = [
      urmeaza && `<button type="button" class="tgame-btn tgame-btn--primary" data-pzl="alege" data-id="${urmeaza.id}">${urmeaza.piese.length ? "Puzzle-ul început" : "Puzzle-ul următor"}</button>`,
      J.mod === "invitat" && `<a class="tgame-btn tgame-btn--primary" href="/comunitate/login/" data-pzl="cont">Intră în cont și strânge piese</a>`,
      `<button type="button" class="tgame-btn" data-pzl="mare">Vezi-l mare</button>`,
      `<button type="button" class="tgame-btn" data-pzl="dinnou">${J.proba ? "Încă o dată" : "Desfă-l și pune-l din nou"}</button>`,
    ].filter(Boolean).join("");
    spune(J.mod === "elev" && !joaca && !urmeaza ? "Le-ai terminat pe toate. Felicitări!" : "");
  } else {
    const vin = masa && J.proba ? J.proba.length : 0, gol = !inTava && !vin;
    tava.innerHTML = !gol || (J.proba && J.puse) || J.puse === p.cate || deAsezat(p) ? "" : J.proba ? `<p>Se aduc piesele…</p>`
      : `<p>${p.piese.length ? "Tava e goală." : "Aici cad piesele pe care le câștigi."} Fă o rundă fără nicio greșeală și primești una.</p><p>${DE_UNDE}</p>`;
    if (inTava && (J.indemn || !$(".pzl-spune").innerHTML)) spune(inTava === 1 ? "Trage piesa la locul ei." : "Trage piesele la locul lor.", true);
    if (gol) spune("");
    acte.innerHTML = `${inTava ? `<button type="button" class="tgame-btn" data-pzl="pune">Așaz-o tu în locul meu</button>` : ""}
      ${J.mod === "profesor" && J.puse < p.cate - 2 ? `<button type="button" class="tgame-btn" data-pzl="aproape">Pune-le pe toate, fără două</button>` : ""}
      ${joaca ? `<button type="button" class="tgame-btn" data-pzl="lasa">Lasă-l cum era, terminat</button>` : ""}
      ${butoaneSunet()}`;
  }
  if (f) (acte.querySelector(f.pzl ? `[data-pzl="${f.pzl}"]` : `[data-sunet="${f.sunet}"]`) || acte.querySelector("button, a"))?.focus({ preventScroll: true });
}

/* Titlul, literă cu literă; rândul se rupe numai între cuvinte. */
function titlulSarit(t) {
  let i = 0;
  return t.split(" ").map((c) => `<span class="pzl-cuvant">${[...c].map((l) => `<span style="--i:${i++}">${esc(l)}</span>`).join("")}</span>`).join(" ");
}

/* Peretele cu puzzle-uri: cele terminate, cele la care se lucrează și cutiile încă închise. */
function pereteHtml() {
  if (J.mod === "invitat") return "";
  const elev = J.mod === "elev", inchise = elev ? Math.max(0, J.total - J.lista.filter((p) => p.piese.length).length) : 0;
  const tablou = (p) => {
    const pe = p.id === J.p?.id, nume = !elev || p.gata ? p.titlu : `${p.piese.length} din ${p.cate}`;
    return `<li><button type="button" class="pzl-tablou${elev && !p.gata ? " e-inceput" : ""}" data-pzl="alege" data-id="${p.id}"${pe ? ` aria-current="true"` : ""}>
        <span class="pzl-tablou__poza" style="--r:${p.raport.toFixed(3)}">${elev && !p.gata ? `<b>?</b><i style="--k:${p.piese.length / p.cate}"></i>` : `<img alt="" data-fisier="${esc(p.fisier)}" />`}</span>
        <span class="pzl-tablou__nume">${esc(nume || "Puzzle")}</span></button></li>`;
  };
  const ale = J.lista.filter((p) => !elev || p.piese.length);
  return `<section class="pzl-perete"><h2>${elev ? "Puzzle-urile tale" : "Alege imaginea"}</h2>
      <ul>${ale.map(tablou).join("")}${Array.from({ length: inchise }, () => `<li><span class="pzl-tablou e-inchis" aria-hidden="true"><span class="pzl-tablou__poza"><b>?</b></span></span></li>`).join("")}</ul>
      ${elev && inchise ? `<p class="pzl-perete__jos">${J.lista.some((p) => p.gata) ? "" : "Puzzle-urile terminate rămân aici. "}${inchise === 1 ? "Mai e unul" : `Mai sunt ${inchise}`} de descoperit.</p>` : ""}</section>`;
}

/* Pozele din tablouri vin după: sunt fișiere private, aduse pe rând. */
async function aduTablourile() {
  for (const img of root.querySelectorAll("img[data-fisier]:not([src])")) {
    const poza = await aduImaginea(img.dataset.fisier);
    if (poza) img.src = poza.url;
  }
}

async function arataMare() {
  const { p } = J, poza = p.scena ? await scena() : await aduImaginea(p.fisier);
  if (!poza) return;
  const d = document.createElement("dialog");
  d.className = "pzl-mare";
  d.innerHTML = `<img src="${poza.url}" alt="${esc(p.titlu || "Puzzle-ul terminat")}" /><p>${esc(p.titlu || "")}</p><button type="button" aria-label="Închide" data-inchide>×</button>`;
  root.appendChild(d); // în pagină, ca să ia culorile jocului
  d.addEventListener("close", () => d.remove());
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-inchide]")) d.close(); });
  d.showModal();
}

// ---------- evenimente ----------

function peApasare(e) {
  const b = e.target.closest("[data-pzl]");
  if (!b || !root.contains(b)) return;
  switch (b.dataset.pzl) {
    case "cont": return intoarceAiciDupaConectare(); // legătura își vede de drum
    case "reia": return void incarca(J.p?.id);
    case "mare": return void arataMare();
    case "alege": {
      const p = J.lista.find((x) => x.id === Number(b.dataset.id));
      if (p) pune(p).then(aduMasa);
      return;
    }
    case "dinnou": return void pune(J.p, { proba: true });
    case "lasa": return void pune(J.p);
    case "pune":
      cantecul();
      if (masa?.pune()) { efect("apuca"); spune(""); deseneazaDreapta(); }
      return;
    case "aproape": { // profesorul vrea să vadă și sfârșitul, fără să pună toate piesele
      const doua = J.proba.splice(0, 2).concat(masa.inTava).slice(0, 2);
      J.proba = []; J.puse = J.p.cate - doua.length;
      masa.incepe({ asezate: J.taiere.piese.map((x) => x.i).filter((i) => !doua.includes(i)), inTava: doua });
      return deseneazaDreapta();
    }
    default: return;
  }
}

function leagaEvenimente() {
  root.addEventListener("click", peApasare);
}
