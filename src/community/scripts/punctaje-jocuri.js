// =========================================================
// PUNCTAJELE LA JOCURI, rundă cu rundă (jocuri_runde, migrările 0143, 0145 și 0154).
//
// Același ecran în trei locuri din Comunitate, după ale cui runde le arată:
//   • Spațiul meu → Jocuri: rundele elevului conectat;
//   • profilul unui elev, deschis de profesor: rundele aceluia;
//   • Useri → Jocuri (panoul profesorului): rundele tuturor, cu elevul la fiecare.
//
// „Vezi” deschide runda: ce a greșit, cu explicații, apoi ce a știut.
//
// Sub ele, RUNDELE CU COLEGII (camere_rezultate; răspunsurile fiecăruia, de la 0169): la un elev, câte un rând de rundă,
// cu locul lui; la profesor, în tabelul tuturor, runda întreagă, iar „Vezi” îi deschide clasamentul și, din el,
// răspunsurile fiecărui elev. Punctele lor sunt ale jocului cu colegii, deci nu intră în cifrele de sus.
//
// Hubul se redesenează întreg la orice schimbare. Ecranul stă de aceea într-un
// element al lui, mutat de fiecare dată în locul gol lăsat de hub (punctajeSlot):
// căutarea, pagina și sortarea rămân cum erau. Alegerile din tabelul tuturor se țin
// minte în browser. Paza e în bază: elevul primește numai rundele lui.
// =========================================================
import { aduRundele, revedeRunda, JOCURI_SALVATE, TEME_FLASH_12 } from "../../shared/scripts/jocuri-repo.js";
import { rundeleCuColegii } from "../../shared/scripts/camere-repo.js";
import { revedeCamera } from "../../shared/scripts/runda-repo.js";
import { aduTextele } from "../../shared/scripts/flash-repo.js";
import { NIVELURI, TIMPURI, timpul, numeleFormei, cuPronume } from "../../shared/scripts/verb-coduri.js";
import { pieseleDe } from "../../shared/scripts/puzzle-repo.js";
import { iaLocal, punLocal } from "../../shared/scripts/session.js";
import { countNoun, timeAgo } from "../../shared/scripts/format.js";
import { asteptare } from "../../shared/components/semne.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fara = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/* {cuvânt} din întrebare = cuvântul subliniat, ca în joc. */
const text = (t) => esc(t).replace(/\{([^{}]+)\}/g, "<u>$1</u>").replace(/\[\[([\s\S]+?)\]\]/g, "<i>$1</i>"); // [[fragment]]: text citat (liceu, 0160)

const TOTI = "toti";
const LA_JOCURI = "/teste/gimnaziu/clasa-8/#jocuri";
const CHEIE = "jocuri:punctaje";
const PE_PAGINA = [25, 50, 100, 0]; // 0 = toate
const PROASPETE = 20000;            // ms în care rundele abia aduse nu se mai cer o dată
const ZI = 86400000;
const COLEGI_LA_INCEPUT = 10;

const CAND = [
  { key: "", nume: "Oricând", cine: () => true },
  { key: "azi", nume: "Azi", cine: (r) => new Date(r.cand).toDateString() === new Date().toDateString() },
  { key: "7", nume: "Ultimele 7 zile", cine: (r) => Date.now() - r.cand < 7 * ZI },
  { key: "30", nume: "Ultimele 30 de zile", cine: (r) => Date.now() - r.cand < 30 * ZI },
];

/* Temele sunt ale fiecărui joc: cheia le ține împreună cu el („verbgame:trecut”). O rundă despre un
   singur text studiat are tema „text:oracolul”, iar titlul îl știe baza. */
const cheiaTemei = (r) => `${r.joc}:${r.tema || "toate"}`;
let titluri = {}; // { oracolul: "Oracolul", … }
let opere = new Set(); // textele de liceu, dintre ele
function numeTema(cheie) {
  const joc = cheie.slice(0, cheie.indexOf(":")), tema = cheie.slice(joc.length + 1), j = JOCURI_SALVATE[joc];
  if (tema.startsWith("text:")) return `„${titluri[tema.slice(5)] || tema.slice(5)}”`;
  return tema === "toate" ? j?.toate || "Toate" : j?.teme.find((t) => t.key === tema)?.nume || tema;
}
const numeJoc = (r) => JOCURI_SALVATE[r.joc]?.nume || r.joc;
const numeNivel = (r) => NIVELURI[r.nivel]?.nume || "";

/* prima: direcția la primul clic pe cap (1 = crescător); fără ea, nu se sortează.
   toti: numai în tabelul tuturor. fixa: nu se poate ascunde. */
