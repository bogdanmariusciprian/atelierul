// =========================================================
// VERBELE DIN VERBGAME, tabelul profesorului (Jocuri → „Verbele jocului”).
//
// Două file: „Verbele”, cu toată conjugarea fiecăruia la un clic, și „Timpurile”, cu cât
// de des se greșește fiecare. Un verb întreg ori numai o formă se scoate din joc și se
// pune la loc; schimbarea se vede la runda următoare, la toată lumea. Răspunsurile
// profesorului nu se numără.
//
// Căutarea merge și după o formă („cântaserăm”), cu ori fără diacritice. Alegerile se țin
// minte în browser. ?verb=123 în adresă deschide verbul care are forma 123 (așa vine din
// Moderare). Baza lasă la tabelele acestea numai profesorul; pagina doar nu le arată altcuiva.
// =========================================================
import { aduVerbele, schimbaInJoc } from "../../shared/scripts/verb-repo.js";
import { PRONUME, timpul, persoana, numeleTimpului, numeleFormei, cuPronume } from "../../shared/scripts/verb-coduri.js";
import { iaLocal, punLocal } from "../../shared/scripts/session.js";
import { showToast } from "../../shared/scripts/toast.js";
import { countNoun } from "../../shared/scripts/format.js";
import { esc } from "./joc-comun.js";

const CHEIE = "verb:tabel";
const PE_PAGINA = [25, 50, 100, 0]; // 0 = toate
const PUTINE = 5;                   // sub atâtea răspunsuri, procentul nu spune încă nimic
const TIMPI = Array.from({ length: 17 }, (_, i) => i + 1);

const faraSemne = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const procent = (x) => (x.jucate ? Math.round((x.corecte / x.jucate) * 100) : null);
const aduna = (forme) => forme.reduce((a, f) => ({ jucate: a.jucate + f.jucate, corecte: a.corecte + f.corecte }), { jucate: 0, corecte: 0 });

const STARI = [
  { key: "toate", nume: "Toate", cine: () => true },
  { key: "active", nume: "În joc", cine: (x) => x.activ },
  { key: "oprite", nume: "Scoase din joc", cine: (x) => !x.activ },
  { key: "ciuntite", nume: "Cu forme scoase", desc: "verbul se joacă, dar i-ai scos unele forme", cine: (x) => x.activ && x.inJoc < x.joc.length },
  { key: "grele", nume: "Greșite des", desc: `cel puțin ${PUTINE} răspunsuri, iar corecte sub jumătate`, cine: (x) => x.jucate >= PUTINE && procent(x) < 50 },
];

/* prima: direcția la primul clic pe cap (1 = crescător). fixa: nu se poate ascunde. */
const CIFRE = [
  { key: "jucate", cap: "Răspunsuri", prima: -1, desc: "de câte ori a răspuns cineva (fără tine)", v: (x) => x.jucate },
  { key: "procent", cap: "Nimerite", prima: 1, desc: "cât la sută au răspuns corect", v: procent },
];
const COLOANE = {
  verbe: [
    { key: "nr", cap: "Nr.", fixa: true, prima: 1, v: (x) => x.id },
    { key: "verb", cap: "Verbul", fixa: true, prima: 1, v: (x) => x.infinitiv },
    { key: "conj", cap: "Conjugarea", prima: 1, v: (x) => x.conjugare },
    { key: "forme", cap: "Forme în joc", prima: 1, v: (x) => x.inJoc },
    ...CIFRE,
    { key: "greu", cap: "Timpul greșit cel mai des", prima: 1, desc: `dintre cele cu cel puțin ${PUTINE} răspunsuri`, v: (x) => (x.greu ? procent(x.greu) : null) },
    { key: "activ", cap: "În joc", prima: 1, v: (x) => (x.activ ? 1 : 0) },
  ],
  timpuri: [
    { key: "nr", cap: "Nr.", fixa: true, prima: 1, v: (x) => x.id },
    { key: "timp", cap: "Modul și timpul", fixa: true, prima: 1, v: (x) => x.nume },
    { key: "forme", cap: "Forme în joc", prima: -1, v: (x) => x.inJoc },
    ...CIFRE,
  ],
};
const IMPLICIT = { fila: "verbe", sort: { verbe: "nr", timpuri: "nr" }, conj: "", stare: "toate", pePagina: 50, ascunse: [] };

