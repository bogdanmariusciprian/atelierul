// =========================================================
// Pagina Lecții: domeniile în stânga, lecțiile domeniului ales în dreapta.
//
// În dreapta stau ÎNTÂI lecțiile gata, ca listă de deschis, iar DEDESUBT,
// separat și mai discret, cele încă în pregătire (doar titlurile). Așa se
// vede dintr-o privire ce se poate citi acum. Pagina se derulează normal;
// lista de domenii rămâne lipită sus cât derulezi.
//
// Datele vin din modulele comune (DRY): domenii + lecții. Lecțiile PDF,
// cele scrise de elevi, semnul „BAC" și filele stau în bază și se aduc o
// dată pe pagină; când vin, pagina se redesenează.
// =========================================================
import { LESSON_DOMAINS } from "../../shared/scripts/domains.js";
import { LESSONS } from "../../shared/scripts/lessons-index.js";
import { isLessonDone, mergeServerProgress } from "./lesson-progress.js";
import { fetchMyLessonProgress } from "../../shared/scripts/forum-repo.js";
import { isAdmin, isLoggedIn } from "../../shared/scripts/session.js";
import { publishedLessons } from "../../shared/scripts/lesson-proposals-repo.js";
import { bacSlugs, puneBac } from "../../shared/scripts/lesson-badges-repo.js";
import {
  fileSiEtichete, adaugaFila, redenumesteFila, stergeFila, puneEticheta,
} from "../../shared/scripts/lesson-tabs-repo.js";
import { lectiiPdf, urcaPdf, inlocuiestePdf, stergePdf } from "../../shared/scripts/lesson-pdf-repo.js";

let _progressSynced = false; // starea de pe server se aduce o dată pe pagină

/* Ce cuprinde fiecare domeniu, într-o frază: sub titlul domeniului, ca
   elevul să știe unde a intrat înainte să citească lista. */
const DESPRE = {
  morfologie: "Părțile de vorbire: ce sunt, cum își schimbă forma și cum le recunoști în text.",
  vocabular: "Cuvintele și sensurile lor: cum se formează, de unde vin și cum se leagă între ele.",
  fonetica: "Sunetele limbii române: vocale, consoane, silabe, accent și scrierea corectă.",
  "sintaxa-frazei": "Cum se leagă propozițiile într-o frază și cum o analizezi pas cu pas.",
  redactare: "Cum scrii un text bun: argumentare, descriere, rezumat, caracterizare, eseu.",
  lectura: "Cum citești și înțelegi un text, de la ideea principală la figurile de stil.",
  "literatura-liceu": "Opere și curente literare pentru liceu și pentru bacalaureat.",
};

/* LECȚIILE SCRISE DE ELEVI (0089) stau în bază, nu în catalogul din cod: se
   publică din panou, fără commit, deci codul n-are de unde le ști. Se aduc o
   dată pe pagină și se așază la coada domeniului lor, după lecțiile tale. */
let _propuseAduse = false;
let _propuse = [];

/* SEMNUL „BAC" (0103) stă tot în bază: îl pune Marius din pagină, cu
   comutatorul de lângă fiecare lecție, fără commit. Comutatorul apare doar în
   domeniile de aici; semnul pus se vede la oricine. */
const DOMENII_BAC = ["literatura-liceu"];
let _bacAdus = false;
let _bac = new Set();

/* FILELE DIN PANOU (0104): „Toate", apoi filele domeniului („Curente
   literare", „Opere", câte mai pune Marius). O lecție stă în oricâte file,
   după eticheta pusă de el din pagină. Eticheta NU se vede lângă titlu: e
   doar locul în care se găsește lecția. */
const DOMENII_CU_FILE = ["literatura-liceu"];
let _fileAduse = false;
let _file = [];                    // [{ id, domeniu, nume, ordine }], în ordine
let _etichete = new Map();         // fila_id → Set de slug-uri
const _filaActiva = new Map();     // domeniu → id-ul filei ori "toate"
let _editez = null;                // { domeniu, id } cât adminul scrie un nume (id null = filă nouă)
let _eroareFila = "";

/* LECȚIILE PDF (0105): urcate de Marius din panou, doar la Literatură (liceu).
   Se deschid pe pagina-șablon `lectii/pdf/#adresa`. */
const DOMENII_PDF = ["literatura-liceu"];
let _pdfAduse = false;
let _pdf = [];                     // rândurile din `lectii_pdf`
let _formPdf = null;               // domeniul în care e deschis formularul de urcare

let _cautareLegata = false;        // căutarea stă în antet, deci se leagă o singură dată

