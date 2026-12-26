// =========================================================
// IMAGINILE ALBUMULUI, pagina profesorului (Jocuri → „imaginile albumului”).
//
// Sus, imaginile: se adaugă, se numesc, li se scriu poveștile (una de gimnaziu, una de liceu), se scot
// din joc. Elevii le primesc la întâmplare, fiecare în ordinea lui (0172). Liniile de pe poze sunt
// tăieturile adevărate. Câte piese are una se mai schimbă numai cât n-a primit nimeni vreuna din ea:
// altfel piesele strânse n-ar mai avea loc (baza refuză și ea). Jos, ce a strâns fiecare elev.
//
// Imaginile stau într-un loc privat. La adăugare, browserul le taie în piese (album-taie.js): elevul
// primește numai bucățile câștigate, iar imaginea întreagă, când le are pe toate.
// Alegerile (filtrul, sortarea, coloanele, câți pe pagină) se țin minte în browser.
// Stilurile: puzzle-imagini.css, peste flash-intrebari.css.
// =========================================================
import { tabelulPuzzle, aduPoza, adaugaPuzzle, schimbaPuzzle, stergePuzzle, stergeBucatile } from "../../shared/scripts/puzzle-repo.js";
import { iaLocal, punLocal } from "../../shared/scripts/session.js";
import { showToast } from "../../shared/scripts/toast.js";
import { confirmDialog } from "../../shared/scripts/confirm.js";
import { countNoun, plural, timeAgo } from "../../shared/scripts/format.js";
import { esc, candSeVad } from "./joc-comun.js";
import { scriePovestea, curataPovestea } from "./puzzle-poveste.js";
import { taie, drum } from "./puzzle-piese.js";
import { taieImaginea, taieCeARamas } from "./album-taie.js";

const CHEIE = "puzzle:imagini";
const LATURA = 1600;              // cât de mare rămâne o imagine urcată, pe latura lungă
const PE_PAGINA = [25, 50, 100, 0]; // 0 = toți
const fara = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const STARI = [
  { key: "toate", nume: "Toate", cine: () => true },
  { key: "active", nume: "În album", cine: (i) => i.activ },
  { key: "oprite", nume: "Scoase", cine: (i) => !i.activ },
  { key: "incepute", nume: "Începute de elevi", cine: (i) => i.lucreaza + i.terminat > 0 },
  { key: "fara", nume: "Fără o poveste", cine: (i) => !i.poveste || !i.povesteLiceu },
];
const CARE = [
  { key: "toti", nume: "Toți", cine: () => true },
  { key: "gata", nume: "Au o imagine întreagă", cine: (e) => e.gata > 0 },
];
/* prima: direcția la primul clic pe cap (1 = crescător). fixa: nu se poate ascunde. */
const COLOANE = [
  { key: "nume", cap: "Elev", fixa: true, prima: 1, v: (e) => e.nume },
  { key: "piese", cap: "Piese", prima: -1, desc: "câte a câștigat, din toate imaginile", v: (e) => e.piese },
  { key: "gata", cap: "Colecționate", prima: -1, desc: "imagini din care are toate piesele", v: (e) => e.gata },
  { key: "acum", cap: "Ultima imagine", prima: 1, v: (e) => titlul(e.acum.id) },
  { key: "ultima", cap: "Ultima piesă", prima: -1, v: (e) => e.ultima },
];
const IMPLICIT = { stare: "toate", care: "toti", sort: "-ultima", pePagina: 25, ascunse: [] };

let root = null;
let legat = false;
let D = null;  // { imagini, elevi }; null = n-au venit
let S = null;  // alegerile + căutarea și pagina (care nu se țin minte)

const titlul = (id) => D.imagini.find((i) => i.id === id)?.titlu || "";

