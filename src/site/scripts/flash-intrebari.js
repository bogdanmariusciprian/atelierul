// =========================================================
// ÎNTREBĂRILE FLASHGAME, tabelul profesorului (Jocuri → „Întrebările jocului”).
//
// Aici se caută, se filtrează, se sortează și se îndreaptă întrebările, se scot din
// joc ori se adaugă altele. Ce schimbi se vede la runda următoare, la toată lumea.
// „Jucată” și „Nimerită” spun cât de grea e fiecare; răspunsurile profesorului nu se
// numără. Steluța face o întrebare specială: mai grea, cu bonus (0151).
//
// „Textele studiate” deschide lista textelor, cu prezentările lor (flash-texte.js, 0152). O întrebare
// despre un text are la „Despre textul” numele lui, iar tema și partea i se pun singure.
//
// Fiecare clasă își are întrebările ei (0160): de la clasa a 12-a se văd și se adaugă numai cele de liceu,
// cu domeniile lor (cele șapte dosare), fără texte studiate.
//
// Alegerile (sortarea, filtrele, coloanele, câte pe pagină) se țin minte în browser, pe clase.
// ?intrebare=123 în adresă deschide direct întrebarea 123 (așa vine din Moderare).
// Baza lasă la tabelul acesta numai profesorul; pagina doar nu-l arată altcuiva.
// =========================================================
import { aduIntrebarile, schimbaIntrebarea, adaugaIntrebare, aduTexteleToate } from "../../shared/scripts/flash-repo.js";
import { iaLocal, punLocal } from "../../shared/scripts/session.js";
import { showToast } from "../../shared/scripts/toast.js";
import { plural } from "../../shared/scripts/format.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fara = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const text = (t) => esc(t).replace(/\{([^{}]+)\}/g, "<u>$1</u>").replace(/\[\[([\s\S]+?)\]\]/g, "<i>$1</i>"); // [[fragment]]: text citat (liceu, 0160)

const CHEIE = "flash:intrebari";
const PE_PAGINA = [25, 50, 100, 0]; // 0 = toate
const BUCATA = 200; // la „toate”, rândurile vin pe măsură ce cobori: zece mii deodată ar îngheța pagina
const mii = (n) => n.toLocaleString("ro-RO");
const { compare: dupaLitere } = new Intl.Collator("ro", { sensitivity: "base" });
const FEL = { grila: "Grilă", completare: "Completare", intrus: "Intrusul", adevarat: "Adevărat sau fals" };
const AF = ["Adevărat", "Fals"]; // variantele de la „Adevărat sau fals”, mereu aceleași (cere și baza)
const DOMENII = {
  8: { gramatica: "Gramatică", narativ: "Narativ", liric: "Liric", dramatic: "Dramatic", nonliterar: "Nonliterar", redactare: "Redactare" },
  12: { opere: "Conținutul operelor", interpretari: "Interpretări și semnificații", critica: "Critici și context", teorie: "Teorie literară",
    subiect1a: "Subiectul I A", argumentativ: "Text argumentativ", corectare: "Enunțuri de corectat" },
};
let clasa = 8;                 // clasa paginii de unde s-a deschis tabelul
let DOMENIU = DOMENII[8];
/* Cum se grupează temele: pe părți, iar textele studiate, care sunt și narative, și lirice, la un loc. */
let GRUPE = { ...DOMENIU, texte: "Texte studiate" };
const cheia = () => (clasa === 12 ? `${CHEIE}:12` : CHEIE);
const grupa = (q) => (q.text_id && clasa === 8 ? "texte" : q.domeniu); // la liceu, o operă nu-i schimbă partea
const eDin = (q, g) => (g === "texte" ? !!q.text_id : q.domeniu === g);
const PUTINE = 5; // sub atâtea răspunsuri, procentul nu spune încă nimic

const procent = (q) => (q.jucate ? Math.round((q.corecte / q.jucate) * 100) : null);
const raspunsul = (q) => (q.tip === "completare" ? q.raspunsuri[0] : q.variante?.[q.corect]) || "";

const STARI = [
  { key: "toate", nume: "Toate", cine: () => true },
  { key: "active", nume: "În joc", cine: (q) => q.activ },
  { key: "oprite", nume: "Scoase din joc", cine: (q) => !q.activ },
  { key: "grele", nume: "Greșite des", desc: `cel puțin ${PUTINE} răspunsuri, iar corecte sub jumătate`,
    cine: (q) => q.jucate >= PUTINE && procent(q) < 50 },
];