let root = null;
let legat = false;
let toate = null; // null = încă nu au venit; false = n-au putut veni
let S = null;     // alegerile + căutarea și pagina (care nu se țin minte)

export async function initVerbTabel(mountEl) {
  root = mountEl;
  if (!legat) { leagaEvenimente(); legat = true; }
  S ||= stareaTinuta();
  root.className = "fi-wrap";
  root.innerHTML = `<div class="fi vt">
      <div class="fi-cap">
        <h1>Verbele din VerbGame</h1>
        <input type="search" class="fi-cauta" placeholder="Caută un verb ori o formă: cântaserăm" aria-label="Caută un verb ori o formă" value="${esc(S.q)}" />
      </div>
      <div class="fi-corp"><p class="fi-gol">Se aduc verbele…</p></div>
    </div>`;
  const venite = await aduVerbele();
  if (!root.querySelector(".vt")) return;
  toate = venite ? venite.map(socoteste) : false;
  const cerut = Number(new URLSearchParams(location.search).get("verb")) % 100000; // +100000 = a doua formă a căsuței (0147)
  const v = cerut && toate && toate.find((x) => x.joc.some((f) => f.id === cerut));
  if (v) S.fila = "verbe"; // fereastra se deschide din tabelul verbelor
  deseneaza();
  if (v) deschide(v, cerut);
}

/* Sumele unui verb; se refac după fiecare schimbare. */
function socoteste(x) {
  const peTimpi = TIMPI.map((g) => ({ g, ...aduna(x.joc.filter((f) => timpul(f.cod) === g)) })).filter((t) => t.jucate >= PUTINE);
  return Object.assign(x, aduna(x.joc), {
    inJoc: x.joc.filter((f) => f.activ).length,
    greu: peTimpi.sort((a, b) => procent(a) - procent(b))[0] || null,
  });
}

function stareaTinuta() {
  const s = { ...IMPLICIT, ...(iaLocal(CHEIE, {}) || {}), q: "", pagina: 1 };
  if (!COLOANE[s.fila]) s.fila = IMPLICIT.fila;
  if (!PE_PAGINA.includes(s.pePagina)) s.pePagina = IMPLICIT.pePagina;
  if (!STARI.some((x) => x.key === s.stare)) s.stare = IMPLICIT.stare;
  if (!Array.isArray(s.ascunse)) s.ascunse = IMPLICIT.ascunse;
  s.sort = Object.fromEntries(Object.keys(COLOANE).map((f) => [f,
    COLOANE[f].some((c) => c.key === String(s.sort?.[f]).replace(/^-/, "")) ? s.sort[f] : IMPLICIT.sort[f]]));
  return s;
}

// ---------- ce se vede ----------

const cautat = () => cuPronume(faraSemne(S.q.trim()))[1];
/* Căsuțele în care forma scrisă e chiar cea căutată: „cânta” e și infinitivul, și imperfectul. */
const formeleGasite = (x, q) => x.forme.flatMap((f, i) => (f && faraSemne(f).replace(/!/g, "").split("|").includes(q.replace(/!$/, "")) ? [i + 1] : []));
/* O căsuță cu două forme bune le are despărțite de „|”. */
const scris = (f) => f.replace("|", " / ");

/* Un filtru care nu se socotește pe sine: cifrele de pe butoane spun câte ar rămâne dacă
   l-ai apăsa, cu celelalte alegeri așa cum sunt. */
function potrivite(farafiltrul = "") {
  const q = cautat(), stare = STARI.find((x) => x.key === S.stare);
  return toate.filter((x) =>
    (farafiltrul === "conj" || !S.conj || x.conjugare === S.conj)
    && (farafiltrul === "stare" || stare.cine(x))
    && (!q || (x._c ||= faraSemne([`a ${x.infinitiv}`, ...x.forme].join("|"))).includes(q)));
}

