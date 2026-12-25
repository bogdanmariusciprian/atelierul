// =========================================================
// STRIGĂTELE din FlashGame: „Haț!”, „Wow!”, „Impresionant!”…, fiecare cu scena lui.
//
// PE TREPTE. La primul răspuns bun, un strigăt mic, lângă variantă; la al doilea la rând, unul mai
// tare, și tot așa până la al zecelea, care umple ecranul. Un răspuns greșit o ia de la capăt. Pe
// fiecare treaptă sunt mai multe cuvinte, alese pe rând, la întâmplare: nu se repetă până nu se termină.
//
// O SCENĂ se scrie pe un rând sau două, din uneltele de aici: forma balonului, culorile, cum intră, cum
// joacă literele, cum pleacă și ce se întâmplă în jur (scântei, confetti, fulgere, artificii, flăcări…).
// Lista lor, cu sunetul fiecăreia: joc-strigate-lista.js. Sunetele: joc-fanfare.js.
//
// Cuvântul e text adevărat, peste pagină; restul se desenează pe două pânze, una în spatele lui, una în
// față, care există numai cât ține scena. Cine a cerut mai puțină mișcare nu vede nimic din toate acestea.
// Stilurile: joc-strigate.css.
// =========================================================
import { calm, amesteca, drumDeFulger, puneStilul, timp } from "./joc-comun.js";
import { BUNE, GRESITE, EXPIRATE, ANUNTURI, SPECIALE, SPECIALE_GRESITE, OBIECTE } from "./joc-strigate-lista.js";
import { alege as alegeMesajul } from "./joc-mesaje.js";
import { ecran } from "./joc-ecran.js";

puneStilul("joc-strigate.css")?.catch(() => {});

const TAU = Math.PI * 2, TUS = "#1a1033";
const intre = (a, b) => a + Math.random() * (b - a), unul = (l) => l[Math.floor(Math.random() * l.length)];
const la = (v, min, max) => Math.min(max, Math.max(min, v));
const sEase = (k) => 1 - (1 - k) ** 3;
const SLAB = (navigator.hardwareConcurrency || 8) <= 4; // un dispozitiv slab: mai puține bucăți, pânze mai mici

/* [fondul, al doilea fond, literele] */
const CULORI = {
  galben: ["#ffe34d", "#ffc21a", "#ffffff"], portocaliu: ["#ff9d1f", "#ffd23f", "#ffffff"], rosu: ["#ff4b4b", "#ff8a5c", "#ffffff"],
  roz: ["#ff5a94", "#ff9fc2", "#ffffff"], mov: ["#8b5cff", "#c3a6ff", "#ffffff"], albastru: ["#2f9bff", "#8fd0ff", "#ffffff"],
  turcoaz: ["#19c9c0", "#a6f5e6", "#ffffff"], verde: ["#3ccc5c", "#b9f56b", "#ffffff"], auriu: ["#ffb800", "#fff1a6", "#fffbe0"],
  noapte: ["#2a1470", "#5a2fd0", "#ffe34d"], gheata: ["#bfeaff", "#eefaff", "#2f9bff"], hartie: ["#fffdf3", "#ffe9b8", "#ff5a94"],
  gri: ["#cfc9dd", "#e8e4f0", "#ffffff"], ploaie: ["#8fa3c4", "#c3d0e6", "#ffffff"], crem: ["#ffe3ee", "#fff6fa", "#ff8fa6"],
};
const VESELE = ["#ff5a94", "#ffe34d", "#2f9bff", "#3ccc5c", "#8b5cff", "#ff9d1f", "#19c9c0"];

// ---------- formele baloanelor, în jurul unui text de w × h ----------

const n1 = (v) => v.toFixed(1);
const inchis = (p) => `M${p.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Z`;
const elipsa = (a, b) => `M${n1(-a)} 0A${n1(a)} ${n1(b)} 0 1 1 ${n1(a)} 0A${n1(a)} ${n1(b)} 0 1 1 ${n1(-a)} 0Z`;
/* Semiaxele elipsei în care încape textul. */
const incape = (w, h) => [w * 0.6 + 8, h * 0.86 + 6];
const FORME = {
  gol: () => "",
  stea(w, h, { n = 15, strimb = 0.1 } = {}) {
    const [a, b] = incape(w, h), ad = la(0.72 + (w / h - 2) * 0.035, 0.72, 0.87);
    return inchis(Array.from({ length: n * 2 }, (_, i) => {
      const u = (i / (n * 2)) * TAU - TAU / 4, r = i % 2 ? 1 : (1 + intre(-strimb, strimb)) / ad;
      return [Math.cos(u) * a * r, Math.sin(u) * b * r];
    }));
  },
  nor(w, h, { n = 11 } = {}) {
    const [a, b] = incape(w, h), p = Array.from({ length: n }, (_, i) => { const u = (i / n) * TAU + 0.2; return [Math.cos(u) * a, Math.sin(u) * b]; });
    return `M${n1(p[0][0])} ${n1(p[0][1])}${p.map((_, i) => { const [x, y] = p[(i + 1) % n], r = Math.hypot(x - p[i][0], y - p[i][1]) * 0.56; return `A${n1(r)} ${n1(r)} 0 0 1 ${n1(x)} ${n1(y)}`; }).join("")}Z`;
  },
  bula(w, h) {
    const a = w / 2 + 22, b = h / 2 + 15, r = Math.min(b, 34);
    return `M${n1(-a + r)} ${n1(-b)}H${n1(a - r)}Q${n1(a)} ${n1(-b)} ${n1(a)} ${n1(-b + r)}V${n1(b - r)}Q${n1(a)} ${n1(b)} ${n1(a - r)} ${n1(b)}H${n1(-a * 0.2)}L${n1(-a * 0.62)} ${n1(b + 26)}L${n1(-a * 0.5)} ${n1(b)}H${n1(-a + r)}Q${n1(-a)} ${n1(b)} ${n1(-a)} ${n1(b - r)}V${n1(-b + r)}Q${n1(-a)} ${n1(-b)} ${n1(-a + r)} ${n1(-b)}Z`;
  },
  zimti(w, h) { // un bilet cu marginile rupte
    const a = w / 2 + 20, b = h / 2 + 13, p = [[-a, -b - 4], [a, -b + 4]];
    for (let i = 1; i < 6; i++) p.push([a + (i % 2 ? 13 : 0), -b + (i / 6) * b * 2 + 4]);
    p.push([a, b + 4], [-a, b - 4]);
    for (let i = 5; i > 0; i--) p.push([-a - (i % 2 ? 13 : 0), -b + (i / 6) * b * 2 - 4]);
    return inchis(p);
  },
  fulger(w, h) {
    return inchis([[-0.62, -0.5], [0.3, -1.02], [0.2, -0.62], [0.72, -0.76], [0.62, 0.5], [-0.3, 1.02], [-0.2, 0.62], [-0.72, 0.76]].map(([x, y]) => [x * w + Math.sign(x) * 12, y * h + Math.sign(y) * 6]));
  },
  panglica(w, h) {
    const a = w / 2 + 16, b = h / 2 + 9, c = 30;
    return `M${n1(-a - c)} ${n1(-b + 13)}L${n1(-a)} ${n1(-b + 13)}V${n1(-b)}Q0 ${n1(-b - 13)} ${n1(a)} ${n1(-b)}V${n1(-b + 13)}H${n1(a + c)}L${n1(a + c - 15)} ${n1(8)}L${n1(a + c)} ${n1(b + 13)}H${n1(a - 10)}V${n1(b)}Q0 ${n1(b - 13)} ${n1(-a + 10)} ${n1(b)}V${n1(b + 13)}H${n1(-a - c)}L${n1(-a - c + 15)} 8Z`;
  },
  scut(w, h) {
    const a = w / 2 + 20, b = h / 2 + 13;
    return `M${n1(-a)} ${n1(-b)}Q${n1(-a * 0.5)} ${n1(-b - 6)} 0 ${n1(-b - 22)}Q${n1(a * 0.5)} ${n1(-b - 6)} ${n1(a)} ${n1(-b)}Q${n1(a + 5)} ${n1(b * 1.1)} 0 ${n1(b + h * 0.9)}Q${n1(-a - 5)} ${n1(b * 1.1)} ${n1(-a)} ${n1(-b)}Z`;
  },
  hex(w, h) { const a = w / 2 + 14, b = h / 2 + 15, c = b * 0.72; return inchis([[-a, -b], [a, -b], [a + c, 0], [a, b], [-a, b], [-a - c, 0]]); },
  romb(w, h) { const a = w * 0.5 + 20, b = h / 2 + 12, c = b * 1.15; return inchis([[-a * 0.82, -b], [a * 0.82, -b], [a + c * 0.7, -b * 0.1], [0, b + h * 0.95], [-a - c * 0.7, -b * 0.1]]); },
  soare(w, h, { n = 18 } = {}) {
    const [a, b] = incape(w, h);
    return elipsa(a, b) + Array.from({ length: n }, (_, i) => { const u = (i / n) * TAU, e = 0.07, q = (v, r) => [Math.cos(v) * a * r, Math.sin(v) * b * r]; return inchis([q(u - e, 1.1), q(u, i % 2 ? 1.3 : 1.46), q(u + e, 1.1)]); }).join("");
  },
  pata(w, h, { n = 12 } = {}) { // o pată de cerneală
    const [a, b] = incape(w, h), p = Array.from({ length: n * 2 }, (_, i) => { const u = (i / (n * 2)) * TAU, r = i % 2 ? 1 : intre(1.14, 1.42); return [Math.cos(u) * a * r, Math.sin(u) * b * r]; });
    const m = (i, j) => [(p[i][0] + p[j % p.length][0]) / 2, (p[i][1] + p[j % p.length][1]) / 2], s = m(p.length - 1, 0);
    return `M${n1(s[0])} ${n1(s[1])}${p.map((q, i) => { const [x, y] = m(i, i + 1); return `Q${n1(q[0])} ${n1(q[1])} ${n1(x)} ${n1(y)}`; }).join("")}Z`;
  },
  flacara(w, h) {
    const a = w / 2 + 22, b = h / 2 + 11, n = la(Math.round(w / 46), 4, 9), p = [`M${n1(-a)} ${n1(b * 0.4)}`];
    for (let i = 0; i < n; i++) { const x0 = -a + (i / n) * a * 2, p1 = a * 2 / n, v = -b - intre(16, 44) * Math.sin(((i + 0.5) / n) * Math.PI) - 8; p.push(`Q${n1(x0 + p1 * 0.1)} ${n1(v * 0.7)} ${n1(x0 + p1 * 0.6)} ${n1(v)}Q${n1(x0 + p1 * 0.62)} ${n1(-b * 0.9)} ${n1(x0 + p1)} ${n1(-b * 0.75)}`); }
    return `${p.join("")}Q${n1(a + 14)} ${n1(b)} ${n1(a * 0.6)} ${n1(b + 8)}H${n1(-a * 0.6)}Q${n1(-a - 14)} ${n1(b)} ${n1(-a)} ${n1(b * 0.4)}Z`;
  },
  unda(w, h) {
    const a = w / 2 + 18, b = h / 2 + 12, u = 9;
    return `M${n1(-a)} ${n1(-b)}C${n1(-a * 0.5)} ${n1(-b - u * 2)} ${n1(a * 0.4)} ${n1(-b + u * 2)} ${n1(a)} ${n1(-b - u)}V${n1(b - u)}C${n1(a * 0.4)} ${n1(b + u * 2)} ${n1(-a * 0.5)} ${n1(b - u * 2)} ${n1(-a)} ${n1(b)}Z`;
  },
  tinta(w, h) { const [a, b] = incape(w, h); return elipsa(a * 1.12, b * 1.2); },
  carte(w, h) { const a = w / 2 + 24, b = h / 2 + 16; return `M0 ${n1(-b + 7)}C${n1(-a * 0.3)} ${n1(-b - 9)} ${n1(-a * 0.7)} ${n1(-b - 7)} ${n1(-a)} ${n1(-b + 3)}V${n1(b + 3)}C${n1(-a * 0.7)} ${n1(b - 7)} ${n1(-a * 0.3)} ${n1(b - 9)} 0 ${n1(b + 8)}C${n1(a * 0.3)} ${n1(b - 9)} ${n1(a * 0.7)} ${n1(b - 7)} ${n1(a)} ${n1(b + 3)}V${n1(-b + 3)}C${n1(a * 0.7)} ${n1(-b - 7)} ${n1(a * 0.3)} ${n1(-b - 9)} 0 ${n1(-b + 7)}Z`; },
};

