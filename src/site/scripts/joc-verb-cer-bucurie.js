// =========================================================
// ÎNTÂMPLĂRILE DIN CER la bucurie, treptele 1–3 (VerbGame; vezi joc-verb-cer.js): mici la început (o stea
// căzătoare, o sclipire, un semnal), tot mai multe după (o ploaie de stele, un OZN, o cometă, artificii).
// =========================================================
import { sclipire, planeta, RACHETA, SATELIT, OZN, ANTENA, COMETA, LUNA, STATIE, BULA, STEAG } from "./joc-verb-cer-desene.js";

/** Culorile cerului de noapte: neon pe întuneric. */
export const C = { cyan: "#7ff6ff", roz: "#ff7ad9", violet: "#b38bff", aur: "#ffd86b", verde: "#7dffb6", alb: "#ffffff", portocaliu: "#ffa35c", albastru: "#7fb2ff" };
const apare = [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1.08)", offset: 0.6 }, { opacity: 1, transform: "scale(1)" }];

export const BUCURIE_C = {
  // --- treapta 1: o stea, o sclipire, un semnal ---
  stea: { cat: 1500, forma: (p) => (p.zar() < 0.5 ? "stea" : "cometa"), tarie: 1.35,
    scena(V) {
      const [x1, y1] = V.pe(0.3 + V.zar() * 0.45, 0.45 + V.zar() * 0.3), x0 = x1 - V.m(330) * V.spre, y0 = y1 - V.m(140), c = V.unul([C.cyan, C.aur, C.roz]);
      V.meteor(x0, y0, x1, y1, { t: 60, cat: 640, culoare: c });
      V.cand(720, () => { V.scantei(x1, y1, { n: 10, v: [V.m(14), V.m(56)], gr: V.m(8), viata: [500, 900], culori: [C.alb, c] }); V.stele(3, { x0: x1 - V.m(50), x1: x1 + V.m(50), y0: y1 - V.m(36), y1: y1 + V.m(30), pana: 1400 }); });
    },
    sunet(F) { F.glis(40, 1200, 2600, 560, 0.11); F.sclipici(660, 8, 0.07, 520); F.nota(680, "clopotel", "E6", 600, 0.11); } },

  sclipire: { cat: 1500, forma: "stea", tarie: 1.38,
    scena(V) {
      const [x, y] = V.liber(), c = V.unul([C.aur, C.cyan, C.alb]);
      V.stele(13, { x0: x - V.m(110), x1: x + V.m(110), y0: y - V.m(56), y1: y + V.m(56), cat: 700, marime: [2.4, 5], pana: 1450 });
      V.desen(sclipire(c, "scl1"), { x, y, w: V.m(72), t: 380, cat: 520, stralucire: c, cadre: [{ opacity: 0, transform: "scale(0) rotate(-60deg)" }, { opacity: 1, transform: "scale(1.3) rotate(10deg)", offset: 0.6 }, { opacity: 1, transform: "scale(1) rotate(0deg)" }] });
      V.lumina(c, { x, y, r: V.m(110), t: 380, cat: 900, tarie: 0.42 });
    },
    sunet(F) { F.harpa(0, "C5", 8, 46, 0.1, [0, 2, 4, 7, 9]); F.sclipici(380, 10, 0.07, 600); } },

  bip: { cat: 1800, forma: "semnal", tarie: 2.75,
    scena(V) {
      // antena iese de după orizont; vârful talerului e la (32,6; −33) în desen, adică la 89 de unități deasupra bazei
      const [x] = V.pe(0.45 + V.zar() * 0.35, 0), w = V.m(70), k = w / 104, yb = V.orizont + V.m(1), y = yb - 89 * k, xv = x + 32.6 * k;
      const a = V.desen(ANTENA, { x, y: yb, w, jos: true, cer: true, cadre: [{ transform: "translateY(100%)" }, { transform: "none" }], cat: 420, usor: "cubic-bezier(.2,.8,.3,1)" });
      const tl = a.querySelector(".taler");
      if (tl) { Object.assign(tl.style, { transformBox: "fill-box", transformOrigin: "50% 100%" }); tl.animate([{ rotate: "0deg" }, { rotate: "-12deg" }, { rotate: "4deg" }, { rotate: "0deg" }], { duration: 900, delay: 250, fill: "both", easing: "ease-in-out" }); }
      const [sx, sy] = [x - V.m(70) * V.spre, V.zona.y0 + V.zona.h * 0.25];
      V.unde(xv, y, { n: 3, r: V.m(92), t: 420, pas: 200, cat: 800, culoare: C.verde, turtit: 0.75 });
      V.desen(sclipire(C.verde, "bip"), { x: sx, y: sy, w: V.m(40), t: 900, cat: 420, cadre: apare, stralucire: C.verde });
      V.urma(`M${xv} ${y}Q${(xv + sx) / 2} ${sy - V.m(30)} ${sx} ${sy}`, { culoare: C.verde, t: 560, cat: 420, lung: 0.35, gros: V.m(2), pana: 1300 });
    },
    sunet(F) { F.sonar(380, 1320, 0.12, 2, 230); F.bip(900, 1760, 90, 0.1); F.bip(1020, 2350, 120, 0.09); } },

  luna: { cat: 1800, forma: "luna", tarie: 1.91,
    scena(V) {
      const [x, y] = V.liber(), l = V.desen(LUNA("ln1"), { x, y, w: V.m(100), cadre: apare, cat: 520, stralucire: "#fff6d8" });
      l.querySelector(".umbra")?.animate([{ transform: "translateX(0)" }, { transform: "translateX(-82px)" }], { duration: 900, delay: 300, fill: "both", easing: "ease-in-out" });
      V.cand(1100, () => V.desen(sclipire(C.aur, "ln1s"), { x: x + V.m(26), y: y - V.m(22), w: V.m(34), cat: 380, pana: 1750, cadre: [{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1.2)", offset: 0.5 }, { opacity: 0.9, transform: "scale(1)" }] }));
      V.lumina("#fff6d8", { x, y, r: V.m(130), t: 300, cat: 1300, tarie: 0.38 });
    },
    sunet(F) { F.harpa(80, "G4", 7, 60, 0.09, [0, 2, 4, 7, 9]); F.nota(1100, "clopotel", "B6", 500, 0.1); } },

  bula: { cat: 1800, forma: "bula", tarie: 1.37,
    scena(V) {
      const [x] = V.pe(0.35 + V.zar() * 0.5, 0), y0 = V.orizont + V.m(20), y1 = V.zona.y0 + V.zona.h * 0.35, b = V.desen(BULA("bl1"), { x, y: y0, w: V.m(84), cer: true, cat: 300, cadre: [{ opacity: 0 }, { opacity: 1 }] });
      V.drum(b, [[0, 0, 0, 0.5], [V.m(14), (y1 - y0) * 0.5, 0, 0.95, 0.5, "ease-in-out"], [-V.m(8), y1 - y0, 0, 1.05]], { cat: 1050, usor: "ease-out" });
      b.animate([{ scale: "1 1" }, { scale: "1.06 .94" }, { scale: ".96 1.05" }, { scale: "1 1" }], { duration: 520, iterations: 2 });
      V.cand(1080, () => { b.remove(); V.scantei(x - V.m(8), y1, { n: 16, v: [V.m(20), V.m(70)], gr: V.m(14), culori: [C.cyan, C.roz, C.aur, C.alb] }); V.unde(x - V.m(8), y1, { n: 1, r: V.m(44), cat: 380, culoare: "#fff" }); });
    },
    sunet(F) { F.bule(0, 6, 900, 0.07); F.poc(1080, 0.3, 700); F.sclipici(1100, 10, 0.07, 500); } },

  inel: { cat: 1700, forma: "planeta", tarie: 1.08,
    scena(V) {
      const [x, y] = V.liber(), c = V.unul([["#ffb3e6", "#7a2f9e", C.aur], ["#9ff3ff", "#2a4fb8", C.roz], ["#ffe7a8", "#c2582a", C.cyan]]);
      const pl = V.desen(planeta("in1", c[0], c[1], { inel: c[2], dungi: 3 }), { x, y, w: V.m(118), cadre: apare, cat: 560, stralucire: c[2] });
      V.drum(pl, [[0, V.m(6), -8], [0, -V.m(4), 6]], { cat: 1500, usor: "ease-in-out", add: true });
      V.desen(sclipire("#fff", "in1s"), { x: x + V.m(40), y: y + V.m(4), w: V.m(30), t: 600, cat: 900, cadre: [{ opacity: 0, transform: "translateX(-90px) scale(.4)" }, { opacity: 1, transform: "translateX(-20px) scale(1)", offset: 0.5 }, { opacity: 0, transform: "translateX(10px) scale(.4)" }] });
    },
    sunet(F) { F.pad(0, "C5+G5", 1100, 0.06); F.nota(620, "clopotel", "G6", 500, 0.1); F.nota(760, "clopotel", "C7", 500, 0.08); } },

  polara: { cat: 1700, forma: "stea", tarie: 2.21,
    scena(V) {
      const [x, y] = V.pe(0.4 + V.zar() * 0.3, 0.3 + V.zar() * 0.2), r = V.m(78);
      V.desen(sclipire(C.alb, "pol"), { x, y, w: V.m(64), cadre: apare, cat: 500, stralucire: C.cyan });
      for (let i = 0; i < 4; i++) { const u = (i * Math.PI) / 2, x2 = x + Math.cos(u) * r, y2 = y + Math.sin(u) * r * 0.85; V.urma(`M${x} ${y}L${x2.toFixed(1)} ${y2.toFixed(1)}`, { culoare: C.cyan, gros: V.m(1.5), t: 380 + i * 90, cat: 360, op: 0.8 }); }
      V.unde(x, y, { n: 2, r: V.m(96), t: 300, pas: 260, cat: 1000, culoare: C.cyan, gros: V.m(2), turtit: 0.85 });
      V.lumina(C.cyan, { x, y, r: V.m(110), t: 200, cat: 1300, tarie: 0.28 });
    },
    sunet(F) { F.nota(0, "clopot", "A5", 900, 0.12); F.harpa(380, "A5", 4, 80, 0.07, [0, 7, 12, 19]); } },

  // --- treapta 2: un satelit, două stele, o rachetă mică ---
  satelit: { cat: 2100, forma: "satelit", tarie: 1.72,
    scena(V) {
      const y = V.zona.y0 + V.zona.h * (0.15 + V.zar() * 0.25), x0 = V.spre > 0 ? V.zona.x1 + V.m(60) : V.zona.x0 - V.m(60), x1 = V.spre > 0 ? V.zona.x0 + V.zona.w * 0.25 : V.zona.x1 - V.zona.w * 0.25;
      const s = V.desen(SATELIT, { x: x0, y, w: V.m(112), stralucire: C.albastru, cadre: [{ opacity: 0 }, { opacity: 1, offset: 0.15 }], cat: 2000 });
      V.drum(s, [[0, 0, -6], [x1 - x0, V.m(10), 8]], { cat: 2000, usor: "cubic-bezier(.3,.2,.5,1)" });
      s.querySelector(".luc")?.animate([{ opacity: 1 }, { opacity: 0.1 }], { duration: 260, iterations: 8, direction: "alternate" });
      V.cand(800, () => V.unde((x0 + x1) / 2 + V.m(30) * V.spre, y + V.m(14), { n: 3, r: V.m(46), pas: 160, cat: 620, culoare: C.albastru, gros: V.m(1.6) }));
    },
    sunet(F) { F.bip(200, 1480, 80, 0.09); F.bip(500, 1480, 80, 0.09); F.morse(800, ".-. --", 1180, 0.07, 55); F.pad(0, "E5+B5", 1700, 0.04); } },

  doua: { cat: 1700, forma: "cometa", tarie: 1.53,
    scena(V) {
      const [x1, y1] = V.pe(0.4 + V.zar() * 0.35, 0.55), d = V.m(300) * V.spre;
      V.meteor(x1 - d, y1 - V.m(130), x1, y1, { t: 40, cat: 620, culoare: C.cyan });
      V.meteor(x1 - d + V.m(40) * V.spre, y1 - V.m(130) - V.m(46), x1 + V.m(40) * V.spre, y1 - V.m(46), { t: 230, cat: 620, culoare: C.roz });
      V.cand(700, () => V.scantei(x1, y1, { n: 9, v: [V.m(12), V.m(48)], gr: V.m(8), culori: [C.cyan, C.alb] }));
      V.cand(890, () => V.scantei(x1 + V.m(40) * V.spre, y1 - V.m(46), { n: 9, v: [V.m(12), V.m(48)], gr: V.m(8), culori: [C.roz, C.alb] }));
    },
    sunet(F) { F.glis(30, 1100, 2400, 520, 0.09); F.glis(220, 1500, 3000, 520, 0.08); F.sclipici(700, 10, 0.06, 600); } },

  rachetuta: { cat: 1800, forma: "racheta", tarie: 1.85,
    scena(V) {
      const s = V.spre, [xa, ya] = [s > 0 ? V.zona.x0 + V.m(20) : V.zona.x1 - V.m(20), V.zona.y1 - V.m(10)], [xb, yb] = [V.zona.x0 + V.zona.w * (s > 0 ? 0.9 : 0.1), V.zona.y0 + V.m(10)];
      const cx = (xa + xb) / 2 + V.m(40) * s, cy = ya - V.m(20), d = `M${xa} ${ya}Q${cx} ${cy} ${xb} ${yb}`;
      V.urma(d, { culoare: C.aur, gros: V.m(3.4), cat: 900, punctat: true, op: 1, pana: 1700 });
      const r = V.desen(RACHETA(C.roz), { x: xa, y: ya, w: V.m(36), stralucire: C.aur });
      const pts = V.aruncare(0, 0, xb - xa, yb - ya, (ya - cy) * 0.5, 12);
      V.drum(r, pts.map(([px, py], i) => { const [qx, qy] = pts[Math.min(pts.length - 1, i + 1)], [ox, oy] = pts[Math.max(0, i - 1)]; return [px, py, (Math.atan2(qy - oy, qx - ox) * 180) / Math.PI + 90, 1]; }), { cat: 900, usor: "ease-in" });
      V.cand(900, () => { r.remove(); V.scantei(xb, yb, { n: 12, v: [V.m(16), V.m(60)], culori: [C.aur, C.roz, C.alb] }); });
    },
    sunet(F) { F.fasait(0, 500, 5200, 820, 0.12); F.poc(900, 0.22, 900); F.sclipici(920, 8, 0.06, 500); } },

  triunghi: { cat: 2000, forma: "constelatie", tarie: 2.04,
    scena(V) { const [x, y] = V.liber(); V.constelatie("triunghiul", { x, y, latime: V.m(150), pas: 220, culoare: C.cyan, rot: V.intre(-20, 20) }); V.lumina(C.cyan, { x, y, r: V.m(120), t: 600, cat: 1200, tarie: 0.2 }); },
    sunet(F) { F.sir(0, "xilofon", "C6 E6 G6", 220, 500, 0.14); F.harpa(800, "C6", 6, 50, 0.06, [0, 4, 7, 12]); } },

  steag: { cat: 2000, forma: "luna", tarie: 1.36,
    scena(V) {
      // o lună răsare pe jumătate, iar în vârful ei se înfige un steag
      const [x] = V.pe(0.5 + V.zar() * 0.25, 0), wl = V.m(124), yl = V.orizont + V.m(10), y = yl - 41 * (wl / 100) + V.m(3), wf = V.m(34);
      const l = V.desen(LUNA("ln2", false), { x, y: yl, w: wl, cer: true, stralucire: "#fff6d8", cadre: [{ transform: "translateY(60%)" }, { transform: "translateY(0)" }], cat: 600, usor: "cubic-bezier(.2,.7,.3,1)" });
      const f = V.desen(STEAG, { x: x + 23 * (wf / 50), y, w: wf, jos: true, t: 650, cat: 420, cadre: [{ opacity: 0, transform: "translateY(-60%)" }, { opacity: 1, transform: "translateY(0)", offset: 0.7 }, { opacity: 1, transform: "translateY(0) scaleY(.94)", offset: 0.85 }, { opacity: 1, transform: "none" }] });
      f.querySelector(".fl")?.animate([{ transform: "skewY(0deg) scaleX(1)" }, { transform: "skewY(-5deg) scaleX(.92)" }, { transform: "skewY(3deg) scaleX(1)" }], { duration: 520, delay: 1000, iterations: 2, direction: "alternate" });
      V.cand(1050, () => { V.scantei(x + V.m(16), y - V.m(48), { n: 12, v: [V.m(16), V.m(58)], culori: [C.aur, C.roz, C.alb] }); V.fum(x, y, { n: 5, culoare: "rgba(230,226,250,.8)", r: [V.m(4), V.m(9)], sus: -V.m(6), cat: 600 }); });
      void l;
    },
    sunet(F) { F.urca(0, 600, 0.1); F.nota(700, "alama", "C5+E5+G5", 260, 0.12); F.nota(980, "alama", "C6+G5", 520, 0.12); } },

  rostogol: { cat: 1900, forma: "planeta", tarie: 2.59,
    scena(V) {
      const s = V.spre, x0 = s > 0 ? V.zona.x0 - V.m(40) : V.zona.x1 + V.m(40), x1 = V.zona.x0 + V.zona.w * (s > 0 ? 0.7 : 0.3), y = V.orizont - 34 * (V.m(78) / 124), c = V.unul([["#9ff3ff", "#1f5fb8"], ["#ffb3a0", "#a8326e"], ["#c9ffb8", "#2f8a5e"]]);
      const pl = V.desen(planeta("ro1", c[0], c[1], { dungi: 4 }), { x: x0, y, w: V.m(78), cer: true, stralucire: c[0] });
      const dx = x1 - x0, rot = (dx / (Math.PI * V.m(78) * 0.55)) * 360;
      V.drum(pl, [[0, 0, 0], [dx * 0.85, 0, rot * 0.85, 1, 0.7, "ease-out"], [dx * 1.02, -V.m(22), rot * 1.02, 1, 0.86, "ease-out"], [dx, 0, rot]], { cat: 1500, usor: "cubic-bezier(.3,.6,.4,1)" });
      V.cand(1300, () => V.fum(x1, V.orizont, { n: 6, culoare: "rgba(255,220,240,.7)", sus: -V.m(10), spre: [-V.m(40), V.m(40)], cat: 700 }));
    },
    sunet(F) { F.rostogol(0, 1300, 0.18); F.boing(1300, 0.16, 190, 460); } },

  // --- treapta 3: ploaie de stele, un OZN, o cometă ---
  ploaie: { cat: 2100, forma: "cometa", tarie: 1.68,
    scena(V) {
      // ploaia ține tot cerul, nu numai locul de lângă verb
      const n = V.cate(13), s = V.spre, Z = V.zona;
      V.noapte(0.22, { cat: 2050 });
      for (let i = 0; i < n; i++) {
        const x1 = Z.x0 + Z.w * (0.1 + (0.85 * i) / n + V.intre(-0.03, 0.03)), y1 = Z.y0 + Z.h * (0.35 + V.zar() * 0.6), d = V.m(240);
        V.meteor(x1 - d * s, y1 - d * 0.5, x1, y1, { t: i * 130 + V.intre(0, 60), cat: 520, culoare: V.unul([C.cyan, C.aur, C.roz, C.alb]), cap: V.m(20), gros: V.m(2.4) });
      }
      V.stele(10, { t: 600, pana: 2050 });
    },
    sunet(F) { for (let i = 0; i < 6; i++) F.glis(i * 140, 900 + i * 150, 2200 + i * 180, 420, 0.06); F.sclipici(700, 14, 0.06, 1000); } },

  ozn: { cat: 2300, forma: "ozn", tarie: 1.91,
    scena(V) {
      const s = V.spre, [x, y] = V.pe(0.5, 0.3), x0 = s > 0 ? V.W + V.m(80) : -V.m(80), o = V.desen(OZN, { x, y, w: V.m(108), stralucire: C.verde });
      V.drum(o, [[x0 - x, -V.m(40), -14], [0, 0, 6, 1, 0.3, "cubic-bezier(.2,.8,.3,1)"], [0, V.m(4), -3, 1, 0.75], [-(x0 - x) * 1.3, -V.m(60), -18, 0.7]], { cat: 2200, usor: "ease-in" });
      ["l0", "l1", "l2", "l3", "l4"].forEach((c, i) => o.querySelector(`.${c}`)?.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 360, delay: 600 + i * 70, iterations: 3 }));
      V.raza(x, y + V.m(10), V.orizont - y - V.m(10), { w: V.m(90), culoare: C.verde, t: 750, cat: 900, op: 0.45 });
      V.cand(1200, () => V.scantei(x, V.orizont - V.m(8), { n: 10, v: [V.m(10), V.m(40)], gr: -V.m(30), culori: [C.verde, C.alb] }));
    },
    sunet(F) { F.theremin(0, 420, 820, 900, 0.08); F.theremin(900, 820, 640, 600, 0.06); F.laser(1650, 0.08, 900, 3200, 260); } },

  cometa: { cat: 2300, forma: "cometa", tarie: 2.72,
    scena(V) {
      const s = V.spre, xa = s > 0 ? V.W + V.m(40) : -V.m(40), xb = V.zona.x0 + V.zona.w * (s > 0 ? 0.15 : 0.85), ya = V.zona.y0 + V.m(10), yb = V.zona.y0 + V.zona.h * 0.55, c = V.unul([C.cyan, C.verde]);
      V.urma(`M${xa} ${ya}Q${(xa + xb) / 2} ${ya - V.m(10)} ${xb} ${yb}`, { culoare: c, gros: V.m(7), cat: 1700, lung: 0.55, usor: "cubic-bezier(.4,.1,.6,1)", op: 0.55 });
      V.urma(`M${xa} ${ya + V.m(8)}Q${(xa + xb) / 2} ${ya} ${xb} ${yb + V.m(8)}`, { culoare: C.aur, gros: V.m(3), cat: 1700, lung: 0.4, usor: "cubic-bezier(.4,.1,.6,1)", op: 0.6 });
      const k = V.desen(COMETA(c, "cm1"), { x: xa, y: ya, w: V.m(56), cadre: [{ opacity: 0 }, { opacity: 1, offset: 0.1 }], cat: 1800 });
      const pts = V.aruncare(0, 0, xb - xa, yb - ya, -V.m(10) * 0.5, 10);
      V.drum(k, pts.map(([px, py]) => [px, py]), { cat: 1700, usor: "cubic-bezier(.4,.1,.6,1)" });
      V.stele(6, { t: 900, pana: 2250, x0: Math.min(xa, xb), x1: Math.max(xa, xb), y0: ya, y1: yb + V.m(30) });
    },
    sunet(F) { F.vant(0, 1700, 0.07, 500, 2400); F.harpa(200, "E6", 10, 90, 0.05, [12, 9, 7, 4, 2, 0]); } },

  carul: { cat: 2200, forma: "constelatie", tarie: 1.7,
    scena(V) { const [x, y] = V.pe(0.5 + 0.2 * V.spre * 0.5, 0.4); V.constelatie("carul", { x, y, latime: V.m(230), pas: 150, culoare: C.aur, stea: "#fff6d8", rot: V.intre(-15, 10) }); V.lumina(C.aur, { x, y, r: V.m(170), t: 900, cat: 1200, tarie: 0.2 }); },
    sunet(F) { F.sir(0, "xilofon", "C6 D6 E6 G6 A6 C7 D7", 150, 500, 0.11); F.nota(1100, "clopotel", "G6+C7", 700, 0.1); } },

  statie: { cat: 2300, forma: "satelit", tarie: 1.14,
    scena(V) {
      const y = V.zona.y0 + V.zona.h * (0.18 + V.zar() * 0.2), x0 = V.spre > 0 ? V.W + V.m(90) : -V.m(90), x1 = V.zona.x0 + V.zona.w * 0.5;
      const st = V.desen(STATIE, { x: x0, y, w: V.m(150), stralucire: C.aur, cadre: [{ opacity: 0 }, { opacity: 1, offset: 0.1 }], cat: 2200 });
      V.drum(st, [[0, 0, 4], [x1 - x0, V.m(8), -3]], { cat: 2200, usor: "cubic-bezier(.25,.3,.4,1)" });
      st.querySelector(".luc")?.animate([{ opacity: 1 }, { opacity: 0.1 }], { duration: 300, iterations: 7, direction: "alternate" });
      st.querySelector(".luc2")?.animate([{ opacity: 0.1 }, { opacity: 1 }], { duration: 300, iterations: 7, direction: "alternate" });
      V.cand(1100, () => V.desen(sclipire("#fff", "st1"), { x: x1 + V.m(40), y: y - V.m(26), w: V.m(36), cat: 420, pana: 2200, cadre: apare }));
    },
    sunet(F) { F.pad(0, "D5+A5+E6", 1900, 0.05); F.bip(600, 1660, 70, 0.08); F.bip(780, 1660, 70, 0.08); F.nota(1100, "clopotel", "A6", 500, 0.09); } },

  artificii: { cat: 2100, forma: "stea", tarie: 1.53,
    scena(V) {
      for (let i = 0; i < 3; i++) {
        const [x, y] = V.pe(0.2 + i * 0.3 + V.intre(-0.06, 0.06), 0.25 + V.zar() * 0.35), c = [C.roz, C.cyan, C.aur][i], t = i * 380;
        V.urma(`M${x} ${V.orizont}L${x} ${y}`, { culoare: c, gros: V.m(2), t, cat: 300, lung: 0.4, pana: t + 420 });
        V.cand(t + 300, () => V.explozie(x, y, { culoare: c, r: V.m(72), raze: 14, scantei: 22, lumina: 0.4 }));
      }
    },
    sunet(F) { for (let i = 0; i < 3; i++) { F.fasait(i * 380, 400, 2400, 300, 0.06); F.poc(i * 380 + 300, 0.32, 520 - i * 60); F.sclipici(i * 380 + 320, 8, 0.05, 500); } } },
};