const timpurile = () => TIMPI.map((g) => {
  const forme = toate.flatMap((x) => x.joc.filter((f) => timpul(f.cod) === g).map((f) => ({ ...f, activ: f.activ && x.activ })));
  return { id: g, nume: numeleTimpului(g), inJoc: forme.filter((f) => f.activ).length, ...aduna(forme) };
});

function sortate(lista) {
  const s = S.sort[S.fila], dir = s.startsWith("-") ? -1 : 1;
  const { v } = COLOANE[S.fila].find((c) => c.key === s.replace(/^-/, ""));
  return [...lista].sort((a, b) => {
    const x = v(a), y = v(b);
    if ((x == null) !== (y == null)) return x == null ? 1 : -1; // cele fără cifră, mereu la coadă
    if (x == null) return a.id - b.id;
    return (typeof x === "string" ? x.localeCompare(y, "ro", { sensitivity: "base" }) : x - y) * dir || a.id - b.id;
  });
}

function deseneaza() {
  const corp = root.querySelector(".fi-corp");
  if (!corp) return;
  if (!toate) {
    corp.innerHTML = `<p class="fi-gol">N-am putut aduce verbele. <button type="button" class="btn-mini" data-vt="reia">Încearcă din nou</button></p>`;
    return;
  }
  const verbe = S.fila === "verbe";
  const lista = sortate(verbe ? potrivite() : timpurile());
  const pe = verbe && S.pePagina ? S.pePagina : lista.length || 1;
  const pagini = Math.max(1, Math.ceil(lista.length / pe));
  S.pagina = Math.min(Math.max(1, S.pagina), pagini);
  const felia = lista.slice((S.pagina - 1) * pe, S.pagina * pe);
  const col = COLOANE[S.fila].filter((c) => c.fixa || !S.ascunse.includes(c.key));
  const alese = S.conj || S.stare !== "toate" || S.q.trim();
  corp.innerHTML = `<div class="fi-filtre">
      ${pastile("fila", [{ v: "verbe", nume: "Verbele", n: toate.length }, { v: "timpuri", nume: "Timpurile", n: TIMPI.length }], S.fila)}
      ${verbe ? `${filtru("conj", [{ v: "", nume: "Toate conjugările", cine: () => true },
        ...["I", "II", "III", "IV"].map((c) => ({ v: c, nume: `Conjugarea ${c}`, cine: (x) => x.conjugare === c }))])}
        ${filtru("stare", STARI.map((s) => ({ ...s, v: s.key })))}` : ""}
    </div>
    <div class="fi-rezultat">
      <p>${verbe ? countNoun(lista.length, "verb", "verbe") + (lista.length === toate.length ? "" : ` din ${toate.length}`) : "Cum stau elevii la fiecare timp"}</p>
      ${verbe && alese ? `<button type="button" class="btn-mini" data-vt="goleste">Scoate filtrele</button>` : ""}
      <span class="fi-dreapta">
        ${verbe ? `<label>Pe pagină <select data-vt="pe-pagina">${PE_PAGINA.map((n) => `<option value="${n}"${n === S.pePagina ? " selected" : ""}>${n || "toate"}</option>`).join("")}</select></label>` : ""}
        <details class="fi-coloane"><summary class="btn-mini">Coloane</summary>
          <div role="group" aria-label="Coloanele tabelului">${COLOANE[S.fila].filter((c) => !c.fixa).map((c) => `<label><input type="checkbox" data-vt="coloana" data-v="${c.key}"${S.ascunse.includes(c.key) ? "" : " checked"} /> ${esc(c.cap)}</label>`).join("")}</div>
        </details>
      </span>
    </div>
    ${felia.length ? `<div class="fi-tabel"><table class="vt-tab vt-tab--${S.fila}">
      <thead><tr>${col.map(capHtml).join("")}</tr></thead>
      <tbody>${felia.map((x) => `<tr class="${x.activ === false ? "is-oprita" : ""}" data-id="${x.id}">${col.map((c) => celula(c.key, x)).join("")}</tr>`).join("")}</tbody>
    </table></div>` : `<p class="fi-gol">Niciun verb nu se potrivește.</p>`}
    ${pagini > 1 ? paginiHtml(pagini) : ""}`;
}