// ---------- cum intră, cum joacă literele, cum pleacă ----------

const tr = (transform, offset, opacity) => ({ transform, ...(offset == null ? {} : { offset }), ...(opacity == null ? {} : { opacity }) });
/* Fiecare: cadrele și cât ține. `r`: înclinarea cu care rămâne; W, H: ecranul. */
const INTRA = {
  pocneste: (r) => [[tr("scale(.15) rotate(-28deg)", 0, 0), tr(`scale(1.18) rotate(${r + 5}deg)`, 0.5, 1), tr(`scale(.95) rotate(${r - 2}deg)`, 0.76), tr(`scale(1) rotate(${r}deg)`, 1)], 380],
  umfla: (r) => [[tr("scale(.3)", 0, 0), tr(`scale(1.32) rotate(${r}deg)`, 0.42, 1), tr(`scale(.9) rotate(${r}deg)`, 0.66), tr(`scale(1.06) rotate(${r}deg)`, 0.84), tr(`scale(1) rotate(${r}deg)`, 1)], 560],
  stampila: (r) => [[tr(`scale(3.4) rotate(${r - 10}deg)`, 0, 0), tr(`scale(.86) rotate(${r}deg)`, 0.5, 1), tr(`scale(1.05) rotate(${r}deg)`, 0.72), tr(`scale(1) rotate(${r}deg)`, 1)], 330],
  sare: (r) => [[tr("translateY(70px) scale(.4)", 0, 0), tr("translateY(-46px) scale(1.04,1.1)", 0.32, 1), tr(`translateY(0) scale(1.14,.82) rotate(${r}deg)`, 0.56), tr("translateY(-18px) scale(.98,1.04)", 0.74), tr(`rotate(${r}deg)`, 1)], 620],
  arc: (r) => [[tr("translate(-150px,60px) rotate(-50deg) scale(.4)", 0, 0), tr("translate(-70px,-70px) rotate(-18deg) scale(.9)", 0.45, 1), tr(`translate(0,0) rotate(${r}deg) scale(1.12,.86)`, 0.78), tr(`rotate(${r}deg)`, 1)], 560],
  zare: (r) => [[{ ...tr("scale(.02)", 0, 0), easing: "cubic-bezier(.6,0,1,.6)" }, tr(`scale(1.3) rotate(${r}deg)`, 0.62, 1), tr(`scale(.94) rotate(${r}deg)`, 0.82), tr(`scale(1) rotate(${r}deg)`, 1)], 560],
  aluneca: (r, W) => [[{ ...tr(`translateX(${-W * 0.8}px) skewX(28deg)`, 0, 1), easing: "cubic-bezier(.1,.8,.2,1)" }, tr("translateX(26px) skewX(-18deg)", 0.6), tr("translateX(-8px) skewX(6deg)", 0.8), tr(`rotate(${r}deg)`, 1)], 520],
  zbor: (r, W, H) => [[{ ...tr(`translate(${-W * 0.45}px,${H * 0.5}px) rotate(-40deg) scale(.25)`, 0, 0.4), easing: "cubic-bezier(.2,.7,.3,1)" }, tr(`translate(14px,-22px) rotate(${r + 6}deg) scale(1.15)`, 0.7, 1), tr(`rotate(${r}deg)`, 1)], 620],
  cade: (r, W, H) => [[{ ...tr(`translateY(${-H * 0.7}px)`, 0, 1), easing: "cubic-bezier(.5,0,1,.8)" }, tr(`scale(1.24,.66) translateY(14px)`, 0.48), tr("translateY(-24px) scale(.95,1.08)", 0.66), tr("scale(1.06,.94)", 0.84), tr(`rotate(${r}deg)`, 1)], 620],
  desface: (r) => [[tr("scale(0,.16)", 0, 1), tr("scale(1.1,.16)", 0.42), tr("scale(1,1.22)", 0.7), tr(`scale(1) rotate(${r}deg)`, 1)], 480],
  roteste: (r) => [[tr("rotate(-540deg) scale(0)", 0, 0), tr(`rotate(${r + 14}deg) scale(1.16)`, 0.72, 1), tr(`rotate(${r}deg) scale(1)`, 1)], 680],
  vartej: (r) => [[tr("rotate(900deg) scale(3)", 0, 0), tr("rotate(300deg) scale(1.9)", 0.4, 0.8), tr(`rotate(${r - 8}deg) scale(.92)`, 0.82, 1), tr(`rotate(${r}deg)`, 1)], 760],
  pendul: (r, W, H) => [[tr(`translateY(${-H * 0.55}px) rotate(34deg)`, 0, 1), tr("rotate(-24deg)", 0.38), tr("rotate(15deg)", 0.58), tr("rotate(-8deg)", 0.76), tr(`rotate(${r}deg)`, 1)], 900],
  erupe: (r, W, H) => [[{ ...tr(`translateY(${H * 0.6}px) scale(.6,1.7)`, 0, 1), easing: "cubic-bezier(.1,.7,.3,1)" }, tr("translateY(-40px) scale(.92,1.2)", 0.5), tr("translateY(10px) scale(1.14,.86)", 0.74), tr(`rotate(${r}deg)`, 1)], 620],
  creste: (r) => [[tr("scale(.1)", 0, 0.3), tr("scale(.36) rotate(1deg)", 0.3, 1), tr("scale(.34) rotate(-1deg)", 0.4), tr(`scale(1.2) rotate(${r}deg)`, 0.82), tr(`scale(1) rotate(${r}deg)`, 1)], 980],
  pulsuri: (r) => [[tr("scale(.2)", 0, 0), tr("scale(.62)", 0.14, 1), tr("scale(.46)", 0.26), tr("scale(.92)", 0.42), tr("scale(.74)", 0.54), tr(`scale(1.3) rotate(${r}deg)`, 0.76), tr(`scale(1) rotate(${r}deg)`, 1)], 940],
  pagina: (r) => [[tr("perspective(700px) rotateY(-100deg)", 0, 0), tr("perspective(700px) rotateY(18deg)", 0.66, 1), tr(`perspective(700px) rotateY(0deg) rotate(${r}deg)`, 1)], 620],
  rostogol: (r, W) => [[tr(`translateX(${W * 0.6}px) rotate(540deg)`, 0, 1), tr("translateX(-20px) rotate(-12deg)", 0.76), tr(`rotate(${r}deg)`, 1)], 760],
  bland: (r) => [[tr(`translateY(16px) rotate(${r}deg) scale(.86)`, 0, 0), tr(`rotate(${r}deg)`, 1, 1)], 340],
  brusc: (r) => [[tr(`scale(1.05) rotate(${r}deg)`, 0, 0), tr(`scale(1.05) rotate(${r}deg)`, 0.01, 1), tr(`rotate(${r}deg)`, 1, 1)], 160],
  poticneste: (r) => [[tr("translate(-90px,-30px) rotate(-8deg)", 0, 0), tr("translate(-16px,0) rotate(4deg)", 0.4, 1), tr("translate(10px,16px) rotate(24deg)", 0.64), tr(`translate(0,6px) rotate(${r + 8}deg)`, 1)], 640],
  clatina: (r) => [[tr("scale(.5)", 0, 0), tr("scale(1.04) rotate(-9deg)", 0.3, 1), tr("rotate(8deg)", 0.5), tr("rotate(-5deg)", 0.7), tr(`rotate(${r}deg)`, 1)], 620],
  palpaie: (r) => [[tr(`scale(.9) rotate(${r}deg)`, 0, 0), tr(`scale(1.1) rotate(${r + 3}deg)`, 0.12, 1), tr(`rotate(${r - 4}deg)`, 0.3, 0.45), tr(`scale(1.06) rotate(${r + 3}deg)`, 0.5, 1), tr(`rotate(${r}deg)`, 1, 1)], 460],
};
const PLEACA = {
  topeste: (r) => [[tr(`rotate(${r}deg)`), { ...tr(`scale(1.14) rotate(${r + 3}deg)`), opacity: 0 }], 260],
  sus: (r, W, H) => [[tr(`rotate(${r}deg)`), { ...tr(`translateY(${-H * 0.5}px) scale(.8)`), opacity: 0 }], 340],
  mic: (r) => [[tr(`rotate(${r}deg)`), tr(`scale(1.12) rotate(${r}deg)`, 0.3), { ...tr(`scale(0) rotate(${r + 40}deg)`), opacity: 0 }], 320],
  cade: (r, W, H) => [[tr(`rotate(${r}deg)`), tr(`translateY(-14px) rotate(${r - 4}deg)`, 0.25), { ...tr(`translateY(${H * 0.7}px) rotate(${r + 34}deg)`), opacity: 0.4 }], 460],
  zbura: (r, W) => [[tr(`rotate(${r}deg)`), tr("translateX(-26px) skewX(14deg)", 0.3), { ...tr(`translateX(${W}px) skewX(-30deg)`), opacity: 1 }], 340],
  dezumfla: (r) => [[tr(`rotate(${r}deg)`), tr("translate(40px,-50px) rotate(60deg) scale(.8)", 0.25), tr("translate(-70px,-20px) rotate(-90deg) scale(.55)", 0.5), tr("translate(60px,50px) rotate(160deg) scale(.3)", 0.75), { ...tr("translate(-10px,120px) rotate(300deg) scale(.05)"), opacity: 0.6 }], 620],
};
/* Literele: cadrele fiecăreia; i din n. `d`: decalajul dintre ele. */
const LITERE = {
  val: (i) => ({ k: [{ transform: "none" }, { transform: "translateY(-.3em) rotate(-5deg)" }, { transform: "translateY(.06em)" }, { transform: "none" }], o: { delay: i * 46, duration: 420, iterations: 2 } }),
  cad: (i) => ({ k: [{ transform: "translateY(-3.2em) rotate(-30deg)", opacity: 0 }, { transform: "translateY(0) scale(1.2,.7)", opacity: 1, offset: 0.6 }, { transform: "none" }], o: { delay: i * 52, duration: 330, fill: "backwards" } }),
  scrie: (i) => ({ k: [{ opacity: 0, transform: "scale(1.9)" }, { opacity: 1, transform: "none" }], o: { delay: i * 44, duration: 120, fill: "backwards" } }),
  rotesc: (i) => ({ k: [{ transform: "perspective(4em) rotateY(180deg) scale(.4)", opacity: 0 }, { transform: "none", opacity: 1 }], o: { delay: i * 50, duration: 380, easing: "cubic-bezier(.3,1.6,.5,1)", fill: "backwards" } }),
  aduna: () => ({ k: [{ transform: `translate(${intre(-9, 9)}em,${intre(-6, 6)}em) rotate(${intre(-400, 400)}deg) scale(2)`, opacity: 0 }, { transform: "none", opacity: 1 }], o: { duration: intre(340, 560), easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" } }),
  tremura: () => ({ k: Array.from({ length: 6 }, () => ({ transform: `translate(${intre(-0.05, 0.05)}em,${intre(-0.05, 0.05)}em) rotate(${intre(-5, 5)}deg)` })), o: { duration: 260, iterations: 6 } }),
  creste: (i, n) => ({ k: [{ transform: "none" }, { transform: `scale(${1 + 0.6 * Math.sin(((i + 0.5) / n) * Math.PI)}) translateY(-.06em)` }, { transform: "none" }], o: { delay: 260, duration: 420, iterations: 2 } }),
  curcubeu: (i) => ({ k: VESELE.concat(VESELE[0]).map((color) => ({ color })), o: { delay: -i * 150, duration: 1100, iterations: 3 } }),
  sar: (i) => ({ k: [{ transform: "none" }, { transform: "translateY(-.5em) scale(.92,1.14)" }, { transform: "translateY(0) scale(1.14,.84)" }, { transform: "none" }], o: { delay: 300 + (i % 2) * 130, duration: 360, iterations: 2 } }),
  blocuri: (i) => ({ k: [{ transform: "translateY(-9em)", opacity: 1, easing: "cubic-bezier(.5,0,1,.7)" }, { transform: "translateY(0) scale(1.12,.8)", offset: 0.7 }, { transform: "none" }], o: { delay: i * 78, duration: 320, fill: "backwards" } }),
  plutesc: (i) => ({ k: [{ transform: `translateY(.12em) rotate(${i % 2 ? 4 : -4}deg)` }, { transform: `translateY(-.16em) rotate(${i % 2 ? -4 : 4}deg)` }], o: { duration: 520, iterations: 4, direction: "alternate" } }),
  stricate: (i) => ({ k: [{ transform: "none" }, { transform: `translateY(.04em) rotate(${i % 2 ? 9 : -11}deg)` }], o: { delay: 260 + i * 20, duration: 160, fill: "forwards" } }),
  curg: (i) => ({ k: [{ transform: "none" }, { transform: `translateY(${0.1 + (i % 3) * 0.12}em) scaleY(${1.1 + (i % 3) * 0.16})` }], o: { delay: 320, duration: 700, fill: "forwards", easing: "ease-in" } }),
};

// ---------- pânzele ----------

class Panza {
  constructor(cls) { this.c = Object.assign(document.createElement("canvas"), { className: `stg-panza ${cls}` }); this.g = this.c.getContext("2d"); this.l = []; this.ultim = 0; this.cadru = 0; }
  pune(...p) {
    this.l.push(...p);
    if (this.c.isConnected) return;
    const k = SLAB ? 1 : Math.min(devicePixelRatio || 1, 1.5);
    this.c.width = innerWidth * k; this.c.height = innerHeight * k;
    this.g.setTransform(k, 0, 0, k, 0, 0);
    document.body.append(this.c);
    this.ultim = performance.now();
    this.cadru = requestAnimationFrame(this.pas);
  }
  pas = (acum) => {
    const dt = (Math.max(0, Math.min(48, acum - this.ultim)) / 1000) * timp.k, g = this.g, dupa = []; // ce pornește când se termină ceva
    this.ultim = acum;
    g.clearRect(0, 0, innerWidth, innerHeight);
    this.l = this.l.filter((p) => {
      p.t += dt;
      if (p.t < 0) return true;
      const k = p.t / p.v;
      if (k >= 1) { if (p.la) dupa.push(p.la); return false; }
      if (p.f) misca(p, dt);
      g.save();
      (p.des || deseneaza)(g, p, k);
      g.restore();
      return true;
    });
    dupa.forEach((f) => f());
    if (this.l.length) this.cadru = requestAnimationFrame(this.pas); else this.c.remove();
  };
  gata() { cancelAnimationFrame(this.cadru); this.l = []; this.c.remove(); }
}
const spate = new Panza("stg-panza--spate"), fata = new Panza("stg-panza--fata");

function misca(p, dt) {
  const fr = Math.exp(-(p.fr || 0) * dt);
  p.vx *= fr; p.vy = p.vy * fr + (p.gr || 0) * dt;
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.r = (p.r || 0) + (p.vr || 0) * dt;
}

const drumStea = (g, m, n = 5, ad = 0.46) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const u = (i / (n * 2)) * TAU - TAU / 4, r = i % 2 ? m * ad : m; g.lineTo(Math.cos(u) * r, Math.sin(u) * r); } g.closePath(); };
/* Formele mici care zboară. */
const FIGURI = {
  hartie: (g, p) => { g.scale(1, Math.cos(p.t * (p.vr || 6) * 1.3)); g.fillRect(-p.m, -p.m * 0.55, p.m * 2, p.m * 1.1); },
  stea: (g, p) => { drumStea(g, p.m); g.lineWidth = p.m * 0.3; g.lineJoin = "round"; g.strokeStyle = TUS; g.stroke(); g.fill(); },
  punct: (g, p) => { g.beginPath(); g.arc(0, 0, p.m, 0, TAU); g.fill(); },
  fulger: (g, p) => { const m = p.m / 10; g.beginPath(); [[3, -14], [-7, 2], [-1, 2], [-4, 14], [8, -4], [2, -4], [6, -14]].forEach(([x, y]) => g.lineTo(x * m, y * m)); g.closePath(); g.lineWidth = 3 * m; g.lineJoin = "round"; g.strokeStyle = TUS; g.stroke(); g.fill(); },
  moneda: (g, p) => { const s = Math.cos(p.t * 9 + p.s); g.scale(Math.max(0.14, Math.abs(s)), 1); g.beginPath(); g.arc(0, 0, p.m, 0, TAU); g.fillStyle = "#ffb800"; g.fill(); g.lineWidth = p.m * 0.22; g.strokeStyle = TUS; g.stroke(); g.beginPath(); g.arc(0, 0, p.m * 0.62, 0, TAU); g.fillStyle = "#ffe98a"; g.fill(); },
  inima: (g, p) => { const m = p.m / 10; g.beginPath(); g.moveTo(0, 9 * m); g.bezierCurveTo(-14 * m, -2 * m, -7 * m, -12 * m, 0, -4 * m); g.bezierCurveTo(7 * m, -12 * m, 14 * m, -2 * m, 0, 9 * m); g.lineWidth = 3 * m; g.strokeStyle = TUS; g.stroke(); g.fill(); },
  nota: (g, p) => { const m = p.m / 10; g.beginPath(); g.ellipse(-3 * m, 8 * m, 5 * m, 3.8 * m, -0.4, 0, TAU); g.fill(); g.lineWidth = 2.4 * m; g.strokeStyle = p.c; g.beginPath(); g.moveTo(1.4 * m, 7 * m); g.lineTo(1.4 * m, -10 * m); g.quadraticCurveTo(3 * m, -4 * m, 8 * m, -4 * m); g.stroke(); },
  foaie: (g, p) => { g.scale(1, Math.cos(p.t * 5 + p.s)); g.fillStyle = "#fffdf3"; g.strokeStyle = TUS; g.lineWidth = 2; g.beginPath(); g.rect(-p.m, -p.m * 1.3, p.m * 2, p.m * 2.6); g.fill(); g.stroke(); g.strokeStyle = "#b9b0d0"; g.beginPath(); for (let i = -1; i < 2; i++) { g.moveTo(-p.m * 0.6, i * p.m * 0.6); g.lineTo(p.m * 0.6, i * p.m * 0.6); } g.stroke(); },
  frunza: (g, p) => { g.scale(1, Math.cos(p.t * 6 + p.s)); g.beginPath(); g.ellipse(0, 0, p.m * 1.4, p.m * 0.7, 0, 0, TAU); g.fill(); },
  picatura: (g, p) => { const m = p.m; g.rotate(Math.atan2(p.vy, p.vx) - p.r); g.beginPath(); g.arc(0, 0, m, -TAU / 4, TAU / 4); g.quadraticCurveTo(-m * 2.4, 0, 0, -m); g.fill(); },
  fum: (g, p, k) => { g.globalAlpha *= 0.9; g.beginPath(); g.arc(0, 0, p.m * (0.5 + sEase(k) * 1.1), 0, TAU); g.lineWidth = 3; g.strokeStyle = TUS; g.stroke(); g.fill(); },
  intrebare: (g, p) => { g.font = `${p.m * 2.6}px Bangers, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = p.m * 0.5; g.lineJoin = "round"; g.strokeStyle = TUS; g.strokeText("?", 0, 0); g.fillText("?", 0, 0); },
  linie: (g, p) => { const l = Math.hypot(p.vx, p.vy), u = Math.atan2(p.vy, p.vx); g.rotate(u - p.r); g.lineCap = "round"; g.lineWidth = p.m; g.strokeStyle = p.c; g.beginPath(); g.moveTo(0, 0); g.lineTo(-Math.min(70, l * 0.06 + p.m * 2), 0); g.stroke(); },
};
function deseneaza(g, p, k) {
  g.translate(p.x, p.y);
  g.rotate(p.r || 0);
  g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
  g.fillStyle = p.c;
  FIGURI[p.f](g, p, k);
}

// ---------- uneltele unei scene ----------

/* S: { x, y: mijlocul strigătului; a, b: jumătate din lățimea și înălțimea lui; k: treapta, 1–10 }.
   Numerele din unelte sunt pentru un ecran de calculator; pe telefon se micșorează singure. */
function unelte(S) {
  const W = innerWidth, H = innerHeight, mic = la(Math.min(ecran.latime(), 1100) / 1100, 0.55, 1) * ecran.k, rar = S.slab ? 0.5 : mic < 0.75 ? 0.7 : 1; // pe tablă, mărit cu tot jocul
  const cate = (n) => Math.max(1, Math.round(n * rar)), dupa = (t) => -t / 1000, clipiri = (S.clipiri ||= []);
  const arunca = (f, n, o = {}) => {
    const { c = VESELE, v = [260, 620], m = [5, 9], u = [0, TAU], gr = 620, fr = 1.1, viata = [0.7, 1.3], t = 0, x = S.x, y = S.y, imp = 0.5, vr = 8, peste = true } = o;
    (peste ? fata : spate).pune(...Array.from({ length: cate(n) }, () => {
      const q = intre(...u), w = intre(...v) * mic, i = Math.sqrt(Math.random()) * imp;
      return { f, t: dupa(t) - Math.random() * 0.05, v: intre(...viata), x: x + Math.cos(q) * S.a * i, y: y + Math.sin(q) * S.b * i, vx: Math.cos(q) * w, vy: Math.sin(q) * w, gr: gr * mic, fr, m: intre(...m) * (0.6 + 0.4 * mic), c: unul([].concat(c)), r: intre(0, TAU), vr: intre(-vr, vr), s: intre(0, TAU) };
    }));
  };
  const U = {
    S, W, H, arunca,
    scantei: (n = 18, o) => arunca("linie", n, { c: ["#fff27a", "#ffffff", "#ffb800"], v: [380, 900], m: [2.5, 4.5], gr: 500, fr: 2.6, viata: [0.3, 0.65], imp: 0.9, ...o }),
    confetti: (n = 40, o) => arunca("hartie", n, { v: [280, 780], m: [4, 7.5], u: [-Math.PI * 0.95, -Math.PI * 0.05], gr: 900, fr: 1.5, viata: [1, 1.8], ...o }),
    stele: (n = 16, o) => arunca("stea", n, { c: ["#ffe34d", "#fff", "#ff9fc2"], m: [7, 14], gr: 380, ...o }),
    fulgerase: (n = 12, o) => arunca("fulger", n, { c: "#fff27a", m: [9, 15], gr: 300, ...o }),
    monede: (n = 18, o) => arunca("moneda", n, { m: [10, 16], u: [-2.6, -0.55], v: [420, 860], gr: 1300, fr: 0.4, viata: [1, 1.6], ...o }),
    inimi: (n = 12, o) => arunca("inima", n, { c: ["#ff5a94", "#ff4b4b"], m: [9, 15], gr: -120, v: [120, 340], ...o }),
    note: (n = 12, o) => arunca("nota", n, { c: ["#1a1033", "#8b5cff", "#ff5a94"], m: [11, 17], gr: -90, v: [140, 360], vr: 1.6, ...o }),
    foi: (n = 12, o) => arunca("foaie", n, { m: [10, 15], gr: 260, v: [260, 560], fr: 1.8, viata: [1.1, 1.7], ...o }),
    fum: (n = 10, o) => arunca("fum", n, { c: ["#fffdf3", "#e8e4f0"], m: [16, 30], v: [60, 230], gr: -70, fr: 2.2, viata: [0.5, 1], imp: 1, vr: 0, peste: false, ...o }),
    stropi: (n = 18, o) => arunca("picatura", n, { m: [4, 8], v: [260, 600], gr: 1000, ...o }),
    intrebari: (n = 6, o) => arunca("intrebare", n, { c: ["#fff", "#ffe34d"], m: [11, 18], gr: -60, v: [90, 240], vr: 1.5, ...o }),
    /* din cele două laturi de jos, ca la concert */
    tunuri: (n = 60, t = 0) => { for (const s of [0, 1]) U.confetti(n / 2, { x: s * W, y: H * 0.86, u: s ? [-2.55, -2] : [-1.14, -0.59], v: [900, 1500], imp: 0, fr: 1.9, t }); },
    /* cad de sus, pe toată lățimea */
    ploaie: (f, n = 40, o = {}) => fata.pune(...Array.from({ length: cate(n) }, () => ({ f, t: dupa(o.t || 0) - intre(0, 0.7), v: intre(1.3, 2.1), x: intre(0, W), y: -20, vx: intre(-40, 40), vy: intre(320, 700) * (0.6 + 0.4 * mic), gr: 260, fr: 0.2, m: intre(...(o.m || [6, 12])), c: unul([].concat(o.c || VESELE)), r: intre(0, TAU), vr: intre(-5, 5), s: intre(0, TAU) }))),
    cerc: (n = 1, { c = "#fff27a", pas = 130, r = 1, gros = 12, t = 0 } = {}) => spate.pune(...Array.from({ length: n }, (_, i) => ({ t: dupa(t + i * pas), v: 0.6, des: (g, p, k) => {
      const q = sEase(k), a = S.a * (0.7 + q * 1.5 * r) + q * 70 * r, b = S.b * (0.8 + q * 2.4 * r) + q * 70 * r;
      g.globalAlpha = 1 - k; g.beginPath(); g.ellipse(S.x, S.y, a, b, 0, 0, TAU); g.lineWidth = gros * (1 - k) + 9; g.strokeStyle = TUS; g.stroke(); g.lineWidth = gros * (1 - k) + 2; g.strokeStyle = c; g.stroke();
    } }))),
    raze: ({ n = 14, c = "#fff27a", v = 1.4, vr = 0.8, r = 1, t = 0, a = 0.85 } = {}) => spate.pune({ t: dupa(t), v, des: (g, p, k) => {
      const q = sEase(Math.min(1, k * 3)), R = (Math.hypot(W, H) * 0.5 * r) * q;
      g.translate(S.x, S.y); g.rotate(p.t * vr); g.globalAlpha = a * (k > 0.7 ? (1 - k) / 0.3 : 1);
      const w = g.createRadialGradient(0, 0, 0, 0, 0, R || 1), cul = [].concat(c);
      for (let i = 0; i < n; i++) { const u = (i / n) * TAU, e = TAU / n / 4.2; g.fillStyle = cul[i % cul.length]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, u - e, u + e); g.fill(); }
      w.addColorStop(0, "rgb(0 0 0 / 0)"); w.addColorStop(0.45, "rgb(0 0 0 / 0)"); w.addColorStop(1, "#000"); g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1; g.fillStyle = w; g.beginPath(); g.arc(0, 0, R + 2, 0, TAU); g.fill();
    } }),
    /* liniile de concentrare din benzile desenate, dinspre margini */
    linii: ({ n = 46, c = TUS, v = 0.8, t = 0, r = 1.25 } = {}) => spate.pune({ t: dupa(t), v, s: 0, des: (g, p, k) => {
      const R = Math.hypot(W, H) * 0.62; g.translate(S.x, S.y); g.globalAlpha = (1 - k) * 0.85; g.fillStyle = c;
      if (p.t - p.s > 0.07 || !p.l) { p.s = p.t; p.l = Array.from({ length: cate(n) }, () => [intre(0, TAU), intre(1, 1.7), intre(0.004, 0.02)]); }
      for (const [u, d, e] of p.l) { const ra = S.a * r * d, rb = (S.b + 30) * r * d; g.beginPath(); g.moveTo(Math.cos(u) * ra, Math.sin(u) * rb); g.lineTo(Math.cos(u - e) * R, Math.sin(u - e) * R); g.lineTo(Math.cos(u + e) * R, Math.sin(u + e) * R); g.fill(); }
    } }),
    /* viteză: dungi pe orizontală */
    viteza: ({ n = 26, c = ["#fff", "#fff27a"], v = 0.7, t = 0, sens = 1 } = {}) => spate.pune(...Array.from({ length: cate(n) }, () => { const l = intre(120, 420) * mic, y = S.y + intre(-1.7, 1.7) * (S.b + 26), q = unul([].concat(c)), h = intre(2, 7); return { t: dupa(t) - intre(0, 0.28), v: v * intre(0.5, 1), des: (g, p, k) => { const x = (sens > 0 ? -l + k * (W + l * 2) : W - k * (W + l * 2)); g.globalAlpha = 0.9; g.fillStyle = TUS; g.fillRect(x, y - 1.5, l, h + 3); g.fillStyle = q; g.fillRect(x, y, l, h); } }; })),
    /* fulgere adevărate, care se reface la fiecare clipă; `unde`: de la cuvânt spre margini ori de sus spre el */
    fulgere: (n = 4, { c = "#fff27a", v = 0.6, t = 0, pas = 70, unde = "jur", gros = 5 } = {}) => (unde === "cer" ? spate : fata).pune(...Array.from({ length: cate(n) }, (_, i) => { const u = (i / n) * TAU + intre(-0.3, 0.3), R = Math.max(W, H) * 0.6; return { t: dupa(t + i * pas), v: v * intre(0.6, 1), d: null, s: -1, des: (g, p, k) => {
      if (p.t - p.s > 0.055) { p.s = p.t; const [x0, y0, x1, y1] = unde === "cer" ? [p.x ??= intre(0.05, 0.95) * W, -20, p.x2 ??= S.x + intre(-1, 1) * S.a, S.y - S.b * 0.4] : [S.x + Math.cos(u) * S.a, S.y + Math.sin(u) * S.b, S.x + Math.cos(u) * R * 0.6 + intre(-20, 20), S.y + Math.sin(u) * R * 0.6]; p.d = new Path2D(drumDeFulger(x0, y0, x1, y1)); }
      g.lineJoin = g.lineCap = "round"; g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
      for (const [w, q] of [[gros * 2.6, TUS], [gros * 1.5, c], [gros * 0.5, "#fff"]]) { g.lineWidth = w; g.strokeStyle = q; g.stroke(p.d); }
    } }; })),
    artificii: (n = 3, { c = VESELE, t = 0, pas = 190, m = 1, tip } = {}) => { for (let i = 0; i < n; i++) {
      const x = W * intre(0.14, 0.86), y = H * intre(0.12, 0.5), q = [].concat(c), c1 = q[i % q.length], c2 = unul(["#fff", "#ffe34d", c1]), fel = tip || unul(["sfera", "inel", "stea", "salcie"]);
      fata.pune({ t: dupa(t + i * pas), v: 0.34, des: (g, p, k) => { const e = sEase(k), yy = H + (y - H) * e; g.globalAlpha = 1; g.lineCap = "round"; g.lineWidth = 4; g.strokeStyle = c2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x, yy + 60 * (1 - k)); g.stroke(); }, la: () => {
        const nr = cate(fel === "salcie" ? 34 : 46), V = 430 * m * mic;
        fata.pune({ t: 0, v: 0.22, des: (g, p, k) => { g.globalAlpha = 1 - k; g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 20 + k * 70 * m, 0, TAU); g.fill(); } },
          ...Array.from({ length: nr }, (_, j) => { const u = (j / nr) * TAU, w = V * (fel === "inel" ? 1 : fel === "stea" ? 0.55 + 0.55 * Math.abs(((j / nr) * 5) % 1 - 0.5) * 2 : intre(0.35, 1.05)); return { f: "linie", t: 0, v: intre(0.6, 1.15), x, y, vx: Math.cos(u) * w, vy: Math.sin(u) * w, gr: fel === "salcie" ? 420 : 160, fr: 2.1, m: intre(3, 5), c: j % 3 ? c1 : c2, r: 0 }; }));
      } });
    } },
    explozie: ({ t = 0, c = ["#ffe34d", "#ff9d1f", "#ff4b4b"], m = 1 } = {}) => { U.blit("#fff", 0.55, 170, t); U.cerc(2, { c: c[0], r: 1.4 * m, gros: 20, t }); U.fum(16 * m, { t, v: [160, 460], m: [20, 44], c: ["#fffdf3", c[0], c[1]] }); U.scantei(34 * m, { t, v: [600, 1300], c }); },
    /* limbi de foc pe toată lățimea cuvântului */
    flacari: ({ v = 1.3, t = 0, n = 60, c = ["#ff4b4b", "#ff9d1f", "#ffe34d"] } = {}) => spate.pune(...Array.from({ length: cate(n) }, (_, i) => { const x = S.x + intre(-1, 1) * S.a * 1.02, m = intre(12, 30) * (0.6 + 0.4 * mic), q = c[i % 3]; return { t: dupa(t) - intre(0, v * 0.75), v: intre(0.35, 0.6), des: (g, p, k) => { const y = S.y + S.b * 0.75 - k * (S.b * 2 + 60), r = m * (1 - k) * (1.3 - (i % 3) * 0.28); g.translate(x + Math.sin(p.t * 14 + i) * 5, y); g.beginPath(); g.moveTo(0, -r * 1.7); g.bezierCurveTo(r * 1.1, -r * 0.3, r, r, 0, r); g.bezierCurveTo(-r, r, -r * 1.1, -r * 0.3, 0, -r * 1.7); if (i % 3 === 0) { g.lineWidth = 4; g.strokeStyle = TUS; g.stroke(); } g.fillStyle = q; g.fill(); } }; })),
    /* un val de puncte de tipar, pe tot ecranul */
    puncte: ({ c = "#ff5a94", v = 0.95, t = 0, pas = 26 } = {}) => spate.pune({ t: dupa(t), v, des: (g, p, k) => { const R = Math.hypot(W, H) * 0.75, f = sEase(k) * R; g.fillStyle = c; g.globalAlpha = 0.8 * (1 - k); g.beginPath(); for (let y = 0, l = 0; y < H + pas; y += pas * 0.86, l++) for (let x = (l % 2) * pas * 0.5; x < W + pas; x += pas) { const r = pas * 0.5 * Math.max(0, 1 - Math.abs(Math.hypot(x - S.x, y - S.y) - f) / 190); if (r > 0.8) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } } g.fill(); } }),
    /* crăpături în foaie, sub lovitură */
    crapaturi: ({ n = 9, t = 0, m = 1 } = {}) => spate.pune({ t: dupa(t), v: 1.5, l: Array.from({ length: n }, (_, i) => { const u = (i / n) * TAU + intre(-0.2, 0.2); let x = S.x + Math.cos(u) * S.a * 0.9, y = S.y + Math.sin(u) * S.b * 0.9; return [[x, y], ...Array.from({ length: 5 }, () => { const e = u + intre(-0.7, 0.7), l = intre(24, 60) * m * mic; x += Math.cos(e) * l; y += Math.sin(e) * l; return [x, y]; })]; }), des: (g, p, k) => { const q = Math.min(1, k * 7); g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; g.lineJoin = "round"; g.strokeStyle = TUS; for (const l of p.l) for (let i = 1; i <= Math.ceil(q * 5); i++) { g.lineWidth = (6 - i) * 1.5; g.beginPath(); g.moveTo(...l[i - 1]); g.lineTo(...l[i]); g.stroke(); } } }),
    spirala: ({ c = ["#8b5cff", "#ffe34d"], v = 1.5, t = 0 } = {}) => spate.pune({ t: dupa(t), v, des: (g, p, k) => { const R = (S.a + 130) * sEase(Math.min(1, k * 3)); g.translate(S.x, S.y); g.rotate(-p.t * 4); g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 0.95; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fillStyle = c[0]; g.fill(); g.lineWidth = 5; g.strokeStyle = TUS; g.stroke(); g.lineWidth = R * 0.1; g.lineCap = "round"; g.strokeStyle = c[1]; g.beginPath(); for (let i = 0; i < 90; i++) { const u = i * 0.21, r = (i / 90) * R * 0.95; g.lineTo(Math.cos(u) * r, Math.sin(u) * r); } g.stroke(); } }),
    /* stele care vin spre tine, pe cer negru */
    cosmos: ({ n = 120, v = 1.8, t = 0, c = ["#fff", "#cfe9ff", "#ffe9b8", "#ff9fc2"] } = {}) => { U.umbra("radial-gradient(circle at 50% 45%, #3d1a8f, #0a0322 70%)", 0.94, v * 1000, t); spate.pune(...Array.from({ length: cate(n) }, () => { const u = intre(0, TAU), z = intre(0.1, 1), q = unul(c), m = intre(1.2, 3.4); return { t: dupa(t) - intre(0, v * 0.5), v: intre(0.5, 1) * v * 0.6, des: (g, p, k) => { const R = Math.max(W, H) * 0.75, r0 = (z + k * k * 1.2) * R * 0.5, r1 = r0 - (6 + k * 90); g.globalAlpha = Math.min(1, k * 4) * (1 - k * 0.3); g.lineCap = "round"; g.lineWidth = m * (0.5 + k); g.strokeStyle = q; g.beginPath(); g.moveTo(S.x + Math.cos(u) * r0, S.y + Math.sin(u) * r0); g.lineTo(S.x + Math.cos(u) * Math.max(0, r1), S.y + Math.sin(u) * Math.max(0, r1)); g.stroke(); } }; })); },
    vant: ({ n = 22, v = 1.2, t = 0, f = "frunza", c = ["#3ccc5c", "#ff9d1f", "#ffe34d", "#fffdf3"] } = {}) => { U.viteza({ n: 18, v: 0.8, t, c: ["#fff", "#cfe9ff"] }); fata.pune(...Array.from({ length: cate(n) }, () => ({ f, t: dupa(t) - intre(0, 0.6), v, x: -30, y: intre(0.1, 0.9) * H, vx: intre(700, 1400) * mic, vy: intre(-160, 160), gr: intre(-200, 200), fr: 0.1, m: intre(6, 12), c: unul(c), r: 0, vr: intre(-9, 9), s: intre(0, TAU) }))); },
    /* se învârt în jurul cuvântului */
    orbite: (n = 10, { f = "stea", c = ["#ffe34d", "#fff"], v = 1.4, t = 0, m = 11, r = 1.25, w = 4.4 } = {}) => [spate, fata].forEach((pz, fata1) => pz.pune(...Array.from({ length: cate(n) }, (_, i) => ({ t: dupa(t), v, m, c: [].concat(c)[i % [].concat(c).length], s: i, des: (g, p, k) => { const u = (i / cate(n)) * TAU + p.t * w, z = Math.sin(u); if (z > 0 !== !!fata1) return; const q = sEase(Math.min(1, k * 4)); g.translate(S.x + Math.cos(u) * (S.a * r + 20) * q, S.y + z * S.b * 1.1 * q); g.rotate(u); const e = 0.75 + z * 0.35; g.scale(e, e); g.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1; g.fillStyle = p.c; FIGURI[f](g, p, k); } })))),
    /* două reflectoare care caută cuvântul */
    reflectoare: ({ v = 1.7, t = 0, c = ["#fff6c2", "#ffd6e6"] } = {}) => { U.umbra("#0c0626", 0.62, v * 1000, t); spate.pune(...[0, 1].map((s) => ({ t: dupa(t), v, des: (g, p, k) => { const x0 = s ? W * 1.02 : -W * 0.02, u = Math.min(1, k * 2.4), x1 = S.x + (1 - sEase(u)) * (s ? -1 : 1) * W * 0.42, y1 = S.y, R = S.a * 1.1 + 40; g.globalAlpha = 0.34 * (k > 0.8 ? (1 - k) * 5 : 1); g.fillStyle = c[s]; g.beginPath(); g.moveTo(x0, H + 20); g.lineTo(x1 - R, y1); g.lineTo(x1 + R, y1); g.fill(); g.beginPath(); g.ellipse(x1, y1, R, R * 0.62, 0, 0, TAU); g.fill(); } }))); },
    sclipiri: (n = 10, { v = 1.3, t = 0, c = "#fff" } = {}) => fata.pune(...Array.from({ length: cate(n) }, (_, i) => { const x = S.x + intre(-1, 1) * S.a, y = S.y + intre(-1, 1) * S.b, m = intre(12, 26); return { t: dupa(t) - (i / n) * v * 0.7, v: 0.42, des: (g, p, k) => { const q = Math.sin(k * Math.PI) * m; g.translate(x, y); g.rotate(k); g.fillStyle = c; drumStea(g, q, 4, 0.16); g.fill(); } }; })),
    val: ({ v = 1.6, t = 0, c = ["#2f9bff", "#8fd0ff"] } = {}) => { for (const s of [0, 1]) (s ? fata : spate).pune({ t: dupa(t), v, des: (g, p, k) => { const sus = H - Math.sin(Math.min(1, k * 1.25) * Math.PI) * (H - S.y - S.b * (s ? 0.75 : 0.1)); g.globalAlpha = s ? 0.72 : 0.95; g.beginPath(); g.moveTo(0, H + 5); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, sus + Math.sin(x / 70 + p.t * (s ? 7 : -6)) * 13 + (s ? 14 : 0)); g.lineTo(W, H + 5); g.fillStyle = c[s]; g.fill(); g.lineWidth = 5; g.strokeStyle = TUS; g.stroke(); } }); },
    nori: ({ v = 1.6, t = 0, c = "#4b4470", ploua = true } = {}) => { U.umbra("#1b1440", 0.5, v * 1000, t); if (ploua) spate.pune(...Array.from({ length: cate(70) }, () => ({ f: "linie", t: dupa(t) - intre(0.1, v * 0.8), v: 0.5, x: intre(-0.1, 1) * W, y: -20, vx: 160, vy: 1500, m: 2, c: "#a9c4ff", r: 0, gr: 0 }))); spate.pune({ t: dupa(t), v, b: Array.from({ length: 13 }, (_, i) => [(i / 12) * W, intre(0, 26), intre(52, 92)]), des: (g, p, k) => { const y = -120 + 120 * sEase(Math.min(1, k * 4)) - (k > 0.8 ? (k - 0.8) * 700 : 0); for (const [f, e] of [[TUS, 6], [c, 0]]) { g.fillStyle = f; for (const [x, dy, r] of p.b) { g.beginPath(); g.arc(x + Math.sin(p.t * 2 + x) * 8, y + dy, r + e, 0, TAU); g.fill(); } } } }); },
    /* O clipire peste tot ecranul. Cel mult două de strigăt și niciodată dese: clipirile repezi le pot face
       rău celor sensibili la lumină. */
    blit: (c = "#fff", a = 0.5, cat = 220, t = 0) => {
      if (clipiri.length > 1 || clipiri.some((x) => Math.abs(x - t) < 450)) return;
      clipiri.push(t);
      U.strat(c, [{ opacity: 0 }, { opacity: Math.min(a, 0.55), offset: 0.2 }, { opacity: 0 }], cat, t);
    },
    umbra: (c = "#0c0626", a = 0.6, cat = 1500, t = 0) => U.strat(c, [{ opacity: 0 }, { opacity: a, offset: 0.14 }, { opacity: a, offset: 0.78 }, { opacity: 0 }], cat, t),
    bezna: (cat = 1100, t = 0) => U.strat("#05020f", [{ opacity: 0 }, { opacity: 0.84, offset: 0.16 }, { opacity: 0.84, offset: 0.5 }, { opacity: 0 }], cat, t),
    strat: (fond, cadre, cat, t = 0) => { const d = Object.assign(document.createElement("div"), { className: "stg-strat" }); d.style.background = fond; S.loc.append(d); d.animate(cadre, { duration: cat, delay: t, fill: "both" }).finished.then(() => d.remove(), () => {}); },
    /* masa de joc tresare */
    zguduie: (a = 8, t = 0, cat = 420) => S.masa?.animate(Array.from({ length: 9 }, (_, i) => { const q = a * mic * (1 - i / 8); return { transform: `translate(${intre(-q, q)}px,${intre(-q, q)}px) rotate(${intre(-q, q) * 0.06}deg)` }; }).concat({ transform: "none" }), { duration: cat, delay: t }),
    /* bateria: celulele se aprind pe rând, ca un curent care o străbate */
    baterie: (t = 0) => S.masa?.querySelectorAll(".fls-baterie i.ok").forEach((c, i) => c.animate([{ filter: "none", transform: "none" }, { filter: "brightness(1.5)", transform: "scale(1.16)" }, { filter: "none", transform: "none" }], { duration: 320, delay: t + i * 55 })),
    /* un obiect desenat. `la`: față de mijloc, în jumătăți de cuvânt; `m`: lățimea, în px (ori `lat`, ca parte
       din cuvânt); `t`: când vine; `pana`: când piere, dacă nu odată cu strigătul */
    obiect: (ce, { la: [dx, dy] = [0, 0], m = 90, lat = 0, pana = 0, cadre = [{ transform: "translateY(-120px) rotate(-30deg)", opacity: 0 }, { transform: "translateY(8px) rotate(4deg)", opacity: 1, offset: 0.6 }, { transform: "none", opacity: 1 }], cat = 420, t = 0 } = {}) => {
      const d = document.createElement("div"), q = lat ? lat * S.a * 2 : m * (0.55 + 0.45 * mic) * S.scara;
      d.className = "stg-obiect"; d.innerHTML = OBIECTE[ce];
      Object.assign(d.style, { width: `${q}px`, left: `${la(S.x + dx * S.a - q / 2, 4, Math.max(4, W - q - 4))}px`, top: `${S.y + dy * S.b}px` });
      S.loc.append(d);
      d.animate(cadre, { duration: cat, delay: t, fill: "both", easing: "ease-out" });
      d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: pana ? 1 : 240, delay: pana || S.cat - 240, fill: "forwards" });
    },
    /* Un desen al unui subiect (joc-mesaje-*.js): ca un obiect, dar desenul vine de-a gata și elementul se
       întoarce, ca să fie mișcat mai departe. `x`, `y`: centrul, în px (altfel `la`, în jumătăți de cuvânt);
       `w`: lățimea, pentru un ecran de calculator; `spate`: în spatele cuvântului; `pana`: când piere. */
    desen: (svg, { x, y, la: [dx, dy] = [0, 0], w = 100, px, cadre, cat = 420, t = 0, pana = 0, spate: inapoi = false, usor = "ease-out", cls = "" } = {}) => {
      const d = document.createElement("div"), q = px ?? U.m(w);
      d.className = `stg-obiect stg-desen${inapoi ? " stg-obiect--spate" : ""} ${cls}`; d.innerHTML = svg;
      Object.assign(d.style, { width: `${q}px`, left: `${(x ?? S.x + dx * S.a) - q / 2}px`, top: `${y ?? S.y + dy * S.b}px` });
      S.loc.append(d);
      if (cadre) d.animate(cadre, { duration: cat, delay: t, fill: "both", easing: usor });
      d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: Math.max(0, (pana || S.cat) - 200), fill: "forwards" });
      return d;
    },
    /* Un text al scenei, altul decât cuvântul: cifre, etichete, un titlu de ziar. `m`: mărimea literelor;
       `cls`: înfățișarea (vezi joc-strigate.css). Se poate mișca mai departe, ca un desen. */
    scris: (txt, { x, y, la: [dx, dy] = [0, 0], m = 26, cls = "", cadre, cat = 300, t = 0, pana = 0, spate: inapoi = false, usor = "ease-out" } = {}) => {
      const d = document.createElement("div");
      d.className = `stg-scris ${cls}${inapoi ? " stg-obiect--spate" : ""}`; d.textContent = txt;
      Object.assign(d.style, { fontSize: `${m * (0.55 + 0.45 * mic) * S.scara}px`, left: `${x ?? S.x + dx * S.a}px`, top: `${y ?? S.y + dy * S.b}px` });
      S.loc.append(d);
      if (cadre) d.animate(cadre, { duration: cat, delay: t, fill: "both", easing: usor });
      d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: Math.max(0, (pana || S.cat) - 200), fill: "forwards" });
      return d;
    },
    /* Mută ceva (un desen, un text, ori cuvântul însuși: S.misca) prin puncte [x, y, rotire°, scară], în px
       față de locul lui (al cincilea, dacă e: când, de la 0 la 1; al șaselea: cum). `add`: se adaugă peste ce
       face deja, în loc să-l înlocuiască. */
    drum: (el, puncte, { cat = 600, t = 0, usor = "linear", add = false, fill = add ? "none" : "both" } = {}) => {
      if (!el) return;
      const a = el.animate(puncte.map(([x = 0, y = 0, r = 0, s = 1, o, e]) => ({ transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`, ...(o == null ? {} : { offset: o }), ...(e ? { easing: e } : {}) })), { duration: cat, delay: t, fill, easing: usor, composite: add ? "add" : "replace" });
      // Una adăugată care rămâne (fill): altfel, când se termină, browserul o șterge pe cea de dedesubt.
      if (add && fill !== "none") a.persist();
      return a;
    },
    /* O aruncare: punctele unei parabole de la (x0, y0) la (x1, y1), cu vârful cu `h` px deasupra dreptei lor.
       Pe orizontală merge la fel de repede, pe verticală ca sub greutate. */
    aruncare: (x0, y0, x1, y1, h, { n = 18, rot = 0, s0 = 1, s1 = 1 } = {}) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - 4 * h * k * (1 - k), rot * k, s0 + (s1 - s0) * k]; }),
    /* Ceva care se întâmplă mai târziu, pe ceasul scenei; nu mai vine dacă scena s-a stins între timp. */
    cand: (t, f) => { S.ceasuri.push(setTimeout(f, t)); },
    /* Aceleași unelte, dar cu mijlocul în altă parte (x, y), cu o „țintă” de a × b: scântei din gura unui
       tun, raze dintr-un bec. Clipirile rămân socotite împreună. */
    aici: (x, y, a = S.a * 0.5, b = S.b * 0.5) => unelte({ ...S, x, y, a, b }),
    /* Câți px are, pe ecranul acesta și lângă cuvântul acesta, ceva desenat cu `w` px pe un calculator. */
    m: (w = 1) => w * (0.55 + 0.45 * mic) * S.scara,
    /* Un număr la întâmplare, dar mereu același pentru același mesaj: varianta lui. */
    zar: S.zar || Math.random,
  };
  return U;
}