/* prima: direcția la primul clic pe cap (1 = crescător). ascunsa: nu se vede până
   nu o alegi. fixa: nu se poate ascunde. */
const SPECIALE = [
  { key: "", nume: "Obișnuite și speciale", cine: () => true },
  { key: "nu", nume: "Obișnuite", cine: (q) => !q.special },
  { key: "da", nume: "★ Speciale", desc: "mai grele: aduc bonus, iar dacă greșește, punctajul nu scade", cine: (q) => q.special },
];
const COLOANE = [
  { key: "nr", cap: "Nr.", fixa: true, prima: 1, v: (q) => q.nr },
  { key: "tip", cap: "Fel", prima: 1, v: (q) => FEL[q.tip] },
  { key: "tema", cap: "Temă", prima: 1, v: (q) => q.tema },
  { key: "enunt", cap: "Întrebarea", fixa: true, prima: 1, v: (q) => q.enunt },
  { key: "raspuns", cap: "Răspunsul", prima: 1, v: raspunsul },
  { key: "explicatie", cap: "Explicația", prima: 1, ascunsa: true, v: (q) => q.explicatie },
  { key: "jucate", cap: "Jucată", prima: -1, desc: "de câte ori a răspuns cineva la ea (fără tine)", v: (q) => q.jucate },
  { key: "procent", cap: "Nimerită", prima: 1, desc: "cât la sută au răspuns corect", v: procent },
  { key: "special", cap: "Specială", prima: -1, desc: "mai grea: aduce 20 de puncte bonus, iar dacă greșește, punctajul nu scade", v: (q) => (q.special ? 1 : 0) },
  { key: "schimbata", cap: "Schimbată", prima: -1, ascunsa: true, desc: "ultima schimbare", v: (q) => q.updated_at || "" },
  { key: "activ", cap: "În joc", prima: 1, v: (q) => (q.activ ? 1 : 0) },
];
const IMPLICIT = {
  sort: "nr", tip: "", domeniu: "", tema: "", stare: "toate", special: "", pePagina: 50,
  ascunse: COLOANE.filter((c) => c.ascunsa).map((c) => c.key),
};

let root = null;
let legat = false;
let toate = null;   // null = încă nu au venit
let texte = [];     // textele studiate, și cele scoase din joc
let S = null;       // alegerile + căutarea și pagina (care nu se țin minte)

export async function initFlashIntrebari(mountEl, cat = null) {
  root = mountEl;
  if (!legat) { leagaEvenimente(); legat = true; }
  const c = cat?.slug === "clasa-12" ? 12 : 8;
  if (c !== clasa) { clasa = c; S = null; toate = null; texte = []; }
  DOMENIU = DOMENII[clasa];
  GRUPE = clasa === 12 ? { ...DOMENIU } : { ...DOMENIU, texte: "Texte studiate" };
  if (!S) S = stareaTinuta();
  root.className = "fi-wrap";
  root.innerHTML = `<div class="fi">
      <div class="fi-cap">
        <h1>Întrebările FlashGame${clasa === 12 ? " · clasa a 12-a" : ""}</h1>
        <input type="search" class="fi-cauta" placeholder="Caută în întrebări, variante, explicații ori după număr" aria-label="Caută" value="${esc(S.q)}" />
        <button type="button" class="btn-mini" data-fi="texte">${clasa === 12 ? "Operele studiate" : "Textele studiate"}</button>
        <button type="button" class="btn btn--primary btn--sm" data-fi="noua">+ Întrebare nouă</button>
      </div>
      <div class="fi-corp"><p class="fi-gol">Se aduc întrebările…</p></div>
    </div>`;
  const aleTextelor = aduTexteleToate().then((l) => l && l.filter((t) => (t.clasa > 8) === (clasa === 12)));
  const aCui = clasa;
  const venite = await aduIntrebarile((n, din) => {
    const loc = root.querySelector(".fi-gol");
    if (loc && din > 1000 && !toate) loc.textContent = `Se aduc întrebările… ${mii(n)} din ${mii(din)}`;
  }, clasa);
  if (aCui !== clasa) return; // între timp s-a deschis tabelul celeilalte clase
  toate = venite;
  texte = (await aleTextelor) || texte;
  if (!root.querySelector(".fi")) return;
  deseneaza();
  const nr = Number(new URLSearchParams(location.search).get("intrebare"));
  const ceruta = nr && toate?.find((q) => q.nr === nr);
  if (ceruta) deschide(ceruta);
}

