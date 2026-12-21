// =========================================================
// ÎNTÂMPLĂRILE DIN CER la bucurie, treptele 4–7 (VerbGame; vezi joc-verb-cer.js): lansări, aurore, eclipse,
// galaxii, supernove și, sus de tot, cerul întreg în sărbătoare. Toate țin cel mult 2,3 s: după un răspuns bun,
// verbul următor vine singur.
// =========================================================
import { sclipire, planeta, RACHETA_FOC, NAVETA, ROVER, STATIE, CAPSULA, OZN, SOARE, GALAXIE, NEBULOASA, GAURA, zodiaDeAzi } from "./joc-verb-cer-desene.js";
import { C } from "./joc-verb-cer-bucurie.js";

const apare = [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1.08)", offset: 0.6 }, { opacity: 1, transform: "scale(1)" }];
const ZODII = { berbecul: "BERBECUL", taurul: "TAURUL", gemenii: "GEMENII", racul: "RACUL", leul: "LEUL", fecioara: "FECIOARA", balanta: "BALANȚA", scorpionul: "SCORPIONUL", sagetatorul: "SĂGETĂTORUL", capricornul: "CAPRICORNUL", varsatorul: "VĂRSĂTORUL", pestii: "PEȘTII" };

/* O rachetă care pleacă de la orizont, cu fum la bază și urma ei pe cer. `mare`: cât de mare. */
function lanseaza(V, x, { mare = 1, t = 0, c = C.roz, cat = 1700 } = {}) {
  // aripioarele (y = 52 în desen) pe pământ; desenul se termină cu flacăra, la 138
  const w = V.m(48) * mare, k = w / 60, y = V.orizont + 86 * k, r = V.desen(RACHETA_FOC(c, `rf${Math.round(x)}`), { x, y, w, t, jos: true, cer: true, stralucire: C.aur, cat: 300, cadre: [{ opacity: 0 }, { opacity: 1 }] });
  const foc = r.querySelector(".foc");
  foc?.animate([{ transform: "scaleY(.25)" }, { transform: "scaleY(1)", offset: 0.35 }, { transform: "scaleY(1.15)" }], { duration: cat, delay: t, fill: "both" });
  foc?.animate([{ opacity: 1 }, { opacity: 0.72 }], { duration: 70, iterations: Math.round(cat / 70), direction: "alternate", delay: t });
  V.drum(r, [[0, 0], [0, -V.m(8), 0, 1, 0.3, "ease-in"], [0, -(V.H + w * 3), 0, 1]], { t, cat, usor: "cubic-bezier(.55,0,.85,.6)" });
  V.fum(x, V.orizont - V.m(6), { n: 12, t: t + 100, cat: 1300, pas: 70, spre: [-V.m(70), V.m(70)], sus: -V.m(16), r: [V.m(12) * mare, V.m(26) * mare] });
  V.urma(`M${x} ${V.orizont - 60 * k}L${x} ${-V.m(40)}`, { culoare: C.aur, gros: V.m(3) * mare, t: t + 500, cat: cat - 400, lung: 0.5, usor: "cubic-bezier(.55,0,.85,.6)", op: 0.7 });
  V.lumina(C.portocaliu, { x, y: V.orizont, r: V.m(120) * mare, t: t + 150, cat: 1100, tarie: 0.35 });
  return r;
}

