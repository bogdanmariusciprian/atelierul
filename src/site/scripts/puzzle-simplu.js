// =========================================================
// PUZZLE: masa simplă, pentru browserele fără WebGL2 (calculatoare vechi, plăci video blocate).
// Aceleași piese și aceleași locuri, desenate cu SVG; o piesă se așază cu o apăsare.
//
// Se poartă în afară ca masa 3D (puzzle-masa.js): incepe, soseste, pune, inTava, asezate, opreste.
// =========================================================
import { drum } from "./puzzle-piese.js";

export function faMasaSimpla({ masa, plansa, tava, taiere, url, la = {} }) {
  const { piese, raport, latura } = taiere, h = raport * 1000, spune = (ce, ...x) => la[ce]?.(...x);
  const asezate = new Set();
  let ordine = [];
  const id = `pzs-${Math.random().toString(36).slice(2, 8)}`;
  const svg = (cls, vb, cuprins) => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true"><defs><pattern id="${id}${cls}" patternUnits="userSpaceOnUse" width="1000" height="${h}"><image href="${url}" width="1000" height="${h}" preserveAspectRatio="none"/></pattern></defs>${cuprins(`url(#${id}${cls})`)}</svg>`;
  const corp = (i, fill) => `<path d="${drum(piese[i].contur, true)}" fill="${fill}" stroke="rgb(0 0 0 / .45)" stroke-width="3"/>`;

  masa.classList.add("e-simpla");
  const sus = plansa.appendChild(document.createElement("div")), jos = tava.appendChild(document.createElement("div"));
  sus.className = "pzs-sus"; jos.className = "pzs-jos";

  function deseneaza() {
    sus.innerHTML = svg("pzs-plansa", `0 0 1000 ${h}`, (f) => [...asezate].map((i) => corp(i, f)).join(""));
    const l = latura * 1000 * 1.65;
    jos.innerHTML = ordine.slice(0, 6).map((i) => `<button type="button" data-pzs="${i}" aria-label="Așază piesa la locul ei">${svg(`pzs-p${i}`, `${piese[i].cx * 1000 - l / 2} ${piese[i].cy * 1000 - l / 2} ${l} ${l}`, (f) => corp(i, f))}</button>`).join("");
  }
  function pune(i = ordine[0]) {
    if (!ordine.includes(i)) return false;
    ordine = ordine.filter((x) => x !== i);
    asezate.add(i);
    deseneaza();
    spune("asezare", i);
    if (asezate.size === piese.length) spune("gata");
    return true;
  }
  const laClic = (e) => { const b = e.target.closest("[data-pzs]"); if (b) { spune("apucare", Number(b.dataset.pzs)); pune(Number(b.dataset.pzs)); } };
  tava.addEventListener("click", laClic);

  return {
    incepe({ asezate: a = [], inTava = [] }) { asezate.clear(); a.forEach((i) => asezate.add(i)); ordine = [...inTava]; deseneaza(); },
    soseste(i) { ordine = [i, ...ordine.filter((x) => x !== i)]; deseneaza(); },
    pune, masoara() {},
    get inTava() { return [...ordine]; },
    get asezate() { return [...asezate]; },
    opreste() { tava.removeEventListener("click", laClic); masa.classList.remove("e-simpla"); sus.remove(); jos.remove(); },
  };
}