function stareaTinuta() {
  const s = { ...IMPLICIT, ...(iaLocal(cheia(), {}) || {}), q: "", pagina: 1 };
  if (s.domeniu && !GRUPE[s.domeniu]) s.domeniu = "";
  if (!PE_PAGINA.includes(s.pePagina)) s.pePagina = IMPLICIT.pePagina;
  if (!STARI.some((x) => x.key === s.stare)) s.stare = IMPLICIT.stare;
  if (!SPECIALE.some((x) => x.key === s.special)) s.special = IMPLICIT.special;
  if (!Array.isArray(s.ascunse)) s.ascunse = IMPLICIT.ascunse;
  if (!COLOANE.some((c) => c.key === String(s.sort).replace(/^-/, ""))) s.sort = IMPLICIT.sort;
  return s;
}
function tineMinte() {
  const { sort, tip, domeniu, tema, stare, special, pePagina, ascunse } = S;
  punLocal(cheia(), { sort, tip, domeniu, tema, stare, special, pePagina, ascunse });
}

// ---------- ce se vede ----------

/* Un filtru care nu se socotește pe sine: cifrele de pe butoane spun câte ar rămâne
   dacă l-ai apăsa, cu celelalte alegeri așa cum sunt. */
function potrivite(fara_ = "") {
  const q = fara(S.q.trim());
  const nr = /^#?\d+$/.test(q) ? Number(q.replace("#", "")) : null;
  const stare = STARI.find((x) => x.key === S.stare), special = SPECIALE.find((x) => x.key === S.special);
  return (toate || []).filter((x) =>
    (fara_ === "tip" || !S.tip || x.tip === S.tip)
    && (fara_ === "domeniu" || !S.domeniu || eDin(x, S.domeniu))
    && (fara_ === "tema" || !S.tema || x.tema === S.tema)
    && (fara_ === "stare" || stare.cine(x))
    && (fara_ === "special" || special.cine(x))
    && (!q || x.nr === nr || (nr == null && deCautat(x).includes(q))));
}
const deCautat = (x) => (x._c ||= fara([x.enunt, ...(x.variante || []), ...x.raspunsuri, x.explicatie, x.tema].join(" ")).replace(/[{}]/g, ""));

function sortate(lista) {
  const dir = S.sort.startsWith("-") ? -1 : 1;
  const c = COLOANE.find((x) => x.key === S.sort.replace(/^-/, ""));
  return [...lista].sort((a, b) => {
    const x = c.v(a), y = c.v(b);
    if ((x == null) !== (y == null)) return x == null ? 1 : -1; // cele fără cifră, mereu la coadă
    if (x == null) return a.nr - b.nr;
    return (typeof x === "string" ? dupaLitere(x, y) : x - y) * dir || a.nr - b.nr;
  });
}

function deseneaza() {
  const corp = root.querySelector(".fi-corp");
  if (!corp) return;
  if (!toate) {
    corp.innerHTML = `<p class="fi-gol">N-am putut aduce întrebările. <button type="button" class="btn-mini" data-fi="reia">Încearcă din nou</button></p>`;
    return;
  }
  const lista = sortate(potrivite());
  const pagini = S.pePagina ? Math.max(1, Math.ceil(lista.length / S.pePagina)) : 1;
  S.pagina = Math.min(Math.max(1, S.pagina), pagini);
  const de = S.pePagina ? (S.pagina - 1) * S.pePagina : 0;
  const felia = lista.slice(de, de + (S.pePagina || BUCATA));
  const col = coloaneleAlese();
  corp.innerHTML = `${filtreHtml()}
    <div class="fi-rezultat">
      <p>${cateHtml(lista)}</p>
      ${sePoateGoli() ? `<button type="button" class="btn-mini" data-fi="goleste">Scoate filtrele</button>` : ""}
      <span class="fi-dreapta">
        <label>Pe pagină <select data-fi="pe-pagina">${PE_PAGINA.map((n) => `<option value="${n}"${n === S.pePagina ? " selected" : ""}>${n || "toate"}</option>`).join("")}</select></label>
        <details class="fi-coloane"><summary class="btn-mini">Coloane</summary>
          <div role="group" aria-label="Coloanele tabelului">${COLOANE.filter((c) => !c.fixa).map((c) => `<label><input type="checkbox" data-fi="coloana" data-v="${c.key}"${S.ascunse.includes(c.key) ? "" : " checked"} /> ${esc(c.cap)}</label>`).join("")}</div>
        </details>
      </span>
    </div>
    ${felia.length ? `<div class="fi-tabel"><table>
      <thead><tr>${col.map(capHtml).join("")}</tr></thead>
      <tbody>${felia.map((q) => randHtml(q, col)).join("")}</tbody>
    </table></div>` : `<p class="fi-gol">Nicio întrebare nu se potrivește.</p>`}
    ${pagini > 1 ? paginiHtml(pagini) : ""}`;
  privitor?.disconnect();
  if (!S.pePagina && lista.length > felia.length) restulPeRand(lista, felia.length, col);
}