const pastile = (ce, optiuni, ales) => `<div class="fi-pastile" role="group">${optiuni.map((o) =>
  `<button type="button" class="fi-pastila${o.v === ales ? " on" : ""}" aria-pressed="${o.v === ales}" data-vt="${ce}" data-v="${o.v}"${o.desc ? ` title="${esc(o.desc)}"` : ""}>${esc(o.nume)} <b>${o.n}</b></button>`).join("")}</div>`;
function filtru(ce, optiuni) {
  const lista = potrivite(ce);
  return pastile(ce, optiuni.map((o) => ({ ...o, n: lista.filter(o.cine).length })), S[ce]);
}

function capHtml(c) {
  const s = S.sort[S.fila], on = s.replace(/^-/, "") === c.key, jos = s.startsWith("-");
  return `<th scope="col" class="vt-c-${c.key}"${on ? ` aria-sort="${jos ? "descending" : "ascending"}"` : ""}${c.desc ? ` title="${esc(c.desc)}"` : ""}>
    <button type="button" data-vt="sorteaza" data-v="${c.key}" class="${on ? "on" : ""}">${esc(c.cap)} <span aria-hidden="true">${on ? (jos ? "↓" : "↑") : "↕"}</span></button></th>`;
}

const procentHtml = (x) => {
  const p = procent(x);
  return p == null ? "—" : `<span class="${x.jucate >= PUTINE && p < 50 ? "fi-greu" : ""}">${p}%</span>`;
};

function celula(key, x) {
  const cls = `class="vt-c-${key}"`;
  switch (key) {
    case "nr": return `<th scope="row" ${cls}>${x.id}</th>`;
    case "verb": {
      const q = cautat(), gasite = q && q !== faraSemne(x.infinitiv) ? formeleGasite(x, q) : [];
      return `<td ${cls}><button type="button" class="fi-deschide" data-vt="deschide" title="Vezi toată conjugarea">a <b>${esc(x.infinitiv)}</b></button>${
        gasite.length ? `<small>„${esc(scris(x.forme[gasite[0] - 1]))}”: ${gasite.slice(0, 3).map((c) => esc(numeleFormei(c))).join("; ")}</small>` : ""}</td>`;
    }
    case "conj": return `<td ${cls}>${x.conjugare}</td>`;
    case "timp": return `<td ${cls}><b>${esc(x.nume)}</b></td>`;
    case "forme": return `<td ${cls}>${x.joc ? `${x.inJoc} din ${x.joc.length}` : x.inJoc}</td>`;
    case "jucate": return `<td ${cls}>${x.jucate || "—"}</td>`;
    case "procent": return `<td ${cls}>${procentHtml(x)}</td>`;
    case "greu": return `<td ${cls}>${x.greu ? `${esc(numeleTimpului(x.greu.g))} · nimerit ${procentHtml(x.greu)}` : "—"}</td>`;
    default: return `<td ${cls}><button type="button" class="fi-comuta${x.activ ? " on" : ""}" role="switch" aria-checked="${x.activ}" data-vt="comuta" title="${x.activ ? "Apare în joc. Apasă ca să-l scoți." : "Nu apare în joc. Apasă ca să-l pui la loc."}">${x.activ ? "da" : "nu"}</button></td>`;
  }
}

