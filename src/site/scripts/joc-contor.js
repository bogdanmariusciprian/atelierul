// =========================================================
// CONTORUL MECANIC: un punctaj ale cărui cifre stau pe roți, ca la contorul unei mașini. Când vin puncte,
// fiecare roată se rotește în sus, de la cifra veche la cea nouă, trecând prin cele dintre ele: întâi
// unitățile, apoi zecile, apoi sutele, cum se duce o „ținere” de la o roată la alta. La capăt, roata trece
// o idee de cifră și se așază înapoi, ca prinsă de un clichet. O roată nu se învârte niciodată de mai multe
// ori: la orice pas se citește ce scrie pe ea.
//
// Cifra adevărată rămâne în pagină (o citesc cititorul de ecran și probele, ea ține și locul); roțile se
// pun peste ea numai cât se rotesc, apoi pleacă. Mai puțină mișcare: cifra se schimbă pe loc.
//
//   <b class="joc-contor">${contorHtml(n)}</b>     rotesteContorul(b, n2)
// Stilurile: jocuri.css (.joc-contor). Litera, culoarea și strălucirea sunt ale elementului.
// =========================================================
import { calm } from "./joc-comun.js";

const PESTE = 0.1;    // cât trece roata de cifră înainte să se așeze (din pas)
const ULTIMUL = 20;   // rândul ultimei cifre de pe roată (al doilea 9; jocuri.css)

/** Cuprinsul unui contor care arată `n`. */
export const contorHtml = (n) => `<span class="joc-contor__n">${Number(n) || 0}</span>`;

/* Locul de pe roată al unei cifre: 0 = gol (o cifră care încă nu e), 1–10 = 0–9, 11–20 = 0–9 a doua oară. */
const loc = (c) => (c === " " ? 0 : 1 + Number(c));
const roata = () => {
  const r = document.createElement("i");
  r.append(document.createElement("i"));
  return r;
};

/** Duce contorul `el` la `pana`. `dela`: ce arată roțile la pornire, dacă nu numărul de acum (de pildă "", ca
 *  toate să pornească de la gol); `lent`: de câte ori mai încet. Întoarce o promisiune, gata când s-au oprit. */
export function rotesteContorul(el, pana, { dela = null, lent = 1 } = {}) {
  const n = el?.querySelector(":scope > .joc-contor__n");
  if (!n) { if (el) el.textContent = pana; return Promise.resolve(); }
  const spre = String(pana), inainte = dela ?? n.textContent;
  n.textContent = spre;
  let r = el.querySelector(":scope > .joc-contor__r");
  if (inainte === spre && r) return Promise.resolve(); // se rotește deja spre ea
  if (calm() || inainte === spre || !el.animate || (Number(spre) < Number(inainte || 0) && !r)) { gata(el); return Promise.resolve(); }

  // Roțile, de la dreapta (unitățile) la stânga. Dacă se rotesc deja, pornesc de unde sunt acum.
  const L = Math.max(spre.length, inainte.length, r ? r.children.length : 0);
  const vechi = inainte.padStart(L, " "), nou = spre.padStart(L, " ");
  const acum = [];
  if (r) {
    const { d, pas } = loculRotilor(r);
    for (const s of r.querySelectorAll(":scope > i > i")) {
      const y = parseFloat(getComputedStyle(s).translate.split(" ")[1]) || 0;
      s.getAnimations().forEach((a) => a.cancel());
      acum.push((d - y) / pas);
    }
    while (r.children.length < L) { r.prepend(roata()); acum.unshift(0); }
  } else {
    r = document.createElement("span");
    r.className = "joc-contor__r";
    r.setAttribute("aria-hidden", "true");
    for (let i = 0; i < L; i++) { r.append(roata()); acum.push(loc(vechi[i])); }
    el.append(r);
    masoara(el, n, r);
  }
  el.classList.add("e-roteste");

  const { d, pas } = loculRotilor(r), y = (p) => `0 ${(d - p * pas).toFixed(3)}px`; // unde stă roata pe cifra p
  const roti = [...r.children], porniri = [];
  roti.forEach((o, i) => {
    const k = L - 1 - i, s = o.firstElementChild; // k: 0 = unitățile
    const p0 = acum[i] >= 11 ? acum[i] - 10 : acum[i];
    let p1 = loc(nou[i]);
    if (nou[i] !== " " && p1 < p0 - 0.001) p1 += 10; // în sus, peste 9, la 0 de pe tura a doua a roții
    s.style.translate = y(p1 >= 11 ? p1 - 10 : p1); // unde rămâne, cât ține animația și după
    const pasi = p1 - p0;
    if (pasi < 0.001) return;
    const ms = Math.min(820, 380 + 48 * pasi) * lent, varf = p1 + Math.min(PESTE, pasi * 0.5);
    porniri.push(s.animate([
      { translate: y(p0), easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
      { translate: y(varf), offset: 0.8, easing: "cubic-bezier(0.37, 0, 0.63, 1)" },
      { translate: y(p1) },
    ], { duration: ms, delay: k * 55 * lent, fill: "backwards" }).finished);
  });
  return Promise.all(porniri).then(() => { if (n.textContent === spre) gata(el); }, () => {});
}

/* Unde cade, la oprire, cifra roții față de cifra adevărată. Rândurile roții sunt mai înalte decât rândul cifrei, iar
   browserul rotunjește la pixel spațiul de deasupra literei: socotită numai din pas, roata oprită ar sta cu o jumătate
   de pixel mai sus decât cifra pe care o lasă în loc. De aceea se măsoară, pe un rând de probă din roată: `d` e
   mutarea la care rândul 0 al roții cade pe cifra adevărată, `pas` e cât e un rând (în pixelii contorului). */
function masoara(el, n, r) {
  const s = r.querySelector(":scope > i > i"), rg = document.createRange(), t = document.createTextNode("0");
  const k = el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).height) || 1; // contorul, mărit ori micșorat
  const pas = Math.round(parseFloat(getComputedStyle(s).lineHeight) * 64) / 64; // cum așază browserul rândurile
  s.append(t); // cade pe ultimul rând al roții, după cifrele din ::before
  rg.selectNodeContents(t);
  const roata = rg.getBoundingClientRect().top;
  t.remove();
  rg.selectNodeContents(n);
  const adev = rg.getBoundingClientRect().top;
  r.dataset.pas = pas;
  r.dataset.d = Number.isFinite(adev - roata) ? (adev - roata) / k + ULTIMUL * pas : 0;
}
const loculRotilor = (r) => ({ d: Number(r.dataset.d) || 0, pas: Number(r.dataset.pas) || 16 });

/* Roțile pleacă: rămâne cifra adevărată, așa cum o scrie pagina. */
function gata(el) {
  el.querySelector(":scope > .joc-contor__r")?.remove();
  el.classList.remove("e-roteste");
}