const coloaneleAlese = () => COLOANE.filter((c) => !S.ascunse.includes(c.key));
const cateHtml = (lista) => `${mii(lista.length)} ${plural(lista.length, "întrebare", "întrebări")}${lista.length === toate.length ? "" : ` din ${mii(toate.length)}`}`;
const randHtml = (q, col = coloaneleAlese()) => `<tr class="${q.activ ? "" : "is-oprita"}" data-id="${q.id}">${col.map((c) => celula(c.key, q)).join("")}</tr>`;

/* „Toate” pe o pagină: când te apropii de capătul tabelului, vin următoarele. */
let privitor = null;
function restulPeRand(lista, de, col) {
  const corp = root.querySelector(".fi-tabel tbody");
  privitor = new IntersectionObserver(([x]) => {
    if (!x.isIntersecting) return;
    privitor.unobserve(x.target);
    corp.insertAdjacentHTML("beforeend", lista.slice(de, de += BUCATA).map((q) => randHtml(q, col)).join(""));
    if (de < lista.length) privitor.observe(corp.lastElementChild);
  }, { rootMargin: "1200px" });
  privitor.observe(corp.lastElementChild);
}

const sePoateGoli = () => S.tip || S.domeniu || S.tema || S.stare !== "toate" || S.special || S.q.trim();

function pastile(ce, optiuni) {
  return `<div class="fi-pastile" role="group">${optiuni.map((o) => `<button type="button" class="fi-pastila${o.on ? " on" : ""}" aria-pressed="${!!o.on}" data-fi="${ce}" data-v="${esc(o.v)}"${o.desc ? ` title="${esc(o.desc)}"` : ""}>${esc(o.nume)} <b>${mii(o.n)}</b></button>`).join("")}</div>`;
}

function filtreHtml() {
  const cate = (lista, f) => lista.filter(f).length;
  const pTip = potrivite("tip"), pDom = potrivite("domeniu"), pTema = potrivite("tema"), pStare = potrivite("stare"), pSpecial = potrivite("special");
  const teme = Object.entries(GRUPE).map(([g, nume]) => [nume, [...new Set(toate.filter((q) => grupa(q) === g && (!S.domeniu || eDin(q, S.domeniu))).map((q) => q.tema))]]).filter(([, t]) => t.length);
  const cateDin = new Map();
  pTema.forEach((q) => cateDin.set(q.tema, (cateDin.get(q.tema) || 0) + 1));
  return `<div class="fi-filtre">
      ${pastile("tip", [{ v: "", nume: "Toate felurile", n: pTip.length, on: !S.tip },
        ...Object.entries(FEL).map(([k, nume]) => ({ v: k, nume, n: cate(pTip, (q) => q.tip === k), on: S.tip === k }))])}
      ${pastile("domeniu", [{ v: "", nume: "Din toate", n: pDom.length, on: !S.domeniu },
        ...Object.entries(GRUPE).map(([k, nume]) => ({ v: k, nume, n: cate(pDom, (q) => eDin(q, k)), on: S.domeniu === k }))])}
      ${pastile("stare", STARI.map((s) => ({ v: s.key, nume: s.nume, desc: s.desc, n: cate(pStare, s.cine), on: S.stare === s.key })))}
      ${pastile("e-special", SPECIALE.map((s) => ({ v: s.key, nume: s.nume, desc: s.desc, n: cate(pSpecial, s.cine), on: S.special === s.key })))}
      <label class="fi-tema">Tema <select data-fi="tema">
        <option value="">toate (${mii(pTema.length)})</option>
        ${teme.map(([nume, lista]) => `<optgroup label="${esc(nume)}">${lista.map((t) => `<option value="${esc(t)}"${t === S.tema ? " selected" : ""}>${esc(t)} (${mii(cateDin.get(t) || 0)})</option>`).join("")}</optgroup>`).join("")}
      </select></label>
    </div>`;
}