const fileleDomeniului = (domeniu) => _file.filter((f) => f.domeniu === domeniu);
const inFila = (filaId, lesson) => !!lesson.slug && !!_etichete.get(filaId)?.has(lesson.slug);

/** Fila deschisă într-un domeniu; „toate" dacă fila aleasă nu mai există. */
function filaActiva(domeniu) {
  const id = _filaActiva.get(domeniu) || "toate";
  return id === "toate" || _file.some((f) => f.id === id) ? id : "toate";
}

const scapa = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** O lecție se poate deschide: are pagină. Celelalte sunt doar plănuite. */
const eGata = (l) => !!(l.ready && l.href);

/** Cuvântul de după număr: „1 lecție", „7 lecții", „20 de lecții". */
const lectiiDupa = (n) =>
  n === 1 ? "lecție" : `${n % 100 >= 20 || (n > 0 && n % 100 === 0) ? "de " : ""}lecții`;

/** Elevul are progres de arătat; vizitatorul n-are încă, profesorul nu joacă. */
const arataProgres = () => isLoggedIn() && !isAdmin();
const terminata = (l) => !!l.slug && isLessonDone(l.slug);

const semnulBac = () =>
  `<span class="lx-semn lx-semn--bac" title="Lecție pentru bacalaureat">BAC</span>`;

const BIFA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`;
const SAGEATA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;

/* Fișele PDF stau în ordine alfabetică, nu în ordinea urcării. Cu `numeric`,
   „L. 9" vine înaintea lui „L. 10", ca la numere, nu ca la litere. */
const alfabetic = (a, b) => a.titlu.localeCompare(b.titlu, "ro", { numeric: true, sensitivity: "base" });

/** Catalogul din cod, lecțiile PDF și lecțiile publicate de elevi, în aceeași formă. */
function toateLectiile() {
  const pdf = [..._pdf].sort(alfabetic).map((p) => ({
    domain: p.domeniu,
    slug: p.slug,
    title: p.titlu,
    href: `lectii/pdf/#${p.slug}`,
    summary: p.rezumat || "",
    ready: true,
    pdf: p,
  }));
  return [...LESSONS, ...pdf, ..._propuse.map((l) => ({
    domain: l.domain,
    slug: `propusa-${l.slug}`,
    title: l.title,
    href: `lectii/propuse/#${l.slug}`,
    summary: "",
    ready: true,
    deElev: true,
  }))];
}

/** Uneltele adminului, la capătul rândului: etichetele (0104), „BAC", PDF-ul. */
function uneltaAdmin(lesson, bac) {
  if (!lesson.slug || !isAdmin()) return "";
  const etichete = DOMENII_CU_FILE.includes(lesson.domain)
    ? fileleDomeniului(lesson.domain).map((f) => {
        const pus = inFila(f.id, lesson);
        return `<button class="lx-admin__fila${pus ? " is-on" : ""}" type="button"
                        data-fila="${f.id}" data-slug="${lesson.slug}" aria-pressed="${pus}"
                        title="${pus ? "Scoate din fila" : "Pune în fila"} „${scapa(f.nume)}”">${scapa(f.nume)}</button>`;
      }).join("")
    : "";
  const comutator = DOMENII_BAC.includes(lesson.domain)
    ? `<button class="lx-admin__bac${bac ? " is-on" : ""}" type="button"
               data-bac="${lesson.slug}" aria-pressed="${bac}"
               title="${bac ? "Scoate semnul BAC" : "Pune semnul BAC"}">BAC</button>`
    : "";
  const pdf = lesson.pdf
    ? `<button class="lx-admin__pdf" type="button" data-inlocuieste="${lesson.slug}"
               title="Pune alt PDF în locul acestuia">înlocuiește</button>
       <button class="lx-admin__pdf lx-admin__pdf--sterge" type="button"
               data-sterge-pdf="${lesson.slug}" title="Șterge lecția">șterge</button>`
    : "";
  return etichete || comutator || pdf
    ? `<span class="lx-admin">${etichete}${comutator}${pdf}</span>`
    : "";
}

/**
 * Un rând din lista lecțiilor gata: numărul (ori bifa, dacă ai terminat-o),
 * titlul, o frază despre ce cuprinde, semnele ei (tablă, PDF, elev, BAC)
 * și, în dreapta, ce se întâmplă la clic.
 */
