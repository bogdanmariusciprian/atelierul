// =========================================================
// SIMȚUL JOCULUI: ce face ca o apăsare să se simtă. Camera care tresare, încetinitorul, telefonul care
// vibrează, scânteile, variantele care se sparg și cele care se strivesc sub deget ca un arc. Le folosesc
// VerbGame și FlashGame.
//
// Cine a cerut mai puțină mișcare nu vede și nu simte nimic din toate acestea.
// =========================================================
import { calm, timp } from "./joc-comun.js";
import { sunetPornit, subApa } from "./joc-sunet.js";

const intre = (a, b) => a + Math.random() * (b - a);

/** Camera tresare: scena sare puțin în toate părțile, tot mai încet. `tare`: 1 = o greșeală. */
export function tresare(el, tare = 1, ms = 440) {
  if (!el || calm()) return;
  const n = Math.round(ms / 32);
  const cadre = Array.from({ length: n }, (_, i) => {
    const q = (1 - i / n) ** 2 * tare;
    return { transform: `translate(${intre(-11, 11) * q}px, ${intre(-8, 8) * q}px) rotate(${intre(-0.8, 0.8) * q}deg)` };
  });
  el.animate([...cadre, { transform: "none" }], ms);
}

/** Scena vine o clipă spre tine, la un răspuns bun. */
export function impinge(el, cat = 1.015) {
  if (el && !calm()) el.animate([{ transform: "none" }, { transform: `scale(${cat})`, offset: 0.28 }, { transform: "none" }], { duration: 280, easing: "ease-out" });
}

/** Încetinitorul: tot ce se mișcă acum pe ecran merge o vreme de câteva ori mai încet, iar muzica se
 *  aude ca de sub apă. Cerul și strigătele se uită la `timp.k`. */
let revine = 0, incete = [];
export function incetinitor(ms = 800, k = 0.22) {
  if (calm()) return;
  inapoi();
  timp.k = k;
  // fiecare își ține viteza ei (vârtejul din porțile VerbGame nu merge cu 1): se înmulțește, apoi revine la ea
  incete = document.getAnimations().filter((a) => a.playState === "running").map((a) => [a, a.playbackRate]);
  incete.forEach(([a, v]) => a.updatePlaybackRate(v * k));
  subApa(ms);
  revine = setTimeout(inapoi, ms);
}
function inapoi() {
  clearTimeout(revine);
  timp.k = 1;
  incete.forEach(([a, v]) => a.updatePlaybackRate(v));
  incete = [];
}

/** Telefonul vibrează, dacă sunetul e pornit. Pe iPhone nu se poate. */
const MODELE = { atinge: 8, bun: 16, treapta: [18, 40, 18, 40, 46], aur: [20, 30, 20, 30, 70], rau: [40, 60, 90], pierdut: [70, 60, 70, 60, 220], tic: 10, piesa: [12, 50, 12, 50, 12, 50, 60] };
export function vibreaza(model) {
  if (sunetPornit() && !calm()) navigator.vibrate?.(MODELE[model] || model);
}

/* Un strat peste pagină, fără să prindă apăsări; pleacă singur. */
function strat(ms) {
  const s = document.createElement("div");
  s.className = "joc-strat";
  s.setAttribute("aria-hidden", "true");
  document.body.append(s);
  setTimeout(() => s.remove(), ms + 80);
  return s;
}

/** Scântei care țâșnesc de pe marginea unui element. `urma`: fiecare lasă în urmă o dâră de lumină care se
 *  stinge spre coadă (VerbGame); scânteia crește și se strânge din vârf, nu de la mijloc, deci dâra rămâne mereu
 *  în spatele ei. */
