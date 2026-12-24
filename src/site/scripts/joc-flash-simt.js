// =========================================================
// CE SE VEDE ȘI SE SIMTE LA UN RĂSPUNS, la FlashGame: fulgerul mascotei, intrusul rupt în două, bucuria și
// supărarea pe trepte, vorbele de la sfârșitul rundei. La fel la jocul de unul singur (joc-flash.js) și „Cu
// colegii” (joc-camera-flash-viu.js): cine schimbă ceva aici schimbă la amândouă.
//
// Nimic de aici nu ține minte ceva și nu știe a câta e întrebarea: i se spune. `ceas` e setTimeout ori unul al
// camerei, care se poate opri când vine faza următoare. Stilurile: joc-flash.css.
// =========================================================
import { calm, plusPuncte, drumDeFulger } from "./joc-comun.js";
import { tresare, impinge, incetinitor, sparge, vibreaza } from "./joc-simt.js";

/** La o întrebare specială, pagina trece din galben în mov (joc-flash.css). */
export const lumina = (speciala) => { if (speciala) document.body.dataset.moment = "special"; else delete document.body.dataset.moment; };

export const mijlocul = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

export function trasneste(x0, y0, x1, y1) {
  const d = drumDeFulger(x0, y0, x1, y1);
  document.body.insertAdjacentHTML("beforeend", `<svg class="fls-trasnet" aria-hidden="true">${`<path d="${d}"/>`.repeat(3)}</svg>`);
  const s = document.body.lastElementChild;
  setTimeout(() => s.remove(), 560);
}

/* Intrusul nimerit: două copii, tăiate pieziș, cad de pe foaie. */
function rupeInDoua(opt) {
  for (const parte of ["st", "dr"]) {
    const c = opt.cloneNode(true);
    c.querySelector(".fls-opt__spune")?.remove();
    c.classList.remove("opt-correct", "is-scoasa");
    c.classList.add("fls-jumatate", `fls-jumatate--${parte}`);
    c.setAttribute("aria-hidden", "true");
    c.removeAttribute("data-fls");
    c.removeAttribute("data-cam");
    c.style.cssText += `;--o:${getComputedStyle(opt).getPropertyValue("--o")};left:${opt.offsetLeft}px;top:${opt.offsetTop}px;width:${opt.offsetWidth}px;height:${opt.offsetHeight}px`;
    opt.closest(".fls-card").appendChild(c);
    setTimeout(() => c.remove(), 1150);
  }
}

/** Un răspuns bun se simte în palmă ca un curent mic, mai lung cu cât sunt mai multe la rând. */
export const curentMic = (sir) => vibreaza([14, 22, 14, 170, 30, 18, 30, 18, 46 + sir * 24]);

/** Câte instrumente are muzica (1–4), după șir. */
export const instrumente = (sir) => (sir >= 8 ? 4 : sir >= 5 ? 3 : sir >= 3 ? 2 : 1);

/** Fața și gesturile mascotei la verdict. Bucuria crește cu șirul, pe șapte trepte (1, 2, 3, 4–5, 6–7, 8–9,
 *  10+); supărarea, cu greșelile la rând. `asteapta`: cât mai e până la întrebarea următoare, în ms. */
export function chipul(mascota, { bun, special, sir, greseli, asteapta }) {
  const rele = bun ? 0 : Math.min(7, Math.max(1, greseli));
  mascota?.trepte(bun ? [1, 2, 3, 4, 6, 8, 10].filter((p) => sir >= p).length || 1 : 0, rele);
  if (bun) mascota?.stare(special ? "dans" : "bucurie", asteapta - 500); else mascota?.stare("frica", rele >= 2 ? undefined : 1200, "trist");
}

/** Greșeala: foaia se clatină, cu umbră roșie, iar varianta aleasă se sparge (balonul ales nu: se dezumflă).
 *  `poza`: cum arăta varianta înainte de verdict. */
export function greseala({ card, masa, expirat, poza, pocnit }) {
  vibreaza("rau");
  card.classList.add("tgame-shake"); // umbra roșie
  tresare(masa, expirat ? 0.7 : 1);
  if (poza && !pocnit) sparge(card.querySelector(".opt-wrong"), poza);
}

/** Răspunsul bun: scena vine o clipă spre tine, punctele se ridică, iar mascota (`cine()`: cea de acum) trimite
 *  fulgerul; întâi lovește varianta (`tinta`), apoi trece în celula bateriei. `perfect`: ultima întrebare, fără
 *  nicio greșeală în toată runda. `laPuncte`: ce mai curge spre punctaj. `rupe`: intrusul, unde nu sunt baloane. */
export function lovitura({ masa, tinta, celula, puncte, plus, cine, asteapta, perfect, rupe, laPuncte, ceas = setTimeout }) {
  impinge(masa);
  if (perfect) ceas(() => incetinitor(900), 260);
  plusPuncte(puncte, plus, "fls-plus");
  laPuncte?.();
  if (rupe) rupeInDoua(tinta);
  const m = cine();
  const [x, y] = mijlocul(tinta);
  if (m) {
    const { acum } = m, [x0, y0] = m.tinteste([x, y]);
    trasneste(x0, y0, x, y);
    ceas(() => { const a = cine(); if (a?.acum === "tinteste") a.stare(acum, asteapta - 900); }, 330);
  }
  ceas(() => {
    if (!celula?.isConnected) return;
    trasneste(...mijlocul(tinta), ...mijlocul(celula));
    celula.classList.add("vine");
  }, 230);
}

// ---------- sfârșitul rundei ----------

/** Titlul de la sfârșit, după punctajul din 100 (sub 100; la 100 îl spune jocul). */
export const vorbaPunctajului = (p) => (p >= 80 ? "Foarte bine!" : p >= 50 ? "Bine! Mai ai puțin până sus." : "Citește explicațiile și mai joacă o rundă.");

/** Mascota la sfârșit, după punctajul din 100: dansează, salută ori se întristează o clipă, apoi spune ceva
 *  (`vorbeste(peste câte ms, ce)`). */
export function laSfarsit(mascota, p, vorbeste) {
  if (p >= 80) mascota.stare("dans", p === 100 ? 7000 : 3600, "mandru"); else if (p >= 50) mascota.stare("salut"); else mascota.stare("trist", 4000);
  vorbeste(p >= 50 ? 900 : 2600, p === 100 ? "Tunete și fulgere!" : p >= 80 ? "Ce energie!" : p >= 50 ? "Mai avem curent!" : "Ne reîncărcăm?");
}