function capHtml(c) {
  const on = S.sort.replace(/^-/, "") === c.key, jos = S.sort.startsWith("-");
  return `<th scope="col" class="fi-c-${c.key}"${on ? ` aria-sort="${jos ? "descending" : "ascending"}"` : ""}${c.desc ? ` title="${esc(c.desc)}"` : ""}>
    <button type="button" data-fi="sorteaza" data-v="${c.key}" class="${on ? "on" : ""}">${esc(c.cap)} <span aria-hidden="true">${on ? (jos ? "↓" : "↑") : "↕"}</span></button></th>`;
}

function celula(key, q) {
  const cls = `class="fi-c-${key}"`;
  switch (key) {
    case "nr": return `<th scope="row" ${cls}>${q.nr}</th>`;
    case "tip": return `<td ${cls}><span class="fi-fel fi-fel--${q.tip}">${FEL[q.tip]}</span></td>`;
    case "tema": return `<td ${cls}>${esc(q.tema)}</td>`;
    case "enunt": return `<td ${cls}><button type="button" class="fi-deschide" data-fi="deschide" title="Schimbă întrebarea">${text(q.enunt)}</button></td>`;
    case "raspuns": {
      const rest = q.tip === "completare" ? q.raspunsuri.slice(1) : q.variante.filter((_, i) => i !== q.corect);
      return `<td ${cls}><b>${text(raspunsul(q))}</b>${rest.length ? `<small>${q.tip === "completare" ? "se acceptă și: " : ""}${rest.map(text).join(" · ")}</small>` : ""}</td>`;
    }
    case "explicatie": return `<td ${cls}>${text(q.explicatie)}</td>`;
    case "jucate": return `<td ${cls}>${q.jucate || "—"}</td>`;
    case "procent": {
      const p = procent(q);
      return `<td ${cls}>${p == null ? "—" : `<span class="${q.jucate >= PUTINE && p < 50 ? "fi-greu" : ""}">${p}%</span>`}</td>`;
    }
    case "special": return `<td ${cls}><button type="button" class="fi-stea${q.special ? " on" : ""}" role="switch" aria-checked="${!!q.special}" data-fi="stea" aria-label="Specială" title="${q.special ? "Specială: aduce bonus. Apasă ca s-o faci obișnuită." : "Obișnuită. Apasă ca s-o faci specială, cu bonus."}">${q.special ? "★" : "☆"}</button></td>`;
    case "schimbata": return `<td ${cls}>${q.updated_at ? new Date(q.updated_at).toLocaleDateString("ro-RO", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—"}</td>`;
    default: return `<td ${cls}><button type="button" class="fi-comuta${q.activ ? " on" : ""}" role="switch" aria-checked="${q.activ}" data-fi="comuta" title="${q.activ ? "Apare în joc. Apasă ca s-o scoți." : "Nu apare în joc. Apasă ca s-o pui la loc."}">${q.activ ? "da" : "nu"}</button></td>`;
  }
}

function paginiHtml(pagini) {
  const p = S.pagina;
  const de_aratat = [...new Set([1, p - 1, p, p + 1, pagini])].filter((n) => n >= 1 && n <= pagini);
  return `<nav class="fi-pagini" aria-label="Paginile">
      <button type="button" class="btn-mini" data-fi="pagina" data-v="${p - 1}"${p === 1 ? " disabled" : ""}>‹ Înapoi</button>
      ${de_aratat.map((n, i) => `${i && n - de_aratat[i - 1] > 1 ? "<span>…</span>" : ""}<button type="button" class="btn-mini${n === p ? " on" : ""}" data-fi="pagina" data-v="${n}"${n === p ? ' aria-current="page"' : ""}>${n}</button>`).join("")}
      <button type="button" class="btn-mini" data-fi="pagina" data-v="${p + 1}"${p === pagini ? " disabled" : ""}>Înainte ›</button>
    </nav>`;
}