export async function initPuzzleImagini(mountEl) {
  root = mountEl;
  if (!legat) { leagaEvenimente(); legat = true; }
  S ||= stareaTinuta();
  root.className = "fi-wrap";
  root.innerHTML = `<div class="fi pi">
      <div class="fi-cap">
        <h1>Imaginile albumului</h1>
        <span class="pi-acte"><a class="btn btn--ghost btn--sm" href="#album">Vezi albumul elevului</a>
          <label class="btn btn--primary btn--sm">+ Adaugă imagini<input type="file" accept="image/jpeg,image/png,image/webp,.json" multiple data-pi="fisiere" /></label></span>
      </div>
      <p class="pi-spune">După fiecare rundă fără nicio greșeală, la oricare joc, elevul primește una, două ori trei piese, după cât de grea a fost runda. Ele se așază singure în album. Imaginea, titlul și povestea ei se văd abia când sunt toate, apoi vine alta, la întâmplare: fiecare elev are ordinea lui. Povestea e pe nivelul jocului din care deschide albumul: în FlashGame-ul de liceu, cea de liceu; în cel de gimnaziu și în VerbGame, cea de gimnaziu. Când adaugi imagini, titlul se ia din numele fișierelor: „03 Omul din lună.jpg”.</p>
      <div class="pi-corp"><p class="fi-gol">Se aduc imaginile…</p></div>
    </div>`;
  await reia();
  // Cele rămase netăiate se taie acum; apoi dispare și semnul de pe ele.
  const { gata } = await taieCeARamas();
  if (gata) reia();
}

async function reia() {
  const d = await tabelulPuzzle();
  if (!root.querySelector(".pi")) return;
  if (d || !D) D = d;
  deseneaza();
}

function stareaTinuta() {
  const s = { ...IMPLICIT, ...(iaLocal(CHEIE, {}) || {}), q: "", pagina: 1 };
  if (!STARI.some((x) => x.key === s.stare)) s.stare = IMPLICIT.stare;
  if (!CARE.some((x) => x.key === s.care)) s.care = IMPLICIT.care;
  if (!PE_PAGINA.includes(s.pePagina)) s.pePagina = IMPLICIT.pePagina;
  if (!Array.isArray(s.ascunse)) s.ascunse = IMPLICIT.ascunse;
  if (!COLOANE.some((c) => c.key === String(s.sort).replace(/^-/, ""))) s.sort = IMPLICIT.sort;
  return s;
}
function alege(campuri, ce = deseneaza) {
  Object.assign(S, { pagina: 1 }, campuri);
  const { stare, care, sort, pePagina, ascunse } = S;
  punLocal(CHEIE, { stare, care, sort, pePagina, ascunse });
  ce();
}

// ---------- câte piese: grilele cu ochiuri aproape pătrate, de la 20 la 30 ----------

/** `raport` = înălțime / lățime. Cea mai potrivită e prima. */
export function grile(raport) {
  const bune = [];
  for (let c = 3; c <= 9; c++) {
    for (let r = 3; r <= 9; r++) {
      const n = c * r, strambe = Math.abs(Math.log((raport * c) / r));
      if (n >= 20 && n <= 30 && strambe < 0.36) bune.push({ coloane: c, randuri: r, n, nota: strambe * 3 + Math.abs(n - 24) / 24 });
    }
  }
  return bune.sort((a, b) => a.nota - b.nota);
}

// ---------- ce se vede ----------

const pastile = (ce, optiuni, lista, ales) => `<div class="fi-pastile" role="group">${optiuni.map((o) =>
  `<button type="button" class="fi-pastila${o.key === ales ? " on" : ""}" aria-pressed="${o.key === ales}" data-pi="${ce}" data-v="${o.key}">${o.nume} <b>${lista.filter(o.cine).length}</b></button>`).join("")}</div>`;