// ---------- alegerea și punerea în scenă ----------

const pungi = new Map(); // cuvintele rămase, pe fiecare treaptă
function dinPunga(cheie, lista) {
  if (!pungi.get(cheie)?.length) pungi.set(cheie, amesteca(lista));
  return pungi.get(cheie).pop();
}

/** Strigătul următor. `sir`: a câta întrebare bună la rând ar fi (1, 2, 3…); `fel`: „bun”, „gresit”,
 *  „expirat”, „anunt” (vine una specială), „special”, „special-gresit”; `greseli`: câte greșeli sunt la
 *  rând, cu tot cu aceasta. Întoarce rețeta: { cuvant, k, scena, sunet, tarie, rau, cat }. La bune, greșite
 *  și expirate vin mai ales mesajele cu întâmplări (joc-mesaje.js); printre ele, și strigătele de aici. */
export function alegeStrigatul(fel, sir = 1, greseli = 1) {
  if (/^(bun|gresit|expirat)$/.test(fel)) {
    try { const m = alegeMesajul(fel, sir, greseli); if (m) return m; } catch (e) { console.warn("mesajul:", e.message); }
  }
  const k = la(sir, 1, BUNE.length), [cheie, lista, treapta] = { bun: [k, BUNE[k - 1], k], gresit: ["g", GRESITE, 2], expirat: ["e", EXPIRATE, 2], anunt: ["a", ANUNTURI, 5], special: ["s", SPECIALE, Math.max(7, k)], "special-gresit": ["sg", SPECIALE_GRESITE, 3] }[fel];
  const [cuvant, scena, sunet, tarie] = dinPunga(cheie, lista);
  return { cuvant, k: treapta, scena, sunet, tarie, rau: /gresit|expirat/.test(fel), cat: 0, scurt: fel === "anunt" };
}