// ---------- schimbarea unei întrebări ----------

const GOALA = { id: null, nr: null, tip: "grila", domeniu: "", tema: "", text_id: null, enunt: "", variante: ["", "", "", ""], corect: 0, raspunsuri: [], explicatie: "", special: false, activ: true };

function deschide(q) {
  const ordine = sortate(potrivite()).map((x) => x.id); // „următoarea” = cea de sub ea în tabel
  const dlg = document.createElement("dialog");
  dlg.className = "fi-dlg";
  document.body.appendChild(dlg);
  dlg.addEventListener("close", () => dlg.remove());
  const arata = (x) => { q = x; dlg.innerHTML = formularHtml(q, ordine.indexOf(q.id), ordine.length); potriveste(dlg); };
  arata(q);

  dlg.addEventListener("change", (e) => { if (e.target.name === "tip" || e.target.name === "text_id") potriveste(dlg); });
  dlg.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-d]");
    if (!b) return;
    if (b.dataset.d === "inchide") return dlg.close();
    const salvata = await salveaza(dlg, q);
    if (!salvata) return;
    if (b.dataset.d === "salveaza") return dlg.close();
    const urm = toate.find((x) => x.id === ordine[ordine.indexOf(salvata.id) + Number(b.dataset.pas)]);
    if (urm) arata(urm); else dlg.close();
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); dlg.querySelector('[data-d="salveaza"]').click(); }
  });
  dlg.showModal();
}

function formularHtml(q, loc, din) {
  const optiuni = (o, ales) => Object.entries(o).map(([k, n]) => `<option value="${k}"${k === ales ? " selected" : ""}>${n}</option>`).join("");
  const teme = [...new Set((toate || []).filter((x) => clasa === 12 || !x.text_id).map((x) => x.tema))];
  const v = q.tip === "adevarat" || !q.variante ? ["", "", "", ""] : q.variante;
  return `<form onsubmit="return false">
    <header><h2>${q.nr ? `Întrebarea ${q.nr}` : "Întrebare nouă"}</h2>
      ${q.jucate ? `<span>jucată de ${q.jucate} ori, nimerită ${procent(q)}%</span>` : ""}
      <button type="button" class="fi-x" data-d="inchide" aria-label="Închide">✕</button></header>
    <div class="fi-rand">
      <label>Felul <select name="tip">${optiuni(FEL, q.tip)}</select></label>
      <label>${clasa === 12 ? "Despre opera" : "Despre textul"} <select name="text_id"><option value="">niciuna</option>${optiuni(Object.fromEntries(texte.map((t) => [t.slug, esc(t.titlu)])), q.text_id)}</select></label>
      <label>Din <select name="domeniu">${optiuni(DOMENIU, q.domeniu)}</select></label>
      <label class="fi-lat">Tema <input name="tema" value="${esc(q.tema)}" maxlength="120" list="fi-teme" /></label>
      <datalist id="fi-teme">${teme.map((t) => `<option value="${esc(t)}"></option>`).join("")}</datalist>
    </div>
    <label>Întrebarea <textarea name="enunt" rows="3" maxlength="400">${esc(q.enunt)}</textarea></label>
    <p class="fi-ajutor">{cuvânt} = subliniat; [[text]] = fragment citat<span data-doar="completare">; ___ (trei liniuțe) = locul gol</span></p>
    <fieldset data-doar="variante"><legend></legend>${v.map((x, i) => `
      <div class="fi-varianta"><input type="radio" name="corect" value="${i}"${i === (q.tip === "adevarat" ? 0 : q.corect ?? 0) ? " checked" : ""} aria-label="Varianta ${i + 1}" />
        <input name="v${i}" value="${esc(x)}" maxlength="200" aria-label="Textul variantei ${i + 1}" /></div>`).join("")}</fieldset>
    <label data-doar="adevarat">Afirmația este <select name="af"><option value="0">adevărată</option><option value="1"${q.tip === "adevarat" && q.corect === 1 ? " selected" : ""}>falsă</option></select></label>
    <label data-doar="completare">Răspunsul <input name="raspunsuri" value="${esc(q.raspunsuri.join("; "))}" maxlength="200" />
      <small>Dacă merg mai multe, desparte-le cu „;”. Primul se arată ca răspuns corect. Diacriticele și literele mari nu contează.</small></label>
    <label>Explicația <textarea name="explicatie" rows="2" maxlength="400">${esc(q.explicatie)}</textarea></label>
    <label class="fi-bifa"><input type="checkbox" name="activ"${q.activ ? " checked" : ""} /> apare în joc</label>
    <label class="fi-bifa"><input type="checkbox" name="special"${q.special ? " checked" : ""} /> e specială: mai grea, aduce 20 de puncte bonus, iar dacă greșește, punctajul nu scade</label>
    <p class="fi-eroare" role="alert"></p>
    <footer>
      ${loc >= 0 && din > 1 ? `<button type="button" class="btn btn--ghost btn--sm" data-d="mergi" data-pas="-1"${loc === 0 ? " disabled" : ""}>‹ Salvează și înapoi</button>
      <button type="button" class="btn btn--ghost btn--sm" data-d="mergi" data-pas="1"${loc === din - 1 ? " disabled" : ""}>Salvează și următoarea ›</button>` : ""}
      <button type="button" class="btn btn--primary btn--sm" data-d="salveaza" title="Ctrl + Enter">Salvează</button>
    </footer>
  </form>`;
}