function deseneaza() {
  const corp = root.querySelector(".pi-corp");
  if (!corp) return;
  if (!D) { corp.innerHTML = `<p class="fi-gol">N-am putut aduce imaginile. <button type="button" class="btn-mini" data-pi="reia">Încearcă din nou</button></p>`; return; }
  const lista = D.imagini.filter(STARI.find((s) => s.key === S.stare).cine);
  corp.innerHTML = `<div class="fi-filtre">${pastile("stare", STARI, D.imagini, S.stare)}</div>
    ${lista.length ? `<ol class="pi-lista">${lista.map(cartonas).join("")}</ol>` : `<p class="fi-gol">${D.imagini.length ? "Nicio imagine nu se potrivește." : "Încă nicio imagine. Adaugă prima."}</p>`}
    <h2 class="pi-h2">Ce au strâns elevii</h2><div class="pi-elevi"></div>`;
  aduPozele();
  deseneazaElevii();
}

function cartonas(i) {
  const data = i.lucreaza + i.terminat > 0;
  const g = grile(i.raport), aLui = g.find((x) => x.coloane === i.coloane && x.randuri === i.randuri);
  const optiuni = (aLui ? g : [{ coloane: i.coloane, randuri: i.randuri, n: i.cate }, ...g]).toSorted((a, b) => a.n - b.n);
  const t = taie({ coloane: i.coloane, randuri: i.randuri, raport: i.raport, samanta: i.id });
  const elevi = [i.lucreaza && `${countNoun(i.lucreaza, "elev", "elevi")} la ea`, i.terminat && `${i.terminat} ${plural(i.terminat, "o are", "o au")} întreagă`].filter(Boolean).join(" · ");
  return `<li class="pi-card${i.activ ? "" : " is-scos"}" data-id="${i.id}">
      <div class="pi-poza" style="--r:${i.raport.toFixed(4)}"><img alt="" data-fisier="${esc(i.fisier)}" />
        <svg viewBox="0 0 1000 ${(i.raport * 1000).toFixed(1)}" preserveAspectRatio="none" aria-hidden="true">${t.muchii.map((m) => `<path d="${drum(m)}"/>`).join("")}</svg>
        <b>${D.imagini.indexOf(i) + 1}</b></div>
      <textarea class="pi-titlu" data-pi="titlu" rows="2" maxlength="80" aria-label="Titlul; elevul îl află la sfârșit" title="Elevul află titlul abia când are toate piesele">${esc(i.titlu)}</textarea>
      <select data-pi="grila" aria-label="Câte piese"${data ? ` disabled title="S-au dat deja piese din ea: grila nu se mai schimbă"` : ""}>${optiuni.map((x) =>
        `<option value="${x.coloane}x${x.randuri}"${x.coloane === i.coloane && x.randuri === i.randuri ? " selected" : ""}>${countNoun(x.n, "piesă", "piese")} (${x.coloane} × ${x.randuri})</option>`).join("")}</select>
      <button type="button" class="btn-mini pi-poveste" data-pi="poveste" title="Ce se vede și ce înseamnă, pentru gimnaziu și pentru liceu">${i.poveste && i.povesteLiceu ? "Poveștile ei" : i.poveste ? "+ Povestea de liceu" : i.povesteLiceu ? "+ Povestea de gimnaziu" : "+ Scrie poveștile ei"}</button>
      <p class="pi-elevi-n">${i.taiata ? elevi || "Încă neîncepută" : "Se taie în piese…"}</p>
      <div class="pi-butoane">
        <button type="button" class="fi-comuta${i.activ ? " on" : ""}" role="switch" aria-checked="${i.activ}" data-pi="comuta" title="${i.activ ? "Apasă ca s-o scoți din album. Cine a început-o o poate termina." : "Nu se mai dă nimănui. Apasă ca s-o pui la loc."}">${i.activ ? "în album" : "scoasă"}</button>
        ${data ? "" : `<button type="button" class="btn-mini pi-sterge" data-pi="sterge" aria-label="Șterge imaginea" title="Șterge imaginea">🗑️</button>`}
      </div></li>`;
}

