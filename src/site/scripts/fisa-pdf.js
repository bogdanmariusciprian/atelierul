// =========================================================
// FIȘA RECAPITULATIVĂ, ÎN FEREASTRA PDF. Butonul „Deschide fișa în PDF” din lecție desenează fișa ca foaie A4,
// în aceeași fereastră ca subiectele de la Drept, cu „Tipărește” și „Descarcă”.
//
// DE CE UN PDF ADEVĂRAT. Tipărită direct din pagină, fișa ieșea cum hotăra imprimanta: pe hârtie A5 se rupea pe
// două foi, cu litere uriașe. Acum fiecare lecție are lângă ea `fisa.pdf`, o pagină A4, iar „Tipărește” trimite
// fișierul acela: browserul îl micșorează singur, dacă hârtia e mai mică.
//
// FOAIA DIN FEREASTRĂ ȘI CEA DIN PDF ies din aceeași funcție, foaie(), și din fisa-pdf.css. Fișierele le face
// Ateliere/Lectii/lectii-gimnaziu/unelte/fise-pdf.mjs, după orice schimbare a unei fișe ori a acestor două fișiere.
// =========================================================
import { esc, puneStilul } from "./joc-comun.js";
import { fereastra, leagaMarirea, butoaneleMaririi, SAGEATA_JOS } from "./pdf-fereastra.js";

const IMPRIMANTA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v6H7z"/></svg>';
const titlul = (lectie) => lectie.querySelector(".lc-antet h1").textContent.trim();
const culoarea = (lectie) => lectie.style.getPropertyValue("--lesson-color").trim();

/** Foaia, ca HTML, din fișa lecției. Cuvintele acoperite apar scrise, îngroșat. */
export function foaie(lectie) {
  const grupe = [...lectie.querySelectorAll(".lc-fisa__g")].map((g) => {
    const c = g.cloneNode(true);
    c.querySelectorAll(".lc-asc").forEach((a) => {
      const b = document.createElement("b");
      b.append(...a.firstElementChild.childNodes);
      a.replaceWith(b);
    });
    return `<section>${c.innerHTML}</section>`;
  }).join("");
  return `<article class="foaie" lang="ro" style="--culoare:${esc(culoarea(lectie))}">
    <header class="foaie__cap"><h2>${esc(titlul(lectie))}</h2><p>Fișă recapitulativă, ${esc(lectie.querySelector(".lc-clase").textContent.trim())}</p></header>
    ${grupe}
    <p class="foaie__jos">atelierulderomana.ro</p>
  </article>`;
}

/** Foile fișei pentru Drept, din pagina ei (`.lesson--drept`): două până la patru. `data-rupe` spune unde începe
 *  fiecare foaie nouă: „4.6” = punctul 4, de la al șaptelea rând („4.0”, chiar de la titlu). Locurile și litera le
 *  alege fise-pdf.mjs, care măsoară foile. Numerotarea merge mai departe pe foaia următoare. */
export function foiDrept(fisa) {
  const titlu = esc(fisa.querySelector("h1").textContent.trim()), semne = fisa.querySelector(".fd-semne").innerHTML;
  const rupe = (fisa.dataset.rupe || "4.0").split(",").map((x) => (x.includes(".") ? x.split(".").map(Number) : [4, Number(x)]));
  const foi = [[]];
  fisa.querySelectorAll(".fd-s").forEach((s, k) => {
    const noi = rupe.filter((r) => r[0] === k + 1).map((r) => r[1]);
    [...new Set([0, ...noi])].forEach((de, i, toate) => {
      const c = s.cloneNode(true), lista = c.querySelector("ol, ul"), pana = toate[i + 1] ?? Infinity;
      if (noi.includes(de)) foi.push([]);
      [...lista.children].forEach((li, n) => { if (n < de || n >= pana) li.remove(); });
      if (de) {
        if (lista.tagName === "OL") lista.setAttribute("start", de + 1);
        c.querySelector("h2").insertAdjacentHTML("beforeend", " <small>(continuare)</small>");
      }
      foi.at(-1).push(`<section class="fd-s">${c.innerHTML.replace(/<(\/?)h2>/g, "<$1h3>")}</section>`);
    });
  });
  const cap = `<h2>${titlu}</h2><p>${esc(fisa.querySelector(".fd-cap").textContent.trim())}</p>`;
  return foi.map((b, i) => `<article class="foaie foaie--drept" lang="ro" style="--culoare:${esc(culoarea(fisa))}${fisa.dataset.litera ? `;--litera:${esc(fisa.dataset.litera)}` : ""}">
    <header class="foaie__cap${i ? " foaie__cap--mic" : ""}">${i ? `<p>${titlu}</p>` : cap}</header>
    ${b.join("")}
    <p class="foaie__jos"><span>atelierulderomana.ro</span><span class="fd-semne">${semne}</span><span>${i + 1} / ${foi.length}</span></p>
  </article>`);
}