/** Cât stă un strigăt pe ecran, în ms; 0 pentru cine a cerut mai puțină mișcare. Întâmplarea (`cat`) își joacă mișcarea,
 *  apoi rămâne, cu tot cu vorba ei, cât să fie citită pe îndelete: cel puțin 3,2 secunde, iar o vorbă lungă, până la 4,2
 *  (elevii spuneau că dispar prea repede). Anunțul întrebării speciale (`scurt`) rămâne scurt: după el pornește ceasul. */
export const catTine = ({ k, rau, cat, scurt, cuvant = "", replica }) => {
  if (calm()) return 0;
  if (scurt) return 1450;
  const decitit = 3200 + 40 * Math.max(0, cuvant.length + (replica || "").length - 18);
  return Math.max(Math.min(4200, decitit), (cat || (rau ? 1350 : 1080 + k * 130)) + 900);
};

let deAcum = null; // scena care ține: { loc, stinge }

/* Ce nu trebuie acoperit cât ține strigătul și cât de mult contează: întâi răspunsul corect, apoi explicația. */
const DE_CITIT = [[".opt-correct, .is-buna, .fls-cuvant", 6], [".fls-explicatie, .tgame-verdict, .cam-verdict", 2], [".opt-wrong", 1.2], [".fls-q", 0.7]];
/* Locul în care strigătul acoperă cel mai puțin din ce e de citit: cel obișnuit, dacă e liber, ori altul cât mai aproape. */
function locLiber(x0, y0, a, b, { r, masa, urca, marg, W, H }) {
  const boxe = DE_CITIT.flatMap(([ce, cat]) => [...(masa?.querySelectorAll(ce) || [])].map((e) => ({ q: e.getBoundingClientRect(), cat })).filter(({ q }) => q.width));
  const ax = a + 44, ay = b * 1.5 + 48, // cu tot cu balonul, „4 la rând” și ce mai apare sub cuvânt
    sus = b + 34, jos = H - b - 34, arie = 4 * ax * ay;
  const cost = (x, y) => boxe.reduce((s, { q, cat }) => {
    const l = Math.min(x + ax, q.right) - Math.max(x - ax, q.left), h = Math.min(y + ay, q.bottom - urca) - Math.max(y - ay, q.top - urca);
    return l > 0 && h > 0 ? s + (cat * l * h) / Math.min(arie, q.width * q.height) : s;
  }, Math.hypot((x - x0) / W, (y - y0) / H) * 0.35);
  const ex = [x0, W / 2, la(r.right + ax, marg, W - marg), la(r.left - ax, marg, W - marg), marg, W - marg];
  const ey = [y0, r.top - urca - ay, r.bottom - urca + ay, ...[0.12, 0.25, 0.4, 0.55, 0.7, 0.86].map((k) => H * k)].map((y) => la(y, sus, Math.max(sus, jos)));
  let bun = [x0, y0], mic = cost(x0, y0);
  for (const x of ex) for (const y of ey) { const c = cost(x, y); if (c < mic - 0.02) { mic = c; bun = [x, y]; } }
  return bun;
}

