// =========================================================
// ALBUMUL CU PIESE: fereastra care se deschide din fiecare joc, în culorile lui.
//
// O RUNDĂ FĂRĂ NICIO GREȘEALĂ aduce una, două ori trei piese, după cât de grea a fost. Le dă
// serverul (migrarea 0149), toate la aceeași imagine, până se umple; următoarea vine la întâmplare,
// alta la fiecare elev (0172). Aici piesele se așază SINGURE
// la locul lor; elevul nu are nimic de tras. Cele pe care nu le-a văzut căzând (a închis jocul
// prea devreme) cad data viitoare când deschide albumul.
//
// IMAGINEA NU SE VEDE ÎNAINTE DE ULTIMA PIESĂ. Pagina primește numai bucățile câștigate, fiecare
// alt fișier; restul locurilor au doar numărul piesei. Când sunt toate, se află și titlul, iar
// imaginea trece la „Colecționate”. Povestea ei e pe nivelul jocului din care s-a deschis albumul (0173).
//
// TREI FELURI DE A FI AICI:
//   elev       albumul lui, din cont;
//   oaspete    un album de încercare, cu o scenă desenată de site (puzzle-scena.js);
//   profesor   alege o imagine și vede cum cad piesele, exact ca elevul.
// La ultimele două nu se salvează nimic.
//
// Planșa și zborul pieselor: album-plansa.js. Imaginea mare, cu povestea ei: album-mare.js. Butonul din
// jocuri: album-buton.js. Stilurile: album.css.
// =========================================================
import { albumul, amVazut, aduBucata, aduPoza, aduHarta, tabelulPuzzle } from "../../shared/scripts/puzzle-repo.js";
import { isLoggedIn, isAdmin } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { countNoun } from "../../shared/scripts/format.js";
import { esc, calm, amesteca, sarit, puneStilul, candSeVad } from "./joc-comun.js";
import { efect, muzica, butoaneSunet, sunetPornit } from "./joc-sunet.js";
import { taie, drum, cutia } from "./puzzle-piese.js";
import { scena } from "./puzzle-scena.js";
import { faPlansa, faPlansaSimpla } from "./album-plansa.js";

const SCENA = { id: 0, coloane: 5, randuri: 4, cate: 20, latime: 1000, inaltime: 800, raport: 0.8, titlu: "Balonul de la răsărit", piese: [], scena: true, poveste: {
  spune: "Zorii au prins un balon în dungi deasupra munților. Dedesubt, un râu șerpuiește printre case, iar satul încă doarme.",
  repere: [
    { ce: "Balonul", inseamna: "curiozitatea", text: "Se ridică fiindcă e cald înăuntru, nu fiindcă îl împinge cineva. Și tu înveți mai ușor ce te încălzește: caută în fiecare lecție ceva care te miră.", x: 61, y: 30 },
    { ce: "Munții", inseamna: "lecțiile grele", text: "De jos par un zid. De sus se văd trecătorile. Când o lecție te blochează, ridică-te puțin: recitește titlul, fă o schemă, întreabă.", x: 37, y: 50 },
    { ce: "Râul", inseamna: "repetiția", text: "N-a săpat valea într-o zi. Puțin, în fiecare zi, duce mai departe decât mult, o singură dată.", x: 62, y: 84 },
  ],
  gand: "Răsăritul vine pentru toți. Balonul se ridică la cine aprinde focul.",
} };
const SCENA_LICEU = { ...SCENA, poveste: {
  spune: "Un balon în dungi se ridică deasupra munților odată cu lumina. Satul doarme, râul curge, iar singurul lucru treaz atârnă de o flacără.",
  repere: [
    { ce: "Balonul", inseamna: "libertatea fără cârmă", text: "Un balon nu are cârmă. Pilotul își alege numai înălțimea, până dă de un vânt bun. Așa arată, de multe ori, și libertatea: nu schimbi vântul, îl cauți pe al tău.", x: 61, y: 30 },
    { ce: "Munții", inseamna: "depărtarea care lămurește", text: "De la poale, muntele e un zid. De sus, e o formă printre altele. Nu s-a micșorat el, s-a schimbat locul din care privești. La fel se întâmplă cu o carte citită a doua oară.", x: 37, y: 50 },
    { ce: "Râul", inseamna: "viața care se face poveste", text: "Heraclit spunea că nu te poți scălda de două ori în același râu. De sus însă, râul pare o linie nemișcată. Ce curge, privit de departe, capătă formă.", x: 62, y: 84 },
  ],
  gand: "Nu alegi vântul. Alegi înălțimea la care îl cauți.",
} };
const PIESA = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 10h6.2a3.6 3.6 0 1 1 6.6 0H24v6.2a3.6 3.6 0 1 1 0 6.6V29H5z"/></svg>`;
/* Litera pieselor, ca să se vadă și pe spatele lor. Fiecare joc și-a adus-o deja. */
const LITERE = { verb: `"Exo 2", "Segoe UI", sans-serif`, flash: `"Bangers", "Arial Black", sans-serif` };