const COLOANE = [
  { key: "elev", cap: "Elev", toti: true, fixa: true, prima: 1, v: (r) => persoana(r.elev)?.nume || "" },
  { key: "cand", cap: "Când", fixa: true, prima: -1, v: (r) => r.cand },
  { key: "joc", cap: "Jocul", prima: 1, desc: "cu nivelul, la VerbGame, și din ce a jucat", v: (r) => `${numeJoc(r)} ${r.nivel || ""} ${numeTema(cheiaTemei(r))}` },
  { key: "ceas", cap: "Ceas", prima: 1, desc: "cronometrul: cât timp a avut la fiecare întrebare", v: (r) => r.ceas || 9999 },
  { key: "durata", cap: "Durata", prima: 1, desc: "de la prima întrebare la ultimul răspuns", v: (r) => r.durata },
  { key: "corecte", cap: "Corecte", prima: -1, v: (r) => r.corecte },
  { key: "puncte", cap: "Puncte", prima: -1, desc: "numai la VerbGame: după nivel, câte corecte la rând și câte vieți rămase", v: (r) => r.puncte },
  { key: "viteza", cap: "Viteză", prima: -1, desc: "puncte pentru timpul rămas la răspunsurile bune (la FlashGame, scântei); la VerbGame sunt cuprinse și în Puncte", v: (r) => r.viteza },
  { key: "punctaj", cap: "Punctaj", fixa: true, prima: -1, desc: "din 100: cât la sută din rundă a fost corect; cu plus, bonusul de la întrebările speciale din FlashGame", v: (r) => r.punctaj + r.bonus },
  { key: "vezi", cap: "Runda", fixa: true },
];
const IMPLICIT = { sort: "-cand", joc: "", tema: "", cand: "", pePagina: 25, ascunse: [] };

let el = null;              // ecranul, unul singur, mutat dintr-un loc gol în altul
let cine = null;            // ale cui runde arată: un id de cont ori „toti”
let eu = false;             // sunt rundele mele (altfel vorbim despre elev, cu „a ales”)
let S = { ...IMPLICIT, q: "", pagina: 1 };
let runde = null;           // null = încă nu au venit; false = n-au putut veni
let colegi = null;          // rundele cu colegii: un rând de fiecare jucător; null = încă nu au venit; false = n-au putut veni
let colegiToate = false;    // se văd toate, nu numai primele COLEGI_LA_INCEPUT
let puzzle = null;          // { piese, gata }: ce a strâns din rundele fără greșeală; nu la „toți”
let aduseLa = 0;
let bilet = 0;              // ultima cerere; una veche, venită târziu, nu mai desenează
let persoana = () => null;  // id de cont → { nume, html }, dat de hub

/** Locul gol pe care-l lasă hubul. `ale`: id-ul contului, ori nimic = ale tuturor. */
export const punctajeSlot = (ale = TOTI, aleMele = false) =>
  `<div id="cx-punctaje" data-cine="${esc(ale)}"${aleMele ? " data-eu" : ""}></div>`;

/** Hubul cheamă asta după fiecare desen al lui. `cineE`: id de cont → { nume, html }. */
export function mountPunctaje(loc, cineE) {
  if (!loc) return;
  if (!el) {
    el = document.createElement("section");
    el.className = "cx-box pj";
    leagaEvenimente();
  }
  persoana = cineE || (() => null);
  if (cine !== loc.dataset.cine) {
    cine = loc.dataset.cine;
    eu = "eu" in loc.dataset;
    runde = null;
    colegi = null;
    colegiToate = false;
    puzzle = null;
    aduseLa = 0;
    S = stareaTinuta();
    el.innerHTML = cine === TOTI
      ? `<div class="cx-userbar">
          <input type="search" class="cx-input cx-userbar__search pj-cauta" placeholder="Caută un elev…" aria-label="Caută un elev după nume" />
        </div><div class="pj-corp"></div><div class="pj-colegi"></div>`
      : `<div class="pj-corp"></div><div class="pj-colegi"></div>`;
  }
  if (el.parentNode !== loc) loc.replaceChildren(el);
  deseneaza();
  improspateaza();
}

function improspateaza() {
  if (Date.now() - aduseLa > PROASPETE) adu();
}

async function adu() {
  const acesta = ++bilet;
  aduseLa = Date.now();
  const alCui = cine === TOTI ? null : cine;
  const [noi, piese, texte, cuColegii] = await Promise.all([aduRundele(alCui), alCui ? pieseleDe(cine, eu).catch(() => null) : null, aduTextele(), rundeleCuColegii(alCui)]);
  if (acesta !== bilet) return;
  colegi = cuColegii || colegi || false;
  if (!cuColegii) aduseLa = 0; // la următoarea deschidere mai încearcă
  titluri = Object.fromEntries(texte.map((t) => [t.slug, t.titlu]));
  opere = new Set(texte.filter((t) => t.clasa > 8).map((t) => `text:${t.slug}`));
  puzzle = piese || puzzle;
  if (noi) runde = noi;
  else if (!runde) { runde = false; aduseLa = 0; }
  deseneaza();
}

function stareaTinuta() {
  // Pe profilul unui elev, câte 10: sub tabel sunt postările lui.
  if (cine !== TOTI) return { ...IMPLICIT, pePagina: eu ? 25 : 10, q: "", pagina: 1 };
  const s = { ...IMPLICIT, ...(iaLocal(CHEIE, {}) || {}), q: "", pagina: 1 };
  if (!PE_PAGINA.includes(s.pePagina)) s.pePagina = IMPLICIT.pePagina;
  if (!CAND.some((c) => c.key === s.cand)) s.cand = IMPLICIT.cand;
  if (!JOCURI_SALVATE[s.joc]) s.joc = "";
  if (!s.joc || !String(s.tema).startsWith(`${s.joc}:`)) s.tema = "";
  if (!Array.isArray(s.ascunse)) s.ascunse = IMPLICIT.ascunse;
  if (!COLOANE.some((c) => c.prima && c.key === String(s.sort).replace(/^-/, ""))) s.sort = IMPLICIT.sort;
  return s;
}