/* Pozele sunt private: se aduc după ce s-a desenat pagina, fiecare când ajungi la ea. */
let gataCuPozele = null;
function aduPozele() {
  gataCuPozele?.();
  gataCuPozele = candSeVad(root.querySelectorAll(".pi-poza img:not([src])"), async (img) => { const url = await aduPoza(img.dataset.fisier); if (url) img.src = url; });
}

function deseneazaElevii() {
  const loc = root.querySelector(".pi-elevi");
  if (!loc) return;
  if (!D.elevi.length) { loc.innerHTML = `<p class="fi-gol">Niciun elev n-a câștigat încă o piesă.</p>`; return; }
  const deschise = loc.querySelector(".fi-coloane")?.open, scrie = document.activeElement?.matches(".pi-cauta") && document.activeElement.selectionStart;
  const q = fara(S.q.trim()), gasiti = D.elevi.filter((e) => !q || fara(e.nume).includes(q));
  const dir = S.sort.startsWith("-") ? -1 : 1, { v } = COLOANE.find((c) => c.key === S.sort.replace(/^-/, ""));
  const lista = gasiti.filter(CARE.find((c) => c.key === S.care).cine)
    .sort((a, b) => { const x = v(a), y = v(b); return (typeof x === "string" ? x.localeCompare(y, "ro", { sensitivity: "base" }) : x - y) * dir || a.nume.localeCompare(b.nume, "ro"); });
  const pe = S.pePagina || lista.length || 1, pagini = Math.max(1, Math.ceil(lista.length / pe));
  S.pagina = Math.min(S.pagina, pagini);
  const felia = lista.slice((S.pagina - 1) * pe, S.pagina * pe), col = COLOANE.filter((c) => !S.ascunse.includes(c.key));
  loc.innerHTML = `<div class="fi-filtre"><input type="search" class="pi-cauta" placeholder="Caută un elev" aria-label="Caută un elev" value="${esc(S.q)}" />${pastile("care", CARE, gasiti, S.care)}</div>
    <div class="fi-rezultat"><p>${countNoun(lista.length, "elev", "elevi")}${lista.length === D.elevi.length ? "" : ` din ${D.elevi.length}`}</p>
      <span class="fi-dreapta"><label>Pe pagină <select data-pi="pe-pagina">${PE_PAGINA.map((n) => `<option value="${n}"${n === S.pePagina ? " selected" : ""}>${n || "toți"}</option>`).join("")}</select></label>
        <details class="fi-coloane"><summary class="btn-mini">Coloane</summary><div role="group" aria-label="Coloanele tabelului">${COLOANE.filter((c) => !c.fixa).map((c) =>
          `<label><input type="checkbox" data-pi="coloana" data-v="${c.key}"${S.ascunse.includes(c.key) ? "" : " checked"} /> ${c.cap}</label>`).join("")}</div></details></span></div>
    ${felia.length ? `<div class="fi-tabel pi-tabel"><table><thead><tr>${col.map(capHtml).join("")}</tr></thead>
      <tbody>${felia.map((e) => `<tr>${col.map((c) => celula(c.key, e)).join("")}</tr>`).join("")}</tbody></table></div>` : `<p class="fi-gol">Niciun elev nu se potrivește.</p>`}
    ${pagini > 1 ? `<nav class="fi-pagini" aria-label="Paginile">${Array.from({ length: pagini }, (_, i) => `<button type="button" class="btn-mini${i + 1 === S.pagina ? " on" : ""}" data-pi="pagina" data-v="${i + 1}"${i + 1 === S.pagina ? ' aria-current="page"' : ""}>${i + 1}</button>`).join("")}</nav>` : ""}`;
  if (deschise) loc.querySelector(".fi-coloane").open = true;
  if (typeof scrie === "number") { const c = loc.querySelector(".pi-cauta"); c.focus(); c.setSelectionRange(scrie, scrie); }
}