/** Pune strigătul în scenă. `langa`: varianta ori cuvântul de care e vorba; `masa`: ce tresare; `sir`: ce
 *  scrie dedesubt („4 la rând”); `pana`: cel mult atâtea ms („Cu colegii”, până la întrebarea următoare); `urca`:
 *  cu câți pixeli tocmai urcă pagina (arataJos). */
export function striga(strigat, { langa, masa, sir = 0, pana = Infinity, urca = 0 }) {
  stingeStrigatul();
  if (calm()) return;
  const { cuvant, k, scena, rau } = strigat, cat = Math.min(catTine(strigat), Math.max(900, pana)), W = innerWidth, H = innerHeight, r = langa.getBoundingClientRect();
  const loc = Object.assign(document.createElement("div"), { className: "stg" });
  loc.setAttribute("aria-hidden", "true");
  const { replica } = strigat;
  loc.innerHTML = `<div class="stg-misca"><svg class="stg-forma"></svg>${["stg-text stg-contur", "stg-text"].map((c) => `<b class="${c}">${[...cuvant].map((l) => `<span data-l="${l}">${l}</span>`).join("")}</b>`).join("")}${replica ? `<i class="stg-replica">${replica}</i>` : ""}${sir > 1 ? `<small class="stg-sir">${sir} la rând</small>` : ""}</div>`;
  document.body.append(loc);
  const misca = loc.firstChild, [contur, text] = loc.querySelectorAll(".stg-text");
  // Mărimea: crește cu treapta, dar cuvântul încape mereu pe ecran.
  let m = (rau ? 40 : 38 + k * 7.2) * ecran.k; // pe tablă, mărit cu tot jocul (joc-ecran.js)
  text.style.fontSize = `${m}px`;
  m *= Math.min(1, (W * 0.8) / text.offsetWidth, (H * 0.3) / text.offsetHeight) * (ecran.latime() < 600 ? 0.9 : 1);
  text.style.fontSize = contur.style.fontSize = `${m}px`;
  const w = text.offsetWidth, h = text.offsetHeight, [a, b] = [w / 2, h / 2];
  // Primele trepte stau lângă variantă; de la a patra, strigătul trece în mijloc. De acolo se dă la o parte din calea răspunsului corect.
  const mijloc = k >= 4 && !rau, marg = Math.min(W / 2, a + 46);
  const x0 = mijloc || W < 600 ? W / 2 + (mijloc ? 0 : intre(-0.06, 0.06) * W) : la(r.right - 40, marg, W - marg), y0 = mijloc ? H * 0.4 : la(r.top - urca - 6, b + 46, H - b - 40);
  const [x, y] = locLiber(x0, y0, a, b, { r, masa, urca, marg, W, H });
  misca.style.cssText = `left:${x}px;top:${y}px;--h:${h}px`;
  const S = { x, y, a, b, k, cat, loc, masa, scara: la(m / 60, 0.7, 1.6 * ecran.k), slab: SLAB, misca, text, contur, ceasuri: [], zar: strigat.zar }, U = unelte(S);

  /* Balonul: ce formă, ce culori, cum intră, cum joacă literele, cum pleacă. */
  U.balon = (forma, culori, intra = "pocneste", litere = "", pleaca = "topeste", o = {}) => {
    const [c1, c2, t] = CULORI[culori], d = FORME[forma](w, h, o), rr = o.r ?? intre(-7, 7), id = `stg${Math.random().toString(36).slice(2, 8)}`, svg = loc.querySelector(".stg-forma");
    if (d) {
      const A = w * 1.1 + 110, B = h * 2.1 + 110;
      svg.setAttribute("viewBox", `${-A} ${-B} ${A * 2} ${B * 2}`);
      Object.assign(svg.style, { width: `${A * 2}px`, height: `${B * 2}px` });
      const miez = forma === "tinta" ? [0.8, 0.6, 0.4].map((q, i) => `<path d="${d}" transform="scale(${q})" fill="${i % 2 ? c1 : "#fff"}"/>`).join("") : forma === "carte" ? `<path d="M0 ${-h / 2 - 8}V${h / 2 + 22}" stroke="${TUS}" stroke-width="3"/>` : `<path d="${d}" transform="scale(${forma === "panglica" ? "1 .72" : 0.86})" fill="${c2}"/>`;
      svg.innerHTML = `<defs><pattern id="${id}" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="5.5" cy="5.5" r="2.5" fill="${c1}"/></pattern></defs>
        <path d="${d}" transform="translate(7 8)" fill="${TUS}" stroke="${TUS}" stroke-width="6" stroke-linejoin="round"/><path d="${d}" fill="${c1}" stroke="${TUS}" stroke-width="7" stroke-linejoin="round"/>${miez}${forma === "tinta" || forma === "carte" ? "" : `<path d="${d}" transform="scale(${forma === "panglica" ? "1 .72" : 0.86})" fill="url(#${id})" opacity=".55"/>`}`;
    } else { svg.remove(); text.classList.add("stg-text--mare"); contur.classList.add("stg-text--mare"); } // fără balon, cuvântul e mai mare
    text.style.color = o.t || t;
    if (o.aur) text.classList.add("stg-text--aur");
    const [ci, di] = INTRA[intra](rr, W, H), [cp, dp] = PLEACA[pleaca](rr, W, H);
    misca.animate(ci, { duration: di, delay: o.d || 0, fill: "both", easing: "ease-out" });
    // Cu întârziere (vine după întâmplare): până atunci nu se vede deloc, nici unde începe intrarea.
    if (o.d) misca.animate([{ opacity: 0 }, { opacity: 0 }], { duration: o.d });
    misca.animate(cp, { duration: dp, delay: cat - dp, fill: "forwards", easing: "ease-in" });
    if (litere) [...text.children].forEach((l, i, toate) => {
      const q = LITERE[litere](i, toate.length), opt = { easing: "ease-in-out", ...q.o, delay: (q.o.delay || 0) + (o.d || 0) };
      l.animate(q.k, opt);
      if (litere !== "curcubeu") contur.children[i].animate(q.k, opt);
    });
  };
  scena(U);
  const gata = setTimeout(() => { loc.remove(); if (deAcum?.loc === loc) deAcum = null; }, cat + 60);
  S.ceasuri.push(gata);
  deAcum = { loc, stinge() { S.ceasuri.forEach(clearTimeout); loc.remove(); } };
}

/** Scena se oprește de tot: a venit întrebarea următoare ori s-a ieșit din joc. */
export function stingeStrigatul() {
  deAcum?.stinge();
  deAcum = null;
  spate.gata(); fata.gata();
}