let F = null; // fereastra deschisă: { d, mod, lista, total, p, taiere, plansa, puse, vazute, bilet }
const $ = (s) => F?.d.querySelector(s);

/** Deschide albumul. `main`: pagina din care ia culorile; `dupaRunda`: tocmai s-a încheiat o rundă
 *  perfectă; `arata`: câte piese să cadă singure, la cine n-are album (oaspete, profesor); `laInchidere`:
 *  ce se cheamă la urmă. `date`: albumul, dacă a fost deja adus. */
export async function deschideAlbumul({ main, dupaRunda = false, arata = 0, date = null, laInchidere } = {}) {
  if (F) return;
  const d = document.createElement("dialog");
  d.className = "alb";
  d.setAttribute("aria-labelledby", "alb-titlu");
  F = { d, mod: isAdmin() ? "profesor" : isLoggedIn() ? "elev" : "oaspete", dupaRunda, arata, lista: [], total: 0, p: null, plansa: null, puse: new Set(), vazute: [], bilet: 0 };
  (main || document.querySelector("main") || document.body).appendChild(d);
  await puneStilul("album.css");
  if (F?.d !== d) return;
  d.innerHTML = `<div class="alb-in"><div class="alb-stare" role="status"><h2 id="alb-titlu">${titlul()}</h2><p>Se deschide albumul…</p></div></div>`;
  d.addEventListener("click", peApasare);
  d.addEventListener("pointerdown", () => F?.plansa?.grabeste());
  d.addEventListener("close", () => inchis(laInchidere));
  window.addEventListener("hashchange", inchide);
  d.showModal();
  muzica("puzzle");
  await incarca(date);
}
export const inchideAlbumul = () => inchide();
function inchide() { F?.d.close(); }

function inchis(laInchidere) {
  const { d, plansa } = F;
  F.bilet += 1;
  tineVazute();
  F = null;
  plansa?.opreste();
  window.removeEventListener("hashchange", inchide);
  muzica(null);
  d.remove();
  laInchidere?.();
}

const titlul = () => ({ elev: "Albumul <span>tău</span>", oaspete: "Albumul <span class='alb-lung'>cu piese</span>", profesor: "Albumul <span class='alb-lung'>elevului</span>" })[F.mod];

// ---------- ce e în album ----------

async function incarca(date = null) {
  const acesta = ++F.bilet, f = F;
  if (F.mod === "oaspete") { F.lista = [document.body.dataset.nivel === "liceu" ? SCENA_LICEU : SCENA]; F.total = 1; } else {
    const r = F.mod === "elev" ? date || await albumul() : await tabelulPuzzle();
    if (F !== f || acesta !== F.bilet) return;
    if (!r) return eroare(`N-am putut aduce albumul. Verifică internetul și mai încearcă o dată.`, true);
    F.lista = r.lista || r.imagini.filter((x) => x.activ);
    F.total = r.total ?? F.lista.length;
  }
  const p = ceaDeAcum();
  if (!p) return eroare(F.mod === "profesor" ? `Încă nicio imagine în album. <a href="#puzzle-imagini">Adaugă prima</a>.` : "Încă nu e nicio imagine pregătită. Mai treci pe aici.");
  pagina(p);
}

