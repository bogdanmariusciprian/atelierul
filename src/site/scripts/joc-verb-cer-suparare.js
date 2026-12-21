// =========================================================
// ÎNTÂMPLĂRILE DIN CER la greșeală (VerbGame; vezi joc-verb-cer.js), pe șapte trepte: o stea care pâlpâie, un
// meteor care se stinge pe drum, un nor de praf; un satelit care o ia razna; o constelație care se destramă;
// asteroizi, un rover împotmolit, un pic de întuneric; o furtună solară, un vârtej; Saturn fără inele. Toate se
// termină cu ceva care se repară, se aprinde la loc ori trece: supărarea e blândă și încurajează. La timpul
// trecut: clepsidra, orbita-ceas, racheta plecată fără noi, fereastra care se închide.
// =========================================================
import { sclipire, planeta, SATELIT, ANTENA, LUNA, RACHETA_FOC, ROVER, SOARE, GAURA, ASTEROID, CAPSULA_PARASUTA, CLEPSIDRA, CONSTELATII } from "./joc-verb-cer-desene.js";
import { C } from "./joc-verb-cer-bucurie.js";

const G = { gri: "#b9b0d6", praf: "rgba(196,180,214,.75)", nisip: "rgba(255,190,140,.8)", rece: "#8fa8d8" };
const apare = [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "scale(1)" }];
const unghiul = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;