// ---------- ce se vede ----------

/* Filtrul cerut nu se socotește pe sine: cifrele de pe butoane spun câte runde ar
   rămâne dacă l-ai apăsa, cu celelalte alegeri așa cum sunt. */
function potrivite(faraFiltrul = "", lista = runde) {
  const q = fara(S.q.trim());
  const cand = CAND.find((c) => c.key === S.cand);
  return lista.filter((r) =>
    (faraFiltrul === "joc" || !S.joc || r.joc === S.joc)
    && (faraFiltrul === "tema" || faraFiltrul === "joc" || !S.tema || cheiaTemei(r) === S.tema)
    && (faraFiltrul === "cand" || cand.cine(r))
    && (!q || fara(persoana(r.elev)?.nume || r.nume).includes(q)));
}

function sortate(lista) {
  const dir = S.sort.startsWith("-") ? -1 : 1;
  const { v } = COLOANE.find((c) => c.key === S.sort.replace(/^-/, ""));
  return [...lista].sort((a, b) => {
    const x = v(a), y = v(b);
    if ((x == null) !== (y == null)) return x == null ? 1 : -1; // cele fără cifră, mereu la coadă
    return (typeof x === "string" ? x.localeCompare(y, "ro", { sensitivity: "base" }) : x - y) * dir || b.cand - a.cand;
  });
}

/* Coloanele care au ce arăta: elevul, numai în tabelul tuturor; punctele, numai dacă e
   vreo rundă de VerbGame. */
const coloane = () => COLOANE.filter((c) => (!c.toti || cine === TOTI) && (c.key !== "puncte" || runde.some((r) => r.puncte != null)));

function deseneaza() {
  deseneazaColegii();
  const corp = el.querySelector(".pj-corp");
  if (!runde?.length) { corp.innerHTML = faraRundeHtml(); return; }

  // Tabelul se reface întreg: ce era deschis ori avea focusul se pune la loc.
  const f = corp.contains(document.activeElement) ? document.activeElement.closest("[data-pj]") : null;
  const laLoc = f && `[data-pj="${f.dataset.pj}"]${f.dataset.v == null ? "" : `[data-v="${CSS.escape(f.dataset.v)}"]`}`;
  const coloaneDeschise = corp.querySelector(".ct-coloane")?.open;

  const lista = sortate(potrivite());
  const pe = S.pePagina || Math.max(1, lista.length);
  const pagini = Math.max(1, Math.ceil(lista.length / pe));
  S.pagina = Math.min(Math.max(1, S.pagina), pagini);
  const de = (S.pagina - 1) * pe;
  const felie = lista.slice(de, de + pe);
  const col = coloane().filter((c) => c.fixa || !S.ascunse.includes(c.key));

  corp.innerHTML = `${cifreHtml(lista)}
    ${filtreHtml()}
    <div class="ct-wrap"><table class="ct-tab pj-tab">
      <thead><tr>${col.map(capHtml).join("")}</tr></thead>
      <tbody>${felie.map((r) => `<tr>${col.map((c, i) => celula(c.key, r, i === 0)).join("")}</tr>`).join("")
        || `<tr><td class="ct-gol" colspan="${col.length}">Nicio rundă nu se potrivește.
            <button type="button" class="btn-mini" data-pj="goleste">Arată-le pe toate</button></td></tr>`}</tbody>
    </table></div>
    ${josHtml(lista.length, de, felie.length, pagini)}`;

  if (coloaneDeschise) corp.querySelector(".ct-coloane").open = true;
  if (laLoc) corp.querySelector(laLoc)?.focus({ preventScroll: true });
}

// ---------- rundele cu colegii ----------

/* Un rând: la un elev, runda lui; la profesor, runda întreagă, cu toți jucătorii ei (`ei`, în ordinea locurilor). */
function rundeDeColegi() {
  const alese = potrivite("", colegi);
  if (cine !== TOTI) return alese;
  const tot = new Map();
  for (const r of colegi) (tot.get(r.id) || tot.set(r.id, []).get(r.id)).push(r);
  return [...new Set(alese.map((r) => r.id))].map((id) => {
    const ei = tot.get(id).sort((a, b) => a.locul - b.locul || b.corecte - a.corecte);
    return { ...ei[0], ei, medie: ei.reduce((s, r) => s + r.corecte, 0) / ei.length };
  });
}
const numeleLui = (r) => persoana(r.elev)?.nume || r.nume || "Un elev";
const cifra = (n) => n.toLocaleString("ro-RO", { maximumFractionDigits: 1 });
const jocHtml = (r) => `${esc(numeJoc(r))}<small>${esc(numeTema(cheiaTemei(r)))}</small>`;