const noile = (p) => p.piese.filter((x) => x.noua).map((x) => x.i);
const eGata = (p) => p.piese.length === p.cate;
/* Întâi cea în care cad piese noi; altfel cea începută; altfel următoarea, goală; altfel ultima. */
const ceaDeAcum = () => F.lista.find((p) => noile(p).length) || F.lista.find((p) => !eGata(p)) || F.lista.at(-1);

function eroare(html, reia = false) {
  F.d.innerHTML = `<div class="alb-in"><div class="alb-stare"><h2 id="alb-titlu">${titlul()}</h2><p>${html}</p>
    <div class="alb-acte">${reia ? `<button type="button" class="alb-btn alb-btn--da" data-alb="reia">Încearcă din nou</button>` : ""}<button type="button" class="alb-btn" data-alb="inchide">Închide</button></div></div></div>`;
}

/* Desenul pieselor câștigate, fiecare la locul ei; în rest, gol. Imaginea întreagă vine numai când sunt toate. */
async function desenul(p) {
  if (p.scena) return (await scena()).harta;
  const toata = p.fisier && (F.mod === "profesor" || eGata(p)) && await aduHarta(p.fisier);
  if (toata) return toata;
  const c = document.createElement("canvas");
  c.width = p.latime; c.height = p.inaltime;
  const g = c.getContext("2d"), bucati = await Promise.all(p.piese.map(({ i }) => aduBucata(p.dosar, i)));
  bucati.forEach((b, k) => { if (b) g.drawImage(b, ...cutia(F.taiere.piese[p.piese[k].i], p.latime, p.inaltime).slice(0, 2)); });
  c.lipsesc = bucati.filter((b) => !b).length;
  return c;
}

/** Deschide albumul la o imagine și așază singur ce e nou în ea. */
async function pagina(p) {
  const acesta = ++F.bilet, f = F, aici = () => F === f && F.bilet === acesta;
  F.plansa?.opreste();
  F.plansa = null;
  F.p = p;
  F.taiere = taie({ coloane: p.coloane, randuri: p.randuri, raport: p.raport, samanta: p.id });
  const proba = F.mod !== "elev", noi = proba ? [] : noile(p);
  // La oaspete și la profesor, albumul începe cu câteva piese, ca să se vadă ce e.
  F.puse = new Set(proba ? amesteca(F.taiere.piese.map((x) => x.i)).slice(0, Math.round(p.cate * 0.4)) : p.piese.filter((x) => !x.noua).map((x) => x.i));
  F.gata = !proba && eGata(p) && !noi.length;
  F.vin = noi.length || (proba ? F.arata : 0); // cât cad piese, butoanele așteaptă
  F.d.innerHTML = fereastraHtml(p);
  $(".alb-in").scrollTop = 0;
  scrie();
  if (p.piese.length) $(".alb-spune").textContent = "Se aduc piesele…";
  aduColectia();
  const litera = LITERE[document.body.dataset.lume];
  const [poza] = await Promise.all([desenul(p), litera && Promise.race([document.fonts.load(`800 78px ${litera}`, "?"), new Promise((r) => setTimeout(r, 700))])]);
  if (!aici()) return;
  if (poza.lipsesc) spune(p.dosar ? `Unele piese n-au putut fi aduse. <button type="button" class="alb-leg" data-alb="reia">Mai încearcă</button>` : "Desenul pieselor se pregătește. Mai treci pe aici puțin mai târziu.");
  const ce = { canvas: $(".alb-panza"), plan: $(".alb-rama"), plansa: $(".alb-plansa"), taiere: F.taiere, poza, litera, liniste: calm(), la: LA };
  F.plansa = faPlansa(ce) || faPlansaSimpla(ce);
  scrie();
  F.plansa.incepe({ asezate: [...F.puse], toata: F.gata });
  if (noi.length) return cadPiese(noi);
  if (proba && F.arata) { const n = F.arata; F.arata = 0; return cadPiese(lipsa().slice(0, n)); }
}
const cateva = (n) => ["", "o piesă", "două piese", "trei piese"][n] || countNoun(n, "piesă", "piese");
const lipsa = () => amesteca(F.taiere.piese.map((x) => x.i).filter((i) => !F.puse.has(i)));

