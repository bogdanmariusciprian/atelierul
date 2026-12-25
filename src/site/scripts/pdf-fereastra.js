// =========================================================
// FEREASTRA PDF: un subiect deschis pe site, peste pagină, înaltă cât tot ecranul, cu „Descarcă”.
// O folosesc categoriile de teste cu `pdfAici` (test-categories.js); o deschide test-category.js.
//
// PDF-UL ÎL DESENEAZĂ GOOGLE, într-un cadru: fișierele stau în Drive-ul profesorului, iar Drive nu le
// dă unei pagini de pe alt site (răspunde 403 la orice fetch din browser, deși din linia de comandă
// pare că merge). Deci pdf.js, ca la lecțiile PDF, aici nu are ce desena. Cadrul aduce și numărul
// paginii, și mărirea.
//
// E un <dialog> adevărat: Esc, butonul „înapoi” al telefonului, focalizarea și pagina oprită dedesubt
// le face browserul. Apăsarea pe lângă ea o închide (closedby="any").
// Stilurile: pdf-fereastra.css. Cuprins în română, nume în engleză.
// =========================================================
import { esc, puneStilul } from "./joc-comun.js";

const INCHIS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const JOS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-4.5 5 5 5-5M5 20h14"/></svg>`;

/** Deschide un PDF din Drive. `titlu`: ce scrie sus; `id`: numărul fișierului în Drive; `descarca`:
 *  legătura butonului. */
export async function deschidePdf({ titlu, id, descarca }) {
  if (document.querySelector("dialog.pdfv")) return;
  await puneStilul("pdf-fereastra.css");
  if (document.querySelector("dialog.pdfv")) return; // două clicuri, cât a venit stilul
  const d = document.createElement("dialog");
  d.className = "pdfv";
  d.setAttribute("closedby", "any");
  d.setAttribute("aria-labelledby", "pdfv-titlu");
  d.innerHTML = `
    <header class="pdfv__bara">
      <h1 class="pdfv__titlu" id="pdfv-titlu">${esc(titlu)}</h1>
      <a class="pdfv__btn pdfv__btn--plin" href="${esc(descarca)}">${JOS}Descarcă</a>
      <button type="button" class="pdfv__btn pdfv__x" data-inchide aria-label="Închide" title="Închide" autofocus>${INCHIS}</button>
    </header>
    <div class="pdfv__cadru">
      <p class="pdfv__stare" role="status">Se deschide subiectul…</p>
      <iframe src="https://drive.google.com/file/d/${encodeURIComponent(id)}/preview" title="${esc(titlu)}"></iframe>
    </div>`;
  d.querySelector("iframe").addEventListener("load", () => d.querySelector(".pdfv__stare")?.remove());
  d.addEventListener("click", (e) => {
    if (e.target.closest("[data-inchide]")) return d.close();
    /* Unde browserul nu știe `closedby` (Safari): apăsarea pe lângă fereastră. */
    if (e.target !== d || "closedBy" in HTMLDialogElement.prototype) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right) d.close();
  });
  const inchide = () => d.close();
  window.addEventListener("hashchange", inchide);
  d.addEventListener("close", () => { window.removeEventListener("hashchange", inchide); d.remove(); });
  document.body.appendChild(d);
  d.showModal();
}