function deseneazaColegii() {
  const loc = el.querySelector(".pj-colegi");
  const titlu = `<h3 class="pj-colegi__t">Rundele cu colegii</h3>`;
  if (colegi === false) { loc.innerHTML = `${titlu}<p class="pj-gol">N-am putut aduce rundele cu colegii. <button type="button" class="btn-mini" data-pj="reia">Încearcă din nou</button></p>`; return; }
  if (!colegi?.length) { loc.replaceChildren(); return; }
  const toate = rundeDeColegi(), lista = colegiToate ? toate : toate.slice(0, COLEGI_LA_INCEPUT), clasa = cine === TOTI;
  const cap = clasa ? ["Când", "Jocul", "Au jucat", "Locul 1", "Corecte, în medie", "Runda"] : ["Când", "Jocul", "Locul", "Corecte", "Puncte", "Runda"];
  const rand = (r) => {
    const locul1 = clasa ? r.ei.filter((x) => x.locul === 1).map(numeleLui) : [];
    const celule = clasa
      ? [String(r.ei.length), `${esc(locul1.slice(0, 2).join(", "))}${locul1.length > 2 ? ` și încă ${locul1.length - 2}` : ""}<small>${countNoun(r.ei[0].puncte, "punct", "puncte")}</small>`, [`${cifra(r.medie)} din ${r.total}`]]
      : [`${r.locul === 1 ? "<b>1</b>" : r.locul} din ${r.jucatori}`, [`${r.corecte} din ${r.total}`], String(r.puncte)]; // în paranteze drepte: corectele, ascunse pe telefon
    return `<tr><th scope="row" class="pj-c-cand"><span title="${esc(dataLunga(r.cand))}">${esc(timeAgo(r.cand))}</span></th><td class="pj-c-joc">${jocHtml(r)}</td>
      ${celule.map((c) => `<td${Array.isArray(c) ? ` class="pj-c-corecte"` : ""}>${c}</td>`).join("")}
      <td class="pj-c-vezi"><button type="button" class="btn-mini" data-pj="vezi-colegi" data-v="${esc(r.id)}">Vezi</button></td></tr>`;
  };
  loc.innerHTML = `${titlu}
    <div class="ct-wrap"><table class="ct-tab pj-tab pj-tab--colegi">
      <thead><tr>${cap.map((c) => `<th scope="col"${/^Corecte/.test(c) ? ` class="pj-c-corecte"` : ""}>${c}</th>`).join("")}</tr></thead>
      <tbody>${lista.map(rand).join("") || `<tr><td class="ct-gol" colspan="${cap.length}">Nicio rundă cu colegii nu se potrivește.</td></tr>`}</tbody>
    </table></div>
    ${lista.length < toate.length ? `<p class="pj-colegi__mai"><button type="button" class="btn-mini" data-pj="toate-colegi">Arată-le pe toate (${toate.length})</button></p>` : ""}`;
}

/* La elev, răspunsurile lui; la profesor, întâi clasamentul rundei, apoi răspunsurile celui ales. */
function arataRundaColegilor(r) {
  const unde = [numeJoc(r), numeTema(cheiaTemei(r)), r.ceas ? `${countNoun(r.ceas, "secundă", "secunde")} de întrebare` : "", dataLunga(r.cand)].filter(Boolean).join(" · ");
  const raspunsurile = async (dlg, om, inapoi = "") => {
    const corp = dlg.querySelector(".pj-dlg__corp"), bilet = (dlg.dataset.om = om.elev);
    corp.innerHTML = `${inapoi}<p class="pj-gol">Se aduc răspunsurile…</p>`;
    corp.scrollTop = 0;
    const lista = await revedeCamera(om.camera, om.runda, eu ? null : om.elev);
    if (!dlg.isConnected || dlg.dataset.om !== bilet) return;
    corp.innerHTML = inapoi + (!lista ? `<p class="pj-gol">N-am putut aduce răspunsurile. Închide și mai încearcă o dată.</p>`
      : !lista.length ? `<p class="pj-gol">Răspunsurile din runda aceasta nu s-au păstrat: se țin minte de la 25 decembrie 2026 încoace.</p>`
      : intrebarileHtml(lista, om.joc === "verbgame" ? verbHtml : intrebareHtml));
  };
  const cifrele = (x) => `locul ${x.locul} din ${x.jucatori}, ${x.corecte} din ${x.total} corecte, ${countNoun(x.puncte, "punct", "puncte")}`;
  if (cine !== TOTI) {
    const spus = cifrele(r);
    const dlg = fereastra(eu ? spus[0].toUpperCase() + spus.slice(1) : `${numeleLui(r)}: ${spus}`, unde);
    return void raspunsurile(dlg, r);
  }
  const dlg = fereastra(`Runda cu colegii: ${countNoun(r.ei.length, "elev", "elevi")}`, unde);
  const clasament = () => {
    delete dlg.dataset.om;
    dlg.querySelector(".pj-dlg__corp").innerHTML = `<table class="ct-tab pj-tab pj-clasament"><thead><tr><th scope="col">Locul</th><th scope="col">Elev</th><th scope="col">Corecte</th><th scope="col">Puncte</th><th scope="col">Răspunsuri</th></tr></thead>
      <tbody>${r.ei.map((x, i) => `<tr><td>${x.locul}</td><th scope="row">${persoana(x.elev)?.html || esc(numeleLui(x))}</th><td>${x.corecte} din ${x.total}</td><td>${x.puncte}</td>
        <td><button type="button" class="btn-mini" data-om="${i}">Vezi</button></td></tr>`).join("")}</tbody></table>`;
  };
  dlg.addEventListener("click", (e) => {
    const b = e.target.closest("[data-om], [data-clasament]");
    if (!b) return;
    const x = r.ei[Number(b.dataset.om)];
    if (!x) return clasament();
    raspunsurile(dlg, x, `<p class="pj-dlg__inapoi"><button type="button" class="btn-mini" data-clasament>← Clasamentul</button> <b>${esc(numeleLui(x))}</b>: ${cifrele(x)}</p>`);
  });
  clasament();
}