/* Câmpurile potrivite felului: variante (grilă, intrus) ori răspunsuri (completare). */
function potriveste(dlg) {
  const tip = dlg.querySelector('[name="tip"]').value;
  dlg.querySelectorAll("[data-doar]").forEach((x) => { x.hidden = x.dataset.doar !== (tip === "completare" || tip === "adevarat" ? tip : "variante"); });
  // Despre un text studiat: tema e titlul lui, iar partea, felul lui.
  const t = texte.find((x) => x.slug === dlg.querySelector('[name="text_id"]')?.value), tema = dlg.querySelector('[name="tema"]'), din = dlg.querySelector('[name="domeniu"]');
  if (clasa === 8) { // la liceu, opera nu schimbă tema (fișierul) și domeniul întrebării
    if (t) { tema.value = t.titlu; din.value = t.gen; } else if (tema.disabled) tema.value = "";
    tema.disabled = din.disabled = !!t;
  }
  dlg.querySelector("legend").textContent = tip === "intrus"
    ? "Variantele: bifează intrusul, cea care se elimină" : "Variantele: bifează-o pe cea corectă";
}

async function salveaza(dlg, q) {
  const f = new FormData(dlg.querySelector("form"));
  const ia = (n) => String(f.get(n) || "").trim().replace(/\s+/g, " ");
  const tip = f.get("tip"), completare = tip === "completare", af = tip === "adevarat";
  const variante = af ? AF : [0, 1, 2, 3].map((i) => ia(`v${i}`));
  const raspunsuri = ia("raspunsuri").split(";").map((x) => x.trim()).filter(Boolean);
  const enunt = ia("enunt");
  const spune = (t) => { dlg.querySelector(".fi-eroare").textContent = t; return null; };
  if (!enunt) return spune("Scrie întrebarea.");
  if (completare && enunt.split("___").length !== 2) return spune("Pune ___ o singură dată, acolo unde lipsește cuvântul.");
  if (completare && !raspunsuri.length) return spune("Scrie răspunsul.");
  if (!completare && variante.some((x) => !x)) return spune("Scrie toate cele patru variante.");
  if (!completare && !af && new Set(variante).size < 4) return spune("Două variante sunt la fel."); // „Dunărea” și „dunărea” nu sunt
  const t = texte.find((x) => x.slug === f.get("text_id"));
  const campuri = {
    tip, domeniu: t && clasa === 8 ? t.gen : f.get("domeniu"), tema: t && clasa === 8 ? t.titlu : ia("tema"), text_id: t ? t.slug : null, enunt, explicatie: ia("explicatie"), activ: f.get("activ") === "on", special: f.get("special") === "on",
    variante: completare ? null : variante, corect: completare ? null : Number(f.get(af ? "af" : "corect")),
    raspunsuri: completare ? raspunsuri : [],
  };
  // Neschimbată: se trece mai departe, fără scriere în bază.
  if (q.id && Object.keys(campuri).every((k) => JSON.stringify(campuri[k]) === JSON.stringify(q[k]))) return q;
  const rand = q.id ? await schimbaIntrebarea(q.id, campuri) : await adaugaIntrebare({ ...campuri, clasa });
  if (!rand) return spune("N-am putut salva. Mai încearcă o dată.");
  const i = toate.findIndex((x) => x.id === rand.id);
  if (i >= 0) toate[i] = rand; else toate.push(rand);
  deseneaza();
  showToast(q.id ? `Întrebarea ${rand.nr}, salvată` : `Am adăugat întrebarea ${rand.nr}`, { kind: "success" });
  return rand;
}