export const SUPARARE_C = {
  // --- 1: prima greșeală ---
  stinsa: { cat: 2400, forma: "stea", tarie: 2.95,
    scena(V) {
      const [x, y] = V.liber(), st = V.desen(sclipire(C.aur, "sti"), { x, y, w: V.m(62), stralucire: C.aur, cadre: apare, cat: 300 });
      st.animate([{ opacity: 1, filter: "saturate(1)" }, { opacity: 0.35, offset: 0.12 }, { opacity: 0.9, offset: 0.2 }, { opacity: 0.2, offset: 0.34 }, { opacity: 0.7, offset: 0.4 }, { opacity: 0.08, transform: "scale(.5)", filter: "saturate(0)", offset: 0.7 }, { opacity: 0.08, transform: "scale(.5)", filter: "saturate(0)", offset: 0.82 }, { opacity: 0.85, transform: "scale(.8)", filter: "saturate(1)" }], { duration: 2200, delay: 200, fill: "both" });
      V.cand(1950, () => V.stele(2, { x0: x - V.m(20), x1: x + V.m(20), y0: y - V.m(16), y1: y + V.m(16), marime: [1.5, 2.5], pana: 2380 }));
    },
    sunet(F) { F.nota(150, "clopotel", "E6", 300, 0.07); F.nota(450, "clopotel", "C6", 300, 0.06); F.glis(700, 900, 420, 800, 0.05); F.nota(1950, "clopotel", "G5", 600, 0.07); } },

  ratat: { cat: 2300, forma: "cometa", tarie: 4.52,
    scena(V) {
      const [x1, y1] = V.pe(0.4 + V.zar() * 0.4, 0.25 + V.zar() * 0.2), x0 = x1 - V.m(200) * V.spre, y0 = y1 - V.m(90);
      V.meteor(x0, y0, x1, y1, { cat: 700, culoare: G.gri, cap: V.m(20), gros: V.m(2) });
      V.cand(720, () => { V.fum(x1, y1, { n: 6, culoare: G.praf, r: [V.m(6), V.m(13)], sus: V.m(8), spre: [-V.m(20), V.m(20)], cat: 900 }); for (let i = 0; i < 4; i++) V.scantei(x1, y1, { n: 2, v: [V.m(6), V.m(16)], gr: V.m(60), culori: [G.gri], viata: [800, 1200], t: i * 80 }); });
    },
    sunet(F) { F.glis(0, 1700, 650, 700, 0.06); F.fasait(700, 2600, 500, 360, 0.08, 0.8); F.lemn(1100, 500, 0.06); } },

  praf: { cat: 2600, forma: "nebuloasa", tarie: 7.24,
    scena(V) {
      const [x, y] = V.pe(0.5, 0.45);
      V.noapte(0.18, { cat: 2500 });
      for (let i = 0; i < 3; i++) V.fum(x - V.m(220) * V.spre + i * V.m(60) * V.spre, y + V.intre(-V.m(30), V.m(30)), { n: 9, culoare: G.praf, r: [V.m(18), V.m(36)], spre: [V.m(160) * V.spre, V.m(300) * V.spre], sus: V.m(6), t: i * 250, cat: 2000, pas: 60 });
      V.cand(2000, () => V.stele(4, { pana: 2580 }));
    },
    sunet(F) { F.vant(0, 2200, 0.06, 200, 700); F.hartie(400, 900, 0.04); F.nota(2000, "harpa", "A5", 500, 0.05); } },

  // --- 2: după un șir de cinci-nouă ---
  razna: { cat: 2800, forma: "satelit", tarie: 4.14,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.35), s = V.desen(SATELIT, { x, y, w: V.m(96), stralucire: C.albastru, cadre: apare, cat: 300 });
      V.drum(s, [[0, 0, 0], [V.m(20), V.m(8), 25], [-V.m(16), V.m(22), -40], [V.m(24), V.m(30), 55], [V.m(10), V.m(14), 10, 1, 0.75], [0, 0, 0]], { t: 300, cat: 2300, usor: "ease-in-out" });
      V.cand(700, () => V.scantei(x, y, { n: 6, v: [V.m(8), V.m(30)], gr: V.m(30), culori: [C.portocaliu, C.aur] }));
      V.cand(1900, () => { V.fum(x - V.m(30), y, { n: 3, r: [V.m(5), V.m(9)], sus: 0, spre: [-V.m(30), -V.m(10)], cat: 500 }); V.fum(x + V.m(30), y, { n: 3, r: [V.m(5), V.m(9)], sus: 0, spre: [V.m(10), V.m(30)], cat: 500 }); });
    },
    sunet(F) { F.scartait(300, 700, 0.06, 220); F.sir(600, "sint", "E5 C5 A4", 160, 300, 0.05); F.fasait(1900, 2000, 900, 200, 0.05); F.bip(2400, 1320, 90, 0.07); } },

  paraziti: { cat: 2600, forma: "ecran", tarie: 5.19,
    scena(V) {
      const [x0] = V.pe(0.62, 0), w = V.m(58), k = w / 104, x = x0 + 32.6 * k, y = V.orizont + V.m(1) - 89 * k;
      V.desen(ANTENA, { x: x0, y: V.orizont + V.m(1), w, jos: true, cer: true, cadre: [{ opacity: 0 }, { opacity: 1 }], cat: 300 });
      for (let k = 0; k < 4; k++) {
        const [x0, y0] = V.pe(0.2, 0.15 + k * 0.18), pas = V.m(18);
        let d = `M${x0} ${y0}`; for (let i = 1; i < V.zona.w * 0.6 / pas; i++) d += `L${(x0 + i * pas).toFixed(1)} ${(y0 + (i % 2 ? -1 : 1) * V.intre(2, 9) * V.m(1)).toFixed(1)}`;
        V.urma(d, { culoare: G.rece, gros: V.m(1.4), t: 200 + k * 120, cat: 300, op: 0.6, pana: 400 + k * 120 + 1400, stralucire: false });
      }
      V.scris("··· SEMNAL ···", { x: V.pe(0.45, 0)[0], y: V.zona.y0 + V.zona.h * 0.2, c: G.rece, marime: 13, t: 300, cat: 1600, cadre: [{ opacity: 0 }, { opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }] });
      V.cand(1900, () => V.unde(x, y, { n: 2, r: V.m(50), cat: 600, culoare: C.verde }));
    },
    sunet(F) { F.radio(0, 1700, 0.08); F.bip(1900, 1100, 90, 0.07); F.bip(2050, 1500, 120, 0.07); } },

  nori: { cat: 2800, forma: "luna", tarie: 1.23,
    scena(V) {
      const [x, y] = V.liber();
      V.desen(LUNA("ln3", false), { x, y, w: V.m(84), stralucire: "#fff6d8", cadre: apare, cat: 400 });
      V.fum(x - V.m(130) * V.spre, y, { n: 10, culoare: "rgba(120,110,160,.95)", r: [V.m(20), V.m(34)], spre: [V.m(150) * V.spre, V.m(240) * V.spre], sus: V.m(4), t: 300, cat: 2300, pas: 70 });
      V.cand(2200, () => V.lumina("#fff6d8", { x, y, r: V.m(80), cat: 600, tarie: 0.3 }));
    },
    sunet(F) { F.vant(200, 2200, 0.05, 250, 800); F.pad(300, "A3+C4+E4", 1800, 0.04); F.nota(2200, "harpa", "E5", 500, 0.06); } },

  // --- 3: după zece ori mai multe la rând ---
  destramat: { cat: 3000, forma: "constelatie", tarie: 1.54,
    scena(V) {
      // Carul Mare se desenează, apoi liniile se rup, stelele se risipesc și, încet, își caută locul la loc
      const [x, y] = V.pe(0.55, 0.42), lat = Math.min(V.m(220), V.zona.w * 0.8), P = V.constelatie("carul", { x, y, latime: lat, pas: 50, culoare: C.aur, stea: "#fff6d8" });
      V.cand(1050, () => {
        P.linii.forEach((l, j) => l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: j * 30, fill: "forwards" }));
        P.stele.forEach((s, i) => { const [px, py] = P[i], u = Math.atan2(py - y, px - x) + V.intre(-0.5, 0.5), d = V.m(V.intre(30, 70)); V.drum(s, [[0, 0, 0, 1], [Math.cos(u) * d, Math.sin(u) * d + V.m(10), 120, 0.8, 0.5, "ease-out"], [Math.cos(u) * d * 0.25, Math.sin(u) * d * 0.25, 160, 0.95]], { cat: 1800, t: i * 30, add: true }); });
        V.noapte(0.2, { cat: 1600 });
      });
    },
    sunet(F) { F.sir(0, "xilofon", "C6 E6 G6", 60, 200, 0.06); F.sticla(1050, 0.12); F.harpa(1100, "C6", 7, 70, 0.05, [12, 9, 7, 4, 2, 0]); F.harpa(2300, "C5", 5, 80, 0.05, [0, 4, 7, 12]); } },

  rateu: { cat: 2800, forma: "racheta", tarie: 0.95,
    scena(V) {
      const [x] = V.pe(0.6, 0), w = V.m(40), y = V.orizont + 86 * (w / 60), r = V.desen(RACHETA_FOC(C.roz, "rft"), { x, y, w, jos: true, cer: true, cadre: [{ opacity: 0 }, { opacity: 1 }], cat: 300 }), foc = r.querySelector(".foc");
      foc?.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(.6)", offset: 0.08 }, { transform: "scaleY(0)", offset: 0.18 }, { transform: "scaleY(.8)", offset: 0.3 }, { transform: "scaleY(.05)", offset: 0.4 }, { transform: "scaleY(.5)", offset: 0.55 }, { transform: "scaleY(0)", offset: 0.62 }, { transform: "scaleY(0)" }], { duration: 2400, fill: "both" });
      V.drum(r, [[0, 0], [0, -V.m(10), 0, 1, 0.33, "ease-out"], [0, 0, 0, 1, 0.42, "ease-in"], [0, -V.m(5), 0, 1, 0.56], [0, 0, 0, 1, 0.64], [0, 0]], { cat: 2400 });
      [150, 700, 1300].forEach((t) => V.fum(x, V.orizont - V.m(4), { n: 4, t, cat: 900, sus: -V.m(10), spre: [-V.m(40), V.m(40)], r: [V.m(10), V.m(18)] }));
    },
    sunet(F) { [150, 700, 1300].forEach((t, i) => { F.motor(t, 40, 70, 260, 0.12 - i * 0.02); F.poc(t + 200, 0.12, 180); }); F.fasait(1500, 1600, 400, 500, 0.05); } },

  // --- 4: a doua la rând ---
  asteroid: { cat: 2800, forma: "planeta", tarie: 1.63,
    scena(V) {
      const s = V.spre, [x1, y1] = V.pe(s > 0 ? 0.1 : 0.9, 0.55), x0 = s > 0 ? V.W + V.m(60) : -V.m(60), y0 = V.zona.y0, a = V.desen(ASTEROID("as1"), { x: x0, y: y0, w: V.m(76) });
      V.drum(a, [[0, 0, 0], [x1 - x0, y1 - y0, -220 * s]], { cat: 2600, usor: "linear" });
      for (let i = 0; i < 4; i++) { const p = V.desen(ASTEROID(`as${i + 2}`), { x: x0 + V.m(40 + i * 30) * s, y: y0 - V.m(20 - i * 12), w: V.m(16 + i * 4) }); V.drum(p, [[0, 0, 0], [x1 - x0, y1 - y0 + V.m(i * 10), -400 * s]], { t: 150 + i * 120, cat: 2400, usor: "linear" }); }
      V.cand(1300, () => V.unde((x0 + x1) / 2, (y0 + y1) / 2, { n: 1, r: V.m(60), cat: 500, culoare: G.gri }));
    },
    sunet(F) { F.rostogol(0, 2400, 0.12); F.bubuit(1300, 0.18, 600); } },

  nisip: { cat: 3000, forma: "ecran", tarie: 1.11,
    scena(V) {
      const [x] = V.pe(0.6, 0), w = V.m(84), rv = V.desen(ROVER, { x, y: V.orizont + 2 * (w / 124), w, jos: true, cer: true, cadre: [{ opacity: 0 }, { opacity: 1 }], cat: 300 });
      if (V.spre < 0) rv.firstElementChild.style.transform = "scaleX(-1)";
      rv.querySelectorAll(".roata").forEach((e) => e.animate([{ rotate: "0deg" }, { rotate: `${1080 * V.spre}deg` }], { duration: 2200, delay: 200, fill: "both", easing: "ease-in-out" }));
      V.drum(rv, [[0, 0], [V.m(3), 0], [-V.m(3), 0], [V.m(3), 0], [-V.m(2), 0], [V.m(2), 0, 0, 1, 0.7], [V.m(24) * V.spre, 0]], { t: 200, cat: 2500, usor: "ease-in-out" });
      for (let i = 0; i < 5; i++) V.fum(x - V.m(30) * V.spre, V.orizont - V.m(4), { n: 3, culoare: G.nisip, t: 250 + i * 330, cat: 800, sus: -V.m(14), spre: [-V.m(60) * V.spre, -V.m(20) * V.spre], r: [V.m(6), V.m(12)] });
    },
    sunet(F) { F.motor(200, 60, 85, 2000, 0.08); F.fasait(300, 900, 1800, 1700, 0.04, 0.6); F.scartait(1400, 500, 0.05, 260); F.motor(2200, 85, 120, 500, 0.08); } },

  averse: { cat: 2800, forma: "bula", tarie: 3.59,
    scena(V) {
      V.noapte(0.2, { cat: 2700 });
      for (let i = 0; i < V.cate(26); i++) { const [x, y] = V.pe(V.zar(), V.zar() * 0.3), d = V.m(V.intre(40, 90)); V.urma(`M${x} ${y}L${(x + d * 0.35 * V.spre).toFixed(1)} ${(y + d).toFixed(1)}`, { culoare: G.rece, gros: V.m(1.6), t: V.intre(0, 2000), cat: 450, lung: 0.3, op: 0.7, stralucire: false }); }
      V.cand(2300, () => V.stele(3, { pana: 2780 }));
    },
    sunet(F) { F.stropi(0, 14, 0.07); F.stropi(700, 12, 0.06); F.vant(0, 2400, 0.04, 400, 900); } },

  // --- 5: a doua la rând, cu ultima viață ---
  intuneric: { cat: 3200, forma: "luna", tarie: 0.79,
    scena(V) {
      const [x, y] = V.liber(), w = V.m(100);
      V.noapte(0.55, { cat: 3100 });
      V.desen(SOARE("so3"), { x, y, w, cadre: apare, cat: 300 });
      V.desen(`<svg viewBox="-50 -50 100 100"><circle r="32" fill="#0d0826"/></svg>`, { x, y, w, cadre: [{ opacity: 0, transform: "translateX(-60%)" }, { opacity: 1, transform: "translateX(0)" }], cat: 900, usor: "ease-out" });
      V.cand(2100, () => { V.unde(x, y, { n: 1, r: V.m(46), cat: 900, culoare: "#fff6d8", gros: V.m(1.5) }); V.desen(sclipire("#fff", "int"), { x: x + V.m(70) * V.spre, y: y - V.m(30), w: V.m(26), cat: 500, pana: 3150, cadre: apare, stralucire: "#fff" }); });
    },
    sunet(F) { F.pad(0, "D3+F3+A3", 2400, 0.05); F.inima(300, 0.25); F.inima(1100, 0.22); F.nota(2100, "clopotel", "A5", 900, 0.08); } },

  capsula: { cat: 3200, forma: "racheta", tarie: 5.63,
    scena(V) {
      const [x] = V.pe(0.6, 0), y0 = V.zona.y0 - V.m(30), y1 = V.orizont - 50 * (V.m(70) / 100) + V.m(1), c = V.desen(CAPSULA_PARASUTA, { x, y: y0, w: V.m(70), cadre: [{ opacity: 0 }, { opacity: 1 }], cat: 300 });
      V.drum(c, [[0, 0, -8], [V.m(10), (y1 - y0) * 0.5, 6], [0, y1 - y0, -2, 1, 0.9], [0, y1 - y0 + V.m(3), 0, 1, 0.95], [0, y1 - y0, 0]], { cat: 2800, usor: "ease-in-out" });
      V.cand(2550, () => V.fum(x, V.orizont - V.m(4), { n: 8, culoare: G.praf, sus: -V.m(10), spre: [-V.m(50), V.m(50)], cat: 700 }));
    },
    sunet(F) { F.vant(0, 2500, 0.05, 300, 900); F.fasait(200, 1400, 600, 2200, 0.03, 0.7); F.poc(2550, 0.14, 160); } },

  // --- 6: a treia la rând ---
  furtuna: { cat: 3200, forma: "soare", tarie: 1.84,
    scena(V) {
      const s = V.spre, xs = s > 0 ? V.zona.x1 - V.m(20) : V.zona.x0 + V.m(20), ys = V.zona.y0 + V.m(30);
      V.noapte(0.3, { cat: 3100 });
      V.desen(SOARE("so4"), { x: xs, y: ys, w: V.m(120), cadre: apare, cat: 400 });
      for (let i = 0; i < 4; i++) V.urma(`M${xs} ${ys}Q${xs - V.m(70) * s} ${ys - V.m(60) + i * V.m(30)} ${xs - V.m(30) * s} ${ys + V.m(30) + i * V.m(10)}`, { culoare: C.portocaliu, gros: V.m(3), t: 300 + i * 200, cat: 600, lung: 0.5, op: 0.8 });
      for (let i = 0; i < V.cate(20); i++) { const y = V.pe(0, V.zar())[1], x0 = xs - V.m(20) * s, x1 = x0 - V.zona.w * 0.9 * s; V.urma(`M${x0} ${y}L${x1} ${y + V.m(10)}`, { culoare: V.unul([C.portocaliu, C.aur, C.roz]), gros: V.m(1.2), t: 500 + V.intre(0, 1800), cat: 500, lung: 0.2, stralucire: false }); }
      V.cand(2500, () => V.unde(V.astro.cx, V.astro.cy, { n: 1, r: V.m(100), cat: 600, culoare: C.cyan, turtit: 1.1 }));
    },
    sunet(F) { F.vant(0, 2800, 0.09, 600, 1800); F.radio(500, 1200, 0.05); F.bazait(300, 1500, 0.05); F.nota(2500, "clopotel", "E6", 600, 0.07); } },

  vartej: { cat: 3000, forma: "gaura", tarie: 0.51,
    scena(V) {
      const [x, y] = V.liber(), g = V.desen(GAURA("gn2"), { x, y, w: V.m(120), cadre: [{ opacity: 0, transform: "scale(.2)" }, { opacity: 1, transform: "scale(1)" }], cat: 600 });
      V.noapte(0.25, { cat: 2900 });
      for (let i = 0; i < V.cate(10); i++) { const u = V.intre(0, 6.28), r = V.m(V.intre(70, 120)), d = V.desen(sclipire(C.alb, "vj"), { x: x + Math.cos(u) * r, y: y + Math.sin(u) * r * 0.6, w: V.m(12) }); V.drum(d, [[0, 0, 0, 1], [-Math.cos(u) * r * 0.6 + Math.sin(u) * V.m(30), -Math.sin(u) * r * 0.36, 200, 0.6], [-Math.cos(u) * r, -Math.sin(u) * r * 0.6, 400, 0]], { t: 400 + i * 70, cat: 1300, usor: "ease-in", add: true }); }
      V.cand(2100, () => { g.animate([{ transform: "scale(1)" }, { transform: "scale(.05)", opacity: 0 }], { duration: 400, fill: "forwards", easing: "ease-in" }); V.unde(x, y, { n: 1, r: V.m(50), cat: 500, culoare: "#fff" }); });
    },
    sunet(F) { F.warp(0, 2000, 0.08, true); F.nota(200, "bas", "D1", 1800, 0.12); F.poc(2200, 0.2, 500); } },

  // --- 7: a patra ori mai multe ---
  meteoriti: { cat: 3200, forma: "cometa", tarie: 1.87,
    scena(V) {
      V.noapte(0.3, { cat: 3100 });
      for (let i = 0; i < V.cate(9); i++) {
        const [x1, y1] = V.pe(V.zar(), 0.5 + V.zar() * 0.5), d = V.m(V.intre(180, 280)), x0 = x1 - d * V.spre, y0 = y1 - d * 0.6, t = i * 240 + V.intre(0, 100);
        V.urma(`M${x0} ${y0}L${x1} ${y1}`, { culoare: C.portocaliu, gros: V.m(2.5), t, cat: 600, lung: 0.35 });
        const a = V.desen(ASTEROID(`am${i % 3}`), { x: x0, y: y0, w: V.m(V.intre(14, 26)), t });
        V.drum(a, [[0, 0, 0], [x1 - x0, y1 - y0, 360]], { t, cat: 600, usor: "linear" });
        V.cand(t + 600, () => { a.remove(); V.scantei(x1, y1, { n: 5, v: [V.m(6), V.m(24)], culori: [C.portocaliu, C.aur] }); });
      }
      V.cand(2600, () => V.unde(V.astro.cx, V.astro.cy, { n: 2, r: V.m(110), cat: 600, pas: 150, culoare: C.cyan, turtit: 1.1 }));
    },
    sunet(F) { for (let i = 0; i < 9; i++) { F.fasait(i * 240, 2400, 700, 500, 0.04); F.poc(i * 240 + 600, 0.08, 260); } F.bubuit(2600, 0.15, 500); } },

  inele: { cat: 3400, forma: "planeta", tarie: 2.51,
    scena(V) {
      const [x, y] = V.pe(0.62, 0.35), w = V.m(130);
      V.desen(planeta("si", "#ffe7b0", "#c97b2e", { dungi: 5 }), { x, y, w, cadre: apare, cat: 400 });
      const inel = V.desen(`<svg viewBox="-62 -62 124 124"><ellipse rx="56" ry="13" fill="none" stroke="#ffd86b" stroke-width="5" transform="rotate(-16)"/></svg>`, { x, y, w, cadre: apare, cat: 400 });
      const yj = V.orizont - V.m(12) - y;
      V.drum(inel, [[0, 0, 0], [0, V.m(20), 6, 1, 0.25, "ease-in"], [0, yj, 0, 1, 0.45, "ease-in"], [V.m(30) * V.spre, yj - V.m(8), 0, 1, 0.52], [V.m(200) * V.spre, yj, 0, 0.9, 0.85], [V.m(120) * V.spre, yj, 0, 0.9]], { t: 500, cat: 2700 });
      V.cand(2900, () => V.scris("?", { x: x + V.m(50) * V.spre, y: y - V.m(40), c: C.aur, marime: 22, cat: 300 }));
    },
    sunet(F) { F.glis(500, 600, 200, 600, 0.07); F.boing(1300, 0.16, 160, 400); F.rostogol(1500, 1400, 0.08); F.cuc(2900, 0.08, 1); } },

  // --- la timpul trecut ---
  clepsidra: { timp: true, cat: 2800, forma: "hublou", tarie: 1.6,
    scena(V) {
      const [x, y] = V.liber(), c = V.desen(CLEPSIDRA, { x, y, w: V.m(48), stralucire: C.cyan, cadre: apare, cat: 300 });
      const sus = c.querySelector(".sus"), jos = c.querySelector(".jos"), fir = c.querySelector(".fir");
      if (sus) { sus.style.transformOrigin = "50% 100%"; sus.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }], { duration: 1500, delay: 200, fill: "both" }); }
      if (jos) { jos.style.transformOrigin = "50% 100%"; jos.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 1500, delay: 200, fill: "both" }); }
      fir?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: 1700, delay: 200, fill: "both" });
      V.drum(c, [[0, 0, 0], [0, 0, 0, 1, 0.7], [0, 0, 180]], { t: 0, cat: 2500, usor: "ease-in-out", add: true });
    },
    sunet(F) { for (let i = 0; i < 7; i++) F.tic(200 + i * 230, i % 2 ? 1500 : 1900, 0.07); F.nota(1800, "clopot", "C4", 900, 0.12); } },

  orbita: { timp: true, cat: 2600, forma: "luna", tarie: 1.36,
    scena(V) {
      const [x, y] = V.liber(), R = V.m(54);
      V.desen(planeta("ob", "#9ff3ff", "#2a4fb8", { dungi: 3 }), { x, y, w: V.m(60), cadre: apare, cat: 300 });
      V.urma(`M${x} ${y - R}A${R} ${R} 0 1 1 ${x - 0.01} ${y - R}`, { culoare: C.cyan, gros: V.m(1.2), cat: 1600, op: 0.5, t: 200, punctat: true });
      const l = V.desen(LUNA("ln4", false), { x, y: y - R, w: V.m(22) }), n = 24;
      V.drum(l, Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * Math.PI * 2; return [Math.sin(u) * R, R - Math.cos(u) * R]; }), { t: 200, cat: 1600, usor: "cubic-bezier(.4,.1,.6,1)" });
      V.cand(1850, () => V.unde(x, y - R, { n: 2, r: V.m(30), cat: 600, culoare: C.aur }));
    },
    sunet(F) { for (let i = 0; i < 8; i++) F.tic(200 + i * 200 - i * i * 6, 1800, 0.06); F.gong(1850, 0.18, 147); } },

  plecata: { timp: true, cat: 2600, forma: "racheta", tarie: 0.83,
    scena(V) {
      const [x] = V.pe(V.spre > 0 ? 0.85 : 0.15, 0), w = V.m(24), y = V.orizont + 86 * (w / 60), r = V.desen(RACHETA_FOC(C.cyan, "rfp"), { x, y, w, jos: true, cer: true, op: 0.85 }), foc = r.querySelector(".foc");
      foc?.animate([{ transform: "scaleY(.3)" }, { transform: "scaleY(1)" }], { duration: 400, fill: "both" });
      V.drum(r, [[0, 0], [0, -(V.H + V.m(100))]], { t: 200, cat: 2000, usor: "cubic-bezier(.5,0,.9,.5)" });
      V.fum(x, V.orizont - V.m(4), { n: 8, t: 200, cat: 1400, sus: -V.m(12), spre: [-V.m(40), V.m(40)], r: [V.m(8), V.m(16)] });
      V.priveste?.(r);
    },
    sunet(F) { F.motor(100, 50, 120, 2000, 0.09); F.vant(300, 1800, 0.04, 300, 1000); } },

  fereastra: { timp: true, cat: 2400, forma: "hublou", tarie: 3.75,
    scena(V) {
      const [x, y] = V.liber(), w = V.m(110), lame = 8;
      const sv = `<svg viewBox="-60 -60 120 120"><circle r="54" fill="#120a2e" opacity=".55"/><circle r="54" fill="none" stroke="${C.cyan}" stroke-width="4"/>${Array.from({ length: lame }, (_, i) => `<g transform="rotate(${(i * 360) / lame})"><path class="p lama" d="M0-54A54 54 0 0 1 38-38L0 0Z" fill="#2a1f5c" stroke="${C.violet}" stroke-width="1.5"/></g>`).join("")}<circle r="4" fill="${C.cyan}"/></svg>`;
      const f = V.desen(sv, { x, y, w, cadre: apare, cat: 300, stralucire: C.cyan });
      f.querySelectorAll(".lama").forEach((e) => { e.style.transformBox = "view-box"; e.style.transformOrigin = "50% 50%"; e.animate([{ transform: "rotate(-40deg) scale(.15)" }, { transform: "rotate(0deg) scale(1)" }], { duration: 1200, delay: 300, fill: "both", easing: "cubic-bezier(.5,0,.3,1)" }); });
      V.cand(1500, () => V.scantei(x, y, { n: 8, v: [V.m(10), V.m(40)], culori: [C.cyan, C.alb] }));
    },
    sunet(F) { F.warp(200, 1100, 0.06, true); F.lemn(1480, 1200, 0.18); F.clic(1500, 0.22, 2400); } },
};
void unghiul; void CONSTELATII;