function capHtml(c) {
  const on = S.sort.replace(/^-/, "") === c.key, jos = S.sort.startsWith("-");
  return `<th scope="col"${on ? ` aria-sort="${jos ? "descending" : "ascending"}"` : ""}${c.desc ? ` title="${c.desc}"` : ""}>
    <button type="button" data-pi="sorteaza" data-v="${c.key}" class="${on ? "on" : ""}">${c.cap} <span aria-hidden="true">${on ? (jos ? "↓" : "↑") : "↕"}</span></button></th>`;
}

function celula(key, e) {
  switch (key) {
    case "nume": return `<th scope="row"><a href="/comunitate/#u/${e.id}">${esc(e.nume)}</a></th>`;
    case "acum": return `<td class="pi-c-acum">${esc(titlul(e.acum.id))} <small>${e.acum.are === e.acum.din ? "toate piesele" : `${e.acum.are} din ${e.acum.din}`}</small></td>`;
    case "ultima": return `<td title="${new Date(e.ultima).toLocaleString("ro-RO", { dateStyle: "long", timeStyle: "short" })}">${esc(timeAgo(e.ultima))}</td>`;
    default: return `<td>${e[key] || "—"}</td>`;
  }
}

// ---------- adăugarea ----------

/* O imagine mare se micșorează; una deja potrivită urcă neatinsă. */
async function pregateste(fisier) {
  const b = await createImageBitmap(fisier), k = Math.min(1, LATURA / Math.max(b.width, b.height));
  if (k === 1 && fisier.size < 1.5e6) return { blob: fisier, latime: b.width, inaltime: b.height };
  const c = document.createElement("canvas");
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(b, 0, 0, c.width, c.height);
  return { blob: await new Promise((gata) => c.toBlob(gata, "image/jpeg", 0.9)), latime: c.width, inaltime: c.height };
}

/* „03 omul-din-lună.jpg” → „Omul din lună”: numărul din față e numai pentru ordinea de pe pagină. Un nume fără
   cuvinte nu spune nimic. */
const FARA_TITLU = "Fără titlu";
function titluDinNume(nume) {
  const brut = nume.normalize("NFC").replace(/\.\w+$/, "").replace(/^\s*\d+(?:[.)]\s*|[\s_-]+)(?=\p{L})/u, "").trim();
  const t = brut.replace(/\s/.test(brut) ? /_+/g : /[-_]+/g, " "); // „s-a” își păstrează cratima
  return /\p{L}{3}/u.test(t) ? (t[0].toUpperCase() + t.slice(1)).slice(0, 80) : FARA_TITLU;
}

/* Poveștile pot veni odată cu pozele, într-un .json: [{ titlu, gimnaziu, liceu }]. Se leagă după titlu. */
const eJson = (f) => /\.json$/i.test(f.name);
async function citestePovestile(fisiere, picate) {
  const povesti = new Map();
  for (const f of fisiere) {
    try { for (const p of JSON.parse(await f.text())) povesti.set(fara(p.titlu), { poveste: curataPovestea(p.gimnaziu), poveste_liceu: curataPovestea(p.liceu) }); }
    catch (e) { console.warn("citestePovestile:", f.name, e.message); picate.push(f.name); }
  }
  return povesti;
}
/* La imaginile care sunt deja aici, numai povestea care lipsește: ce e scris nu se atinge. */
async function punePovestile(povesti) {
  let puse = 0;
  for (const i of D?.imagini || []) {
    const p = povesti.get(fara(i.titlu)), campuri = {};
    if (p?.poveste && !i.poveste) campuri.poveste = p.poveste;
    if (p?.poveste_liceu && !i.povesteLiceu) campuri.poveste_liceu = p.poveste_liceu;
    if (Object.keys(campuri).length && await schimbaPuzzle(i.id, campuri)) puse += 1;
  }
  return puse;
}