function randMarkup(lesson, index, basePath) {
  const bac = !!lesson.slug && _bac.has(lesson.slug);
  const facut = arataProgres() && terminata(lesson);
  /* Semnele sunt cuvinte, nu iconițe de ghicit: „Tablă interactivă" se citește
     din prima. Doar semnul tablei are și desenul lui, ca pe lecție. */
  const semne = [
    lesson.board ? `<span class="lx-semn lx-semn--tabla">Tablă interactivă</span>` : "",
    lesson.pdf ? `<span class="lx-semn">PDF</span>` : "",
    lesson.deElev ? `<span class="lx-semn">Scrisă de un elev</span>` : "",
    bac ? semnulBac() : "",
  ].join("");
  const href = `${basePath}${lesson.href}`;
  return `
    <li class="lx-rand${facut ? " is-facut" : ""}">
      <a class="lx-rand__link" href="${href}">
        <span class="lx-rand__nr" aria-hidden="true">${facut ? BIFA : String(index).padStart(2, "0")}</span>
        <span class="lx-rand__corp">
          <span class="lx-rand__titlu">${scapa(lesson.title)}</span>
          ${lesson.summary ? `<span class="lx-rand__rez">${scapa(lesson.summary)}</span>` : ""}
          <span class="lx-rand__semne">${semne}</span>
        </span>
        <span class="lx-rand__stare">${facut ? "Terminată" : "Deschide"}${facut ? "" : SAGEATA}</span>
      </a>
      ${uneltaAdmin(lesson, bac)}
    </li>`;
}

/** Lecțiile plănuite: doar titlurile, pe două coloane, fără legături. */
function urmeazaMarkup(lessons) {
  if (!lessons.length) return "";
  return `
    <section class="lx-urm" aria-label="Lecții în pregătire">
      <div class="lx-urm__cap">
        <h3 class="lx-urm__titlu">În pregătire</h3>
        <span class="lx-urm__nr">${lessons.length}</span>
        <p class="lx-urm__nota">Lecții plănuite, care nu sunt încă gata.</p>
      </div>
      <ul class="lx-urm__lista">${lessons
        .map((l) => `<li>${scapa(l.title)}${l.slug && _bac.has(l.slug) ? semnulBac() : ""}</li>`)
        .join("")}</ul>
    </section>`;
}

/** Listele unui domeniu, după fila deschisă: întâi cele gata, apoi cele plănuite. */
function listeMarkup(domeniu, lessons, basePath) {
  const activa = filaActiva(domeniu);
  const arata = activa === "toate" ? lessons : lessons.filter((l) => inFila(activa, l));
  if (!arata.length) {
    return `<p class="lx-gol">${lessons.length ? "Nicio lecție în fila asta încă." : "În curând."}</p>`;
  }
  const gata = arata.filter(eGata);
  const lista = gata.length
    ? `<ol class="lx-lista">${gata.map((l, i) => randMarkup(l, i + 1, basePath)).join("")}</ol>`
    : `<p class="lx-gol">Nicio lecție gata încă. Prima e pe drum.</p>`;
  return lista + urmeazaMarkup(arata.filter((l) => !eGata(l)));
}

/** Sub titlul domeniului: câte sunt gata, câte vin și, la elev, câte a terminat. */
function metaMarkup(lessons) {
  const gata = lessons.filter(eGata);
  const urm = lessons.length - gata.length;
  const bucati = [`<span><b>${gata.length}</b> ${lectiiDupa(gata.length)} gata</span>`];
  if (urm) bucati.push(`<span>${urm} în pregătire</span>`);
  if (arataProgres() && gata.length) {
    bucati.push(`<span class="lx-dom__facut">${BIFA}ai terminat ${gata.filter(terminata).length} din ${gata.length}</span>`);
  }
  return bucati.join(`<span class="lx-punct" aria-hidden="true">·</span>`);
}

/** Rândul cu file de deasupra listei. Gol dacă domeniul n-are file (și nu ești admin). */
function fileMarkup(domeniu, lessons) {
  if (!DOMENII_CU_FILE.includes(domeniu)) return "";
  const file = fileleDomeniului(domeniu);
  const admin = isAdmin();
  if (!file.length && !admin) return "";
  const activa = filaActiva(domeniu);
  const numar = (id) => (id === "toate" ? lessons.length : lessons.filter((l) => inFila(id, l)).length);
  const camp = (valoare) => `
    <span class="lx-fila lx-fila--edit">
      <input class="lx-fila__input" type="text" maxlength="40" value="${scapa(valoare)}"
             placeholder="Numele filei" aria-label="Numele filei" />
      ${_eroareFila ? `<span class="lx-fila__eroare">${scapa(_eroareFila)}</span>` : ""}
    </span>`;

  const butoane = [{ id: "toate", nume: "Toate" }, ...file].map((f) => {
    if (_editez && _editez.domeniu === domeniu && _editez.id === f.id) return camp(f.nume);
    const e = f.id === activa;
    const adminFila = admin && e && f.id !== "toate"
      ? `<span class="lx-fila__unelte">
           <button type="button" class="lx-fila__unealta" data-redenumeste="${f.id}" title="Redenumește fila">✎</button>
           <button type="button" class="lx-fila__unealta" data-sterge="${f.id}" title="Șterge fila">×</button>
         </span>`
      : "";
    return `<span class="lx-fila-wrap">
        <button type="button" class="lx-fila${e ? " is-active" : ""}" aria-pressed="${e}"
                data-fila="${f.id}">${scapa(f.nume)}<span class="lx-fila__nr">${numar(f.id)}</span></button>${adminFila}
      </span>`;
  }).join("");

  const nou = admin
    ? (_editez && _editez.domeniu === domeniu && _editez.id === null
        ? camp("")
        : `<button type="button" class="lx-fila lx-fila--add" data-adauga title="Filă nouă">+ filă</button>`)
    : "";
  return `<div class="lx-file__rand" role="group" aria-label="File">${butoane}${nou}</div>`;
}

