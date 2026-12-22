// =========================================================
// PUTERILE (migrarea 0155): 50:50, timpul înghețat și scutul. Se câștigă cu răspunsuri bune la rând
// și se folosesc în aceeași rundă. Stau lângă punctaj, câte un loc de fiecare fel: aprins când o ai.
//
//   50:50   ascunde variante greșite, până rămân două;
//   timpul  oprește cronometrul 10 secunde (nici la punctele de viteză nu se socotesc);
//   scutul  stă pregătit până la prima greșeală: la VerbGame păstrează viața și șirul, la FlashGame dă a
//           doua încercare. Greșeala rămâne greșeală: runda nu mai aduce piesele celei fără greșeală.
//
// Aici e numai desenul: locurile, cum vine una nouă, cum se sparge scutul, cum îngheață ceasul. Ce fac în
// joc hotărăște fiecare joc (joc-flash.js, joc-verb.js), cu regula și cererile din puteri-repo.js.
// Stilurile: jocuri.css, iar culorile fiecărei lumi, în stilurile jocului.
// =========================================================
import { calm } from "./joc-comun.js";
import { efect } from "./joc-sunet.js";
import { scantei, sparge, vibreaza, urme } from "./joc-simt.js";

export const NUME = { j: "50:50", t: "Timp înghețat", s: "Scut" };
const FACE = { j: "ascunde variante greșite, până rămân două", t: "oprește cronometrul zece secunde", s: "te apără la prima greșeală" };
const DESEN = {
  j: `<span class="joc-put__j" aria-hidden="true">50<i>:</i>50</span>`,
  t: `<svg viewBox="0 0 24 24" aria-hidden="true"><g class="l"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8 20.2 7.2"/><path d="M9.6 4.1 12 6.4l2.4-2.3M9.6 19.9l2.4-2.3 2.4 2.3M4.6 10.6l3.2-.8-.8-3.2M19.4 13.4l-3.2.8.8 3.2M4.6 13.4l3.2.8-.8 3.2M19.4 10.6l-3.2-.8.8-3.2"/></g></svg>`,
  s: `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="p" d="M12 2.4 4.2 5.5v6c0 4.9 3.3 8.5 7.8 10.1 4.5-1.6 7.8-5.2 7.8-10.1v-6z"/><path class="l" d="m8.7 12.1 2.3 2.4 4.4-4.8"/></svg>`,
};

const somn = (ms) => new Promise((gata) => setTimeout(gata, ms));

function spusul(ce, la, cate) {
  if (!cate) return `${NUME[ce]}: îl câștigi la ${la} răspunsuri bune la rând.`;
  return `${NUME[ce]}: ${FACE[ce]}.${cate > 1 ? ` Ai ${cate}.` : ""}${ce === "s" ? " Stă pregătit, nu trebuie apăsat." : ""}`;
}

function locHtml(ce, la, cate, poate) {
  const spus = spusul(ce, la, cate), cifra = cate > 1 ? `<b class="joc-put__n">${cate}</b>` : "";
  const cls = `joc-put joc-put--${ce}${cate ? " is-are" : ""}`;
  if (ce === "s") return `<span class="${cls}" data-put="s" role="img" aria-label="${spus}" title="${spus}">${DESEN.s}${cifra}</span>`;
  return `<button type="button" class="${cls}" data-put="${ce}" aria-label="${spus}" title="${spus}"${cate && poate !== false ? "" : " disabled"}>${DESEN[ce]}${cifra}</button>`;
}

/** Locurile. `lume`: flash | verb; `are`: { j, t, s }; `feluri`: ce se poate câștiga în runda asta, cu
 *  pragul la care vine (puteri-repo.js, felurile); `poate`: { j: false } = acum nu se poate folosi. */
export const puteriHtml = (lume, are, feluri, poate = {}) => (feluri.length
  ? `<span class="joc-puteri joc-puteri--${lume}" role="group" aria-label="Puteri">${feluri.map(([ce, la]) => locHtml(ce, la, are[ce] || 0, poate[ce])).join("")}</span>`
  : "");

/** Le desenează din nou, pe locul lor. Dacă una avea focalizarea, o păstrează. */
export function arataPuterile(root, lume, are, feluri, poate = {}) {
  const loc = root.querySelector(".joc-puteri");
  if (!loc) return;
  const foc = document.activeElement?.closest?.(".joc-puteri") === loc ? document.activeElement.dataset.put : null;
  loc.innerHTML = feluri.map(([ce, la]) => locHtml(ce, la, are[ce] || 0, poate[ce])).join("");
  if (foc) {
    const b = loc.querySelector(`[data-put="${foc}"]:not([disabled])`);
    if (b) b.focus({ preventScroll: true }); else root.querySelector(".vrb-scena__in, .fls-card .tgame-opt:not([disabled]), .fls-camp")?.focus({ preventScroll: true });
  }
}