async function adauga(fisiere) {
  const buton = root.querySelector(".pi-acte label"), eticheta = buton.firstChild;
  let ordine = Math.max(0, ...(D?.imagini || []).map((i) => i.ordine)), puse = 0;
  const pe_rand = fisiere.filter((f) => !eJson(f)).sort((a, b) => a.name.localeCompare(b.name, "ro", { numeric: true }));
  const sunt = new Set((D?.imagini || []).map((i) => i.titlu)), erau = [], picate = [];
  let faraTitlu = false;
  buton.classList.add("is-lucru");
  const povesti = await citestePovestile(fisiere.filter(eJson), picate), cuPoveste = await punePovestile(povesti);
  for (const [k, f] of pe_rand.entries()) {
    const titlu = titluDinNume(f.name);
    if (sunt.has(titlu) && titlu !== FARA_TITLU) { erau.push(titlu); continue; } // urcată și altă dată
    eticheta.textContent = `Se adaugă ${k + 1} din ${pe_rand.length}…`;
    try {
      const p = await pregateste(f), g = grile(p.inaltime / p.latime)[0];
      if (!g || p.latime < 200) throw new Error("formă nepotrivită");
      const noua = await adaugaPuzzle({ ...p, titlu, coloane: g.coloane, randuri: g.randuri, ordine: ordine + 10, ...povesti.get(fara(titlu)) });
      if (!noua) throw new Error("bază");
      await taieImaginea(noua); // dacă nu merge acum, se mai încearcă la deschiderea paginii
      ordine += 10; puse += 1; sunt.add(titlu);
      faraTitlu ||= titlu === FARA_TITLU;
    } catch (e) { console.warn("adauga:", f.name, e.message); picate.push(f.name); }
  }
  buton.classList.remove("is-lucru");
  eticheta.textContent = "+ Adaugă imagini";
  S.stare = "toate";
  await reia();
  if (picate.length) showToast(`N-am putut adăuga: ${picate.slice(0, 3).join(", ")}${picate.length > 3 ? "…" : ""}. Merg JPG, PNG și WebP, de cel puțin 200 de pixeli lățime, nu prea înguste.`, { kind: "error", duration: 6500 });
  if (erau.length) showToast(`${erau.length === 1 ? "Era deja aici" : "Erau deja aici"}: ${erau.slice(0, 3).map((t) => `„${t}”`).join(", ")}${erau.length > 3 ? "…" : ""}`, { duration: 5000 });
  if (cuPoveste) showToast(`${countNoun(cuPoveste, "imagine de dinainte și-a primit", "imagini de dinainte și-au primit")} povestea care lipsea.`, { kind: "success", duration: 5000 });
  if (!puse) return;
  if (!picate.length) showToast(`${countNoun(puse, "imagine adăugată", "imagini adăugate")}.${faraTitlu ? " Scrie titlurile care lipsesc." : ""}`, { kind: "success" });
  const prima = root.querySelectorAll(".pi-titlu")[D.imagini.length - puse];
  prima?.scrollIntoView({ block: "center", behavior: "smooth" });
  if (faraTitlu) [...root.querySelectorAll(".pi-titlu")].find((t) => t.value === FARA_TITLU)?.select();
}

// ---------- schimbările ----------

async function schimba(i, campuri, spune) {
  const veche = { ...i };
  if (campuri.coloane) campuri.taiata = false; // altă grilă, alte bucăți
  if (!(await schimbaPuzzle(i.id, campuri))) { showToast("N-am putut salva. Mai încearcă o dată.", { kind: "error" }); return void reia(); }
  Object.assign(i, campuri);
  if (campuri.coloane) {
    i.cate = i.coloane * i.randuri;
    stergeBucatile(veche).then(() => taieImaginea(i)).then((da) => { if (da) { i.taiata = true; deseneaza(); } });
  }
  if (spune) showToast(spune, { kind: "success" });
  if (!("titlu" in campuri)) deseneaza(); // altfel s-ar pierde locul în care scrie
  else deseneazaElevii();
}