/** Sub listă, doar pentru admin: butonul „+ Adaugă un PDF", ori formularul. */
function pdfAdminMarkup(domeniu) {
  if (!isAdmin() || !DOMENII_PDF.includes(domeniu)) return "";
  if (_formPdf !== domeniu) {
    return `<button type="button" class="pdf-adauga" data-pdf-deschide>+ Adaugă un PDF</button>`;
  }
  return `
    <form class="pdf-form" novalidate>
      <label class="pdf-form__camp">
        <span>Fișierul (PDF, cel mult 20 MB)</span>
        <input type="file" name="fisier" accept="application/pdf,.pdf" />
      </label>
      <label class="pdf-form__camp">
        <span>Titlul</span>
        <input type="text" name="titlu" maxlength="120" placeholder="Luceafărul: comentariu pe tablouri" />
      </label>
      <label class="pdf-form__camp">
        <span>O frază despre lecție <em>(nu e obligatorie)</em></span>
        <input type="text" name="rezumat" maxlength="200" />
      </label>
      <div class="pdf-form__jos">
        <button type="submit" class="pdf-form__urca">Urcă</button>
        <button type="button" class="pdf-form__renunta" data-pdf-renunta>Renunță</button>
        <span class="pdf-form__stare" aria-live="polite"></span>
      </div>
    </form>`;
}

/** Cifrele din antetul paginii: câte lecții sunt gata și câte vin. */
function cifreMarkup(catalog) {
  const gata = catalog.filter(eGata).length;
  const urm = catalog.length - gata;
  return `<span><b>${gata}</b> ${lectiiDupa(gata)} gata</span>`
    + `<span class="lx-punct" aria-hidden="true">·</span><span>${urm} în pregătire</span>`
    + `<span class="lx-punct" aria-hidden="true">·</span><span>${LESSON_DOMAINS.length} domenii</span>`;
}

/** Caseta de sub domenii: progresul elevului ori invitația vizitatorului. */
function progresMarkup(catalog, basePath) {
  if (isAdmin()) return "";
  if (!isLoggedIn()) {
    return `
      <div class="lx-cont">
        <p class="lx-cont__titlu">Progresul tău</p>
        <p class="lx-cont__text">Intră în cont și lecțiile pe care le termini se bifează aici, pe orice dispozitiv.</p>
        <a class="lx-cont__buton" href="${basePath}comunitate/login/">Intră în cont</a>
      </div>`;
  }
  const gata = catalog.filter((l) => eGata(l) && l.slug);
  const facute = gata.filter(terminata).length;
  const p = gata.length ? Math.round((facute / gata.length) * 100) : 0;
  return `
    <div class="lx-cont">
      <p class="lx-cont__titlu">Progresul tău</p>
      <p class="lx-cont__cifra"><b>${facute}</b> din ${gata.length} lecții terminate</p>
      <div class="lx-bara" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"
           aria-label="Lecții terminate"><span style="width:${p}%"></span></div>
    </div>`;
}

/** Redesenează filele și listele unui singur domeniu, fără să atingă restul paginii. */
function redeseneazaPanoul(panel, basePath) {
  const domeniu = panel.id;
  const catalog = toateLectiile();
  const lessons = catalog.filter((l) => l.domain === domeniu);
  panel.querySelector(".lx-file").innerHTML = fileMarkup(domeniu, lessons);
  panel.querySelector(".lx-liste").innerHTML = listeMarkup(domeniu, lessons, basePath);
  panel.querySelector(".lx-pdf").innerHTML = pdfAdminMarkup(domeniu);
  /* Numerele s-au schimbat dacă a venit ori a plecat un PDF. */
  panel.querySelector(".lx-dom__meta").innerHTML = metaMarkup(lessons);
  const nr = document.querySelector(`.lx-nav__item[data-target="${domeniu}"] .lx-nav__nr`);
  if (nr) nr.textContent = lessons.filter(eGata).length;
  const cifre = document.getElementById("lessons-cifre");
  if (cifre) cifre.innerHTML = cifreMarkup(catalog);
  leaga(panel, basePath);
  panel.querySelector(".lx-fila__input")?.focus();
}