export function scantei(el, { cate = 18, culori = ["#ffffff", "#7dffb0", "#5cf2ff"], departe = 110, urma = false } = {}) {
  const r = el?.getBoundingClientRect();
  if (!r?.width || calm()) return;
  const s = strat(760);
  for (let i = 0; i < cate; i++) {
    const u = (i / cate) * Math.PI * 2 + intre(-0.2, 0.2), x = r.left + r.width / 2 + Math.cos(u) * r.width * 0.48, y = r.top + r.height / 2 + Math.sin(u) * r.height * 0.46;
    const d = intre(0.45, 1) * departe, b = document.createElement("i"), g = (u * 180) / Math.PI, c = culori[i % culori.length];
    if (urma) {
      const w = intre(10, 24) * 1.7; // vârful rămâne pe locul scânteii obișnuite, coada se întinde în urma lui
      b.style.cssText = `left:${x - w / 2}px;top:${y}px;width:${w}px;height:3px;border-radius:9px;transform-origin:100% 50%;background:linear-gradient(90deg,transparent,${c} 58%,#fff 90%,${c});filter:drop-shadow(0 0 3px ${c})`;
    } else b.style.cssText = `left:${x}px;top:${y}px;width:${intre(10, 24)}px;height:3px;border-radius:9px;background:${c};box-shadow:0 0 10px ${c}`;
    s.append(b);
    b.animate([{ transform: `translate(-50%,-50%) rotate(${g}deg) scaleX(0.2)`, opacity: 1 }, { transform: `translate(-50%,-50%) translate(${Math.cos(u) * d}px,${Math.sin(u) * d}px) rotate(${g}deg) scaleX(1)`, opacity: 1, offset: 0.55 },
      { transform: `translate(-50%,-50%) translate(${Math.cos(u) * d * 1.25}px,${Math.sin(u) * d * 1.25 + 14}px) rotate(${g}deg) scaleX(0)`, opacity: 0 }], { duration: intre(420, 700), easing: "cubic-bezier(.15,.8,.4,1)", fill: "forwards" });
  }
}

/** Urme de lumină în spatele a ceva care zboară repede (VerbGame): `cate` copii ale lui `el`, tot mai mici și mai
 *  stinse, care merg pe același drum (`cadre` și `cum`, ca la el.animate) cu câte `pas` ms în urmă. Stau înaintea
 *  lui în pagină, deci sub el, și pleacă singure. `tarie`: cât de aprinsă e prima; `mic`: cât din el e fiecare. */
export function urme(el, cadre, cum, { cate = 2, pas = 24, tarie = 0.45, mic = 0.84 } = {}) {
  if (!el?.parentNode || calm()) return;
  for (let i = 1; i <= cate; i++) {
    const u = el.cloneNode(true), k = tarie * (1 - (i - 1) / (cate + 0.5)), m = (mic ** i).toFixed(3);
    u.setAttribute("aria-hidden", "true");
    el.before(u);
    const a = u.animate(cadre.map((c) => ({ ...c, opacity: (c.opacity ?? 1) * k, ...(c.transform ? { transform: `${c.transform} scale(${m})` } : {}) })),
      { ...cum, delay: (cum.delay || 0) + i * pas, fill: "both" });
    a.onfinish = a.oncancel = () => u.remove();
  }
}

/** Cum arată un element acum, ca o copie care nu mai depinde de locul ei: din ea se fac cioburile după ce
 *  ecranul s-a redesenat. */
const DE_COPIAT = ["box-sizing", "display", "align-items", "align-content", "justify-content", "justify-items", "flex-direction", "flex", "gap", "grid-template-columns", "width", "height", "min-width", "margin", "padding",
  "color", "background", "border", "border-radius", "box-shadow", "font", "letter-spacing", "text-align", "text-decoration", "position", "left", "top"];
export function poza(el) {
  if (!el || calm()) return null;
  const copie = el.cloneNode(true), noi = [copie, ...copie.querySelectorAll("*")];
  [el, ...el.querySelectorAll("*")].forEach((din, i) => {
    const s = getComputedStyle(din);
    for (const a of ["class", "id", "data-i", "data-fls", "data-vrb"]) noi[i].removeAttribute(a);
    noi[i].style.cssText = DE_COPIAT.map((p) => `${p}:${s.getPropertyValue(p)}`).join(";");
  });
  return copie;
}

