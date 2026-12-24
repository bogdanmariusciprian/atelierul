// =========================================================
// TEXTELE STUDIATE din FlashGame: raftul de pe ecranul de pornire și foaia cu prezentarea.
//
// Elevul citește prezentarea, apoi joacă o rundă numai despre textul acela. Aceeași foaie se deschide
// și de la o întrebare, ca să poată citi înainte să răspundă ori după ce a greșit (joc-flash.js).
//
// Textele stau în bază (flash_texte, 0152), iar profesorul le schimbă din „Întrebările jocului” →
// „Textele studiate” (flash-texte.js). În prezentare, „## Pata” e un subtitlu, „**cuvânt**” e
// îngroșat, iar fiecare rând e un paragraf.
// Stilurile: joc-flash-text.css.
// =========================================================
import { aduTextul } from "../../shared/scripts/flash-repo.js";
import { iaLocal, punLocal } from "../../shared/scripts/session.js";
import { countNoun } from "../../shared/scripts/format.js";
import { esc } from "./joc-comun.js";

const CHEIE_CITITE = "flash:citite"; // { oracolul: când a ajuns la capătul prezentării }
const CUVINTE_PE_MINUT = 150;        // cât citește un elev de gimnaziu, cu atenție

export const CLASE = { 5: "a V-a", 6: "a VI-a", 7: "a VII-a", 8: "a VIII-a", 9: "a IX-a", 10: "a X-a", 11: "a XI-a", 12: "a XII-a" };
/** Sub titlu: clasa în care se studiază textul („clasa a VII-a”; la liceu, „clasa a X-a”, 0164). */
export const clasaTextului = (c) => `clasa ${CLASE[c] || c}`;
export const GENURI = { narativ: "text narativ", liric: "text liric", dramatic: "text dramatic", critica: "studiu critic" };
export const CARTE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6c-3-2-6-2-9-.4v13c3-1.6 6-1.6 9 .4 3-2 6-2 9-.4v-13C18 4 15 4 12 6zm0 0v13"/></svg>`;
const DESENE = {
  narativ: CARTE,
  critica: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 4a6.500 6.500 0 1 0 0 13a6.500 6.500 0 1 0 0-13zM15.300 15.300 21 21"/></svg>`,
  liric: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3C12 3 6.500 8 5.500 15.500c6.500.8 12.500-3 15-12.500zM3.500 21l2-5.500L15 8"/></svg>`,
  dramatic: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 4.500c3 1.400 6.500 1.400 9.500 0V11c0 3.600-2 6-4.700 6.600C4.500 17 2.500 14.600 2.500 11zM5 9h1.500M8.200 9h1.500M5 12.300c1.400 1.700 3.200 1.700 4.600 0M14 8c2.500.9 5 .7 7.500-.5V14c0 3.600-2 6-4.700 6.600-1.400-.3-2.700-1.200-3.500-2.500M14.700 12h1.500M18 12h1.500M14.800 16.700c1.300-1.600 3-1.600 4.300 0"/></svg>`,
};

const citite = () => iaLocal(CHEIE_CITITE, {}) || {};

/** Raftul: câte o copertă de fiecare text, pe un fir care se derulează în lateral (cu degetul ori din săgeți). `recorduri`: ale mele, pe teme („text:oracolul”). */
export function raftHtml(texte, recorduri) {
  if (!texte.length) return "";
  const c = citite();
  const liceu = texte[0].clasa > 8;
  const sageata = (incotro, nume, semn) => `<button type="button" class="fls-raft__sageata" data-fls="raft" data-v="${incotro}" aria-label="${nume}">${semn}</button>`;
  return `<p>${liceu ? "Citește prezentarea unei opere, apoi joacă o rundă numai despre ea." : "Citește prezentarea unui text, apoi joacă o rundă numai despre el."}</p>
    <div class="fls-raft__fir">${sageata(-1, "Cele dinainte", "‹")}<ul>${texte.map((t) => {
      const rec = recorduri[`text:${t.slug}`];
      return `<li><button type="button" class="fls-coperta fls-coperta--${esc(t.gen)}" data-fls="text" data-v="${esc(t.slug)}">
        <b>${esc(t.titlu)}</b>
        <small>${esc(t.autor)}</small>
        <span class="fls-coperta__jos"><i>${clasaTextului(t.clasa)}</i>${c[t.slug] && rec == null ? `<i class="is-citit">✓ citit</i>` : ""}${rec == null ? "" : `<i class="is-record" title="Recordul tău">★ ${rec}</i>`}</span>
        ${DESENE[t.gen] || CARTE}
      </button></li>`;
    }).join("")}</ul>${sageata(1, "Următoarele", "›")}</div>`;
}