function paginiHtml(pagini) {
  const p = S.pagina;
  const aratate = [...new Set([1, p - 1, p, p + 1, pagini])].filter((n) => n >= 1 && n <= pagini);
  return `<nav class="fi-pagini" aria-label="Paginile">
      <button type="button" class="btn-mini" data-vt="pagina" data-v="${p - 1}"${p === 1 ? " disabled" : ""}>‹ Înapoi</button>
      ${aratate.map((n, i) => `${i && n - aratate[i - 1] > 1 ? "<span>…</span>" : ""}<button type="button" class="btn-mini${n === p ? " on" : ""}" data-vt="pagina" data-v="${n}"${n === p ? ' aria-current="page"' : ""}>${n}</button>`).join("")}
      <button type="button" class="btn-mini" data-vt="pagina" data-v="${p + 1}"${p === pagini ? " disabled" : ""}>Înainte ›</button>
    </nav>`;
}

// ---------- toată conjugarea unui verb ----------

/** `forma`: numărul formei de scos în față (din Moderare). */
function deschide(v, forma = null) {
  const ordine = sortate(potrivite()).map((x) => x.id); // „următorul” = cel de sub el în tabel
  const dlg = document.createElement("dialog");
  dlg.className = "fi-dlg vt-dlg";
  const arata = (x) => { v = x; dlg.innerHTML = conjugareaHtml(x, ordine.indexOf(x.id), ordine.length, forma); };
  arata(v);
  document.body.appendChild(dlg);
  dlg.addEventListener("close", () => dlg.remove());
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest('[data-d="inchide"]')) return dlg.close();
    const pas = e.target.closest("[data-pas]")?.dataset.pas;
    if (!pas) return;
    forma = null;
    arata(toate.find((x) => x.id === ordine[ordine.indexOf(v.id) + Number(pas)]));
    dlg.scrollTop = 0;
  });
  dlg.addEventListener("change", async (e) => {
    const b = e.target;
    b.disabled = true;
    const mers = b.name === "verb" ? await comuta(v) : await comutaForma(v, Number(b.value), b.checked);
    b.disabled = false;
    if (!mers) b.checked = !b.checked;
    dlg.querySelector(".fi-eroare").textContent = mers ? "" : N_A_MERS;
    dlg.querySelector(".vt-sumar").textContent = sumarul(v);
  });
  dlg.showModal();
  dlg.querySelector(".is-ceruta")?.scrollIntoView({ block: "center" });
}

const sumarul = (v) => [`conjugarea ${v.conjugare}`, `${v.inJoc} din ${countNoun(v.joc.length, "formă", "forme")} în joc`,
  v.jucate ? `nimerite ${procent(v)}% din ${countNoun(v.jucate, "răspuns", "răspunsuri")}` : ""].filter(Boolean).join(" · ");

function conjugareaHtml(v, loc, din, forma) {
  const inJoc = new Map(v.joc.map((f) => [f.cod, f]));
  const rand = (cod) => {
    const text = v.forme[cod - 1], f = inJoc.get(cod), pron = PRONUME[persoana(cod)];
    const cuprins = `${pron ? `<small>${pron}</small> ` : ""}${text ? esc(scris(text)) : "—"}`;
    if (!f) return `<li class="vt-afara"${text ? "" : ` title="Verbul n-are forma aceasta ori ea se folosește foarte rar."`}><span>${cuprins}</span></li>`;
    return `<li class="${f.id === forma ? "is-ceruta" : ""}"><label><input type="checkbox" value="${f.id}"${f.activ ? " checked" : ""} /><span>${cuprins}</span></label>${f.jucate ? `<span class="vt-cat" title="${countNoun(f.jucate, "răspuns", "răspunsuri")}">${procentHtml(f)}</span>` : ""}</li>`;
  };
  return `<form method="dialog">
    <header><h2>a ${esc(v.infinitiv)}</h2><span class="vt-sumar">${esc(sumarul(v))}</span>
      <button type="button" class="fi-x" data-d="inchide" aria-label="Închide">✕</button></header>
    <label class="fi-bifa"><input type="checkbox" name="verb"${v.activ ? " checked" : ""} /> verbul apare în joc</label>
    <p class="fi-eroare" role="alert"></p>
    <p class="fi-ajutor">Formele cu bifă se joacă; scoate bifa, iar forma nu mai apare. Cele fără căsuță nu se joacă. Unde sunt două („așază / așează”), apare când una, când alta.</p>
    <div class="vt-timpuri">${TIMPI.map((g) => {
      const coduri = Array.from({ length: 75 }, (_, i) => i + 1).filter((c) => timpul(c) === g);
      return `<section><h3>${esc(numeleTimpului(g))}</h3><ul>${coduri.map(rand).join("")}</ul></section>`;
    }).join("")}</div>
    <footer>${loc >= 0 && din > 1 ? `<button type="button" class="btn btn--ghost btn--sm" data-pas="-1"${loc === 0 ? " disabled" : ""}>‹ Verbul de dinainte</button>
      <button type="button" class="btn btn--ghost btn--sm" data-pas="1"${loc === din - 1 ? " disabled" : ""}>Verbul următor ›</button>` : ""}
      <button type="button" class="btn btn--primary btn--sm" data-d="inchide">Gata</button></footer>
  </form>`;
}