export const BUCURIE2_C = {
  // --- treapta 4: o lansare, o navetă, roverul, zodia ---
  lansare: { cat: 2300, forma: "racheta", tarie: 0.77,
    scena(V) { const [x] = V.pe(0.55 + V.zar() * 0.3, 0); lanseaza(V, x, { c: V.unul([C.roz, C.cyan, C.portocaliu]) }); },
    sunet(F) { F.motor(0, 40, 160, 1700, 0.16); F.foc(150, 1400, 0.12); F.warp(500, 1200, 0.07); F.vant(300, 1500, 0.06, 300, 1200); } },

  naveta: { cat: 2300, forma: "racheta", tarie: 2.37,
    scena(V) {
      const s = V.spre, [cx, cy] = V.pe(0.55, 0.5), R = Math.min(V.m(60), V.zona.h * 0.42), x0 = cx - V.m(260) * s, n = 28, pts = [];
      for (let i = 0; i <= n; i++) {
        const k = i / n; let px, py, ang;
        if (k < 0.3) { const q = k / 0.3; px = x0 + (cx - x0) * q; py = cy + R; ang = 0; }
        else if (k < 0.75) { const u = ((k - 0.3) / 0.45) * Math.PI * 2; px = cx + Math.sin(u) * R * s; py = cy + R * Math.cos(u); ang = (-u * 180) / Math.PI; }
        else { const q = (k - 0.75) / 0.25; px = cx + V.m(320) * s * q; py = cy + R - V.m(70) * q * q; ang = -20 * q; }
        pts.push([px - x0, py - (cy + R), ang * s]);
      }
      const nv = V.desen(NAVETA, { x: x0, y: cy + R, w: V.m(84), stralucire: C.cyan });
      if (s < 0) nv.firstElementChild.style.transform = "scaleX(-1)";
      V.drum(nv, pts, { cat: 2100, usor: "linear" });
      V.urma(`M${cx} ${cy + R}A${R} ${R} 0 1 ${s > 0 ? 0 : 1} ${cx} ${cy - R}A${R} ${R} 0 1 ${s > 0 ? 0 : 1} ${cx} ${cy + R}`, { culoare: C.cyan, gros: V.m(2.5), t: 630, cat: 950, lung: 1, op: 0.65, pana: 2200 });
      V.cand(1600, () => V.stele(5, { x0: cx - R, x1: cx + R, y0: cy - R, y1: cy + R, pana: 2250 }));
    },
    sunet(F) { F.fasait(0, 300, 1400, 600, 0.08); F.glis(650, 300, 900, 480, 0.07, "triangle"); F.glis(1130, 900, 300, 480, 0.07, "triangle"); F.fasait(1600, 800, 5000, 500, 0.08); F.nota(1700, "clopotel", "E6+B6", 500, 0.09); } },

  rover: { cat: 2300, forma: "ecran", tarie: 1.27,
    scena(V) {
      // roțile (y = 40 în desen) pe orizont; desenul se termină la 42
      const s = V.spre, [x1] = V.pe(0.62, 0), x0 = x1 - V.m(200) * s, w = V.m(96), k = w / 124, yb = V.orizont + 2 * k, y = yb - 50 * k, rv = V.desen(ROVER, { x: x0, y: yb, w, jos: true, cer: true });
      if (s < 0) rv.firstElementChild.style.transform = "scaleX(-1)";
      V.drum(rv, [[0, 0], [x1 - x0, 0, 0, 1, 0.45, "ease-out"], [x1 - x0, 0]], { cat: 2200 });
      rv.querySelectorAll(".roata").forEach((e) => e.animate([{ rotate: "0deg" }, { rotate: `${s * 540}deg` }], { duration: 1000, fill: "both", easing: "ease-out" }));
      const cap = rv.querySelector(".cap");
      if (cap) { Object.assign(cap.style, { transformBox: "fill-box", transformOrigin: "50% 100%" }); cap.animate([{ transform: "translateY(0)" }, { transform: "translateY(-14%)" }], { duration: 300, delay: 1050, fill: "both" }); }
      V.cand(1350, () => {
        V.lumina("#fff", { x: x1 - V.m(10) * s, y: y - V.m(30), r: V.m(70), cat: 300, tarie: 0.5, sus: 0.1 });
        const foto = V.desen(`<svg viewBox="-20 -24 40 48"><rect x="-18" y="-22" width="36" height="44" rx="2" fill="#fffaf0"/><rect x="-14" y="-18" width="28" height="28" fill="#2a1b6b"/><path d="M-6-4 0-12 6-4 0 4Z" fill="#ffd86b"/><circle cx="8" cy="-12" r="2" fill="#fff"/></svg>`, { x: x1 - V.m(10) * s, y: y - V.m(40), w: V.m(28), cat: 700, cadre: [{ opacity: 0, transform: "scale(.3) rotate(0deg)" }, { opacity: 1, transform: "scale(1) rotate(-8deg)" }] });
        V.drum(foto, [[0, 0, 0], [V.m(40) * s, -V.m(70), 10]], { cat: 800, usor: "ease-out", add: true });
      });
    },
    sunet(F) { F.motor(0, 70, 110, 1000, 0.1); F.scartait(1000, 260, 0.05, 520); F.clic(1350, 0.3, 3000); F.bip(1420, 2100, 90, 0.08); F.hartie(1450, 300, 0.1); } },

  zodia: { cat: 2300, forma: "zodiac", paleta: "zodiac", tarie: 1.55,
    scena(V) {
      const z = zodiaDeAzi(), [x, y] = V.pe(0.55, 0.42);
      V.noapte(0.38, { cat: 2200 });
      V.constelatie(z, { x, y, latime: Math.min(V.m(190), V.zona.w * 0.8), pas: 130, culoare: C.violet, stea: "#fff" });
      V.scris(ZODII[z], { x, y: Math.min(V.orizont - V.m(14), y + V.m(62)), c: C.violet, marime: 15, t: 900, cat: 500, cadre: [{ opacity: 0, letterSpacing: "0.5em" }, { opacity: 1, letterSpacing: "0.12em" }] });
      V.lumina(C.violet, { x, y, r: V.m(150), t: 400, cat: 1600, tarie: 0.28 });
    },
    sunet(F) { F.harpa(0, "D5", 12, 70, 0.07, [0, 2, 5, 7, 9]); F.nota(900, "clopot", "D6", 1000, 0.1); F.pad(800, "D5+A5+F6", 1300, 0.04); } },

  saturn: { cat: 2300, forma: "planeta", tarie: 0.99,
    scena(V) {
      const [x] = V.pe(0.58 + V.zar() * 0.25, 0), y1 = V.zona.y0 + V.zona.h * 0.42, pl = V.desen(planeta("sat", "#ffe7b0", "#c97b2e", { inel: "#ffd86b", dungi: 5 }), { x, y: V.orizont + V.m(60), w: V.m(150), cer: true, stralucire: C.aur, cadre: [{ opacity: 0 }, { opacity: 1, offset: 0.3 }], cat: 900 });
      V.drum(pl, [[0, 0, 8], [0, y1 - V.orizont - V.m(60), -4]], { cat: 1100, usor: "cubic-bezier(.2,.7,.3,1)" });
      V.cand(1100, () => { V.desen(sclipire("#fff", "sat2"), { x: x + V.m(56), y: y1 + V.m(12), w: V.m(40), cat: 900, pana: 2250, cadre: [{ opacity: 0, transform: "translateX(-200px) scale(.3)" }, { opacity: 1, transform: "translateX(-60px) scale(1)", offset: 0.5 }, { opacity: 0, transform: "translateX(0) scale(.3)" }] }); V.stele(6, { x0: x - V.m(120), x1: x + V.m(120), y0: y1 - V.m(60), y1: y1 + V.m(60), pana: 2250 }); });
      V.lumina(C.aur, { x, y: y1, r: V.m(160), t: 700, cat: 1500, tarie: 0.25 });
    },
    sunet(F) { F.pad(0, "C4+G4+E5", 1900, 0.06); F.urca(0, 1000, 0.07); F.nota(1100, "clopot", "G5", 1000, 0.11); F.harpa(1150, "C6", 6, 60, 0.05); } },

  andocare: { cat: 2300, forma: "satelit", tarie: 1.72,
    scena(V) {
      const s = V.spre, [x, y] = V.pe(0.58, 0.38), st = V.desen(STATIE, { x, y, w: V.m(150), stralucire: C.aur, cadre: apare, cat: 500 });
      const cp = V.desen(CAPSULA, { x: x - V.m(260) * s, y: y + V.m(2), w: V.m(36), t: 300, cat: 300, cadre: [{ opacity: 0 }, { opacity: 1 }] });
      if (s < 0) cp.firstElementChild.style.transform = "scaleX(-1)";
      V.drum(cp, [[0, 0], [V.m(180) * s, 0, 0, 1, 0.7, "ease-out"], [V.m(222) * s, 0]], { t: 300, cat: 1150, usor: "linear" });
      V.cand(1450, () => { V.unde(x - V.m(30) * s, y, { n: 2, r: V.m(40), cat: 600, culoare: C.verde }); V.scantei(x - V.m(30) * s, y, { n: 12, v: [V.m(12), V.m(50)], culori: [C.verde, C.alb] }); V.lumina(C.verde, { x, y, r: V.m(110), cat: 700, tarie: 0.3 }); });
      st.querySelector(".luc")?.animate([{ opacity: 1 }, { opacity: 0.1 }], { duration: 250, iterations: 8, direction: "alternate" });
    },
    sunet(F) { F.bip(300, 1200, 70, 0.07); F.bip(700, 1400, 70, 0.07); F.bip(1050, 1600, 70, 0.07); F.lemn(1450, 1400, 0.22); F.clic(1460, 0.25, 2600); F.sclipici(1480, 8, 0.06, 500); } },

  // --- treapta 5: aurora, eclipsa, o galaxie ---
  aurora: { cat: 2300, forma: "aurora", tarie: 0.93,
    scena(V) {
      V.noapte(0.42, { cat: 2250 });
      const benzi = [[C.verde, 0.15], [C.roz, 0.3], [C.violet, 0.45]];
      benzi.forEach(([c, f], i) => {
        const y = V.sus + (V.orizont - V.sus) * f, d = document.createElement("div");
        d.className = "vrc-aurora";
        Object.assign(d.style, { left: `${-V.W * 0.1}px`, top: `${y}px`, width: `${V.W * 1.2}px`, height: `${(V.orizont - V.sus) * 0.5}px`, background: `linear-gradient(${c}, transparent)`, opacity: 0 });
        V.strat(d);
        d.animate([{ opacity: 0, transform: "skewX(0deg) translateX(0) scaleY(.6)" }, { opacity: 0.5, transform: `skewX(${10 - i * 6}deg) translateX(${V.m(30)}px) scaleY(1)`, offset: 0.4 }, { opacity: 0.42, transform: `skewX(${-8 + i * 5}deg) translateX(${-V.m(30)}px) scaleY(1.1)`, offset: 0.8 }, { opacity: 0, transform: "skewX(0deg) translateX(0) scaleY(.8)" }], { duration: 2200, delay: i * 160, fill: "both", easing: "ease-in-out" });
      });
      V.stele(12, { t: 300, pana: 2250 });
    },
    sunet(F) { F.pad(0, "A4+E5+C6", 2000, 0.07); F.vant(0, 1900, 0.05, 600, 2200); F.sclipici(500, 14, 0.05, 1300); } },

  eclipsa: { cat: 2300, forma: "soare", tarie: 1.07,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.42), w = V.m(110), s = V.spre;
      V.desen(SOARE("so1"), { x, y, w, cadre: apare, cat: 400 });
      const luna = V.desen(`<svg viewBox="-50 -50 100 100"><circle r="31" fill="#120a2e"/><circle r="31" fill="none" stroke="#2a1b6b" stroke-width="2"/></svg>`, { x: x - V.m(120) * s, y, w });
      V.drum(luna, [[0, 0], [V.m(120) * s, 0, 0, 1, 0.5, "ease-out"], [V.m(120) * s, 0, 0, 1, 0.78], [V.m(240) * s, 0]], { cat: 2200, usor: "ease-in-out" });
      V.noapte(0.45, { t: 500, cat: 1500 });
      V.cand(1100, () => { V.unde(x, y, { n: 2, r: V.m(80), cat: 900, culoare: "#fff6d8", gros: V.m(2) }); V.desen(sclipire("#fff", "dia"), { x: x + V.m(24), y: y - V.m(22), w: V.m(60), cat: 300, pana: 1700, stralucire: "#fff", cadre: [{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1.3)", offset: 0.6 }, { opacity: 1, transform: "scale(1)" }] }); V.lumina("#fff6d8", { x, y, r: V.m(160), cat: 900, tarie: 0.4 }); });
    },
    sunet(F) { F.rapaiala(0, 1000, 0.08); F.pad(200, "D4+A4", 900, 0.05); F.nota(1100, "clopot", "D6+A6", 1100, 0.14); F.sclipici(1120, 10, 0.06, 700); } },

  galaxie: { cat: 2300, forma: "galaxie", tarie: 0.99,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.42), g = V.desen(GALAXIE(V.unul([C.violet, C.roz]), V.unul([C.cyan, C.albastru]), "gx1"), { x, y, w: Math.min(V.m(220), V.zona.w * 0.8), stralucire: C.violet, cat: 900, cadre: [{ opacity: 0, transform: "scale(.1) rotate(-200deg)" }, { opacity: 1, transform: "scale(1) rotate(0deg)" }], usor: "cubic-bezier(.2,.7,.3,1)" });
      V.drum(g, [[0, 0, 0], [0, 0, -25 * V.spre]], { t: 900, cat: 1400, add: true });
      V.noapte(0.38, { cat: 2250 });
      V.stele(10, { x0: x - V.m(140), x1: x + V.m(140), y0: y - V.m(70), y1: y + V.m(70), t: 600, pana: 2250 });
    },
    sunet(F) { F.warp(0, 900, 0.06); F.pad(500, "F4+C5+A5", 1600, 0.06); F.sclipici(700, 12, 0.05, 1000); } },

  aliniere: { cat: 2300, forma: "planeta", tarie: 1.84,
    scena(V) {
      const n = 5, y = V.zona.y0 + V.zona.h * 0.45, cul = [["#ffd2a0", "#b8642a"], ["#fff0c2", "#d6a04a"], ["#9ff3ff", "#2a5fb8"], ["#ffb3a0", "#b8323a"], ["#d8c2ff", "#6a3fb8"]];
      const xs = Array.from({ length: n }, (_, i) => V.zona.x0 + V.zona.w * (0.12 + (0.76 * i) / (n - 1)));
      xs.forEach((x, i) => {
        const p = V.desen(planeta(`al${i}`, cul[i][0], cul[i][1], { inel: i === 3 ? C.aur : null }), { x, y, w: V.m(i === 3 ? 58 : 40), cadre: apare, t: i * 90, cat: 400 });
        V.drum(p, [[V.intre(-V.m(30), V.m(30)), V.intre(-V.m(50), V.m(50))], [0, 0]], { t: i * 90, cat: 900, usor: "cubic-bezier(.3,.7,.3,1)", add: true });
        V.cand(1150 + i * 110, () => V.lumina(cul[i][0], { x, y, r: V.m(40), cat: 500, tarie: 0.45 }));
      });
      V.urma(`M${V.zona.x0} ${y}L${V.zona.x1} ${y}`, { culoare: "#fff6d8", gros: V.m(2.5), t: 1100, cat: 600, lung: 1, op: 0.8, pana: 2250 });
    },
    sunet(F) { F.sir(0, "xilofon", "C5 E5 G5 C6 E6", 90, 300, 0.1); F.sir(1150, "clopotel", "C6 E6 G6 C7 E7", 110, 600, 0.08); F.gong(1100, 0.12, 196); } },

  nebuloasa: { cat: 2300, forma: "nebuloasa", tarie: 0.93,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.45), c = V.unul([[C.roz, C.violet, C.cyan], [C.portocaliu, C.roz, C.violet], [C.verde, C.cyan, C.violet]]);
      V.noapte(0.38, { cat: 2250 });
      const nb = V.desen(NEBULOASA(c, "nb1"), { x, y, w: Math.min(V.m(300), V.zona.w), cat: 1300, cadre: [{ opacity: 0, transform: "scale(.3) rotate(-20deg)" }, { opacity: 0.95, transform: "scale(1) rotate(0deg)" }], usor: "cubic-bezier(.2,.7,.3,1)" });
      nb.querySelectorAll(".nor").forEach((e, i) => { e.style.transformBox = "fill-box"; e.style.transformOrigin = "center"; e.animate([{ scale: "1" }, { scale: "1.12" }, { scale: "1" }], { duration: 1600 + i * 200, delay: 400, iterations: 2 }); });
      V.stele(12, { x0: x - V.m(130), x1: x + V.m(130), y0: y - V.m(60), y1: y + V.m(60), t: 500, pana: 2250, culori: ["#fff", c[0], c[2]] });
    },
    sunet(F) { F.pad(0, "E4+B4+G5+D6", 2000, 0.06); F.sclipici(500, 16, 0.05, 1400); } },

  binare: { cat: 2300, forma: "stea", tarie: 0.77,
    scena(V) {
      const [cx, cy] = V.pe(0.55, 0.45), R = Math.min(V.m(56), V.zona.h * 0.36), n = 24;
      [[C.cyan, 0], [C.roz, Math.PI]].forEach(([c, f], j) => {
        const st = V.desen(sclipire(c, `bn${j}`), { x: cx + Math.cos(f) * R, y: cy + Math.sin(f) * R * 0.55, w: V.m(34), stralucire: c, cadre: apare, cat: 400 });
        V.drum(st, Array.from({ length: n + 1 }, (_, i) => { const u = f + (i / n) * Math.PI * 3; return [Math.cos(u) * R - Math.cos(f) * R, Math.sin(u) * R * 0.55 - Math.sin(f) * R * 0.55, i * 20]; }), { t: 300, cat: 1900, usor: "ease-in-out" });
      });
      V.urma(`M${cx - R} ${cy}A${R} ${R * 0.55} 0 1 0 ${cx + R} ${cy}A${R} ${R * 0.55} 0 1 0 ${cx - R} ${cy}`, { culoare: C.violet, gros: V.m(1.5), t: 300, cat: 1300, op: 0.6, pana: 2250 });
      V.lumina(C.violet, { x: cx, y: cy, r: V.m(110), t: 300, cat: 1800, tarie: 0.25 });
    },
    sunet(F) { const n = ["C5", "E5", "G5", "C6", "G5", "E5"]; for (let i = 0; i < 6; i++) F.nota(300 + i * 280, "harpa", n[i], 400, i % 3 ? 0.07 : 0.11); F.nota(300, "bas", "C3", 900, 0.12); F.nota(1140, "bas", "G2", 900, 0.12); } },

  // --- treapta 6: pulsarul, hiperspațiul, supernova ---
  pulsar: { cat: 2300, forma: "semnal", tarie: 1.43,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.42), L = Math.max(V.zona.w, V.zona.h);
      V.noapte(0.42, { cat: 2250 });
      const far = V.desen(`<svg viewBox="-100 -100 200 200"><defs><linearGradient id="pz" x1="0" x2="1"><stop offset="0" stop-color="#bff6ff" stop-opacity=".85"/><stop offset="1" stop-color="#bff6ff" stop-opacity="0"/></linearGradient></defs><path d="M0-3 100-14V14L0 3Z" fill="url(#pz)"/><path d="M0-3-100-14V14L0 3Z" fill="url(#pz)" transform="scale(-1 1) rotate(180)"/></svg>`, { x, y, w: L, op: 0.8 });
      V.roteste(far, 3 * V.spre, { cat: 2200 });
      V.desen(sclipire("#fff", "puls"), { x, y, w: V.m(40), stralucire: C.cyan, cadre: [{ transform: "scale(.7)" }, { transform: "scale(1.2)" }], cat: 150 }).animate([{ scale: ".75" }, { scale: "1.25" }], { duration: 150, iterations: 14, direction: "alternate" });
      V.unde(x, y, { n: 5, r: V.m(90), pas: 300, cat: 900, culoare: C.cyan, gros: V.m(1.4) });
    },
    sunet(F) { F.puls(0, 14, 150, 0.12); F.pad(0, "B3+F#4+D5", 2000, 0.05); } },

  warp: { cat: 2300, forma: "hublou", tarie: 1.64,
    scena(V) {
      const [cx, cy] = V.pe(0.5, 0.45);
      V.noapte(0.52, { cat: 2250 });
      for (let i = 0; i < V.cate(44); i++) {
        const u = V.intre(0, Math.PI * 2), r0 = V.m(V.intre(10, 60)), r1 = Math.max(V.W, V.H), c = V.unul([C.cyan, C.alb, C.violet, C.alb, C.roz]);
        V.urma(`M${(cx + Math.cos(u) * r0).toFixed(1)} ${(cy + Math.sin(u) * r0 * 0.7).toFixed(1)}L${(cx + Math.cos(u) * r1).toFixed(1)} ${(cy + Math.sin(u) * r1 * 0.7).toFixed(1)}`, { culoare: c, gros: V.m(V.intre(1.6, 3.4)), t: 200 + V.intre(0, 650), cat: 650, lung: 0.3, usor: "cubic-bezier(.6,0,.9,.6)", stralucire: false });
      }
      V.lumina("#dff8ff", { x: cx, y: cy, r: V.m(200), t: 1000, cat: 800, tarie: 0.5, sus: 0.2 });
      V.cand(1300, () => V.stele(14, { pana: 2250 }));
    },
    sunet(F) { F.warp(100, 1200, 0.12); F.bubuit(1150, 0.25, 700); F.sclipici(1300, 12, 0.05, 800); } },

  supernova: { cat: 2300, forma: "soare", tarie: 1.02,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.42);
      V.noapte(0.46, { cat: 2250 });
      const st = V.desen(sclipire("#fff6d8", "sn"), { x, y, w: V.m(30), stralucire: C.aur, cat: 900, cadre: [{ opacity: 0.5, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1.6)", offset: 0.85 }, { opacity: 1, transform: "scale(.4)" }], usor: "ease-in" });
      void st;
      V.cand(900, () => {
        V.lumina("#fff3c4", { x, y, r: V.m(260), cat: 900, tarie: 0.55, sus: 0.12 });
        V.explozie(x, y, { culoare: C.aur, r: V.m(120), raze: 18, scantei: 0, unda: false, lumina: 0 });
        V.unde(x, y, { n: 3, r: Math.max(V.zona.w, V.zona.h) * 0.6, pas: 140, cat: 1000, culoare: C.aur, gros: V.m(3) });
        V.scantei(x, y, { n: 34, v: [V.m(50), V.m(170)], gr: V.m(10), viata: [700, 1200], culori: [C.aur, C.roz, C.cyan, C.alb] });
        V.desen(NEBULOASA([C.roz, C.violet, C.aur], "snb"), { x, y, w: V.m(200), cat: 900, op: 0.7, cadre: [{ opacity: 0, transform: "scale(.3)" }, { opacity: 0.75, transform: "scale(1)" }] });
      });
    },
    sunet(F) { F.urca(0, 900, 0.09); F.glis(0, 200, 1400, 880, 0.06, "sawtooth"); F.bubuit(900, 0.4, 1100); F.gong(900, 0.14, 110); F.sclipici(950, 18, 0.06, 1100); } },

  flota: { cat: 2300, forma: "ozn", tarie: 2.26,
    scena(V) {
      const s = V.spre, [x, y] = V.pe(0.55, 0.3), off = [[0, 0], [-V.m(70), V.m(30)], [V.m(70), V.m(30)]];
      off.forEach(([dx, dy], i) => {
        const o = V.desen(OZN, { x: x + dx, y: y + dy, w: V.m(i ? 62 : 78), stralucire: [C.verde, C.cyan, C.roz][i] });
        V.drum(o, [[-V.m(420) * s, -V.m(40), -10], [0, 0, 4, 1, 0.3, "cubic-bezier(.2,.8,.3,1)"], [0, V.m(3), -3, 1, 0.72], [V.m(520) * s, -V.m(70), -16, 0.8]], { t: i * 80, cat: 2150, usor: "ease-in" });
        ["l0", "l1", "l2", "l3", "l4"].forEach((c, j) => o.querySelector(`.${c}`)?.animate([{ opacity: 1 }, { opacity: 0.1 }, { opacity: 1 }], { duration: 300, delay: 700 + (i * 5 + j) * 40, iterations: 2 }));
        V.raza(x + dx, y + dy + V.m(8), V.orizont - y - dy - V.m(8), { w: V.m(60), culoare: [C.verde, C.cyan, C.roz][i], t: 850 + i * 60, cat: 700, op: 0.38 });
      });
    },
    sunet(F) { F.theremin(0, 400, 800, 1000, 0.05); F.theremin(0, 500, 1000, 1000, 0.04); F.theremin(0, 600, 1200, 1000, 0.04); F.sir(700, "sint", "C6 E6 G6 C7", 70, 300, 0.05); F.laser(1580, 0.07, 1200, 3600, 300); } },

  gaura: { cat: 2300, forma: "gaura", tarie: 0.7,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.45), w = Math.min(V.m(190), V.zona.w * 0.8);
      V.noapte(0.46, { cat: 2250 });
      const g = V.desen(GAURA("gn1"), { x, y, w, cadre: [{ opacity: 0, transform: "scale(.2)" }, { opacity: 1, transform: "scale(1)" }], cat: 700 });
      g.querySelector(".disc")?.animate([{ opacity: 1 }, { opacity: 0.7 }], { duration: 180, iterations: 12, direction: "alternate" });
      for (let i = 0; i < V.cate(12); i++) {
        const u = V.intre(0, Math.PI * 2), r = V.m(V.intre(90, 150)), d = V.desen(sclipire(C.alb, "gs"), { x: x + Math.cos(u) * r, y: y + Math.sin(u) * r * 0.6, w: V.m(14), t: 200 });
        V.drum(d, [[0, 0, 0, 1], [-Math.cos(u) * r * 0.5 + Math.sin(u) * V.m(30), -Math.sin(u) * r * 0.3, 180, 0.7], [-Math.cos(u) * r, -Math.sin(u) * r * 0.6, 400, 0]], { t: 300 + i * 40, cat: 1000, usor: "ease-in", add: true });
      }
      V.cand(1350, () => { V.urma(`M${x} ${y}L${x} ${V.sus - V.m(20)}`, { culoare: C.cyan, gros: V.m(5), cat: 350, op: 0.85, pana: 2100 }); V.urma(`M${x} ${y}L${x} ${V.orizont}`, { culoare: C.cyan, gros: V.m(5), cat: 350, op: 0.85, pana: 2100 }); V.lumina(C.cyan, { x, y, r: V.m(140), cat: 700, tarie: 0.45 }); });
    },
    sunet(F) { F.warp(0, 1300, 0.1, true); F.nota(200, "bas", "E1", 1200, 0.16); F.laser(1350, 0.09, 600, 2600, 400); F.sclipici(1360, 10, 0.05, 600); } },

  trepte: { cat: 2300, forma: "racheta", tarie: 0.98,
    scena(V) {
      const [x] = V.pe(0.6, 0), r = lanseaza(V, x, { c: C.cyan, cat: 2100 });
      V.cand(900, () => {
        const yr = V.orizont - V.m(40) - V.H * 0.35;
        V.fum(x, yr, { n: 6, cat: 700, sus: V.m(10), spre: [-V.m(30), V.m(30)], r: [V.m(8), V.m(16)] });
        const tr = V.desen(`<svg viewBox="-14 -20 28 40"><rect x="-12" y="-18" width="24" height="36" rx="3" fill="#cfd4e6" stroke="#8d93ad" stroke-width="2"/></svg>`, { x, y: yr + V.m(30), w: V.m(18) });
        V.drum(tr, [[0, 0, 0], [V.m(30) * V.spre, V.m(120), 160 * V.spre]], { cat: 1000, usor: "ease-in" });
        V.scantei(x, yr, { n: 10, v: [V.m(14), V.m(40)], culori: [C.aur, C.alb] });
      });
      void r;
    },
    sunet(F) { F.motor(0, 40, 150, 900, 0.16); F.poc(900, 0.3, 300); F.motor(950, 90, 220, 1100, 0.12); F.clic(1500, 0.2, 2600); F.sclipici(1520, 8, 0.05, 500); } },

  // --- treapta 7: cerul întreg ---
  lactee: { cat: 2300, forma: "galaxie", tarie: 0.97,
    scena(V) {
      V.noapte(0.52, { cat: 2250 });
      const b = document.createElement("i");
      b.className = "vrc-banda";
      Object.assign(b.style, { left: `${-V.W * 0.1}px`, top: `${V.sus + (V.orizont - V.sus) * 0.2}px`, width: `${V.W * 1.2}px`, height: `${(V.orizont - V.sus) * 0.5}px`, rotate: `${-12 * V.spre}deg` });
      V.strat(b);
      b.animate([{ opacity: 0, transform: "scaleX(.2)" }, { opacity: 0.55, transform: "scaleX(1)", offset: 0.5 }, { opacity: 0.5, transform: "scaleX(1.05)", offset: 0.85 }, { opacity: 0 }], { duration: 2250, fill: "both", easing: "ease-out" });
      V.stele(30, { t: 300, cat: 1400, pana: 2250, marime: [1.6, 4] });
      const [x1, y1] = V.pe(0.7, 0.6);
      V.cand(1100, () => V.meteor(x1 - V.m(260) * V.spre, y1 - V.m(120), x1, y1, { cat: 600, culoare: C.aur }));
    },
    sunet(F) { F.pad(0, "C4+G4+E5+B5", 2100, 0.07); F.harpa(200, "C5", 20, 60, 0.05, [0, 2, 4, 7, 9]); F.glis(1100, 1200, 2800, 560, 0.07); F.sclipici(1600, 12, 0.05, 600); } },

  cerul: { cat: 2300, forma: "aurora", tarie: 1.14,
    scena(V) {
      V.noapte(0.5, { cat: 2250 });
      [[C.verde, 0.12], [C.roz, 0.3]].forEach(([c, f], i) => {
        const a = document.createElement("div");
        a.className = "vrc-aurora";
        Object.assign(a.style, { left: `${-V.W * 0.1}px`, top: `${V.sus + (V.orizont - V.sus) * f}px`, width: `${V.W * 1.2}px`, height: `${(V.orizont - V.sus) * 0.45}px`, background: `linear-gradient(${c}, transparent)` });
        V.strat(a);
        a.animate([{ opacity: 0, transform: "skewX(0) scaleY(.5)" }, { opacity: 0.45, transform: `skewX(${8 - i * 12}deg) scaleY(1)`, offset: 0.4 }, { opacity: 0 }], { duration: 2200, delay: i * 150, fill: "both" });
      });
      for (let i = 0; i < V.cate(6); i++) { const [x1, y1] = V.pe(0.15 + i * 0.14, 0.4 + V.zar() * 0.5); V.meteor(x1 - V.m(200) * V.spre, y1 - V.m(90), x1, y1, { t: 400 + i * 170, cat: 500, culoare: V.unul([C.aur, C.cyan, C.alb]), cap: V.m(18) }); }
      const [x, y] = V.pe(0.82, 0.3);
      V.desen(planeta("cp", "#ffd2f0", "#7a2f9e", { inel: C.cyan, dungi: 4 }), { x, y, w: V.m(80), t: 500, cat: 700, cadre: apare, stralucire: C.cyan });
      V.stele(20, { t: 200, pana: 2250 });
    },
    sunet(F) { F.nota(0, "voci", "C5+E5+G5", 1600, 0.06); F.pad(0, "C4+G4+E5", 2100, 0.05); for (let i = 0; i < 6; i++) F.glis(400 + i * 170, 1000 + i * 200, 2400 + i * 200, 380, 0.05); F.sclipici(900, 16, 0.05, 1000); } },

  galaxii: { cat: 2300, forma: "galaxie", tarie: 1.08,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.45), d = Math.min(V.m(180), V.zona.w * 0.42), w = Math.min(V.m(150), V.zona.w * 0.45);
      V.noapte(0.5, { cat: 2250 });
      [[-1, C.violet, C.cyan], [1, C.roz, C.aur]].forEach(([k, c1, c2], i) => {
        const g = V.desen(GALAXIE(c1, c2, `gg${i}`), { x: x + k * d, y: y - k * V.m(14), w, op: 0.95, stralucire: c1, cadre: [{ opacity: 0 }, { opacity: 1, offset: 0.2 }], cat: 1300 });
        V.drum(g, [[0, 0, 0, 0.8], [-k * d, k * V.m(14), 140 * k, 0.6]], { cat: 1300, usor: "cubic-bezier(.5,0,.8,.6)" });
        V.cand(1300, () => g.remove());
      });
      V.cand(1300, () => { V.lumina("#fff6ff", { x, y, r: V.m(240), cat: 900, tarie: 0.55, sus: 0.12 }); V.explozie(x, y, { culoare: C.violet, r: V.m(110), raze: 16, scantei: 0, unda: false, lumina: 0 }); V.unde(x, y, { n: 3, r: V.m(180), pas: 140, cat: 900, culoare: C.violet, gros: V.m(2.5) }); V.scantei(x, y, { n: 30, v: [V.m(40), V.m(150)], gr: 0, culori: [C.violet, C.roz, C.cyan, C.aur, C.alb] }); V.desen(GALAXIE(C.alb, C.violet, "gg3"), { x, y, w: w * 1.3, cat: 700, cadre: apare, stralucire: C.violet }); });
    },
    sunet(F) { F.warp(0, 1300, 0.1); F.bubuit(1300, 0.32, 900); F.gong(1300, 0.14, 130); F.pad(1300, "C4+G4+C5+E5", 1000, 0.06); F.sclipici(1350, 16, 0.05, 900); } },

  rasarit: { cat: 2300, forma: "soare", paleta: "soare", tarie: 0.95,
    scena(V) {
      const [x] = V.pe(0.62, 0), w = V.m(170), y1 = V.orizont - w * 0.22;
      const so = V.desen(SOARE("so2"), { x, y: V.orizont + w * 0.3, w, cer: true, stralucire: C.aur, cat: 300, cadre: [{ opacity: 0 }, { opacity: 1 }] });
      V.drum(so, [[0, 0], [0, y1 - V.orizont - w * 0.3]], { cat: 1500, usor: "cubic-bezier(.2,.6,.3,1)" });
      so.querySelector(".raze") && Object.assign(so.querySelector(".raze").style, { transformBox: "fill-box", transformOrigin: "center" });
      so.querySelector(".raze")?.animate([{ rotate: "0deg" }, { rotate: `${40 * V.spre}deg` }], { duration: 2200, fill: "both" });
      V.lumina(C.portocaliu, { x, y: V.orizont, r: V.m(340), t: 200, cat: 2100, tarie: 0.4, sus: 0.5 });
      V.cand(1300, () => { for (let i = 0; i < 4; i++) V.desen(`<svg viewBox="-10 -10 20 20"><circle r="9" fill="none" stroke="${[C.aur, C.roz, C.cyan, C.verde][i]}" stroke-width="1.5" opacity=".7"/></svg>`, { x: x - (x - V.W / 2) * (0.4 + i * 0.25), y: y1 + (V.H * 0.4 - y1) * (0.3 + i * 0.2), w: V.m(18 + i * 10), cat: 500, pana: 2200, cadre: [{ opacity: 0 }, { opacity: 0.8 }] }); });
    },
    sunet(F) { F.pad(0, "C4+E4+G4", 800, 0.05); F.pad(700, "F4+A4+C5", 800, 0.06); F.pad(1400, "C5+E5+G5+C6", 900, 0.07); F.nota(1300, "clopot", "C6", 1000, 0.12); F.harpa(1350, "C5", 10, 50, 0.05); } },

  racheta: { cat: 2300, forma: "constelatie", tarie: 1.51,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.48);
      V.noapte(0.46, { cat: 2250 });
      V.constelatie("racheta", { x, y, latime: Math.min(V.m(110), V.zona.h * 0.4), pas: 110, culoare: C.cyan, stea: "#fff", rot: 20 * V.spre });
      V.cand(1500, () => { V.lumina(C.cyan, { x, y, r: V.m(170), cat: 700, tarie: 0.35 }); V.scantei(x, y - V.m(60), { n: 16, v: [V.m(20), V.m(80)], culori: [C.cyan, C.aur, C.alb] }); });
      V.stele(14, { t: 300, pana: 2250 });
    },
    sunet(F) { F.sir(0, "clopotel", "C6 D6 E6 G6 A6 C7 D7 E7 G7", 110, 500, 0.08); F.nota(1000, "voci", "C5+G5+E6", 1100, 0.06); F.nota(1500, "clopot", "C6+G6", 900, 0.1); } },

  lansareMare: { cat: 2300, forma: "racheta", paleta: "racheta", tarie: 0.83,
    scena(V) {
      const [x] = V.pe(0.62, 0);
      V.noapte(0.4, { cat: 2250 });
      lanseaza(V, x, { mare: 1.5, c: C.portocaliu, cat: 2000 });
      for (let i = 0; i < 3; i++) {
        const [fx, fy] = V.pe(0.15 + i * 0.32, 0.2 + V.zar() * 0.25), c = [C.roz, C.cyan, C.aur][i];
        V.cand(900 + i * 280, () => V.explozie(fx, fy, { culoare: c, r: V.m(62), raze: 14, scantei: 20, lumina: 0.3 }));
      }
    },
    sunet(F) { F.motor(0, 35, 140, 1900, 0.2); F.foc(100, 1700, 0.14); F.multime(300, 1700, 0.12); F.aplauze(600, 1500, 0.1); for (let i = 0; i < 3; i++) F.poc(900 + i * 280, 0.3, 500 - i * 60); } },

  roata: { cat: 2300, forma: "zodiac", paleta: "zodiacRoz", tarie: 1.07,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.47), R = Math.min(V.zona.h * 0.42, V.m(80)), z = zodiaDeAzi();
      V.noapte(0.46, { cat: 2250 });
      const roata = V.desen(`<svg viewBox="-110 -110 220 220"><circle r="100" fill="none" stroke="${C.violet}" stroke-width="2" opacity=".8"/><circle r="70" fill="none" stroke="${C.violet}" stroke-width="1" opacity=".5"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0-70V-100" stroke="${C.violet}" stroke-width="1.5" opacity=".7" transform="rotate(${i * 30})"/>`).join("")}</svg>`, { x, y, w: R * 2.2, cadre: [{ opacity: 0, transform: "scale(.5) rotate(-90deg)" }, { opacity: 1, transform: "scale(1) rotate(0deg)" }], cat: 600, stralucire: C.violet });
      V.drum(roata, [[0, 0, 0], [0, 0, 60 * V.spre]], { t: 600, cat: 1600, add: true });
      for (let i = 0; i < 12; i++) { const u = ((i * 30 + 15) * Math.PI) / 180 - Math.PI / 2; V.desen(sclipire(i % 2 ? C.roz : C.aur, `zr${i % 2}`), { x: x + Math.cos(u) * R * 0.94, y: y + Math.sin(u) * R * 0.94, w: V.m(20), t: 500 + i * 80, cat: 300, cadre: apare }); }
      V.constelatie(z, { x, y, latime: R * 0.9, pas: 60, culoare: C.roz, linii: true, t: 1400 });
    },
    sunet(F) { F.sir(500, "xilofon", "C6 D6 E6 F6 G6 A6 B6 C7 D7 E7 F7 G7", 80, 300, 0.07); F.nota(1450, "clopot", "C6+E6+G6", 900, 0.12); F.pad(0, "C4+G4+E5", 2100, 0.05); } },
};
