// =========================================================
// ÎNTÂMPLĂRILE DIN CER la vorbele ironice (VerbGame; vezi joc-verb-cer.js): cosmosul se miră împreună cu noi, fără
// să râdă de nimeni. Un extraterestru ia notițe, greierii spațiali cântă în liniște, Houston nu răspunde, un satelit
// face o poză, o cometă o ia pe ocolite; un OZN care se răzgândește, Saturn care ridică din inel, o stea somnoroasă,
// o constelație în formă de semn de întrebare; o gaură neagră care cască, Luna care se ascunde, un meteor care se
// oprește să se uite pe hartă. La timpul trecut: ceasul extraterestrului și numărătoarea care nu se mai termină.
// =========================================================
import { sclipire, planeta, SATELIT, OZN, ANTENA, COMETA, LUNA, RACHETA_FOC, GAURA, EXTRATERESTRU, CEAS } from "./joc-verb-cer-desene.js";
import { C } from "./joc-verb-cer-bucurie.js";

const H = { ambra: "#ffc46b", hud: "#9ff3ff", gri: "#c9c2e6" };
const apare = [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "scale(1)" }];
const lin = "cubic-bezier(.2,.8,.3,1)", greu = "cubic-bezier(.6,0,.8,.4)";

/* O stea somnoroasă: cinci colțuri rotunjite, cu ochii (`.ochi`, pleoapele) și gura (`.gura`). */
const STEA_SOMN = `<svg viewBox="-50 -50 100 100"><defs><radialGradient id="ss-g" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffc94a"/></radialGradient></defs><path d="M0-44C4-44 13-19 15-17S41-15 43-11 24 9 23 12 31 38 28 41 4 27 0 27-25 44-28 41-22 15-23 12-45-7-43-11-17-15-15-17-4-44 0-44Z" fill="url(#ss-g)" stroke="#fff3c4" stroke-width="2" stroke-linejoin="round"/><g class="p ochi"><path d="M-14-2Q-9 3-4-2M4-2Q9 3 14-2" fill="none" stroke="#6b4a12" stroke-width="2.6" stroke-linecap="round"/></g><ellipse class="p gura" cy="11" rx="3" ry="2" fill="#6b4a12"/><circle cx="-17" cy="6" r="4" fill="#ff9fb0" opacity=".55"/><circle cx="17" cy="6" r="4" fill="#ff9fb0" opacity=".55"/></svg>`;
/* O poză ieșită din aparat: cerul, o cască de astronaut și o stea. */
const POZA = `<svg viewBox="-22 -26 44 52"><rect x="-20" y="-24" width="40" height="48" rx="2" fill="#fffaf0"/><rect x="-16" y="-20" width="32" height="32" fill="#1d1450"/><circle cy="-2" r="9" fill="#e9ecf7"/><path d="M-6-4H6V2H-6Z" fill="#2a3a8a"/><path d="M9-15l1 2.5 2.6.3-2 1.6.7 2.6-2.3-1.4-2.3 1.4.7-2.6-2-1.6 2.6-.3Z" fill="#ffd86b"/><path d="M-12 18H6" stroke="#b6ad8a" stroke-width="1.5"/></svg>`;
/* Inelul lui Saturn, separat de planetă, ca să se poată ridica (ca o sprânceană). */
const INEL = (c) => `<svg viewBox="-62 -62 124 124"><path d="M-56 0a56 13 0 0 0 112 0" fill="none" stroke="${c}" stroke-width="5" opacity=".9"/><path d="M-56 0a56 13 0 0 1 112 0" fill="none" stroke="${c}" stroke-width="5" opacity=".45"/></svg>`;

/* Un extraterestru care iese de după orizont (până la piept), cu fața spre astronaut. */
function extraterestru(V, x, { w = V.m(62), t = 0, cat = 2700, sus = 0.24, jos = 0.84 } = {}) {
  const k = w / 88, e = V.desen(EXTRATERESTRU, { x, y: V.orizont + 22 * k, w, t, jos: true, cer: true, usor: "linear", cat,
    cadre: [{ transform: "translateY(80%)", easing: lin }, { transform: "translateY(0)", offset: sus }, { transform: "translateY(0)", offset: jos, easing: greu }, { transform: "translateY(80%)" }] });
  if (V.spre > 0) e.firstElementChild.style.transform = "scaleX(-1)"; // astronautul e în stânga: se uită spre el
  return e;
}

