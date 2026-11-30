// =========================================================
// TABLA DE REDACTARE: fișele lecției, desenate sub tablă.
//
// Le urcă profesorul (Word ori PDF, găleata `tabla-fise`, 0107 și 0118); toți
// cei de la oră le văd, doar de citit. Word se vede ca în Word, cu pagini
// (docx-preview, de pe esm.sh); PDF-ul, pagină cu pagină, ca poze (pdf.js, ca
// la Liceu). Paginile stau în aceleași cutii (`.docx-wrapper` > `section.docx`),
// ca mărirea să meargă la fel la amândouă.
// =========================================================
import { adresaFisa } from "../../shared/scripts/redactare-repo.js";
import { desenezaPdf } from "../../highschool/scripts/pdf-desen.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let docxPreview = null;
const gata = new Map();   // fișierul → paginile desenate (HTML), ca la o nouă desenare să nu se mai aducă

/** O fișă bună: { fisier, nume, marime } ori null. */
export function fisaBuna(f) {
  return f && /^[a-z0-9-]+\.(docx|pdf)$/.test(String(f.fisier || ""))
    ? { fisier: f.fisier, nume: String(f.nume || f.fisier).slice(0, 200), marime: Number(f.marime) || 0 } : null;
}

/**
 * Desenează fișa în `unde` și întoarce câte pagini are (0 dacă n-a mers).
 * `inca()` spune dacă mai e nevoie de ea (între timp s-a putut alege alta).
 */
export async function deseneazaFisa(fisier, unde, inca = () => true) {
  if (gata.has(fisier)) { unde.innerHTML = gata.get(fisier); return unde.querySelectorAll("section.docx").length; }
  unde.innerHTML = `<p class="fisa-jos__stare">Se deschide fișa…</p>`;
  try {
    const r = await fetch(adresaFisa(fisier));
    if (!r.ok) throw new Error(`fișa n-a venit (${r.status})`);
    const octeti = await r.arrayBuffer();
    if (!inca()) return 0;
    if (/\.pdf$/i.test(fisier)) {
      const { pagini, sarite } = await desenezaPdf(octeti);
      if (!inca()) return 0;
      unde.innerHTML = `<div class="docx-wrapper fisa-pdf">${pagini.map((src, i) =>
        `<section class="docx fisa-pdf__pagina"><img src="${src}" alt="Pagina ${i + 1}"></section>`).join("")}</div>${
        sarite ? `<p class="fisa-jos__stare">Încă ${sarite} pagini n-au mai fost arătate (fișa e prea lungă). <a href="${esc(adresaFisa(fisier))}" target="_blank" rel="noopener">Deschide PDF-ul întreg</a>.</p>` : ""}`;
    } else {
      docxPreview ||= await import("https://esm.sh/docx-preview@0.4.1?deps=jszip@3.10.1");
      if (!inca()) return 0;
      const loc = document.createElement("div");
      await docxPreview.renderAsync(octeti, loc, null, {
        className: "docx", inWrapper: true, breakPages: true,
        /* Paginile se rup unde le-a rupt Word ultima dată, ca fișa să arate ca în Word. */
        ignoreLastRenderedPageBreak: false, experimental: true,
      });
      if (!inca()) return 0;
      unde.replaceChildren(...loc.childNodes);
    }
    gata.set(fisier, unde.innerHTML);
    return unde.querySelectorAll("section.docx").length;
  } catch (e) {
    console.warn("tabla-redactare, fișa:", e);
    if (inca()) {
      unde.innerHTML = `<p class="fisa-jos__stare">Fișa n-a putut fi arătată aici.
        <a href="${esc(adresaFisa(fisier))}" target="_blank" rel="noopener">Deschide-o</a> separat.</p>`;
    }
    return 0;
  }
}