/** Leagă butoanele dintr-o bucată de pagină (tot hubul ori un singur domeniu). */
function leaga(radacina, basePath) {
  leagaPdf(radacina, basePath);

  /* Comutatorul „BAC": schimbă semnul pe loc, în rândul lui, fără să
     redeseneze lista. */
  radacina.querySelectorAll(".lx-admin__bac").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const slug = btn.dataset.bac;
      btn.disabled = true;
      const { ok, bac } = await puneBac(slug, !_bac.has(slug));
      btn.disabled = false;
      if (bac) _bac.add(slug); else _bac.delete(slug);
      btn.classList.toggle("is-on", bac);
      btn.setAttribute("aria-pressed", String(bac));
      btn.title = bac ? "Scoate semnul BAC" : "Pune semnul BAC";
      const semne = btn.closest(".lx-rand").querySelector(".lx-rand__semne");
      semne.querySelector(".lx-semn--bac")?.remove();
      if (bac) semne.insertAdjacentHTML("beforeend", semnulBac());
      if (!ok) clatina(btn);
    });
  });

  /* Eticheta: lecția intră ori iese din filă. Domeniul se redesenează, fiindcă
     se schimbă numerele de pe file și, în fila deschisă, chiar lista. */
  radacina.querySelectorAll(".lx-admin__fila").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const { fila, slug } = btn.dataset;
      btn.disabled = true;
      const { ok, pus } = await puneEticheta(fila, slug, !inFila(fila, { slug }));
      if (!_etichete.has(fila)) _etichete.set(fila, new Set());
      if (pus) _etichete.get(fila).add(slug); else _etichete.get(fila).delete(slug);
      const panel = btn.closest(".lx-dom");
      redeseneazaPanoul(panel, basePath);
      if (!ok) {
        const nou = panel.querySelector(`.lx-admin__fila[data-fila="${fila}"][data-slug="${slug}"]`);
        if (nou) clatina(nou);
      }
    });
  });

  radacina.querySelectorAll(".lx-fila[data-fila]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panel = btn.closest(".lx-dom");
      _filaActiva.set(panel.id, btn.dataset.fila);
      _editez = null;
      redeseneazaPanoul(panel, basePath);
    });
  });

  radacina.querySelectorAll("[data-adauga]").forEach((btn) => {
    btn.addEventListener("click", () => {
      _editez = { domeniu: btn.closest(".lx-dom").id, id: null };
      _eroareFila = "";
      redeseneazaPanoul(btn.closest(".lx-dom"), basePath);
    });
  });

  radacina.querySelectorAll("[data-redenumeste]").forEach((btn) => {
    btn.addEventListener("click", () => {
      _editez = { domeniu: btn.closest(".lx-dom").id, id: btn.dataset.redenumeste };
      _eroareFila = "";
      redeseneazaPanoul(btn.closest(".lx-dom"), basePath);
    });
  });

  radacina.querySelectorAll("[data-sterge]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const f = _file.find((x) => x.id === btn.dataset.sterge);
      if (!f) return;
      if (!confirm(`Ștergi fila „${f.nume}”? Lecțiile rămân; pleacă doar din fila asta.`)) return;
      btn.disabled = true;
      if (await stergeFila(f.id)) {
        _file = _file.filter((x) => x.id !== f.id);
        _etichete.delete(f.id);
        _filaActiva.set(f.domeniu, "toate");
      }
      redeseneazaPanoul(btn.closest(".lx-dom"), basePath);
    });
  });

  /* Câmpul de nume: Enter salvează, Esc ori clicul în altă parte renunță. */
  radacina.querySelectorAll(".lx-fila__input").forEach((input) => {
    const panel = input.closest(".lx-dom");
    const renunta = () => {
      if (!_editez) return;
      _editez = null;
      _eroareFila = "";
      redeseneazaPanoul(panel, basePath);
    };
    let salvez = false;
    input.addEventListener("keydown", async (e) => {
      if (e.key === "Escape") { e.preventDefault(); renunta(); return; }
      if (e.key !== "Enter" || salvez) return;
      e.preventDefault();
      salvez = true;
      const { domeniu, id } = _editez;
      const r = id === null
        ? await adaugaFila(domeniu, input.value,
            Math.max(0, ...fileleDomeniului(domeniu).map((f) => f.ordine)) + 1)
        : await redenumesteFila(id, input.value);
      salvez = false;
      if (r.eroare) {
        _eroareFila = r.eroare;
        redeseneazaPanoul(panel, basePath);
        const nou = panel.querySelector(".lx-fila__input");
        if (nou) nou.value = input.value;
        return;
      }
      if (id === null) {
        _file.push(r.fila);
        _filaActiva.set(domeniu, r.fila.id);
      } else {
        _file = _file.map((f) => (f.id === id ? r.fila : f));
      }
      _editez = null;
      _eroareFila = "";
      redeseneazaPanoul(panel, basePath);
    });
    input.addEventListener("blur", () => { if (!salvez) setTimeout(renunta, 120); });
  });
}