function faraRundeHtml() {
  if (runde === null) return eu ? asteptare("Se aduc punctajele…") : `<p class="pj-gol">Se aduc punctajele…</p>`;
  if (!runde) return `<p class="pj-gol">N-am putut aduce punctajele. <button type="button" class="btn-mini" data-pj="reia">Încearcă din nou</button></p>`;
  const singur = colegi?.length ? " de unul singur" : ""; // mai jos sunt cele cu colegii
  if (eu) {
    return `<p class="pj-gol">Încă nicio rundă terminată${singur}. Joacă una, iar punctajul apare aici.</p>
      <p class="pj-gol"><a class="btn btn--primary btn--sm" href="${LA_JOCURI}">Joacă</a></p>`;
  }
  return `<p class="pj-gol">${cine === TOTI ? `Niciun elev n-a terminat încă o rundă${singur}.` : `N-a terminat încă nicio rundă${singur}.`}</p>`;
}

/* Albumul se deschide lângă jocul din ultima rundă: poveștile lui sunt pe nivelul acelui joc. */
const deLiceu = (r) => r?.joc === "flashgame" && (opere.has(r.tema) || TEME_FLASH_12.some((t) => t.key === r.tema));

function pieseHtml() {
  const t = puzzle.piese === 1 ? "piesă în album" : "piese în album";
  return (eu ? `<a href="/teste/${deLiceu(runde?.[0]) ? "liceu/clasa-12" : "gimnaziu/clasa-8"}/#album">${t}</a>` : t) + (puzzle.gata ? `, ${countNoun(puzzle.gata, "imagine întreagă", "imagini întregi")}` : "");
}

/* Cifrele sunt ale rundelor care se văd: alegi o temă ori cauți un elev, se schimbă. */
function cifreHtml(lista) {
  const n = lista.length;
  const medie = n ? Math.round(lista.reduce((a, r) => a + r.punctaj, 0) / n) : "—";
  const elevi = new Set(lista.map((r) => r.elev)).size;
  // Numai VerbGame pe ecran: recordul e în puncte, cum îl știe elevul din joc.
  const puncte = n > 0 && lista.every((r) => r.puncte != null), cuBonus = !puncte && lista.some((r) => r.bonus);
  const cifre = [
    [n, n === 1 ? "rundă terminată" : "runde terminate"],
    cine === TOTI ? [elevi, elevi === 1 ? "elev" : "elevi"] : null,
    [medie, "media, din 100"],
    cine === TOTI ? null : [n ? Math.max(...lista.map((r) => (puncte ? r.puncte : r.punctaj + r.bonus + (r.joc === "flashgame" ? r.viteza : 0)))) : "—",
      puncte ? "recordul, în puncte" : cuBonus || lista.some((r) => r.viteza) ? "recordul, cu bonus și scântei" : "recordul, din 100"],
    // Pe ale lui, elevul ajunge de aici la albumul cu piese.
    puzzle?.piese ? [puzzle.piese, pieseHtml()] : null,
  ].filter(Boolean);
  return `<ul class="pj-cifre">${cifre.map(([c, ce]) => `<li><b>${c}</b><span>${ce}</span></li>`).join("")}</ul>`;
}

function pastile(ce, optiuni, eticheta) {
  return `<div class="ct-filtre" role="group" aria-label="${eticheta}">${optiuni.map((o) =>
    `<button type="button" class="cx-fchip${o.on ? " on" : ""}" aria-pressed="${o.on}" data-pj="${ce}" data-v="${esc(o.v)}">${esc(o.nume)}<b class="ct-n">${o.n}</b></button>`).join("")}</div>`;
}

function filtreHtml() {
  const dupaJoc = potrivite("joc"), dupaTema = potrivite("tema");
  const jocuri = Object.keys(JOCURI_SALVATE).filter((k) => runde.some((r) => r.joc === k));
  const pJocuri = jocuri.length < 2 ? "" : pastile("joc", [
    { v: "", nume: "Toate jocurile", n: dupaJoc.length, on: !S.joc },
    ...jocuri.map((k) => ({ v: k, nume: JOCURI_SALVATE[k].nume, n: dupaJoc.filter((r) => r.joc === k).length, on: S.joc === k })),
  ], "Din ce joc");
  // Temele sunt ale unui singur joc: apar când e ales, ori când e singurul jucat.
  const joc = S.joc || (jocuri.length === 1 ? jocuri[0] : "");
  const aleLui = new Set(joc ? runde.filter((r) => r.joc === joc).map(cheiaTemei) : []);
  const teme = !joc ? [] : [...JOCURI_SALVATE[joc].teme.map((t) => `${joc}:${t.key || "toate"}`).filter((k) => aleLui.has(k)),
    ...[...aleLui].filter((k) => k.startsWith(`${joc}:text:`)).sort((a, b) => numeTema(a).localeCompare(numeTema(b), "ro"))];
  const pTeme = teme.length < 2 ? "" : pastile("tema", [
    { v: "", nume: "Toate rundele", n: dupaTema.length, on: !S.tema },
    ...teme.map((k) => ({ v: k, nume: numeTema(k), n: dupaTema.filter((r) => cheiaTemei(r) === k).length, on: S.tema === k })),
  ], "Din ce temă");
  if (cine !== TOTI) return pJocuri + pTeme;
  const dupaCand = potrivite("cand");
  return pastile("cand", CAND.map((c) => ({ v: c.key, nume: c.nume, n: dupaCand.filter(c.cine).length, on: S.cand === c.key })), "De când") + pJocuri + pTeme;
}