/** Piesele noi vin și se așază singure. */
async function cadPiese(noi) {
  const f = F, b = F.bilet, plansa = F.plansa;
  if (!noi.length) return;
  F.vin = noi.length;
  F.d.classList.add("e-val");
  $(".alb-val__titlu").innerHTML = sarit(F.dupaRunda ? "Rundă perfectă!" : noi.length === 1 ? "Piesă nouă!" : "Piese noi!");
  const toate = F.lista.reduce((n, p) => n + noile(p).length, 0) || noi.length;
  $(".alb-val__sub").textContent = !F.dupaRunda ? (noi.length === 1 ? "Își găsește singură locul." : "Își găsesc singure locul.")
    : `Ai câștigat ${cateva(toate)}${toate > noi.length ? `. ${noi.length === 1 ? "Prima termină" : "Primele două termină"} imaginea!` : " pentru album."}`;
  if (calm()) F.d.classList.remove("e-val");
  scrie();
  await plansa.vin(noi);
  if (F !== f || F.bilet !== b) return;
  F.vin = 0; F.dupaRunda = false;
  tineVazute();
  scrie();
}

/* Serverul află pe care le-a văzut căzând. */
function tineVazute() {
  if (F.mod === "elev" && F.vazute.length) amVazut(F.vazute.splice(0));
}

/* Ce anunță planșa. */
const LA = {
  apare(k) { efect("piesa", k * 2); if (sunetPornit() && !calm()) navigator.vibrate?.([18, 40, 30]); },
  pleaca() { F?.d.classList.remove("e-val"); },
  asezare(i) {
    if (!F) return;
    const { p } = F;
    F.puse.add(i);
    efect("clic", Math.round((F.puse.size / p.cate) * 9));
    if (sunetPornit() && !calm()) navigator.vibrate?.(14);
    const x = p.piese.find((y) => y.i === i);
    if (x?.noua) { x.noua = false; F.vazute.push([p.id, i]); }
    scrie();
  },
  gata() {
    if (!F) return;
    efect("gata");
    F.gata = true; F.vin = 0;
    tineVazute();
    const tabla = $(".alb-colectia");
    if (tabla) { tabla.outerHTML = colectiaHtml(); aduColectia(); trecePesteTot(); }
    scrie();
  },
};

/* Imaginea abia terminată zboară la „Colecționate”, dacă locul ei se vede pe ecran. */
async function trecePesteTot() {
  const { p } = F, poza = p.scena ? (await scena()).url : await aduPoza(p.fisier);
  const cadrul = $(`.alb-tablou[data-id="${p.id}"] .alb-tablou__poza`), plansa = $(".alb-plansa");
  if (!poza || !cadrul || !plansa || calm()) return;
  const a = plansa.getBoundingClientRect(), b = cadrul.getBoundingClientRect();
  cadrul.parentElement.classList.add("e-noua");
  if (b.bottom > innerHeight || b.top < 0) return;
  const img = Object.assign(document.createElement("img"), { src: poza, alt: "", className: "alb-zboara" });
  Object.assign(img.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  F.d.appendChild(img);
  const k = b.width / a.width;
  img.animate([{ transform: "none", opacity: 0 }, { transform: "scale(1.04) rotate(-2deg)", opacity: 1, offset: 0.25 }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${k}, ${b.height / a.height})`, opacity: 1, offset: 0.92 }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${k}, ${b.height / a.height})`, opacity: 0 }],
    { duration: 1150, delay: 1500, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "both" }).finished.then(() => img.remove(), () => {});
}