/** Uneltele PDF ale adminului: urcare, înlocuire, ștergere. */
function leagaPdf(radacina, basePath) {
  radacina.querySelectorAll("[data-pdf-deschide]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panel = btn.closest(".lx-dom");
      _formPdf = panel.id;
      redeseneazaPanoul(panel, basePath);
      panel.querySelector(".pdf-form input[type=file]")?.focus();
    });
  });

  radacina.querySelectorAll("[data-pdf-renunta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      _formPdf = null;
      redeseneazaPanoul(btn.closest(".lx-dom"), basePath);
    });
  });

  radacina.querySelectorAll(".pdf-form").forEach((form) => {
    const panel = form.closest(".lx-dom");
    const fisier = form.elements.fisier;
    const titlu = form.elements.titlu;
    const stare = form.querySelector(".pdf-form__stare");
    /* Titlul se propune din numele fișierului, cât timp nu l-ai scris tu. */
    let titluScris = false;
    titlu.addEventListener("input", () => { titluScris = true; });
    fisier.addEventListener("change", () => {
      const f = fisier.files[0];
      if (f && !titluScris) titlu.value = f.name.replace(/\.pdf$/i, "").replace(/[_]+/g, " ").trim();
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const butoane = form.querySelectorAll("button, input");
      butoane.forEach((b) => { b.disabled = true; });
      stare.textContent = "Se urcă…";
      const r = await urcaPdf({
        file: fisier.files[0], titlu: titlu.value, rezumat: form.elements.rezumat.value, domeniu: panel.id,
      });
      if (r.eroare) {
        butoane.forEach((b) => { b.disabled = false; });
        stare.textContent = r.eroare;
        return;
      }
      _pdf.push(r.lectie);
      /* Dacă era deschisă o filă, lecția nouă intră și în ea: acolo te uitai. */
      const fila = filaActiva(panel.id);
      if (fila !== "toate") {
        const { pus } = await puneEticheta(fila, r.lectie.slug, true);
        if (pus) {
          if (!_etichete.has(fila)) _etichete.set(fila, new Set());
          _etichete.get(fila).add(r.lectie.slug);
        }
      }
      _formPdf = null;
      redeseneazaPanoul(panel, basePath);
    });
  });

  radacina.querySelectorAll("[data-inlocuieste]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lectie = _pdf.find((p) => p.slug === btn.dataset.inlocuieste);
      if (!lectie) return;
      const alege = document.createElement("input");
      alege.type = "file";
      alege.accept = "application/pdf,.pdf";
      alege.addEventListener("change", async () => {
        const f = alege.files[0];
        if (!f) return;
        btn.disabled = true;
        btn.textContent = "se urcă…";
        const r = await inlocuiestePdf(lectie, f);
        if (r.eroare) {
          btn.disabled = false;
          btn.textContent = "înlocuiește";
          btn.title = r.eroare;
          clatina(btn);
          return;
        }
        _pdf = _pdf.map((p) => (p.id === r.lectie.id ? r.lectie : p));
        redeseneazaPanoul(btn.closest(".lx-dom"), basePath);
      });
      alege.click();
    });
  });

  radacina.querySelectorAll("[data-sterge-pdf]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const lectie = _pdf.find((p) => p.slug === btn.dataset.stergePdf);
      if (!lectie) return;
      if (!confirm(`Ștergi lecția „${lectie.titlu}”? Se șterge și fișierul PDF.`)) return;
      btn.disabled = true;
      if (!(await stergePdf(lectie))) { btn.disabled = false; clatina(btn); return; }
      _pdf = _pdf.filter((p) => p.id !== lectie.id);
      _bac.delete(lectie.slug);
      _etichete.forEach((s) => s.delete(lectie.slug));
      redeseneazaPanoul(btn.closest(".lx-dom"), basePath);
    });
  });
}

