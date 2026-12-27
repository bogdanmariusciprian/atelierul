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

/** Deschide fișa peste lecție. `pdf`: adresa fișierului de tipărit și de descărcat. */
export async function deschideFisa(lectie, pdf) {
  const titlu = titlul(lectie), nume = `${titlu} - fișă recapitulativă.pdf`.replace(/[\\/:*?"<>|„”]/g, "");
  await puneStilul("fisa-pdf.css");
  const d = await fereastra({
    titlu: `${titlu}: fișa`,
    butoane: `<button type="button" class="pdfv__btn" data-tipar aria-label="Tipărește" title="Tipărește">${IMPRIMANTA}<span>Tipărește</span></button>
      <a class="pdfv__btn pdfv__btn--plin" href="${esc(pdf)}" download="${esc(nume)}">${SAGEATA_JOS}Descarcă</a>`,
    cadru: `<div class="pdfv__foi pdfv__foi--fisa" tabindex="0" role="document" aria-label="${esc(titlu)}, fișa recapitulativă">
        <div class="pdfv__foaie">${foaie(lectie)}</div>
      </div>${butoaneleMaririi(1)}`,
    culoare: culoarea(lectie),
  });
  if (!d) return;
  const cadru = d.querySelector(".pdfv__cadru"), foi = d.querySelector(".pdfv__foi");
  leagaMarirea(cadru, foi, 1);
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