// ---------- ce se vede ----------

function fereastraHtml(p) {
  const h = p.raport * 1000, al = F.lista.indexOf(p) + 1, m = 1000 / p.coloane;
  return `<div class="alb-in">
      <header class="alb-cap"><h2 id="alb-titlu">${titlul()}</h2>
        <p class="alb-a-cata${F.mod === "oaspete" ? " alb-a-cata--proba" : ""}">${F.mod === "oaspete" ? "de încercare" : `<span>Imaginea </span>${al} din ${F.total}`}</p>
        ${butoaneSunet()}<button type="button" class="alb-x" data-alb="inchide" aria-label="Închide albumul">×</button></header>
      <div class="alb-carte" style="--raport:${p.raport.toFixed(4)}">
        <div class="alb-rama"><div class="alb-plansa" role="img">
          <svg viewBox="0 0 1000 ${h.toFixed(1)}" preserveAspectRatio="none" aria-hidden="true">
            ${F.taiere.piese.map((x) => `<path class="alb-gol" d="${drum(x.contur, true)}"/>`).join("")}
            ${F.taiere.piese.map((x) => `<text class="alb-nr" x="${(x.cx * 1000).toFixed(0)}" y="${(x.cy * 1000).toFixed(0)}" font-size="${(m * 0.3).toFixed(0)}">${x.i + 1}</text>`).join("")}
          </svg></div></div>
        <div class="alb-dreapta">
          <div class="alb-cate"></div>
          <div class="alb-spus" aria-live="polite"><p class="alb-spune"></p></div>
          <div class="alb-acte"></div>
          ${colectiaHtml()}
          ${cumHtml()}
        </div>
      </div>
      <div class="alb-val" aria-hidden="true"><div class="alb-raze"></div></div>
      <div class="alb-val__spus"><p class="alb-val__titlu"></p><p class="alb-val__sub"></p></div>
      <canvas class="alb-panza" aria-hidden="true"></canvas>
    </div>`;
}

function cumHtml() {
  const n = (cate) => `<b aria-label="${countNoun(cate, "piesă", "piese")}">${PIESA.repeat(cate)}</b>`;
  const rand = (joc, ...x) => `<li><a href="#${joc.toLowerCase()}">${joc}</a>${x.map((t, i) => `<span>${t}${n(i + 1)}</span>`).join("")}</li>`;
  const randuri = [rand("VerbGame", "Ușor", "Mediu", "Greu"), rand("FlashGame", "Fără ceas", "45 s", "25 s")];
  if (document.body.dataset.lume === "flash") randuri.reverse();
  return `<section class="alb-cum"><h3>Cum primești piese</h3><p>Fă o rundă fără nicio greșeală. Cu cât e mai grea, cu atât primești mai multe.</p><ul>${randuri.join("")}</ul>
    <p class="alb-cum__timp">Și timpul rămas la răspunsurile bune se strânge: în borcanul cu scântei la FlashGame, în rezervorul navei la VerbGame. Plin, aduce o piesă, chiar dacă ai și greșeli.</p></section>`;
}