/** Un mic tremur: baza n-a primit schimbarea, iar butonul arată ce a rămas. */
function clatina(el) {
  el.animate([{ transform: "translateX(-3px)" }, { transform: "translateX(3px)" },
    { transform: "none" }], { duration: 220 });
}

/** Fold diacritics + case so "virgula" also finds „Virgulă”. */
function fold(s) {
  return String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/**
 * Căutarea din antet: scrii orice și vezi lecțiile potrivite din TOATE
 * domeniile (titlu + rezumat), cu domeniul alături. Cele gata se deschid,
 * cele plănuite spun „în pregătire". Se leagă o singură dată pe pagină.
 */
function initLessonsSearch(basePath) {
  const input = document.getElementById("lessons-search");
  const results = document.getElementById("lessons-search-results");
  if (!input || !results || _cautareLegata) return;
  _cautareLegata = true;

  const domainOf = (slug) => LESSON_DOMAINS.find((d) => d.slug === slug);

  const show = (q) => {
    const fq = fold(q.trim());
    if (fq.length < 2) {
      results.hidden = true;
      results.innerHTML = "";
      return;
    }
    const hits = toateLectiile()
      .filter((l) => fold(`${l.title} ${l.summary || ""}`).includes(fq))
      .sort((a, b) => eGata(b) - eGata(a))
      .slice(0, 8);
    results.innerHTML = hits.length
      ? hits
          .map((l) => {
            const d = domainOf(l.domain);
            const dom = d ? `<span class="lessons-search__dom" style="--c:${d.color}">${d.label}</span>` : "";
            return eGata(l)
              ? `<a class="lessons-search__hit" href="${basePath}${l.href}"><span class="lessons-search__t">${scapa(l.title)}</span>${dom}</a>`
              : `<span class="lessons-search__hit lessons-search__hit--soon"><span class="lessons-search__t">${scapa(l.title)}</span>${dom}<em>în pregătire</em></span>`;
          })
          .join("")
      : `<p class="lessons-search__none">Nicio lecție nu se potrivește. Încearcă alt cuvânt.</p>`;
    results.hidden = false;
  };

  input.addEventListener("input", () => show(input.value));
  input.addEventListener("focus", () => show(input.value));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".lessons-search")) results.hidden = true;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") results.hidden = true;
    /* „/" duce în căutare, ca pe siturile de documentație; nu și când scrii deja. */
    if (e.key === "/" && !e.target.closest("input, textarea, [contenteditable]")) {
      e.preventDefault();
      input.focus();
    }
  });

  // Tastatura: ↓/↑ trec prin rezultate, Enter îl deschide pe cel ales.
  input.addEventListener("keydown", (e) => {
    if (results.hidden) return;
    const hits = [...results.querySelectorAll("a.lessons-search__hit")];
    if (!hits.length) return;
    const cur = hits.findIndex((h) => h.classList.contains("is-active"));
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = e.key === "ArrowDown" ? (cur + 1) % hits.length : (cur - 1 + hits.length) % hits.length;
      hits.forEach((h, i) => h.classList.toggle("is-active", i === next));
      hits[next].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      (hits[cur] || hits[0]).click();
    }
  });
}