async function poveste(i) {
  const url = await aduPoza(i.fisier);
  if (!url) return showToast("N-am putut aduce imaginea. Mai încearcă o dată.", { kind: "error" });
  scriePovestea({ im: i, url, salveaza: async ({ gimnaziu, liceu }) => {
    if (!(await schimbaPuzzle(i.id, { poveste: gimnaziu, poveste_liceu: liceu }))) return false;
    i.poveste = gimnaziu; i.povesteLiceu = liceu;
    deseneaza();
    root.querySelector(`[data-id="${i.id}"] [data-pi="poveste"]`)?.focus({ preventScroll: true });
    showToast("Salvat", { kind: "success" });
    return true;
  } });
}

async function sterge(i) {
  const da = await confirmDialog(`„${i.titlu}” dispare de tot, cu imagine cu tot. Dacă vrei numai să nu mai apară, scoate-o din album.`, { title: "Ștergi imaginea?", okLabel: "Șterge", cancelLabel: "Renunț", danger: true });
  if (!da) return;
  if (!(await stergePuzzle(i))) return void showToast("N-am putut-o șterge. Poate a primit cineva între timp o piesă din ea.", { kind: "error", duration: 5000 });
  D.imagini.splice(D.imagini.indexOf(i), 1);
  deseneaza();
}

// ---------- evenimente ----------

function leagaEvenimente() {
  const aici = (e) => (root.querySelector(".pi") ? e.target.closest("[data-pi]") : null);
  const imaginea = (b) => D?.imagini.find((i) => i.id === Number(b.closest("[data-id]")?.dataset.id));
  root.addEventListener("click", (e) => {
    const b = aici(e), v = b?.dataset.v;
    if (!b) return;
    const i = imaginea(b);
    switch (b.dataset.pi) {
      case "reia": return void reia();
      case "stare": return alege({ stare: v });
      case "care": return alege({ care: v }, deseneazaElevii);
      case "pagina": S.pagina = Number(v); return deseneazaElevii();
      case "sorteaza": {
        const acum = S.sort.replace(/^-/, ""), jos = S.sort.startsWith("-"), c = COLOANE.find((x) => x.key === v);
        return alege({ sort: acum === v ? (jos ? v : `-${v}`) : c.prima === -1 ? `-${v}` : v }, deseneazaElevii);
      }
      case "poveste": return i && void poveste(i);
      case "comuta": return i && void schimba(i, { activ: !i.activ }, i.activ ? "Scoasă din album. Cine a început-o o poate termina." : "E din nou în album");
      case "sterge": return i && void sterge(i);
      default: return;
    }
  });
  root.addEventListener("change", (e) => {
    const b = aici(e);
    if (!b) return;
    const i = imaginea(b);
    switch (b.dataset.pi) {
      case "fisiere": { const f = [...b.files]; b.value = ""; return f.length ? void adauga(f) : undefined; }
      case "titlu": {
        const titlu = b.value.trim().replace(/\s+/g, " ");
        if (!titlu || titlu === i.titlu) { b.value = i.titlu; return; }
        return void schimba(i, { titlu }, "Titlul, salvat");
      }
      case "grila": { const [coloane, randuri] = b.value.split("x").map(Number); return void schimba(i, { coloane, randuri }, countNoun(coloane * randuri, "piesă", "piese")); }
      case "pe-pagina": return alege({ pePagina: Number(b.value) }, deseneazaElevii);
      case "coloana": { const rest = S.ascunse.filter((k) => k !== b.dataset.v); return alege({ ascunse: b.checked ? rest : [...rest, b.dataset.v] }, deseneazaElevii); }
      default: return;
    }
  });
  root.addEventListener("input", (e) => { if (e.target.matches(".pi-cauta")) { S.q = e.target.value; S.pagina = 1; deseneazaElevii(); } });
  root.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches(".pi-titlu")) { e.preventDefault(); e.target.blur(); } });
}