const GOALE = 5; // rame goale, cel mult; pe celelalte le spune numărul din ultima
/* Imaginile terminate, cu titlul lor, și ramele goale ale celor care urmează. La profesor, toate, de ales. */
function colectiaHtml() {
  const prof = F.mod === "profesor", stranse = prof ? F.lista : F.lista.filter((p) => (p.scena ? F.gata : eGata(p) && !noile(p).length));
  const tablou = (p) => `<li><button type="button" class="alb-tablou" data-alb="${prof ? "alege" : "mare"}" data-id="${p.id}"${prof && p === F.p ? ` aria-current="true"` : ""}>
      <span class="alb-tablou__poza" style="--r:${p.raport.toFixed(3)}"><img alt="" data-id="${p.id}" /></span><span class="alb-tablou__nume">${esc(p.titlu || "")}</span></button></li>`;
  const raman = prof ? 0 : F.total - stranse.length, goale = raman > GOALE + 1 ? GOALE + 1 : raman, inceputa = F.lista.find((p) => !stranse.includes(p) && F.puse.size);
  return `<section class="alb-colectia"><h3>${prof ? "Alege imaginea" : `Colecționate${stranse.length || F.total > 1 ? ` <small>${stranse.length} din ${F.total}</small>` : ""}`}</h3>
      <ul>${stranse.map(tablou).join("")}${Array.from({ length: goale }, (_, i) => `<li><span class="alb-tablou e-inchis"><span class="alb-tablou__poza" style="--r:${(inceputa || F.p).raport.toFixed(3)}"><b aria-hidden="true">${raman > goale && i === GOALE ? `+${raman - GOALE}` : "?"}</b></span></span></li>`).join("")}</ul>
      ${!prof && !stranse.length ? `<p>Prima imagine apare aici când ai toate piesele ei.</p>` : ""}</section>`;
}

/* Pozele din rame vin după, când ajungi la ele: sunt fișiere private. */
function aduColectia() {
  const f = F;
  f.gataCuRamele?.();
  f.gataCuRamele = candSeVad(f.d.querySelectorAll(".alb-tablou img:not([src])"), async (img) => {
    const p = f.lista.find((x) => x.id === Number(img.dataset.id)), url = p?.scena ? (await scena()).url : p?.fisier && await aduPoza(p.fisier);
    if (url && F === f) img.src = url;
  });
}

function spune(html) {
  const s = $(".alb-spune");
  if (s && s.innerHTML !== html) s.innerHTML = html;
  if (s) s.dataset.tine = "da";
}