export function renderLessonsHub(basePath = "") {
  const mount = document.getElementById("lessons-hub");
  if (!mount) return;

  // Desenul domeniului, colorat cu masca CSS. Aceleași desene ca pe Acasă.
  // Vine ca variabilă (`--m`), cu adresa întreagă: o adresă relativă dintr-o
  // variabilă s-ar putea rezolva față de foaia de stil, nu față de pagină.
  const icon = (domain, cls) => {
    if (!domain.watermark) return `<span class="${cls} ${cls}--emoji" aria-hidden="true">${domain.icon}</span>`;
    const u = new URL(`${basePath}${domain.watermark}`, location.href).href;
    return `<span class="${cls}" aria-hidden="true" style="--m: url('${u}')"></span>`;
  };

  const catalog = toateLectiile();

  const nav = LESSON_DOMAINS.map((domain) => {
    const lessons = catalog.filter((l) => l.domain === domain.slug);
    const gata = lessons.filter(eGata).length;
    return `
      <button class="lx-nav__item" type="button" role="tab" id="tab-${domain.slug}"
              data-target="${domain.slug}" aria-controls="${domain.slug}" aria-selected="false"
              style="--c: ${domain.color}" title="${gata} gata din ${lessons.length}">
        ${icon(domain, "lx-nav__icon")}
        <span class="lx-nav__nume">${domain.label}</span>
        <span class="lx-nav__nr">${gata}</span>
      </button>`;
  }).join("");

  const panels = LESSON_DOMAINS.map((domain) => {
    const lessons = catalog.filter((l) => l.domain === domain.slug);
    return `
      <section class="lx-dom" id="${domain.slug}" role="tabpanel" aria-labelledby="tab-${domain.slug}"
               style="--c: ${domain.color}" hidden>
        <header class="lx-dom__cap">
          ${icon(domain, "lx-dom__icon")}
          <div class="lx-dom__text">
            <h2 class="lx-dom__titlu">${domain.label}</h2>
            ${DESPRE[domain.slug] ? `<p class="lx-dom__despre">${DESPRE[domain.slug]}</p>` : ""}
            <p class="lx-dom__meta">${metaMarkup(lessons)}</p>
          </div>
        </header>
        <div class="lx-file">${fileMarkup(domain.slug, lessons)}</div>
        <div class="lx-liste">${listeMarkup(domain.slug, lessons, basePath)}</div>
        <div class="lx-pdf">${pdfAdminMarkup(domain.slug)}</div>
      </section>`;
  }).join("");

  mount.innerHTML = `
    <div class="lx">
      <aside class="lx-side">
        <p class="lx-side__cap" id="lx-domenii">Domenii</p>
        <div class="lx-nav" role="tablist" aria-labelledby="lx-domenii" aria-orientation="vertical">${nav}</div>
        ${progresMarkup(catalog, basePath)}
      </aside>
      <div class="lx-main">${panels}</div>
    </div>`;

  const cifre = document.getElementById("lessons-cifre");
  if (cifre) cifre.innerHTML = cifreMarkup(catalog);

  initLessonsSearch(basePath);
  leaga(mount, basePath);

  const tabs = [...mount.querySelectorAll(".lx-nav__item")];
  const sections = mount.querySelectorAll(".lx-dom");

  function activate(slug) {
    tabs.forEach((t) => {
      const e = t.dataset.target === slug;
      t.classList.toggle("is-active", e);
      t.setAttribute("aria-selected", String(e));
      t.tabIndex = e ? 0 : -1;
    });
    sections.forEach((p) => { p.hidden = p.id !== slug; });
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      activate(tab.dataset.target);
      history.replaceState(null, "", `#${tab.dataset.target}`);
      /* Dacă ai derulat mult, lista nouă începe de sus, sub antet. */
      const main = mount.querySelector(".lx-main");
      const sus = main.getBoundingClientRect().top;
      if (sus < 0) window.scrollBy({ top: sus - 110, behavior: "instant" });
    });
    // Săgețile sus/jos (ori stânga/dreapta, pe telefon) trec între domenii.
    tab.addEventListener("keydown", (e) => {
      const pas = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!pas) return;
      e.preventDefault();
      const urm = tabs[(i + pas + tabs.length) % tabs.length];
      urm.focus();
      urm.click();
    });
  });

  // Domeniul din adresă (de pildă, venind de pe un card de pe Acasă), altfel primul.
  const fromHash = location.hash.slice(1);
  activate(LESSON_DOMAINS.some((d) => d.slug === fromHash) ? fromHash : LESSON_DOMAINS[0].slug);

  /* Lecțiile PDF, aduse O DATĂ pe pagină, pentru oricine. */
  if (!_pdfAduse) {
    _pdfAduse = true;
    lectiiPdf().then((l) => {
      if (!l.length) return;
      _pdf = l;
      renderLessonsHub(basePath);
    });
  }

  /* Filele și etichetele, aduse O DATĂ pe pagină, pentru oricine. */
  if (!_fileAduse) {
    _fileAduse = true;
    fileSiEtichete().then(({ file, etichete }) => {
      if (!file.length) return;
      _file = file;
      _etichete = etichete;
      renderLessonsHub(basePath);
    });
  }

  /* Semnele „BAC", aduse O DATĂ pe pagină, pentru oricine. */
  if (!_bacAdus) {
    _bacAdus = true;
    bacSlugs().then((s) => {
      if (!s.size) return;
      _bac = s;
      renderLessonsHub(basePath);
    });
  }

  /* Lecțiile publicate de elevi, aduse O DATĂ pe pagină. Se cer și pentru un
     vizitator nelogat: sunt conținut de sit, ca oricare altă lecție. */
  if (!_propuseAduse) {
    _propuseAduse = true;
    publishedLessons().then((l) => {
      if (!l.length) return;
      _propuse = l;
      renderLessonsHub(basePath);
    });
  }

  // Pe alte dispozitive: starea reală se aduce O DATĂ, apoi pagina se redesenează,
  // ca bifele să arate și lecțiile terminate în altă parte.
  if (isLoggedIn() && !_progressSynced) {
    _progressSynced = true;
    fetchMyLessonProgress().then((set) => {
      if (mergeServerProgress([...set])) renderLessonsHub(basePath);
    });
  }
}