function capHtml(c) {
  const titlu = c.desc ? ` title="${esc(c.desc)}"` : "";
  if (!c.prima) return `<th scope="col" class="pj-c-${c.key}"${titlu}>${esc(c.cap)}</th>`;
  const on = S.sort.replace(/^-/, "") === c.key, jos = S.sort.startsWith("-");
  return `<th scope="col" class="pj-c-${c.key}"${on ? ` aria-sort="${jos ? "descending" : "ascending"}"` : ""}${titlu}>
    <button type="button" class="ct-sort${on ? " on" : ""}" data-pj="sorteaza" data-v="${c.key}">${esc(c.cap)}<span class="ct-sageata" aria-hidden="true">${on ? (jos ? "↓" : "↑") : "↕"}</span></button></th>`;
}

function celula(key, r, capDeRand) {
  const cuprins = {
    elev: () => persoana(r.elev)?.html || "…",
    cand: () => `<span title="${esc(dataLunga(r.cand))}">${esc(timeAgo(r.cand))}</span>`,
    joc: () => `${esc([numeJoc(r), numeNivel(r)].filter(Boolean).join(" · "))}<small>${esc(numeTema(cheiaTemei(r)))}</small>`,
    ceas: () => (r.ceas ? `${r.ceas} s` : "fără"),
    durata: () => durata(r.durata),
    corecte: () => `${r.corecte} din ${r.total}`,
    puncte: () => r.puncte ?? "—",
    viteza: () => (r.viteza ? `+${r.viteza}` : "—"),
    punctaj: () => `<b>${r.punctaj}</b>${r.bonus ? `<small>+${r.bonus} bonus</small>` : ""}`,
    vezi: () => `<button type="button" class="btn-mini" data-pj="vezi" data-v="${r.id}">Vezi</button>`,
  }[key]();
  return capDeRand ? `<th scope="row" class="pj-c-${key}">${cuprins}</th>` : `<td class="pj-c-${key}">${cuprins}</td>`;
}