/** Deschide fișa peste lecție. `pdf`: adresa fișierului de tipărit și de descărcat. */
export const deschideFisa = (lectie, pdf) => deschide(lectie, pdf, titlul(lectie), "fișă recapitulativă", [foaie(lectie)]);

/** Fișa pentru Drept, de pe pagina ei ori din lecția de clasa a VIII-a (care o aduce cu fetch). */
export const deschideFisaDrept = (fisa, pdf) => deschide(fisa, pdf, fisa.querySelector("h1").textContent.trim(), "fișă pentru Drept", foiDrept(fisa));

async function deschide(lectie, pdf, titlu, fel, foile) {
  const nume = `${titlu} - ${fel}.pdf`.replace(/[\\/:*?"<>|„”]/g, "");
  await puneStilul("fisa-pdf.css");
  const d = await fereastra({
    titlu: `${titlu}: ${fel === "fișă pentru Drept" ? "fișa pentru Drept" : "fișa"}`,
    butoane: `<button type="button" class="pdfv__btn" data-tipar aria-label="Tipărește" title="Tipărește">${IMPRIMANTA}<span>Tipărește</span></button>
      <a class="pdfv__btn pdfv__btn--plin" href="${esc(pdf)}" download="${esc(nume)}">${SAGEATA_JOS}Descarcă</a>`,
    cadru: `<div class="pdfv__foi pdfv__foi--fisa" tabindex="0" role="document" aria-label="${esc(titlu)}, ${fel}">
        ${foile.map((f) => `<div class="pdfv__foaie">${f}</div>`).join("")}
      </div>${butoaneleMaririi(foile.length)}`,
    culoare: culoarea(lectie),
  });
  if (!d) return;
  const cadru = d.querySelector(".pdfv__cadru"), foi = d.querySelector(".pdfv__foi");
  leagaMarirea(cadru, foi, foile.length);
  foi.focus({ preventScroll: true });
  const pune = () => tipareste(d, pdf);
  d.querySelector("[data-tipar]").addEventListener("click", pune);
  /* Ctrl+P, cât e deschisă fișa, înseamnă fișa, nu lecția de dedesubt. */
  d.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "p") { e.preventDefault(); pune(); }
  });
}

/* Se tipărește fișierul, dintr-un cadru nevăzut, pus în fereastră (restul paginii e oprit cât e ea deschisă).
   Telefoanele nu știu să arate un PDF într-un cadru: acolo se deschide în filă, cu tipărirea telefonului. */
function tipareste(d, pdf) {
  const inFila = () => window.open(pdf, "_blank");
  if (!navigator.pdfViewerEnabled || matchMedia("(pointer: coarse)").matches) { inFila(); return; }
  const trimite = (c) => { try { c.contentWindow.focus(); c.contentWindow.print(); } catch { inFila(); } };
  const gata = d.querySelector(".pdfv__tipar");
  if (gata) { if (gata.dataset.venit) trimite(gata); return; }
  const c = document.createElement("iframe");
  c.className = "pdfv__tipar";
  c.title = "Fișa, pentru tipărit";
  c.tabIndex = -1;
  c.addEventListener("load", () => { c.dataset.venit = "1"; trimite(c); }, { once: true });
  c.src = pdf;
  d.append(c);
}
