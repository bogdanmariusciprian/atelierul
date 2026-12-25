// =========================================================
// REZERVORUL: ce se face din timpul rămas. La FlashGame e un borcan în care se strâng scânteile, la
// VerbGame, rezervorul navei. Plin, aduce o piesă pentru album, chiar dacă runda a avut și greșeli; ce
// trece peste rămâne pentru următoarea.
//
// Socoteala o face serverul (migrarea 0154). Aici numai se vede cum se umple. Stilurile: jocuri.css.
// =========================================================
import { calm, urcaCifra } from "./joc-comun.js";
import { efect } from "./joc-sunet.js";
import { scantei, tresare, vibreaza, urme } from "./joc-simt.js";

const intre = (a, b) => a + Math.random() * (b - a);
const somn = (ms) => new Promise((gata) => setTimeout(gata, ms));
let nr = 0; // fiecare desen are decupajul lui

/* Un strat peste pagină, fără să prindă apăsări; pleacă singur (ca în joc-simt.js). */
function strat(ms) {
  const s = document.createElement("div");
  s.className = "joc-strat";
  s.setAttribute("aria-hidden", "true");
  document.body.append(s);
  setTimeout(() => s.remove(), ms + 80);
  return s;
}

const BORCAN = "M20 22h40v5c9 4 13 11 13 21v28c0 8-5 13-13 13H20C12 89 7 84 7 76V48c0-10 4-17 13-21z";
const FULGERAS = "M5 0 0 8h4l-2 7 8-10H6l2-5z";
const DESEN = {
  // Sticla are nivelul între y = 27 (plin) și y = 89 (gol).
  flash: (id) => `<svg class="joc-rez__vas" viewBox="0 0 80 96" style="--inalt:62px" aria-hidden="true">
      <clipPath id="${id}"><path d="${BORCAN}"/></clipPath>
      <path class="sticla" d="${BORCAN}"/>
      <g clip-path="url(#${id})"><g class="nivel"><path class="plinul" d="M0 27l8-6 6 8 10-9 7 8 10-7 7 9 10-9 7 7 9-8 6 7v70H0z"/>
        ${[[16, 40], [46, 36], [30, 56], [56, 62], [13, 68], [40, 76]].map(([x, y], i) => `<path class="licar" style="--i:${i}" transform="translate(${x} ${y})" d="${FULGERAS}"/>`).join("")}</g></g>
      <path class="contur" d="${BORCAN}"/><path class="luciu" d="M16 52c0-8 2-13 7-17"/><path class="semne" d="M64 43h9M64 58h9M64 74h9"/>
      <rect class="capac" x="15" y="7" width="50" height="16" rx="6"/></svg>`,
  // Capsula, între y = 10 și y = 88.
  verb: (id) => `<svg class="joc-rez__vas" viewBox="0 0 80 96" style="--inalt:78px" aria-hidden="true">
      <defs><clipPath id="${id}"><rect x="16" y="10" width="48" height="78" rx="22"/></clipPath>
        <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe27a"/><stop offset=".45" stop-color="#ff8a5c"/><stop offset="1" stop-color="#e0337c"/></linearGradient></defs>
      <path class="talpi" d="M22 84l-10 9M58 84l10 9M40 10V3M33 3h14"/>
      <rect class="sticla" x="16" y="10" width="48" height="78" rx="22"/>
      <g clip-path="url(#${id})"><g class="nivel"><path class="plinul" fill="url(#${id}c)" d="M-40 12q10-7 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0v84H-40z"/>
        ${[[28, 40, 2.4], [50, 60, 3], [36, 74, 2], [46, 34, 1.7], [30, 58, 1.8]].map(([x, y, r], i) => `<circle class="licar" style="--i:${i}" cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g></g>
      <rect class="contur" x="16" y="10" width="48" height="78" rx="22"/><path class="luciu" d="M24 56V34c0-7 3-11 8-13"/><path class="semne" d="M55 30h9M55 49h9M55 68h9"/></svg>`,
};
const NUME = { flash: "Borcanul cu scântei", verb: "Rezervorul navei" };

/** Timpul rămas se face puncte: picături de lumină curg din `din` (un element) în `unde`. `lume`: flash =
 *  stele cu contur, verb = neon. `laSosire` se cheamă când ajunge prima. */
export function curge(din, unde, { cate = 14, lume = "verb", ms = 560, laSosire } = {}) {
  const a = din?.getBoundingClientRect(), b = unde?.getBoundingClientRect();
  if (!a?.width || !b?.width || calm()) return void laSosire?.();
  const s = strat(ms * 2), x1 = b.left + b.width / 2, y1 = b.top + b.height / 2, culori = lume === "flash" ? ["#ffe34d", "#ffffff", "#ffc21a"] : ["#ffe27a", "#5cf2ff", "#ff9ecb"];
  s.classList.add(`joc-strat--${lume}`);
  for (let i = 0; i < cate; i++) {
    const p = document.createElement("i"), x0 = a.left + ((i + intre(0.1, 0.9)) / cate) * a.width, y0 = a.top + a.height * intre(0.3, 0.7), m = lume === "flash" ? intre(11, 19) : intre(5, 9);
    const mx = x0 + (x1 - x0) * 0.35 + intre(-50, 50), my = y0 + (y1 - y0) * 0.3 + intre(-46, 46);
    p.style.cssText = `width:${m}px;height:${m}px;margin:${-m / 2}px;background:${culori[i % 3]};color:${culori[i % 3]}`;
    s.append(p);
    const cadre = [{ transform: `translate(${x0}px,${y0}px) scale(0)` }, { transform: `translate(${mx}px,${my}px) scale(1.25) rotate(90deg)`, offset: 0.4, easing: "cubic-bezier(.5,0,.8,.5)" }, { transform: `translate(${x1}px,${y1}px) scale(.35) rotate(220deg)` }];
    const timp = { duration: ms, delay: (i / cate) * ms * 0.7, easing: "cubic-bezier(.2,.8,.4,1)", fill: "both" };
    p.animate(cadre, timp).onfinish = () => p.remove();
    if (lume === "verb") urme(p, cadre, timp, { cate: 3, pas: 16, tarie: 0.5 }); // la VerbGame, picăturile de neon lasă o dâră de lumină
  }
  if (laSosire) setTimeout(laSosire, ms);
}

/** Desenul, câte sunt în el și un rând de text. `lume`: flash | verb; `are`: null = nu se știe încă; `drum`: și drumul
 *  premiului, lângă el (drumulHtml). */
export const rezervorHtml = (lume, { are, din }, jos = "", drum = "") => `<div class="joc-rez" data-rez="${lume}" style="--n:${(are || 0) / din}">${DESEN[lume](`rez${++nr}`)}
    <div class="joc-rez__text"><p class="joc-rez__nume"><b>${NUME[lume]}</b> <span><b data-are>${are || 0}</b> din ${din}</span></p><p class="joc-rez__jos">${jos}</p></div>${drum}</div>`;

/** Drumul premiului, desenat: vasul plin → o piesă → albumul. `lume`: flash | verb; `acum`: s-a umplut chiar în runda
 *  aceasta. Același la amândouă jocurile, la sfârșitul rundei și în „Cum se joacă”. */
export const drumulHtml = (lume, acum = false) => `<ol class="joc-drum${acum ? " e-acum" : ""}" data-lume="${lume}" aria-label="Ce aduce ${lume === "flash" ? "borcanul" : "rezervorul"} plin">
    <li>${DESEN[lume](`rez${++nr}`)}<span>${lume === "flash" ? "borcanul" : "rezervorul"} plin</span></li>
    <li><svg viewBox="0 0 40 40" aria-hidden="true"><path class="piesa" d="M6 13h8.2a4.5 4.5 0 1 1 8.2 0H31v8.4a4.5 4.5 0 1 1 0 8.2V37H6z"/></svg><span>o piesă</span></li>
    <li><svg viewBox="0 0 40 40" aria-hidden="true"><path class="rama" d="M4 5h32v30H4z"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path class="loc${i % 4 === 1 ? "" : " da"}" d="M${7 + (i % 3) * 9} ${8 + (i > 2) * 12.5}h7.5v11h-7.5z"/>`).join("")}</svg><span>albumul tău</span></li>
  </ol>`;

/** Pune altă cifră, fără spectacol: a venit din cont. */
export function arataRezervorul(root, { are, din }) {
  const el = root.querySelector("[data-rez]");
  if (!el) return;
  el.style.setProperty("--n", are / din);
  el.querySelector("[data-are]").textContent = are;
}

/** La sfârșitul rundei: timpul strâns curge din `dinCe` în vas, iar când se umple, vasul dă pe dinafară.
 *  `rez`: { inainte, plus, din }, cum vine de la server. Se împlinește când s-a liniștit. */
export async function umpleRezervorul(root, dinCe, { inainte, plus, din }) {
  const el = root.querySelector("[data-rez]");
  if (!el || !plus) return;
  const cifra = el.querySelector("[data-are]"), vas = el.querySelector(".joc-rez__vas"), rest = (inainte + plus) % din;
  if (calm()) return arataRezervorul(root, { are: rest, din });
  await somn(1300); // întâi se vede cât a adus runda
  if (!el.isConnected) return;
  curge(dinCe, vas, { cate: Math.min(26, 8 + plus / 4), lume: el.dataset.rez });
  await somn(480);
  for (let are = inainte, de = plus; de > 0 && el.isConnected;) {
    const pana = Math.min(din, are + de), cat = 450 + 900 * ((pana - are) / din);
    efect("umple");
    urcaCifra(cifra, pana, { dela: are, cat, laPas: (v) => el.style.setProperty("--n", v / din) });
    await somn(cat);
    de -= pana - are; are = pana;
    if (are < din) break;
    el.classList.add("e-plin");
    efect("plin");
    vibreaza("piesa");
    tresare(vas, 0.7, 500);
    scantei(vas, { cate: 22, departe: 90, culori: ["#ffe34d", "#ffffff", "#ff8a5c"], urma: el.dataset.rez === "verb" });
    await somn(950);
    el.classList.remove("e-plin");
    are = 0;
    if (!de) arataRezervorul(root, { are: 0, din });
  }
}