/** A venit o putere: zboară din `din` (de unde s-a câștigat) în locul ei. */
export async function vinePuterea(root, ce, din, lume) {
  const loc = root.querySelector(`.joc-puteri [data-put="${ce}"]`);
  if (!loc) return;
  const a = din?.getBoundingClientRect(), b = loc.getBoundingClientRect();
  if (!calm() && a?.width && b.width) {
    const zbor = document.createElement("span");
    zbor.className = `joc-put joc-put--${ce} is-are joc-put--zbor joc-puteri--${lume}`;
    zbor.setAttribute("aria-hidden", "true");
    zbor.innerHTML = DESEN[ce];
    document.body.append(zbor);
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    const mx = (x0 + x1) / 2 + (x1 > x0 ? -60 : 60), my = Math.min(y0, y1) - 90;
    const cadre = [
      { transform: `translate(${x0}px,${y0}px) translate(-50%,-50%) scale(0.2) rotate(-40deg)`, opacity: 0 },
      { transform: `translate(${x0}px,${y0 - 30}px) translate(-50%,-50%) scale(1.8) rotate(8deg)`, opacity: 1, offset: 0.22 },
      { transform: `translate(${mx}px,${my}px) translate(-50%,-50%) scale(1.5) rotate(-6deg)`, offset: 0.6 },
      { transform: `translate(${x1}px,${y1}px) translate(-50%,-50%) scale(1)`, opacity: 1 },
    ], timp = { duration: 950, easing: "cubic-bezier(.3,.7,.4,1)" };
    const zborul = zbor.animate(cadre, timp);
    if (lume === "verb") urme(zbor, cadre, timp, { cate: 2, pas: 40, tarie: 0.34, mic: 0.9 }); // la VerbGame, cu o dâră de lumină
    await zborul.finished.catch(() => {});
    zbor.remove();
  }
  const acum = root.querySelector(`.joc-puteri [data-put="${ce}"]`); // între timp se poate fi redesenat
  if (!acum) return;
  acum.classList.remove("vine");
  void acum.offsetWidth;
  acum.classList.add("vine");
  efect("putere");
  vibreaza("treapta");
  scantei(acum, { cate: 12, departe: 48, culori: lume === "flash" ? ["#ffe34d", "#ffffff", "#ff5a94"] : ["#ffffff", "#5cf2ff", "#ffe27a"], urma: lume === "verb" });
}

/** Variantele pe care le ascunde 50:50: se sting, una după alta. */
export async function stinge(butoane) {
  const inchise = butoane.map((b) => b?.disabled);
  for (const [k, b] of butoane.entries()) {
    if (!b) continue;
    if (k && !calm()) await somn(170);
    // A răspuns cât se stingea cea dinainte: verdictul a îmbrăcat deja porțile (VerbGame le păstrează), aceasta rămâne așa.
    if (b.disabled && !inchise[k]) continue;
    b.classList.add("is-ascunsa");
    b.disabled = true;
    b.setAttribute("aria-hidden", "true");
    b.tabIndex = -1;
  }
}

/** Scutul apără: o bulă cu un scut apare peste `unde`, apoi se sparge. */
export function scutul(root, unde, lume) {
  efect("scut");
  vibreaza([30, 40, 30]);
  const loc = root.querySelector('.joc-puteri [data-put="s"]');
  loc?.classList.add("se-sparge");
  setTimeout(() => loc?.classList.remove("se-sparge"), 900);
  const r = unde?.getBoundingClientRect();
  if (calm() || !r?.width) return;
  const b = document.createElement("span");
  b.className = `joc-scut joc-puteri--${lume}`;
  b.setAttribute("aria-hidden", "true");
  b.innerHTML = DESEN.s;
  b.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
  document.body.append(b);
  setTimeout(() => { sparge(b); b.remove(); }, 620);
}

/** Cronometrul îngheață (`el`: bara lui), cât `ms`. Se topește singur; `dezgheata` îl oprește mai devreme. */
export function ingheata(el, ms) {
  efect("ingheata");
  vibreaza([12, 30, 12]);
  if (!el) return;
  el.style.setProperty("--topit", `${ms}ms`);
  el.classList.remove("is-inghetat");
  void el.offsetWidth;
  el.classList.add("is-inghetat");
}
export function dezgheata(el, cuSunet = true) {
  if (!el?.classList.contains("is-inghetat")) return;
  el.classList.remove("is-inghetat");
  if (cuSunet) efect("dezgheata");
}