/** Un element se sparge: rămâne la locul lui, iar peste el zboară cioburile. `model`: poza lui. */
export function sparge(el, model = poza(el)) {
  const r = el?.getBoundingClientRect();
  if (!r?.width || !model || calm()) return;
  const s = strat(1150), cx = intre(0.35, 0.65), cy = intre(0.35, 0.65); // locul loviturii
  // Marginea se împarte în bucăți; fiecare ciob e un triunghi dinspre lovitură, rupt încă o dată la mijloc.
  const pe = (u) => { const v = ((u % 4) + 4) % 4, i = Math.floor(v), f = v - i; return [[f, 0], [1, f], [1 - f, 1], [0, 1 - f]][i]; };
  const taieturi = Array.from({ length: 9 }, (_, i) => (i / 9) * 4 + intre(-0.12, 0.12)), cioburi = [];
  taieturi.forEach((u, i) => {
    const v = i === taieturi.length - 1 ? taieturi[0] + 4 : taieturi[i + 1], a = pe(u), b = pe(v), colt = [];
    for (let k = Math.ceil(u); k < v; k++) colt.push(pe(k)); // colțul elementului, dacă e între ele
    const f = intre(0.42, 0.62), m = ([x, y]) => [cx + (x - cx) * f, cy + (y - cy) * f];
    cioburi.push([[cx, cy], m(a), m(b)], [m(a), a, ...colt, b, m(b)]);
  });
  for (const p of cioburi) {
    const c = model.cloneNode(true), mx = p.reduce((q, [x]) => q + x, 0) / p.length - cx, my = p.reduce((q, [, y]) => q + y, 0) / p.length - cy;
    const dx = mx * r.width * intre(0.5, 1), dy = my * r.height * 1.4 - intre(10, 46), rot = intre(-70, 70) * (0.6 + Math.abs(mx));
    c.style.cssText += `;position:absolute;margin:0;left:${r.left}px;top:${r.top}px;clip-path:polygon(${p.map(([x, y]) => `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`).join(",")});transform-origin:${((mx + cx) * 100).toFixed(1)}% ${((my + cy) * 100).toFixed(1)}%`;
    s.append(c);
    c.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx * 0.55}px,${dy * 0.7}px) rotate(${rot * 0.45}deg)`, opacity: 1, offset: 0.3, easing: "cubic-bezier(.5,0,.9,.5)" },
      { transform: `translate(${dx}px,${dy + intre(180, 320)}px) rotate(${rot}deg)`, opacity: 0 }], { duration: intre(760, 1080), easing: "cubic-bezier(.1,.8,.5,1)", fill: "forwards" });
  }
}

/** Un element apăsat se strivește spre baza lui și revine ca un arc (squash and stretch): un arc adevărat,
 *  amortizat, cel mai strivit după `ms`, apoi o întindere mică și o liniștire. Cât scade în înălțime, atâta
 *  crește în lățime, ca o minge de cauciuc; baza rămâne pe loc. `cat`: cât se strivește (0,09 = 9%); `z`:
 *  amortizarea, între 0 și 1 (aproape de 0, sare mult înapoi; aproape de 1, abia mai sare). Merge peste
 *  transform-ul lui (proprietățile scale și translate). */
export function striveste(el, { cat = 0.09, ms = 70, z = 0.4 } = {}) {
  if (!el?.animate || calm()) return null;
  z = Math.min(Math.max(z, 0.05), 0.95);
  const s = Math.sqrt(1 - z * z), pas = (Math.PI * ms) / Math.atan(s / z), r = Math.exp((-z * Math.PI) / s);
  const varfuri = [[0, 0], [ms, 1], [ms + pas, -r], [ms + 2 * pas, r * r]], tot = ms + 2.5 * pas;
  const cadru = ([t, v], i) => {
    const sy = 1 - cat * v;
    return { offset: t / tot, scale: `${(1 / Math.sqrt(sy)).toFixed(4)} ${sy.toFixed(4)}`, translate: `0 ${((1 - sy) * 50).toFixed(3)}%`,
      easing: i ? "cubic-bezier(0.37, 0, 0.63, 1)" : "cubic-bezier(0.33, 1, 0.68, 1)" };
  };
  return el.animate([...varfuri.map(cadru), { offset: 1, scale: "1 1", translate: "0 0%" }], { duration: tot });
}