/** Prezentarea, ca HTML: fiecare subtitlu își ține paragrafele în caseta lui. */
export function prezentareHtml(t) {
  const bucati = [];
  for (const rand of String(t || "").split("\n").map((r) => r.trim()).filter(Boolean)) {
    if (rand.startsWith("## ")) bucati.push({ titlu: rand.slice(3), randuri: [] });
    else (bucati.at(-1) || bucati[bucati.push({ titlu: "", randuri: [] }) - 1]).randuri.push(rand);
  }
  return bucati.map((b) => `<section>${b.titlu ? `<h3>${esc(b.titlu)}</h3>` : ""}${b.randuri.map((r) =>
    `<p>${esc(r).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")}</p>`).join("")}</section>`).join("");
}

/** Deschide foaia cu prezentarea. `titlu`: cât se aduce restul; `jos`: butoanele de sub ea, ca HTML;
 *  `laClic(ce, v, buton)`: un buton cu data-flt a fost apăsat. Dacă întoarce `true`, foaia se închide;
 *  dacă întoarce un text, acela e noul rând de butoane. */
export async function citeste(main, slug, { titlu, jos, laClic, laInchidere }) {
  const dlg = document.createElement("dialog");
  dlg.className = "fls flt";
  dlg.setAttribute("aria-labelledby", "flt-titlu");
  dlg.innerHTML = `<div class="flt-foaie" tabindex="0">
      <header class="flt-cap"><h2 class="fls-titlu" id="flt-titlu">${esc(titlu)}</h2></header>
      <div class="flt-text"><p class="flt-stare" role="status">Se aduce prezentarea…</p></div>
    </div>
    <footer class="flt-jos"><i class="flt-cat" aria-hidden="true"></i><div>${jos}</div></footer>
    <button type="button" class="flt-x" data-flt="inchide" aria-label="Închide prezentarea">×</button>`;
  main.appendChild(dlg); // în pagina jocului, ca să ia culorile ei
  const foaie = dlg.querySelector(".flt-foaie");
  const inchide = () => dlg.close();
  window.addEventListener("hashchange", inchide); // „Înapoi” pe telefon schimbă ecranul de dedesubt
  dlg.addEventListener("close", () => { window.removeEventListener("hashchange", inchide); dlg.remove(); laInchidere?.(); });
  dlg.addEventListener("click", (e) => {
    const b = e.target.closest("[data-flt]");
    if (e.target === dlg || b?.dataset.flt === "inchide") return dlg.close();
    if (b?.dataset.flt === "reia") return void umple();
    const iese = b && laClic?.(b.dataset.flt, b.dataset.v, b);
    if (iese === true) return dlg.close();
    if (typeof iese !== "string") return;
    const cutia = dlg.querySelector(".flt-jos > div");
    cutia.innerHTML = iese;
    cutia.querySelector(`[data-flt="${b.dataset.flt}"][data-v="${b.dataset.v}"]`)?.focus();
  });
  dlg.showModal();
  foaie.focus({ preventScroll: true });

  /* Cât s-a citit: firul de deasupra butoanelor se aprinde odată cu foaia. La capăt, textul e citit. */
  let gata = false;
  const masoara = () => {
    const drum = foaie.scrollHeight - foaie.clientHeight, k = drum > 4 ? Math.min(1, foaie.scrollTop / (drum - 2)) : 1;
    dlg.style.setProperty("--k", k);
    if (k < 1 || !gata || dlg.classList.contains("is-citit")) return;
    dlg.classList.add("is-citit");
    punLocal(CHEIE_CITITE, { ...citite(), [slug]: Date.now() });
  };
  foaie.addEventListener("scroll", masoara, { passive: true });

  async function umple() {
    const t = await aduTextul(slug), loc = dlg.querySelector(".flt-text");
    if (!dlg.isConnected) return;
    if (!t) {
      loc.innerHTML = `<p class="flt-stare">N-am putut aduce prezentarea. <button type="button" class="tgame-btn" data-flt="reia">Încearcă din nou</button></p>`;
      return;
    }
    const minute = Math.max(1, Math.round(t.prezentare.split(/\s+/).length / CUVINTE_PE_MINUT));
    dlg.classList.add(`flt--${t.gen}`);
    dlg.querySelector(".flt-cap").innerHTML = `<p class="flt-fel">${esc(GENURI[t.gen])}, ${clasaTextului(t.clasa)}</p>
      <h2 class="fls-titlu" id="flt-titlu">${esc(t.titlu)}</h2>
      <p class="flt-autor">${t.autor ? `<b>${esc(t.autor)}</b>` : ""}<span>cam ${countNoun(minute, "minut", "minute")} de citit</span></p>${DESENE[t.gen] || CARTE}`;
    loc.innerHTML = prezentareHtml(t.prezentare);
    foaie.scrollTop = 0;
    gata = true;
    masoara();
  }
  await umple();
}