const dataLunga = (ms) => new Date(ms).toLocaleString("ro-RO",
  { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** 48 s; 2 min 14 s; 1 h 3 min. */
function durata(ms) {
  const s = Math.round(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60);
  if (!m) return `${s} s`;
  if (!h) return s % 60 ? `${m} min ${s % 60} s` : `${m} min`;
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}

function josHtml(n, de, cate, pagini) {
  const interval = n ? `${de + 1}–${de + cate} din ${countNoun(n, "rundă", "runde")}` : "";
  const pager = pagini < 2 ? "" : `<span class="cx-pager">
      <button type="button" class="btn-mini" data-pj="pagina" data-v="-1" aria-label="Pagina de dinainte"${S.pagina === 1 ? " disabled" : ""}>‹</button>
      <span>pagina ${S.pagina} din ${pagini}</span>
      <button type="button" class="btn-mini" data-pj="pagina" data-v="1" aria-label="Pagina următoare"${S.pagina === pagini ? " disabled" : ""}>›</button></span>`;
  const dreapta = cine !== TOTI ? (eu ? `<a class="btn btn--primary btn--sm" href="${LA_JOCURI}">Joacă o rundă</a>` : "") : `
    <label class="ct-pp">Pe pagină <select class="cx-input ct-select" data-pj="pe-pagina">${PE_PAGINA.map((x) =>
      `<option value="${x}"${x === S.pePagina ? " selected" : ""}>${x || "toate"}</option>`).join("")}</select></label>
    <details class="ct-coloane pj-coloane"><summary class="btn-mini">Coloane</summary>
      <div class="ct-coloane__lista" role="group" aria-label="Coloanele tabelului">${coloane().filter((c) => !c.fixa).map((c) =>
        `<label class="ct-col"><input type="checkbox" data-pj="coloana" data-v="${c.key}"${S.ascunse.includes(c.key) ? "" : " checked"} /><span>${esc(c.cap)}</span></label>`).join("")}</div>
    </details>`;
  return `<div class="ct-jos"><span>${interval}</span><span class="ct-jos__dr">${pager}${dreapta}</span></div>`;
}

// ---------- o rundă, recitită ----------

/* Fereastra unei runde: titlul și rândul de sub el, ca text; cuprinsul se pune după ce vine din bază. */
function fereastra(titlu, sub) {
  const dlg = document.createElement("dialog");
  dlg.className = "pj-dlg";
  dlg.innerHTML = `<header class="pj-dlg__cap">
      <div><h2>${esc(titlu)}</h2><p>${esc(sub)}</p></div>
      <button type="button" class="pj-dlg__x" data-inchide aria-label="Închide">×</button>
    </header>
    <div class="pj-dlg__corp" tabindex="0"></div>`;
  document.body.appendChild(dlg);
  // „Înapoi” pe telefon schimbă ecranul de dedesubt: fereastra nu rămâne peste el.
  const inchide = () => dlg.close();
  window.addEventListener("hashchange", inchide);
  dlg.addEventListener("close", () => { window.removeEventListener("hashchange", inchide); dlg.remove(); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-inchide]")) dlg.close(); });
  dlg.showModal();
  return dlg;
}

async function arataRunda(r) {
  const numele = eu ? "" : persoana(r.elev)?.nume || "", verbe = r.joc === "verbgame";
  const dlg = fereastra(
    `${numele ? `${numele}: ` : ""}${verbe ? `${countNoun(r.puncte, "punct", "puncte")}, ` : ""}${r.punctaj} din 100${r.bonus ? `, ${r.bonus} bonus` : ""}${r.viteza ? `, ${verbe ? `${r.viteza} din viteză` : countNoun(r.viteza, "scânteie", "scântei")}` : ""}`,
    [numeJoc(r), numeNivel(r), numeTema(cheiaTemei(r)), dataLunga(r.cand), durata(r.durata),
      verbe ? (r.vieti ? countNoun(r.vieti, "viață rămasă", "vieți rămase") : "fără vieți la sfârșit") : ""].filter(Boolean).join(" · "));
  dlg.querySelector(".pj-dlg__corp").innerHTML = `<p class="pj-gol">Se aduc ${verbe ? "verbele" : "întrebările"}…</p>`;
  const intrebari = await revedeRunda(r);
  if (!dlg.isConnected) return;
  dlg.querySelector(".pj-dlg__corp").innerHTML = intrebari
    ? intrebarileHtml(intrebari, verbe ? verbHtml : intrebareHtml)
    : `<p class="pj-gol">N-am putut aduce runda. Închide și mai încearcă o dată.</p>`;
}

function intrebarileHtml(lista, unaHtml) {
  const gresite = lista.filter((q) => !q.bun), corecte = lista.filter((q) => q.bun);
  return `${gresite.length ? `<h3>${eu ? "De reținut" : "Greșite"} (${gresite.length})</h3><ul>${gresite.map(unaHtml).join("")}</ul>` : ""}
    ${corecte.length ? `<details${gresite.length ? "" : " open"}><summary><h3>Corecte (${corecte.length})</h3></summary><ul>${corecte.map(unaHtml).join("")}</ul></details>` : ""}`;
}

function intrebareHtml(q) {
  const completare = q.tip === "completare";
  const enunt = completare
    ? text(q.enunt).replace("___", () => `<b class="pj-cuvant">${esc(q.raspuns)}</b>`)
    : text(q.enunt);
  const facut = `${eu ? "Ai" : "A"} ${{ completare: "scris", intrus: "eliminat" }[q.tip] || "ales"}`;
  return `<li class="pj-q ${q.bun ? "ok" : "no"}">
      ${q.special ? `<p class="pj-q__sp">★ Specială${q.p != null ? (q.bun ? ", cu puncte duble" : "") : q.bun ? ", cu bonus" : ": punctajul n-a scăzut"}</p>` : ""}
      <p class="pj-q__e">${enunt}</p>
      ${completare ? "" : `<p>${q.tip === "intrus" ? "Intrusul" : q.tip === "adevarat" ? "Răspunsul" : "Corect"}: <b>${text(q.raspuns)}</b></p>`}
      ${q.bun ? "" : `<p class="pj-q__ales">${q.ales ? `${facut}: ${text(q.ales)}` : `N-${eu ? "ai" : "a"} răspuns la timp.`}</p>`}
      ${q.explicatie ? `<p class="pj-q__de-ce">${text(q.explicatie)}</p>` : ""}
      ${timpHtml(q, "scântei")}
      ${puteriHtml(q, completare ? `a doua încercare, după „${esc(String(q.ps))}”` : "a doua încercare")}
    </li>`;
}

/* Puterile de la un răspuns (0155): ce a folosit (50:50, timpul înghețat, scutul) și ce a câștigat. */
const PUTERI = { j: "50:50", t: "Timp înghețat", s: "Scut" };
function puteriHtml(q, scut) {
  const p = [];
  if (q.pj) p.push(`<span>${PUTERI.j}</span>`);
  if (q.pt != null) p.push(`<span>${PUTERI.t}, ${Math.max(1, Math.round(q.pt / 1000))} s</span>`);
  if (q.ps) p.push(`<span>${PUTERI.s}: ${scut}</span>`);
  if (q.pc) p.push(`<span class="pc">${eu ? "Ai" : "A"} câștigat: ${PUTERI[q.pc]}</span>`);
  return p.length ? `<p class="pj-q__puteri">${p.join("")}</p>` : "";
}

/* Cât a durat răspunsul și ce a adus timpul rămas; într-o rundă cu colegii (`p`), punctele lui, cu partea vitezei. */
const timpHtml = (q, ce) => (q.ms == null ? "" : `<p class="pj-q__timp">Răspuns în ${cifra(q.ms / 1000)} s${q.p ? puncteleColegilor(q) : q.z ? `: +${q.z} ${ce}` : ""}</p>`);
function puncteleColegilor(q) {
  const baza = q.special || q.aur ? 100 : 50, p = `${q.p > 0 ? "+" : "−"}${countNoun(Math.abs(q.p), "punct", "puncte")}`;
  return q.bun && q.p >= baza ? `: ${p} (${baza} pentru răspuns, ${q.p - baza} pentru viteză)` : `: ${p}`;
}

/* Un verb din VerbGame: forma, numele ei și, dacă a greșit, ce a ales. La verbul de aur
   se alegea forma, la celelalte numele. */
function verbHtml(q) {
  if (q.af) { // „Adevărat sau fals” (0180)
    return `<li class="pj-q ${q.bun ? "ok" : "no"}">
      <p>${esc(q.af.enunt)}</p>
      <p>Afirmația este <b>${q.af.adevarat ? "adevărată" : "falsă"}</b>.</p>
      ${q.bun ? "" : `${q.ales ? "" : `<p class="pj-q__ales">N-${eu ? "ai" : "a"} răspuns la timp.</p>`}<p class="pj-q__de-ce">${esc(q.af.deCe || "")}</p>`}
      ${timpHtml(q, "viteză")}
      ${puteriHtml(q, "viața și șirul au rămas")}
    </li>`;
  }
  const [pron, verb] = cuPronume(q.forma), facut = eu ? "Ai ales" : "A ales";
  const ales = !q.ales ? `N-${eu ? "ai" : "a"} răspuns la timp.`
    : q.aur ? `${facut} „${esc(q.ales.forma)}”: ${esc(numeleFormei(q.ales.cod))}.`
      : `${facut} ${esc(numeleFormei(q.ales.cod))}: ar fi fost „${esc(q.ales.forma)}”.`;
  return `<li class="pj-q ${q.bun ? "ok" : "no"}">
      <p>${pron ? `${pron} ` : ""}<b>${esc(verb)}</b>${q.aur ? ` <span title="Verbul de aur: se dădea numele și se alegea forma">★</span>` : ""} · ${esc(numeleFormei(q.cod))}</p>
      ${q.bun ? "" : `<p class="pj-q__ales">${ales}</p><p class="pj-q__de-ce">${esc(TIMPURI[timpul(q.cod)].regula)}</p>${notaProfHtml(q)}`}
      ${timpHtml(q, "viteză")}
      ${puteriHtml(q, "viața și șirul au rămas")}
    </li>`;
}

/* Nota profesorului la formă (0159), ca la „De reținut” din joc: cerința de la întrebare (nu și la verbul de
   aur, unde nu s-a văzut) și explicația. Textul lui se arată ca text, cu rândurile lui, iar cuvintele legate
   cu cratimă („naște-mă”) nu se rup la cratimă (cele foarte lungi, da: altfel ar ieși din ecranul îngust). */
const legate = (h) => h.replace(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)+/gu, (w) => (w.length <= 24 ? `<span class="pj-cratima">${w}</span>` : w));
function notaProfHtml(q) {
  const cer = !q.aur && typeof q.cerinta === "string" ? q.cerinta.trim() : "", exp = typeof q.explicatie === "string" ? q.explicatie.trim() : "";
  if (!cer && !exp) return "";
  return `<div class="pj-q__nota" role="note">${cer ? `<p class="pj-q__cer"><b>Cerința:</b> ${legate(esc(cer))}</p>` : ""}${exp ? `<p class="pj-q__exp">${legate(esc(exp))}</p>` : ""}</div>`;
}

// ---------- evenimente ----------

function alege(campuri) {
  Object.assign(S, { pagina: 1 }, campuri);
  if (cine === TOTI) {
    const { sort, joc, tema, cand, pePagina, ascunse } = S;
    punLocal(CHEIE, { sort, joc, tema, cand, pePagina, ascunse });
  }
  deseneaza();
}

function leagaEvenimente() {
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pj]");
    if (!b) return;
    const v = b.dataset.v;
    switch (b.dataset.pj) {
      case "joc": return alege({ joc: v, tema: "" });
      case "tema": return alege({ tema: v, joc: v ? v.split(":")[0] : S.joc });
      case "cand": return alege({ cand: v });
      case "sorteaza": {
        const c = COLOANE.find((x) => x.key === v);
        if (S.sort.replace(/^-/, "") === v) return alege({ sort: S.sort.startsWith("-") ? v : `-${v}` });
        return alege({ sort: c.prima === -1 ? `-${v}` : v });
      }
      case "pagina": S.pagina += Number(v); return deseneaza();
      case "goleste": {
        const c = el.querySelector(".pj-cauta");
        if (c) c.value = "";
        return alege({ joc: "", tema: "", cand: "", q: "" });
      }
      case "reia": runde = null; deseneaza(); return void adu();
      case "toate-colegi": colegiToate = true; return deseneazaColegii();
      case "vezi-colegi": { const r = rundeDeColegi().find((x) => x.id === v); return void (r && arataRundaColegilor(r)); }
      case "vezi": { const r = runde.find((x) => x.id === v); return void (r && arataRunda(r)); }
      default: return;
    }
  });
  el.addEventListener("change", (e) => {
    const { pj, v } = e.target.dataset;
    if (pj === "pe-pagina") return alege({ pePagina: Number(e.target.value) });
    if (pj === "coloana") {
      const rest = S.ascunse.filter((k) => k !== v);
      alege({ ascunse: e.target.checked ? rest : [...rest, v] });
    }
  });
  el.addEventListener("input", (e) => {
    if (!e.target.matches(".pj-cauta")) return;
    S.q = e.target.value;
    S.pagina = 1;
    if (runde) deseneaza();
  });
  // „Coloane” se închide la un clic în altă parte, ca orice meniu.
  document.addEventListener("click", (e) => {
    const d = el.querySelector(".pj-coloane[open]");
    if (d && !d.contains(e.target)) d.open = false;
  });
  // A jucat în altă filă și s-a întors aici: runda nouă apare singură.
  window.addEventListener("focus", () => { if (el.isConnected) improspateaza(); });
}