/* Cifrele, ce se spune și butoanele: se schimbă la fiecare piesă căzută. */
function scrie() {
  const { p, mod } = F, n = F.puse.size, raman = p.cate - n, proba = mod !== "elev";
  if (!$(".alb-cate")) return;
  $(".alb-cate").innerHTML = `<p><b>${n}</b> din ${p.cate} de piese</p><div class="alb-pline" style="--n:${p.cate}" aria-hidden="true">${Array.from({ length: p.cate }, (_, i) => `<i${i < n ? ` class="da"` : ""}></i>`).join("")}</div>`;
  const plansa = $(".alb-plansa");
  plansa.classList.toggle("e-gata", !!F.gata);
  plansa.setAttribute("aria-label", F.gata ? `Imaginea întreagă: ${p.titlu || ""}` : `${n} din ${p.cate} de piese, la locul lor; celelalte locuri sunt acoperite`);
  const urmeaza = !proba && F.lista.find((x) => x !== p && (noile(x).length || !eGata(x))), spus = $(".alb-spune");
  if (F.gata) {
    const sus = $(".alb-spus");
    if (!sus.querySelector(".alb-nume")) sus.insertAdjacentHTML("afterbegin", `<p class="alb-nume">${sarit(p.titlu || "Gata!")}</p>`);
    spus.innerHTML = proba ? (mod === "oaspete" ? `Așa arată o imagine terminată. Cu un cont, strângi piese din imaginile adevărate. <a href="/comunitate/login/" data-alb="cont">Intră în cont</a>` : "Titlul se află abia acum.") : urmeaza ? "Ai strâns toate piesele. Imaginea e la Colecționate." : "Ai strâns toate imaginile din album. Felicitări!";
  } else if (!spus.dataset.tine) {
    spus.innerHTML = F.vin ? "" : mod === "oaspete" ? `Acesta e un album de încercare. Cu un cont, piesele câștigate rămân ale tale. <a href="/comunitate/login/" data-alb="cont">Intră în cont</a>`
      : mod === "profesor" ? `Așa vede elevul. Nimic nu se salvează. <a href="#puzzle-imagini">Imaginile albumului</a>`
      : !n ? "Aici cad piesele pe care le câștigi. Imaginea se vede abia când le ai pe toate."
      : raman === 1 ? "Mai ai nevoie de una singură." : `Mai ai nevoie de ${raman}.`;
  }
  const acte = $(".alb-acte"), tinea = acte.contains(document.activeElement);
  acte.innerHTML = F.vin ? "" : [
    F.gata && urmeaza && `<button type="button" class="alb-btn alb-btn--da" data-alb="alege" data-id="${urmeaza.id}">${noile(urmeaza).length ? `Mai ai ${cateva(noile(urmeaza).length)}: imaginea următoare` : "Imaginea următoare"}</button>`,
    ...(p.poveste && p.povesteLiceu ? [["gimnaziu", "Povestea de gimnaziu"], ["liceu", "Povestea de liceu"]] : [["", `Vezi-o mare${p.poveste || p.povesteLiceu ? ", cu povestea ei" : ""}`]])
      .map(([nivel, spune]) => (F.gata || mod === "profesor") && `<button type="button" class="alb-btn" data-alb="mare" data-nivel="${nivel}" data-id="${p.id}">${spune}</button>`),
    proba && !F.gata && `<button type="button" class="alb-btn alb-btn--da" data-alb="cade">Arată-mi cum cad ${raman < 3 ? "ultimele" : "trei piese"}</button>`,
    proba && raman > 3 && `<button type="button" class="alb-btn" data-alb="umple">Umple-o, fără ultima</button>`,
    proba && F.gata && `<button type="button" class="alb-btn" data-alb="alege" data-id="${p.id}">De la capăt</button>`,
    `<button type="button" class="alb-btn${!proba && !(F.gata && urmeaza) ? " alb-btn--da" : ""}" data-alb="inchide">Înapoi la joc</button>`,
  ].filter(Boolean).join("");
  if (tinea) acte.querySelector("button")?.focus({ preventScroll: true });
}

/* Imaginea întreagă, pe tot ecranul, cu povestea ei; crește de unde a fost apăsată. */
async function arataMare(id, de) {
  const p = F.lista.find((x) => x.id === id), f = F;
  const [poza, { deschideMare }] = await Promise.all([p.scena ? scena().then((s) => s.url) : aduPoza(p.fisier), import("./album-mare.js")]);
  if (!poza || F !== f) return;
  deschideMare({ gazda: F.d, titlu: p.titlu || "", url: poza, latime: p.latime, inaltime: p.inaltime, poveste: de.dataset.nivel === "liceu" ? p.povesteLiceu : p.poveste || p.povesteLiceu,
    de: de.matches(".alb-tablou") ? de.querySelector("img") : $(".alb-plansa") });
}

function peApasare(e) {
  const b = e.target.closest("[data-alb]");
  if (!b) { if (e.target.closest('a[href^="#"]')) inchide(); return; }
  const id = Number(b.dataset.id);
  switch (b.dataset.alb) {
    case "cont": return intoarceAiciDupaConectare(); // legătura își vede de drum
    case "inchide": return inchide();
    case "reia": return void incarca();
    case "mare": return void arataMare(id, b);
    case "alege": return void pagina(F.lista.find((x) => x.id === id));
    case "cade": return void cadPiese(lipsa().slice(0, 3));
    case "umple": {
      const ultima = lipsa()[0];
      F.puse = new Set(F.taiere.piese.map((x) => x.i).filter((i) => i !== ultima));
      F.plansa.incepe({ asezate: [...F.puse] });
      return scrie();
    }
    default: return;
  }
}