export const IRONIE_C = {
  // --- 1 ---
  notite: { cat: 2900, forma: "ozn", tarie: 1.88,
    scena(V) {
      const [x] = V.pe(V.spre > 0 ? 0.82 : 0.18, 0), e = extraterestru(V, x, { cat: 2800 }), mana = e.querySelector(".mana"), ochi = e.querySelector(".ochi");
      if (mana) { Object.assign(mana.style, { transformBox: "fill-box", transformOrigin: "0% 100%" }); mana.animate([{ rotate: "0deg" }, { rotate: "-7deg" }, { rotate: "3deg" }, { rotate: "-5deg" }, { rotate: "0deg" }], { duration: 520, delay: 900, iterations: 2 }); }
      ochi?.animate([{ transform: "translate(0,0)" }, { transform: "translate(3px,3px)", offset: 0.2 }, { transform: "translate(3px,3px)", offset: 0.6 }, { transform: "translate(0,0)" }], { duration: 1500, delay: 700, fill: "both" });
      V.scris("NOTAT.", { x, y: V.orizont - V.m(96), c: C.verde, marime: 16, t: 1900, cat: 250, pana: 2700 });
    },
    sunet(F) { F.theremin(250, 300, 520, 420, 0.07); F.hartie(900, 1000, 0.11); F.clic(1900, 0.22, 2600); F.theremin(2000, 560, 380, 380, 0.05); } },

  greieri: { cat: 2900, forma: "bula", tarie: 4.5,
    scena(V) {
      V.noapte(0.28, { cat: 2850 });
      for (let i = 0; i < 4; i++) {
        const [x, y] = V.pe(0.15 + i * 0.23 + V.intre(-0.05, 0.05), 0.3 + V.zar() * 0.55), t = 300 + i * 520;
        const s = V.scris(i % 2 ? "cri-cri" : "cri...", { x, y, c: "#ffffff", marime: 15, t, cat: 260, pana: t + 900 });
        V.drum(s, [[0, 0], [0, -V.m(2)], [0, 0], [0, -V.m(2)], [0, 0]], { t, cat: 400, add: true });
      }
      V.stele(3, { marime: [1.4, 2.2], t: 1300, pana: 2850 });
    },
    sunet(F) { F.greier(300, 2, 0.06); F.greier(1340, 2, 0.05); F.vant(0, 2600, 0.025, 300, 500); } },

  houston: { cat: 3000, forma: "ecran", tarie: 6.53,
    scena(V) {
      const [x0] = V.pe(V.spre > 0 ? 0.78 : 0.22, 0), w = V.m(54), k = w / 104, x = x0 + 32.6 * k, y = V.orizont + V.m(1) - 89 * k;
      V.desen(ANTENA, { x: x0, y: V.orizont + V.m(1), w, jos: true, cer: true, cadre: [{ transform: "translateY(100%)" }, { transform: "none" }], cat: 420, usor: lin });
      V.unde(x, y, { n: 4, r: V.m(60), t: 450, pas: 260, cat: 800, culoare: H.ambra, turtit: 0.8 });
      const [sx, sy] = V.pe(0.5, 0.18), s = V.scris("HOUSTON?", { x: sx, y: sy, c: H.ambra, marime: 18, t: 300, cat: 200, pana: 2950 });
      s.animate([{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], { duration: 420, delay: 600, iterations: 3 });
      V.cand(2000, () => V.scris(". . .", { x: sx, y: sy + V.m(26), c: H.hud, marime: 18, cat: 300, pana: 2950 }));
    },
    sunet(F) { F.radio(200, 1000, 0.07); F.morse(500, ".... ..--..", 880, 0.06, 55); F.bip(2000, 1320, 70, 0.05); F.bip(2200, 1320, 70, 0.05); F.bip(2400, 1320, 70, 0.05); } },

  selfie: { cat: 2900, forma: "satelit", tarie: 5.56,
    scena(V) {
      const s = V.spre, [x, y] = V.pe(s > 0 ? 0.3 : 0.7, 0.25), x0 = s > 0 ? V.W + V.m(80) : -V.m(80);
      const sat = V.desen(SATELIT, { x, y, w: V.m(84), stralucire: C.albastru });
      V.drum(sat, [[x0 - x, -V.m(20), 20], [0, 0, -10, 1, 0.35, lin], [0, 0, -22 * s, 1, 0.5], [0, 0, -22 * s, 1, 0.75], [(x0 - x) * 0.5, -V.m(50), 10, 0.8]], { cat: 2800, usor: "ease-in" });
      V.cand(1450, () => { V.lumina("#ffffff", { x: x - V.m(30) * s, y: y + V.m(8), r: V.m(70), cat: 380, tarie: 0.55, sus: 0.1 }); V.scantei(x - V.m(30) * s, y + V.m(8), { n: 8, v: [V.m(10), V.m(36)], culori: ["#ffffff"] }); });
      const p = V.desen(POZA, { x: x - V.m(20) * s, y: y + V.m(20), w: V.m(30), t: 1650, cat: 300, cadre: [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1)" }] });
      V.drum(p, [[0, 0, 0], [V.m(14) * s, V.m(40), 12 * s], [-V.m(6) * s, V.m(80), -8 * s], [V.m(8) * s, V.m(115), 10 * s]], { t: 1700, cat: 1200, usor: "ease-in-out", add: true, fill: "forwards" });
    },
    sunet(F) { F.bip(700, 1760, 60, 0.06); F.bip(900, 2100, 60, 0.06); F.glis(1000, 800, 5200, 420, 0.04); F.clic(1450, 0.32, 2200); F.fasait(1460, 6000, 2000, 200, 0.06); F.hartie(1700, 500, 0.07); } },

  ocol: { cat: 3000, forma: "cometa", tarie: 6.76,
    scena(V) {
      // drumul cel lung: intră, face o buclă mare pe cer și iese tot pe unde a intrat
      const s = V.spre, [cx, cy] = V.pe(0.5, 0.48), R = Math.min(V.zona.h * 0.4, V.m(70)), xe = s > 0 ? V.W + V.m(40) : -V.m(40), n = 30, pts = [];
      for (let i = 0; i <= n; i++) {
        const q = i / n; let px, py;
        if (q < 0.25) { const u = q / 0.25; px = xe + (cx - xe) * u; py = cy - R + V.m(10) * Math.sin(u * Math.PI); }
        else if (q < 0.75) { const u = ((q - 0.25) / 0.5) * Math.PI * 2; px = cx - Math.sin(u) * R * 1.4 * s; py = cy - Math.cos(u) * R; }
        else { const u = (q - 0.75) / 0.25; px = cx + (xe - cx) * u; py = cy - R - V.m(30) * u; }
        pts.push([px, py]);
      }
      const k = V.desen(COMETA(C.verde, "co2"), { x: pts[0][0], y: pts[0][1], w: V.m(40) });
      V.drum(k, pts.map(([px, py]) => [px - pts[0][0], py - pts[0][1]]), { cat: 2800, usor: "linear" });
      V.urma(`M${pts.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join("L")}`, { culoare: C.verde, gros: V.m(2.4), cat: 2800, lung: 0.22, usor: "linear", op: 0.7 });
    },
    sunet(F) { F.vant(0, 2800, 0.05, 400, 1500); F.glis(700, 900, 1500, 700, 0.04, "triangle"); F.glis(1400, 1500, 700, 700, 0.04, "triangle"); } },

  // --- 2 ---
  ezita: { cat: 3000, forma: "ozn", tarie: 1.84,
    scena(V) {
      const s = V.spre, [x, y] = V.pe(s > 0 ? 0.55 : 0.45, 0.3), x0 = s > 0 ? V.W + V.m(80) : -V.m(80), o = V.desen(OZN, { x, y, w: V.m(84), stralucire: C.verde });
      // vine, se oprește, mai face un pas, se trage înapoi, se gândește și pleacă de unde a venit
      V.drum(o, [[x0 - x, -V.m(30), -10], [0, 0, 6, 1, 0.25, lin], [-V.m(30) * s, V.m(4), -4, 1, 0.4, "ease-in-out"], [V.m(10) * s, 0, 4, 1, 0.55, "ease-in-out"], [0, 0, 0, 1, 0.75, greu], [x0 - x, -V.m(60), 14, 0.8]], { cat: 2900 });
      ["l0", "l1", "l2", "l3", "l4"].forEach((c, i) => o.querySelector(`.${c}`)?.animate([{ opacity: 1 }, { opacity: 0.1 }, { opacity: 1 }], { duration: 260, delay: 1600 + i * 90, iterations: 2 }));
      V.cand(1700, () => V.scris("?", { x, y: y - V.m(40), c: C.verde, marime: 20, cat: 200, pana: 2300 }));
    },
    sunet(F) { F.theremin(0, 400, 700, 700, 0.06); F.theremin(800, 700, 560, 500, 0.05); F.theremin(1300, 560, 640, 400, 0.05); F.bip(1600, 1200, 60, 0.05); F.bip(1780, 1000, 60, 0.05); F.theremin(2200, 640, 300, 700, 0.06); } },

  spranceana: { cat: 2900, forma: "planeta", tarie: 1.45,
    scena(V) {
      const [x, y] = V.liber(), w = V.m(110);
      V.desen(planeta("spr", "#ffe7b0", "#c97b2e", { dungi: 5 }), { x, y, w, cadre: apare, cat: 450, stralucire: C.aur });
      const inel = V.desen(INEL(C.aur), { x, y, w, cadre: [{ opacity: 0, transform: "rotate(-16deg) scale(.5)" }, { opacity: 1, transform: "rotate(-16deg) scale(1)" }], cat: 450 });
      // inelul se ridică într-o parte, ca o sprânceană: „Serios?”
      inel.animate([{ transform: "rotate(-16deg)" }, { transform: `rotate(${-16 - 18 * V.spre}deg) translateY(-6%)`, offset: 0.25 }, { transform: `rotate(${-16 - 18 * V.spre}deg) translateY(-6%)`, offset: 0.7 }, { transform: "rotate(-16deg)" }], { duration: 1500, delay: 800, fill: "forwards", easing: "ease-in-out" });
      V.cand(1150, () => V.scris("?", { x: x + V.m(50) * V.spre, y: y - V.m(46), c: C.aur, marime: 20, cat: 200, pana: 2500 }));
    },
    sunet(F) { F.pad(0, "E4+B4", 900, 0.04); F.theremin(800, 380, 620, 380, 0.07); F.boing(1500, 0.08, 220, 380); } },

  somnoroasa: { cat: 3000, forma: "stea", tarie: 1.38,
    scena(V) {
      const [x, y] = V.liber(), st = V.desen(STEA_SOMN, { x, y, w: V.m(76), cadre: apare, cat: 500, stralucire: C.aur });
      // se trezește pe jumătate, cască, mai clipește o dată și adoarme la loc
      st.querySelector(".gura")?.animate([{ transform: "scale(1)" }, { transform: "scale(2.6,3.4)", offset: 0.4 }, { transform: "scale(2.6,3.4)", offset: 0.6 }, { transform: "scale(1)" }], { duration: 1100, delay: 700, fill: "both", easing: "ease-in-out" });
      st.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(-8deg)", offset: 0.5 }, { transform: "rotate(4deg)" }], { duration: 1600, delay: 600, fill: "forwards", composite: "add" });
      ["z", "Z", "Z"].forEach((z, i) => { const t = 1700 + i * 320, d = V.scris(z, { x: x + V.m(30) * V.spre, y: y - V.m(30), c: "#fff3c4", marime: 12 + i * 4, t, cat: 200, pana: t + 900 }); V.drum(d, [[0, 0], [V.m(20) * V.spre, -V.m(40)]], { t, cat: 900, usor: "ease-out", add: true, fill: "forwards" }); });
    },
    sunet(F) { F.pad(0, "C4+G4", 1400, 0.04); F.glis(750, 520, 260, 800, 0.06, "triangle"); F.nota(1700, "clopotel", "G5", 300, 0.05); F.nota(2020, "clopotel", "E5", 300, 0.045); F.nota(2340, "clopotel", "C5", 400, 0.04); } },

  intrebare: { cat: 2800, forma: "constelatie", tarie: 2.16,
    scena(V) {
      const [x, y] = V.pe(0.55, 0.45), P = V.constelatie("intrebare", { x, y, latime: Math.min(V.m(80), V.zona.h * 0.5), pas: 120, culoare: C.cyan, stea: "#fff" });
      V.cand(1700, () => { const [px, py] = P[P.length - 1]; V.unde(px, py, { n: 2, r: V.m(22), pas: 260, cat: 600, culoare: C.cyan }); P.stele?.[P.length - 1]?.animate([{ scale: "1" }, { scale: "1.5" }, { scale: "1" }], { duration: 400, iterations: 2 }); });
    },
    sunet(F) { F.sir(0, "xilofon", "C6 D6 E6 G6 E6 D6 C6", 120, 300, 0.07); F.nota(1700, "xilofon", "G6", 300, 0.08); F.nota(1900, "xilofon", "C7", 500, 0.09); } },

  // --- 3 ---
  cascat: { cat: 3000, forma: "gaura", tarie: 3.94,
    scena(V) {
      const [x, y] = V.liber(), g = V.desen(GAURA("gc"), { x, y, w: V.m(120), cadre: [{ opacity: 0, transform: "scale(.2)" }, { opacity: 1, transform: "scale(.7)" }], cat: 500 });
      // cască larg, înghite câteva semne de întrebare, apoi i se face somn și se strânge
      g.animate([{ scale: "1" }, { scale: "1.35 1.6", offset: 0.35 }, { scale: "1.35 1.6", offset: 0.55 }, { scale: ".9" }], { duration: 1300, delay: 600, fill: "forwards", easing: "ease-in-out" });
      for (let i = 0; i < 5; i++) {
        const u = V.intre(0, Math.PI * 2), r = V.m(V.intre(80, 120)), t = 800 + i * 140, q = V.scris("?", { x: x + Math.cos(u) * r, y: y + Math.sin(u) * r * 0.6, c: H.hud, marime: 14, t, cat: 150 });
        V.drum(q, [[0, 0, 0, 1], [-Math.cos(u) * r, -Math.sin(u) * r * 0.6, 360, 0.1]], { t: t + 150, cat: 700, usor: "ease-in", add: true, fill: "forwards" });
      }
      V.cand(2100, () => V.scantei(x, y, { n: 6, v: [V.m(10), V.m(30)], culori: [C.violet, "#fff"] }));
    },
    sunet(F) { F.warp(500, 1100, 0.07, true); F.glis(600, 220, 110, 900, 0.06, "triangle"); F.poc(2100, 0.12, 300); F.nota(2150, "clopotel", "E6", 300, 0.04); } },

  ascunsa: { cat: 3000, forma: "luna", tarie: 1.19,
    scena(V) {
      const [x, y] = V.liber(), l = V.desen(LUNA("lna"), { x, y, w: V.m(84), cadre: apare, cat: 450, stralucire: "#fff6d8" }), um = l.querySelector(".umbra");
      // umbra o acoperă toată, apoi se trage puțin: Luna mai aruncă o privire, ca o seceră
      um?.animate([{ transform: "translateX(-80px)" }, { transform: "translateX(0)", offset: 0.45 }, { transform: "translateX(0)", offset: 0.6 }, { transform: "translateX(-18px)" }], { duration: 2100, delay: 450, fill: "both", easing: "ease-in-out" });
      V.cand(2300, () => V.desen(sclipire("#fff6d8", "lnas"), { x: x - V.m(30), y: y - V.m(10), w: V.m(22), cat: 300, cadre: apare, pana: 2950 }));
      V.fum(x - V.m(110) * V.spre, y + V.m(16), { n: 6, culoare: "rgba(150,140,190,.8)", r: [V.m(14), V.m(24)], spre: [V.m(120) * V.spre, V.m(200) * V.spre], sus: 0, t: 300, cat: 2200, pas: 90 });
    },
    sunet(F) { F.harpa(300, "E6", -8, 90, 0.05, [0, 3, 7, 10, 12]); F.pad(400, "A3+E4", 1600, 0.04); F.nota(2300, "clopotel", "A6", 400, 0.06); } },

  intarziat: { cat: 3100, forma: "cometa", tarie: 4.79,
    scena(V) {
      // un meteor pornește, se oprește la jumătate, se uită în jur, se întoarce puțin și abia apoi o ia din loc
      const s = V.spre, [x1, y1] = V.pe(s > 0 ? 0.2 : 0.8, 0.75), x0 = x1 + V.m(380) * s, y0 = V.zona.y0, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
      const c = V.desen(sclipire(C.aur, "mti"), { x: x0, y: y0, w: V.m(28), stralucire: C.aur });
      V.drum(c, [[0, 0, 0], [xm - x0, ym - y0, 180, 1, 0.22, "ease-out"], [xm - x0 + V.m(6), ym - y0, 160, 1, 0.32], [xm - x0 - V.m(6), ym - y0, 200, 1, 0.42], [xm - x0 + V.m(20) * s, ym - y0 - V.m(14), 140, 1, 0.55, "ease-in-out"], [xm - x0, ym - y0, 180, 1, 0.7, "ease-in"], [x1 - x0, y1 - y0, 360, 0.8]], { cat: 2900 });
      V.urma(`M${x0} ${y0}L${xm} ${ym}`, { culoare: C.aur, gros: V.m(2.4), cat: 640, lung: 0.4, pana: 1100 });
      V.cand(1600, () => V.scris("?", { x: xm, y: ym - V.m(30), c: C.aur, marime: 16, cat: 200, pana: 2100 }));
      V.cand(2030, () => V.urma(`M${xm} ${ym}L${x1} ${y1}`, { culoare: C.aur, gros: V.m(2.4), cat: 870, lung: 0.4 }));
    },
    sunet(F) { F.glis(0, 1700, 900, 640, 0.05); F.scartait(640, 200, 0.04, 400); F.cuc(1600, 0.05, 1); F.fasait(2030, 2400, 700, 800, 0.06); } },

  // --- la timpul trecut ---
  ceas: { timp: true, cat: 3100, forma: "ozn", tarie: 6.17,
    scena(V) {
      const [x] = V.pe(V.spre > 0 ? 0.8 : 0.2, 0), e = extraterestru(V, x, { cat: 3000, jos: 0.88 }), [cx, cy] = [x - V.m(58) * V.spre, V.orizont - V.m(70)];
      const c = V.desen(CEAS, { x: cx, y: cy, w: V.m(46), cadre: apare, cat: 400, stralucire: H.hud });
      c.querySelector(".min")?.animate([{ rotate: "0deg" }, { rotate: "1440deg" }], { duration: 1800, delay: 300, fill: "both", easing: "ease-in" });
      c.querySelector(".ora")?.animate([{ rotate: "0deg" }, { rotate: "120deg" }], { duration: 1800, delay: 300, fill: "both", easing: "ease-in" });
      // a adormit așteptând: ochii se închid
      e.querySelector(".ochi")?.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.12)" }], { duration: 500, delay: 1900, fill: "forwards" });
      ["z", "Z"].forEach((z, i) => { const t = 2200 + i * 300, d = V.scris(z, { x: x + V.m(20) * V.spre, y: V.orizont - V.m(80), c: C.verde, marime: 12 + i * 4, t, cat: 200, pana: t + 700 }); V.drum(d, [[0, 0], [0, -V.m(30)]], { t, cat: 700, add: true, fill: "forwards" }); });
    },
    sunet(F) { for (let i = 0; i < 16; i++) F.tic(300 + i * 110 * (1 - i * 0.03), i % 2 ? 1500 : 1900, 0.05); F.cuc(2000, 0.05, 1); F.glis(2300, 380, 200, 700, 0.04, "triangle"); } },

  numaratoare: { timp: true, cat: 3100, forma: "racheta", tarie: 2.21,
    scena(V) {
      const [x] = V.pe(V.spre > 0 ? 0.75 : 0.25, 0), w = V.m(30), r = V.desen(RACHETA_FOC(C.roz, "rfn"), { x, y: V.orizont + 86 * (w / 60), w, jos: true, cer: true, cadre: [{ opacity: 0 }, { opacity: 1 }], cat: 300 });
      const foc = r.querySelector(".foc");
      foc?.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(0)", offset: 0.6 }, { transform: "scaleY(.35)", offset: 0.66 }, { transform: "scaleY(0)", offset: 0.74 }, { transform: "scaleY(0)" }], { duration: 2900, fill: "both" });
      const [sx, sy] = [x, V.zona.y0 + V.zona.h * 0.3];
      ["3", "2", "1", "0", "−1?"].forEach((n, i) => { const t = 200 + i * 420; V.scris(n, { x: sx, y: sy, c: i < 3 ? H.hud : H.ambra, marime: i < 4 ? 22 : 18, t, cat: 120, pana: i < 4 ? t + 400 : 3000, cadre: [{ opacity: 0, transform: "scale(1.6)" }, { opacity: 1, transform: "scale(1)" }] }); });
      V.drum(r, [[0, 0], [0, -V.m(3), 0, 1, 0.65], [0, 0, 0, 1, 0.7], [0, 0]], { cat: 2900 });
      V.cand(1900, () => V.fum(x, V.orizont - V.m(3), { n: 4, cat: 700, sus: -V.m(8), spre: [-V.m(30), V.m(30)], r: [V.m(6), V.m(12)] }));
    },
    sunet(F) { for (let i = 0; i < 4; i++) F.bip(200 + i * 420, i < 3 ? 1320 : 1760, i < 3 ? 90 : 240, 0.06); F.motor(1880, 40, 60, 260, 0.06); F.poc(2050, 0.08, 200); F.boing(1880, 0.08, 180, 420); } },
};