// ---------- în joc ori nu ----------

const N_A_MERS = "N-am putut schimba. Mai încearcă o dată.";

/* Amândouă întorc dacă a mers; tabelul de dedesubt se redesenează singur. */
async function comuta(v) {
  if (!(await schimbaInJoc("verb", v.id, !v.activ))) return false;
  v.activ = !v.activ;
  deseneaza();
  return true;
}

async function comutaForma(v, id, activ) {
  if (!(await schimbaInJoc("forma", id, activ))) return false;
  v.joc.find((x) => x.id === id).activ = activ;
  socoteste(v);
  deseneaza();
  return true;
}

async function comutaDinTabel(v) {
  if (!(await comuta(v))) return void showToast(N_A_MERS, { kind: "error" });
  showToast(`„A ${v.infinitiv}” ${v.activ ? "apare din nou în joc" : "nu mai apare în joc"}`);
}

// ---------- evenimente ----------

function alege(campuri) {
  Object.assign(S, { pagina: 1 }, campuri);
  const { fila, sort, conj, stare, pePagina, ascunse } = S;
  punLocal(CHEIE, { fila, sort, conj, stare, pePagina, ascunse });
  deseneaza();
}

function leagaEvenimente() {
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-vt]");
    if (!b || !root.querySelector(".vt")) return;
    const v = b.dataset.v, al = toate && toate.find((x) => x.id === Number(b.closest("[data-id]")?.dataset.id));
    switch (b.dataset.vt) {
      case "fila": case "conj": case "stare": return alege({ [b.dataset.vt]: v });
      case "sorteaza": {
        const acum = S.sort[S.fila], prima = COLOANE[S.fila].find((c) => c.key === v).prima;
        const noua = acum.replace(/^-/, "") === v ? (acum.startsWith("-") ? v : `-${v}`) : prima === -1 ? `-${v}` : v;
        return alege({ sort: { ...S.sort, [S.fila]: noua } });
      }
      case "pagina": S.pagina = Number(v); deseneaza(); return root.querySelector(".fi-rezultat")?.scrollIntoView({ block: "center" });
      case "goleste": root.querySelector(".fi-cauta").value = ""; return alege({ conj: "", stare: "toate", q: "" });
      case "reia": return void initVerbTabel(root);
      case "deschide": return deschide(al);
      case "comuta": return void comutaDinTabel(al);
      default: return;
    }
  });
  root.addEventListener("change", (e) => {
    const { vt, v } = e.target.dataset;
    if (vt === "pe-pagina") return alege({ pePagina: Number(e.target.value) });
    if (vt === "coloana") {
      const rest = S.ascunse.filter((k) => k !== v);
      alege({ ascunse: e.target.checked ? rest : [...rest, v] });
      root.querySelector(".fi-coloane").open = true; // rămâne deschisă, ca să bifezi mai multe
    }
  });
  root.addEventListener("input", (e) => {
    if (!e.target.matches(".vt .fi-cauta")) return;
    Object.assign(S, { q: e.target.value, pagina: 1, fila: "verbe" });
    if (toate) deseneaza();
  });
}