/* Comutatoarele din tabel: `ce` e „activ” ori „special”. */
async function comuta(q, ce) {
  const rand = await schimbaIntrebarea(q.id, { [ce]: !q[ce] });
  if (!rand) return void showToast("N-am putut schimba. Mai încearcă o dată.", { kind: "error" });
  toate[toate.findIndex((x) => x.id === q.id)] = rand;
  // Doar rândul ei și cifrele: tabelul rămâne pe loc, chiar dacă întrebarea nu mai intră în filtru.
  const tr = root.querySelector(`tr[data-id="${q.id}"]`), deschis = root.contains(document.activeElement);
  root.querySelector(".fi-filtre").outerHTML = filtreHtml();
  root.querySelector(".fi-rezultat p").innerHTML = cateHtml(potrivite());
  if (tr) {
    tr.outerHTML = randHtml(rand);
    if (deschis) root.querySelector(`tr[data-id="${q.id}"] [data-fi="${ce === "activ" ? "comuta" : "stea"}"]`)?.focus({ preventScroll: true });
  }
  const spune = ce === "activ" ? (rand.activ ? "apare din nou în joc" : "nu mai apare în joc") : rand.special ? "e acum specială" : "e acum obișnuită";
  showToast(`Întrebarea ${rand.nr} ${spune}`);
}

// ---------- evenimente ----------

function alege(campuri) {
  Object.assign(S, { pagina: 1 }, campuri);
  tineMinte();
  deseneaza();
}

function leagaEvenimente() {
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fi]");
    if (!b || !root.querySelector(".fi")) return;
    const v = b.dataset.v;
    const q = toate?.find((x) => x.id === b.closest("[data-id]")?.dataset.id);
    switch (b.dataset.fi) {
      case "tip": return alege({ tip: v });
      case "domeniu": return alege({ domeniu: v, tema: "" });
      case "stare": return alege({ stare: v });
      case "e-special": return alege({ special: v });
      case "sorteaza": {
        const acum = S.sort.replace(/^-/, ""), jos = S.sort.startsWith("-");
        const c = COLOANE.find((x) => x.key === v);
        return alege({ sort: acum === v ? (jos ? v : `-${v}`) : c.prima === -1 ? `-${v}` : v });
      }
      case "pagina": S.pagina = Number(v); deseneaza(); return root.querySelector(".fi-rezultat")?.scrollIntoView({ block: "center" });
      case "goleste": {
        root.querySelector(".fi-cauta").value = "";
        return alege({ tip: "", domeniu: "", tema: "", stare: "toate", special: "", q: "" });
      }
      case "reia": return void initFlashIntrebari(root);
      case "texte": return void import("./flash-texte.js").then((m) => m.deschideTextele(texte, toate || [], (noi) => { texte = noi; deseneaza(); }, clasa));
      case "noua": return deschide({ ...GOALA, tip: S.tip || GOALA.tip, domeniu: DOMENIU[S.domeniu] ? S.domeniu : Object.keys(DOMENIU)[0], tema: S.tema, text_id: texte.find((t) => t.titlu === S.tema)?.slug || null });
      case "deschide": return q && deschide(q);
      case "comuta": return q && void comuta(q, "activ");
      case "stea": return q && void comuta(q, "special");
      default: return;
    }
  });
  root.addEventListener("change", (e) => {
    const b = e.target.closest("[data-fi]");
    if (!b) return;
    if (b.dataset.fi === "tema") return alege({ tema: b.value });
    if (b.dataset.fi === "pe-pagina") return alege({ pePagina: Number(b.value) });
    if (b.dataset.fi === "coloana") {
      const rest = S.ascunse.filter((k) => k !== b.dataset.v);
      alege({ ascunse: b.checked ? rest : [...rest, b.dataset.v] });
      root.querySelector(".fi-coloane").open = true; // rămâne deschisă, ca să bifezi mai multe
    }
  });
  root.addEventListener("input", (e) => {
    if (!e.target.matches(".fi-cauta")) return;
    S.q = e.target.value;
    S.pagina = 1;
    deseneaza();
  });
}
