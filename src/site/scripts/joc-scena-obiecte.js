// =========================================================
// OBIECTELE de pe marginea drumului din VerbGame, după ținut, și reperele rundei (statuia, stația spațială).
//
// Se desenează o singură dată, cu Canvas 2D, într-un atlas (8 × 4 celule de 256 × 512, la scara 1); scena le pune
// în perspectivă, cu ceața depărtării și lumina nopții (joc-scena.js, OBIECT_V / OBIECT_F). Lumina pe care o au
// (felinare, becuri, cristale) se adaugă peste, ca pete de lumină, fiecare cu felul ei de a pâlpâi.
//
// Lumina din desen vine de sus, din stânga; jos, sub fiecare obiect care stă pe pământ, o umbră moale.
// =========================================================

export const CW = 256, CH = 512, COL = 8, RAND = 4;

/* Felurile: celula (coloana, rândul, câte celule în lat), cât de înaltă e celula în lume (carouri), cât de departe
   de marginea drumului poate sta (carouri), dacă plutește, luminile: [x, y (0…1 în celulă, y de sus), raza (față de
   înălțimea celulei), culoarea, felul: 0 stă, 1 respiră, 2 clipește, 3 pâlpâie ca flacăra, 4 clipește rar]. */
export const FELURI = {
  // pornirea: neon
  neon: { c: [0, 0], h: 2.1, u: [0.45, 1.1], lum: [[0.5, 0.235, 0.2, "#5ff2ff", 1], [0.5, 0.075, 0.08, "#ff5fd8", 2]] },
  piramida: { c: [1, 0], h: 1.6, u: [0.6, 1.6], lum: [[0.5, 0.585, 0.06, "#5ff2ff", 1]] },
  panou: { c: [2, 0], h: 2.3, u: [0.5, 1.0], lum: [[0.5, 0.42, 0.3, "#ff5fd8", 1]] },
  cub: { c: [3, 0], h: 1.9, u: [0.6, 1.5], lum: [[0.5, 0.51, 0.2, "#5ff2ff", 1]] },
  // dunele
  cactus: { c: [4, 0], h: 2.2, u: [0.6, 1.8], lum: [] },
  stanca: { c: [5, 0], h: 2.2, u: [0.7, 1.9], lum: [] },
  obelisc: { c: [6, 0], h: 2.5, u: [0.6, 1.4], lum: [[0.5, 0.47, 0.08, "#ffb35c", 1]] },
  felinarD: { c: [7, 0], h: 2.2, u: [0.4, 0.9], lum: [[0.66, 0.363, 0.11, "#ffb35c", 3]] },
  // cristalele
  ciorchine: { c: [0, 1], h: 1.7, u: [0.6, 1.8], lum: [[0.5, 0.86, 0.2, "#d78bff", 1]] },
  ciuperci: { c: [1, 1], h: 1.4, u: [0.5, 1.6], lum: [[0.33, 0.61, 0.15, "#d78bff", 1], [0.69, 0.72, 0.1, "#ff9be9", 1], [0.56, 0.85, 0.06, "#7ff3ff", 1]] },
  lampaC: { c: [2, 1], h: 2.2, u: [0.5, 1.1], lum: [[0.5, 0.58, 0.16, "#d78bff", 1]] },
  ac: { c: [3, 1], h: 3.0, u: [0.9, 1.9], lum: [[0.54, 0.06, 0.08, "#e9c8ff", 1], [0.53, 0.9, 0.2, "#d78bff", 1]] },
  // orașul în ruine
  coloana: { c: [4, 1], h: 2.4, u: [0.6, 1.8], lum: [] },
  felinarO: { c: [5, 1], h: 2.6, u: [0.35, 0.8], lum: [[0.695, 0.22, 0.11, "#ffd27a", 3]] },
  arc: { c: [6, 1], h: 2.6, u: [0.9, 1.9], lum: [] },
  zid: { c: [7, 1], h: 2.2, u: [0.8, 1.9], lum: [] },
  // oceanul
  geamandura: { c: [0, 2], h: 1.9, u: [0.6, 1.8], apa: 1, lum: [[0.5, 0.13, 0.15, "#ff5a4a", 2]] },
  stalpi: { c: [1, 2], h: 1.8, u: [0.5, 1.7], apa: 1, lum: [] },
  marcaj: { c: [2, 2], h: 2.4, u: [0.5, 1.2], apa: 1, lum: [[0.5, 0.07, 0.14, "#5dff8a", 4]] },
  stancaM: { c: [3, 2], h: 1.7, u: [0.8, 1.9], apa: 1, lum: [] },
  // insulele
  plutitor: { c: [4, 2], h: 1.8, u: [0.7, 1.9], pluteste: 0.55, lum: [[0.5, 0.78, 0.1, "#9affc8", 1]] },
  copac: { c: [5, 2], h: 2.4, u: [0.9, 1.9], pluteste: 0.5, lum: [[0.43, 0.42, 0.06, "#f6ffb0", 1], [0.6, 0.363, 0.06, "#f6ffb0", 1], [0.516, 0.234, 0.06, "#f6ffb0", 1]] },
  felinarI: { c: [6, 2], h: 2.6, u: [0.45, 1.0], pluteste: 0.3, lum: [[0.72, 0.297, 0.1, "#b6ff9a", 3]] },
  pastai: { c: [7, 2], h: 1.8, u: [0.6, 1.6], pluteste: 0.35, lum: [[0.297, 0.371, 0.09, "#9affd8", 1], [0.547, 0.27, 0.09, "#b6ff9a", 1], [0.742, 0.43, 0.08, "#9affd8", 1], [0.414, 0.547, 0.08, "#b6ff9a", 1]] },
  // reperele
  statuia: { c: [0, 3], h: 5.2, u: [2.2, 2.2], lum: [[0.5, 0.11, 0.1, "#ffe2a0", 1], [0.5, 0.853, 0.05, "#ffd27a", 0], [0.2, 0.968, 0.035, "#ffe2a0", 0], [0.8, 0.968, 0.035, "#ffe2a0", 0]] },
  statia: { c: [1, 3, 2], h: 9, u: [0, 0], lum: [[0.08, 0.5, 0.035, "#ff4a4a", 2], [0.92, 0.5, 0.035, "#5dff8a", 2], [0.5, 0.28, 0.03, "#ffffff", 4], [0.5, 0.5, 0.05, "#bfe8ff", 1]] },
  // întâmplările rare de pe cer: balena care înoată prin nebuloasă (cu petele ei de lumină), racheta de marfă, coada cometei
  balena: { c: [3, 3, 2], h: 1, u: [0, 0], lum: [[0.84, 0.47, 0.012, "#bff6ff", 1], [0.72, 0.42, 0.01, "#9fe8ff", 1], [0.62, 0.41, 0.01, "#9fe8ff", 1], [0.52, 0.42, 0.009, "#8fdcff", 1], [0.42, 0.44, 0.008, "#8fdcff", 1], [0.33, 0.46, 0.007, "#7fd0ff", 1], [0.25, 0.48, 0.006, "#7fd0ff", 1]] },
  racheta: { c: [5, 3], h: 1, u: [0, 0], lum: [[0.5, 0.33, 0.012, "#ffe7b0", 0], [0.5, 0.96, 0.05, "#ffb060", 3]] },
  coada: { c: [6, 3, 2], h: 1, u: [0, 0], lum: [] },
};

/* Ce stă pe marginea drumului în fiecare ținut. */
export const SACI = {
  start: ["neon", "piramida", "panou", "cub"],
  dune: ["cactus", "stanca", "obelisc", "felinarD"],
  cristal: ["ciorchine", "ciuperci", "lampaC", "ac"],
  ruine: ["coloana", "felinarO", "arc", "zid"],
  ocean: ["geamandura", "stalpi", "marcaj", "stancaM"],
  insule: ["plutitor", "copac", "felinarI", "pastai"],
};

// ---------- uneltele de desen ----------
const lin = (g, x0, y0, x1, y1, opriri) => { const l = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of opriri) l.addColorStop(o, c); return l; };
const rad = (g, x, y, r0, r1, opriri) => { const l = g.createRadialGradient(x, y, r0, x, y, r1); for (const [o, c] of opriri) l.addColorStop(o, c); return l; };
const poli = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
/* Umbra de sub obiect: o elipsă moale, pe pământ. */
const umbra = (g, cx, lat, tarie = 0.45) => {
  g.save(); g.translate(cx, CH - 10); g.scale(1, 0.22);
  g.fillStyle = rad(g, 0, 0, 0, lat, [[0, `rgba(0,0,0,${tarie})`], [0.6, `rgba(0,0,0,${tarie * 0.45})`], [1, "rgba(0,0,0,0)"]]);
  g.beginPath(); g.arc(0, 0, lat, 0, 6.2832); g.fill(); g.restore();
};
/* Spuma din jurul unui obiect care stă în apă. */
const spuma = (g, cx, lat, y = CH - 14) => {
  g.save(); g.translate(cx, y); g.scale(1, 0.2);
  g.fillStyle = rad(g, 0, 0, lat * 0.55, lat, [[0, "rgba(235,250,255,0)"], [0.35, "rgba(235,250,255,.55)"], [0.6, "rgba(235,250,255,.25)"], [1, "rgba(235,250,255,0)"]]);
  g.beginPath(); g.arc(0, 0, lat, 0, 6.2832); g.fill(); g.restore();
};
/* Un trunchi rotund (cilindru), luminat din stânga: mijlocul mai deschis spre stânga, marginea dreaptă în umbră. */
const cilindru = (g, x, y, l, h, c0, c1, c2) => { g.fillStyle = lin(g, x, 0, x + l, 0, [[0, c1], [0.3, c0], [0.75, c1], [1, c2]]); g.fillRect(x, y, l, h); };
/* Zgomot mic, pentru pete și crăpături (același la fiecare desen). */
const noroc = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

// ---------- pornirea (neon) ----------
function neon(g) {
  umbra(g, 128, 46);
  // talpa
  g.fillStyle = lin(g, 98, 0, 158, 0, [[0, "#3d3466"], [0.4, "#5a4d92"], [1, "#221d3b"]]);
  poli(g, [100, 502, 156, 502, 146, 484, 110, 484]); g.fill();
  // stâlpul, cu o dungă de lumină pe stânga
  cilindru(g, 120, 52, 16, 434, "#6a5aa8", "#3d3466", "#1c1830");
  g.fillStyle = "rgba(160,240,255,.55)"; g.fillRect(122.5, 60, 1.6, 420);
  // inelul de neon (miezul alb, marginea cyan)
  g.lineWidth = 7; g.strokeStyle = "#5ff2ff"; g.beginPath(); g.ellipse(128, 120, 30, 8, 0, 0, 6.2832); g.stroke();
  g.lineWidth = 2.5; g.strokeStyle = "#e9feff"; g.beginPath(); g.ellipse(128, 120, 30, 8, 0, 0, 6.2832); g.stroke();
  // un al doilea inel, mai mic, mai jos
  g.lineWidth = 4; g.strokeStyle = "#5ff2ff"; g.beginPath(); g.ellipse(128, 170, 18, 5, 0, 0, 6.2832); g.stroke();
  g.lineWidth = 1.5; g.strokeStyle = "#dffcff"; g.beginPath(); g.ellipse(128, 170, 18, 5, 0, 0, 6.2832); g.stroke();
  // vârful: un căpăcel și becul roz
  cilindru(g, 116, 40, 24, 14, "#7a6ab8", "#463c76", "#211c38");
  g.fillStyle = rad(g, 128, 36, 0, 9, [[0, "#ffffff"], [0.4, "#ff9be9"], [1, "#ff5fd8"]]); g.beginPath(); g.arc(128, 36, 7, 0, 6.2832); g.fill();
}
function piramida(g) {
  umbra(g, 128, 112, 0.5);
  const v = [128, 300], s = [24, 500], d = [232, 500], f = [150, 478];
  // fața din stânga (luminată) și cea din dreapta (în umbră), sticlă întunecată
  g.fillStyle = lin(g, 24, 300, 150, 500, [[0, "#5b4a9a"], [1, "#2a2150"]]); poli(g, [...v, ...s, ...f]); g.fill();
  g.fillStyle = lin(g, 150, 300, 232, 500, [[0, "#2a2150"], [1, "#16112c"]]); poli(g, [...v, ...f, ...d]); g.fill();
  // reflexe pe sticlă
  g.fillStyle = "rgba(190,170,255,.18)"; poli(g, [128, 318, 60, 470, 84, 474, 132, 336]); g.fill();
  // muchiile aprinse
  g.lineCap = "round"; g.lineJoin = "round";
  for (const [w, c] of [[6, "rgba(95,242,255,.55)"], [2.2, "#cffcff"]]) {
    g.lineWidth = w; g.strokeStyle = c;
    g.beginPath(); g.moveTo(...s); g.lineTo(...v); g.lineTo(...d); g.moveTo(...v); g.lineTo(...f); g.stroke();
  }
  for (const [w, c] of [[6, "rgba(255,95,216,.5)"], [2.2, "#ffd0f4"]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(...s); g.lineTo(...f); g.lineTo(...d); g.stroke(); }
}
function panou(g) {
  umbra(g, 128, 80);
  // picioarele
  for (const x of [70, 180]) cilindru(g, x, 250, 10, 250, "#5a4d92", "#352d5c", "#1c1830");
  // panoul: rama cyan, fundalul întunecat, cu o grilă fină
  g.fillStyle = "#130f26"; g.fillRect(34, 150, 188, 130);
  g.save(); g.beginPath(); g.rect(34, 150, 188, 130); g.clip();
  g.strokeStyle = "rgba(95,242,255,.13)"; g.lineWidth = 1;
  for (let x = 40; x < 222; x += 12) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x, 280); g.stroke(); }
  for (let y = 156; y < 280; y += 12) { g.beginPath(); g.moveTo(34, y); g.lineTo(222, y); g.stroke(); }
  // săgețile înainte: două, roz, cu miezul deschis
  g.lineCap = "round"; g.lineJoin = "round";
  for (const dx of [0, 46]) for (const [w, c] of [[16, "rgba(255,95,216,.45)"], [8, "#ff5fd8"], [3, "#ffe0f7"]]) {
    g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(86 + dx, 178); g.lineTo(118 + dx, 215); g.lineTo(86 + dx, 252); g.stroke();
  }
  g.restore();
  for (const [w, c] of [[7, "rgba(95,242,255,.5)"], [2.5, "#dffcff"]]) { g.lineWidth = w; g.strokeStyle = c; g.strokeRect(34, 150, 188, 130); }
}
function cub(g) {
  umbra(g, 128, 60);
  // soclul: o coloană scurtă, cu o bandă aprinsă
  cilindru(g, 92, 360, 72, 140, "#5a4d92", "#352d5c", "#1a1630");
  g.fillStyle = lin(g, 86, 0, 170, 0, [[0, "#6c5cb0"], [1, "#2a2450"]]); g.fillRect(86, 352, 84, 12);
  g.fillStyle = "rgba(95,242,255,.8)"; g.fillRect(92, 420, 72, 3);
  // cubul, întors pe muchie, plutind
  const cx = 128, cy = 262, r = 62;
  const sus = [cx, cy - r], st = [cx - r * 0.87, cy - r * 0.5], dr = [cx + r * 0.87, cy - r * 0.5], mj = [cx, cy], jst = [cx - r * 0.87, cy + r * 0.5], jdr = [cx + r * 0.87, cy + r * 0.5], jos = [cx, cy + r];
  g.fillStyle = "#4b3c8a"; poli(g, [...sus, ...dr, ...mj, ...st]); g.fill();
  g.fillStyle = "#33296a"; poli(g, [...st, ...mj, ...jos, ...jst]); g.fill();
  g.fillStyle = "#1d1740"; poli(g, [...mj, ...dr, ...jdr, ...jos]); g.fill();
  g.lineJoin = "round";
  for (const [w, c] of [[6, "rgba(95,242,255,.5)"], [2.2, "#dffcff"]]) {
    g.lineWidth = w; g.strokeStyle = c;
    poli(g, [...sus, ...dr, ...jdr, ...jos, ...jst, ...st]); g.stroke();
    g.beginPath(); g.moveTo(...st); g.lineTo(...mj); g.lineTo(...dr); g.moveTo(...mj); g.lineTo(...jos); g.stroke();
  }
}

// ---------- dunele ----------
function cactus(g) {
  umbra(g, 128, 50);
  const corp = (x, y, l, h) => {
    g.fillStyle = lin(g, x, 0, x + l, 0, [[0, "#3d8a62"], [0.28, "#6cc08e"], [0.7, "#2f7552"], [1, "#1c4d36"]]);
    g.beginPath(); g.roundRect(x, y, l, h, l / 2); g.fill();
    // coastele: dungi verticale, mai întunecate
    g.strokeStyle = "rgba(20,60,40,.35)"; g.lineWidth = 1.4;
    for (let i = 1; i < 4; i++) { const xx = x + (l * i) / 4; g.beginPath(); g.moveTo(xx, y + l * 0.4); g.lineTo(xx, y + h - 4); g.stroke(); }
  };
  // brațele (cotul jos, apoi în sus), apoi trunchiul
  g.fillStyle = "#2f7552";
  corp(54, 200, 30, 130); corp(54, 300, 70, 30);
  corp(170, 150, 28, 120); corp(130, 240, 66, 28);
  corp(104, 96, 46, 410);
  // florile din vârf
  for (const [x, y] of [[127, 98], [69, 202], [184, 152]]) { g.fillStyle = rad(g, x, y, 0, 8, [[0, "#fff1f6"], [0.5, "#ff7fb0"], [1, "#d43f7c"]]); g.beginPath(); g.arc(x, y, 6.5, 0, 6.2832); g.fill(); }
}
function stanca(g) {
  umbra(g, 128, 100, 0.5);
  const r = noroc(11);
  // o coloană de piatră din straturi, mai îngustă la mijloc, cu o lespede deasupra
  const contur = [[70, 500], [62, 430], [76, 380], [70, 330], [86, 290], [80, 250], [94, 220], [60, 200], [70, 182], [126, 172], [196, 178], [204, 198], [170, 214], [180, 250], [172, 296], [186, 336], [178, 384], [192, 432], [188, 500]];
  g.save(); poli(g, contur.flat()); g.clip();
  for (let y = 170, i = 0; y < 505; y += 14 + r() * 16, i++) {
    const c = ["#c8743f", "#a85a33", "#d99159", "#b8653a", "#e0a36a"][i % 5];
    g.fillStyle = c; g.fillRect(40, y, 180, 32);
  }
  // lumina din stânga, umbra din dreapta
  g.fillStyle = lin(g, 50, 0, 210, 0, [[0, "rgba(255,230,190,.35)"], [0.45, "rgba(255,230,190,0)"], [0.6, "rgba(40,10,0,0)"], [1, "rgba(40,10,0,.55)"]]); g.fillRect(40, 160, 180, 350);
  // crăpături
  g.strokeStyle = "rgba(60,20,5,.4)"; g.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) { const x = 80 + r() * 100, y = 230 + r() * 250; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 14, y + 14 + r() * 20); g.stroke(); }
  g.restore();
  g.fillStyle = "rgba(255,240,210,.35)"; poli(g, [64, 186, 124, 176, 190, 181, 128, 184]); g.fill();
}
function obelisc(g) {
  umbra(g, 128, 64);
  // soclul în trepte
  g.fillStyle = lin(g, 70, 0, 186, 0, [[0, "#c79a68"], [0.5, "#a97c50"], [1, "#6f4e31"]]); g.fillRect(74, 470, 108, 32);
  g.fillStyle = lin(g, 84, 0, 172, 0, [[0, "#d6aa78"], [0.5, "#b4885b"], [1, "#7a5737"]]); g.fillRect(86, 446, 84, 26);
  // trupul, îngustat spre vârf; piramidionul
  g.fillStyle = lin(g, 96, 0, 160, 0, [[0, "#e0b888"], [0.45, "#c39566"], [1, "#7d5a39"]]);
  poli(g, [96, 448, 160, 448, 150, 84, 106, 84]); g.fill();
  g.fillStyle = lin(g, 106, 0, 150, 0, [[0, "#f1cf9f"], [0.5, "#d0a575"], [1, "#8a6442"]]); poli(g, [106, 86, 150, 86, 128, 44]); g.fill();
  g.fillStyle = "rgba(255,240,200,.35)"; poli(g, [106, 86, 128, 44, 118, 86]); g.fill();
  // semnul săpat: un ochi și un soare mic, aprinse
  const cy = 240;
  g.strokeStyle = "#5a3a1e"; g.lineWidth = 7; g.beginPath(); g.ellipse(128, cy, 17, 9, 0, 0, 6.2832); g.stroke();
  for (const [w, c] of [[5, "#ffb35c"], [2, "#fff0d0"]]) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(128, cy, 17, 9, 0, 0, 6.2832); g.stroke();
    g.beginPath(); g.arc(128, cy, 4, 0, 6.2832); g.stroke();
    g.beginPath(); g.moveTo(128, cy + 24); g.lineTo(128, cy + 54); g.moveTo(116, cy + 38); g.lineTo(140, cy + 38); g.stroke();
  }
  // rosturile pietrelor
  g.strokeStyle = "rgba(80,50,25,.35)"; g.lineWidth = 1.2;
  for (const y of [150, 330, 400]) { g.beginPath(); g.moveTo(98 + (448 - y) * 0.026, y); g.lineTo(158 - (448 - y) * 0.026, y); g.stroke(); }
}
function felinarD(g) {
  umbra(g, 100, 40);
  // stâlpul de lemn, cu noduri, și brațul
  g.fillStyle = lin(g, 92, 0, 110, 0, [[0, "#8a6040"], [0.35, "#a77a52"], [1, "#4e3420"]]); g.fillRect(92, 120, 18, 384);
  g.strokeStyle = "rgba(50,30,15,.45)"; g.lineWidth = 1.2;
  for (const y of [190, 260, 340, 420]) { g.beginPath(); g.moveTo(93, y); g.quadraticCurveTo(101, y + 6, 109, y); g.stroke(); }
  g.fillStyle = lin(g, 0, 120, 0, 134, [[0, "#a77a52"], [1, "#5e4028"]]); g.fillRect(84, 122, 100, 12);
  // panglicile
  g.fillStyle = "#d8573f"; poli(g, [110, 134, 118, 134, 124, 190, 112, 182]); g.fill();
  g.fillStyle = "#e9b44c"; poli(g, [96, 134, 104, 134, 98, 176, 90, 168]); g.fill();
  // lanțul și felinarul: rama de metal, sticla caldă
  g.strokeStyle = "#3b2c22"; g.lineWidth = 2; g.beginPath(); g.moveTo(169, 134); g.lineTo(169, 150); g.stroke();
  g.fillStyle = "#3b2c22"; poli(g, [154, 150, 184, 150, 192, 162, 146, 162]); g.fill();
  g.fillStyle = rad(g, 169, 186, 2, 26, [[0, "#fff4d0"], [0.45, "#ffc56b"], [1, "#d9822e"]]); g.fillRect(150, 162, 38, 44);
  g.strokeStyle = "#3b2c22"; g.lineWidth = 3; g.strokeRect(150, 162, 38, 44); g.beginPath(); g.moveTo(169, 162); g.lineTo(169, 206); g.stroke();
  g.fillStyle = "#3b2c22"; poli(g, [146, 206, 192, 206, 184, 214, 154, 214]); g.fill();
}

// ---------- cristalele ----------
/* O prismă de cristal: două fețe și vârful, cu lumina dinăuntru mai tare la mijloc. */
function prisma(g, x, y, l, h, ung, deschis = 1) {
  g.save(); g.translate(x, y); g.rotate(ung);
  const v = h * 0.22;
  g.fillStyle = lin(g, -l / 2, 0, 0, 0, [[0, `rgba(${200 * deschis | 0},170,255,1)`], [1, "#8d62e8"]]); poli(g, [-l / 2, 0, 0, 0, 0, -h - v * 0.2, -l / 2, -h + v]); g.fill();
  g.fillStyle = lin(g, 0, 0, l / 2, 0, [[0, "#5f3cc4"], [1, "#3a2380"]]); poli(g, [0, 0, l / 2, 0, l / 2, -h + v, 0, -h - v * 0.2]); g.fill();
  g.fillStyle = "#e9d8ff"; poli(g, [-l / 2, -h + v, 0, -h - v * 0.2, -l * 0.05, -h - v, -l * 0.3, -h - v * 0.25]); g.fill();
  g.fillStyle = "#a27cf0"; poli(g, [0, -h - v * 0.2, l / 2, -h + v, l * 0.2, -h - v * 0.3, -l * 0.05, -h - v]); g.fill();
  // muchia din mijloc, aprinsă, și lumina dinăuntru
  g.strokeStyle = "rgba(245,230,255,.85)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -h - v * 0.2); g.stroke();
  g.fillStyle = lin(g, 0, 0, 0, -h, [[0, "rgba(255,220,255,.45)"], [0.5, "rgba(255,220,255,.1)"], [1, "rgba(255,220,255,0)"]]); poli(g, [-l * 0.3, 0, l * 0.2, 0, 0, -h * 0.8]); g.fill();
  g.restore();
}
function ciorchine(g) {
  umbra(g, 128, 96, 0.5);
  // piatra de jos
  g.fillStyle = lin(g, 50, 0, 210, 0, [[0, "#5a4c80"], [0.5, "#3e3360"], [1, "#221c3a"]]);
  g.beginPath(); g.moveTo(44, 504); g.quadraticCurveTo(60, 452, 120, 446); g.quadraticCurveTo(196, 444, 214, 504); g.fill();
  prisma(g, 92, 470, 34, 110, -0.42, 0.9);
  prisma(g, 170, 474, 36, 140, 0.36, 0.9);
  prisma(g, 108, 480, 44, 250, -0.1, 1.1);
  prisma(g, 150, 486, 40, 190, 0.14, 1);
  prisma(g, 66, 494, 22, 60, -0.8, 0.85);
  prisma(g, 196, 496, 22, 70, 0.75, 0.85);
}
function ciuperci(g) {
  umbra(g, 128, 92);
  const ciup = (x, y, r, h, c0, c1, s) => {
    // piciorul, ușor curbat
    g.fillStyle = lin(g, x - r * 0.22, 0, x + r * 0.22, 0, [[0, "#d8d0f0"], [0.4, "#f4efff"], [1, "#9d93c0"]]);
    g.beginPath(); g.moveTo(x - r * 0.2, CH - 10); g.quadraticCurveTo(x - r * 0.3 + s, y + h * 0.5, x - r * 0.16 + s, y); g.lineTo(x + r * 0.16 + s, y); g.quadraticCurveTo(x + r * 0.3 + s, y + h * 0.5, x + r * 0.2, CH - 10); g.fill();
    // pălăria: un dom, cu margine întoarsă
    g.fillStyle = rad(g, x + s - r * 0.35, y - r * 0.55, r * 0.1, r * 1.25, [[0, c0], [0.7, c1], [1, "#3a1f6e"]]);
    g.beginPath(); g.moveTo(x + s - r, y + 2); g.bezierCurveTo(x + s - r, y - r * 1.15, x + s + r, y - r * 1.15, x + s + r, y + 2); g.quadraticCurveTo(x + s, y - r * 0.15, x + s - r, y + 2); g.fill();
    // petele care lucesc
    for (const [dx, dy, rr] of [[-0.45, -0.45, 0.12], [0.1, -0.7, 0.1], [0.5, -0.35, 0.09], [-0.1, -0.3, 0.07]]) {
      g.fillStyle = rad(g, x + s + dx * r, y + dy * r, 0, rr * r * 1.6, [[0, "#ffffff"], [0.4, "#bff9ff"], [1, "rgba(127,243,255,0)"]]);
      g.beginPath(); g.arc(x + s + dx * r, y + dy * r, rr * r * 1.6, 0, 6.2832); g.fill();
    }
  };
  ciup(170, 386, 34, 120, "#ffb0f0", "#c05ad8", 6);
  ciup(92, 336, 48, 170, "#d8a8ff", "#8a4fe0", -8);
  ciup(140, 446, 22, 60, "#a8f4ff", "#4fa8e0", 3);
}
function lampaC(g) {
  umbra(g, 128, 56);
  // soclul de piatră, cu rune aprinse
  g.fillStyle = lin(g, 90, 0, 166, 0, [[0, "#6a5e8e"], [0.45, "#4c4270"], [1, "#272040"]]);
  poli(g, [94, 504, 162, 504, 152, 400, 104, 400]); g.fill();
  g.fillStyle = lin(g, 84, 0, 172, 0, [[0, "#7a6ea0"], [1, "#2e2650"]]); g.fillRect(86, 390, 84, 14);
  g.strokeStyle = "#d78bff"; g.lineWidth = 2;
  for (const [x, y] of [[112, 430], [128, 452], [144, 430]]) { g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x, y + 8); g.moveTo(x - 5, y - 2); g.lineTo(x + 5, y + 4); g.stroke(); }
  // cristalul care plutește: două piramide lipite, cu fețe
  const cx = 128, cy = 300, l = 44, s = 92, j = 70;
  g.fillStyle = "#e2ccff"; poli(g, [cx, cy - s, cx - l, cy, cx - l * 0.1, cy]); g.fill();
  g.fillStyle = "#a87ef2"; poli(g, [cx, cy - s, cx - l * 0.1, cy, cx + l, cy]); g.fill();
  g.fillStyle = "#7f55d8"; poli(g, [cx - l, cy, cx - l * 0.1, cy, cx, cy + j]); g.fill();
  g.fillStyle = "#4a2c98"; poli(g, [cx - l * 0.1, cy, cx + l, cy, cx, cy + j]); g.fill();
  g.strokeStyle = "rgba(250,240,255,.9)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - l, cy); g.lineTo(cx + l, cy); g.moveTo(cx, cy - s); g.lineTo(cx - l * 0.1, cy); g.lineTo(cx, cy + j); g.stroke();
  // cercuri de lumină în jur (rune care se rotesc)
  g.strokeStyle = "rgba(215,139,255,.65)"; g.lineWidth = 2; g.setLineDash([10, 8]);
  g.beginPath(); g.ellipse(cx, cy + 6, 70, 14, 0, 0, 6.2832); g.stroke(); g.setLineDash([]);
}
function ac(g) {
  umbra(g, 140, 70, 0.5);
  g.fillStyle = lin(g, 70, 0, 220, 0, [[0, "#5a4c80"], [1, "#221c3a"]]);
  g.beginPath(); g.moveTo(74, 504); g.quadraticCurveTo(96, 462, 140, 460); g.quadraticCurveTo(196, 462, 214, 504); g.fill();
  prisma(g, 136, 486, 52, 380, 0.04, 1.15);
  prisma(g, 104, 492, 22, 90, -0.4, 0.9);
  prisma(g, 178, 494, 26, 120, 0.45, 0.9);
}

// ---------- orașul în ruine ----------
function coloana(g) {
  umbra(g, 128, 86);
  const r = noroc(5);
  // baza și trunchiul cu caneluri, rupt sus
  g.fillStyle = lin(g, 70, 0, 186, 0, [[0, "#cfc4b6"], [0.4, "#b3a796"], [1, "#6e6458"]]); g.fillRect(72, 468, 112, 34);
  g.fillStyle = lin(g, 80, 0, 176, 0, [[0, "#d8cebf"], [0.4, "#bcb09f"], [1, "#776c5f"]]); g.fillRect(82, 448, 92, 22);
  const rupt = [92, 448, 92, 170, 100, 152, 110, 166, 118, 130, 130, 150, 140, 122, 150, 158, 158, 144, 164, 172, 164, 448];
  g.save(); poli(g, rupt); g.clip();
  g.fillStyle = lin(g, 92, 0, 164, 0, [[0, "#e2d8c8"], [0.35, "#c8bcaa"], [0.8, "#8f8474"], [1, "#6a6054"]]); g.fillRect(90, 110, 76, 340);
  for (let i = 0; i < 6; i++) { const x = 96 + i * 12; g.fillStyle = lin(g, x, 0, x + 12, 0, [[0, "rgba(60,50,40,.28)"], [0.5, "rgba(255,250,240,.12)"], [1, "rgba(60,50,40,.28)"]]); g.fillRect(x, 110, 12, 340); }
  // mușchi și pete
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${70 + r() * 30 | 0},${90 + r() * 40 | 0},50,${0.2 + r() * 0.25})`; g.beginPath(); g.arc(92 + r() * 72, 380 + r() * 70, 2 + r() * 5, 0, 6.2832); g.fill(); }
  g.restore();
  // bucăți căzute
  for (const [x, y, l, h, a] of [[176, 486, 34, 18, 0.3], [40, 490, 26, 14, -0.2], [196, 470, 16, 12, 0.8]]) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = lin(g, -l / 2, 0, l / 2, 0, [[0, "#cfc4b6"], [1, "#6e6458"]]); g.fillRect(-l / 2, -h / 2, l, h); g.restore();
  }
}
function felinarO(g) {
  umbra(g, 100, 42);
  // stâlpul de fier, cu talpa ornată
  g.fillStyle = lin(g, 76, 0, 124, 0, [[0, "#4a4f5c"], [0.4, "#6c7282"], [1, "#22252e"]]);
  poli(g, [78, 504, 122, 504, 114, 470, 108, 452, 92, 452, 86, 470]); g.fill();
  cilindru(g, 94, 90, 12, 364, "#6c7282", "#3e424e", "#1d2028");
  for (const y of [452, 300, 150]) { g.fillStyle = "#555b6a"; g.fillRect(90, y - 6, 20, 8); }
  // brațul curbat, cu o volută
  g.strokeStyle = "#3e424e"; g.lineWidth = 7; g.lineCap = "round";
  g.beginPath(); g.moveTo(100, 100); g.bezierCurveTo(118, 64, 168, 60, 178, 84); g.stroke();
  g.lineWidth = 3.5; g.beginPath(); g.arc(130, 92, 12, 3.6, 7.6); g.stroke();
  // felinarul atârnat: capacul, sticla caldă, baza
  g.fillStyle = "#2c2f38"; poli(g, [160, 96, 196, 96, 188, 84, 168, 84]); g.fill();
  g.fillStyle = rad(g, 178, 112, 2, 24, [[0, "#fff6dc"], [0.5, "#ffd27a"], [1, "#c98a34"]]); poli(g, [162, 96, 194, 96, 190, 132, 166, 132]); g.fill();
  g.strokeStyle = "#2c2f38"; g.lineWidth = 2.5; poli(g, [162, 96, 194, 96, 190, 132, 166, 132]); g.stroke();
  g.beginPath(); g.moveTo(178, 96); g.lineTo(178, 132); g.stroke();
  g.fillStyle = "#2c2f38"; poli(g, [164, 132, 192, 132, 184, 140, 172, 140]); g.fill();
}
function arc(g) {
  umbra(g, 128, 112, 0.45);
  const r = noroc(9);
  const piatra = (x, y, l, h) => {
    g.fillStyle = lin(g, x, y, x + l, y + h, [[0, "#d2c6b4"], [0.5, "#b2a592"], [1, "#7a6e60"]]); g.fillRect(x, y, l, h);
    g.strokeStyle = "rgba(60,50,40,.45)"; g.lineWidth = 1.5; g.strokeRect(x + 0.5, y + 0.5, l - 1, h - 1);
  };
  // stâlpul din stânga, întreg, și arcul care pornește din el (rupt după vârf); stâlpul din dreapta, rupt
  for (let y = 470; y > 240; y -= 34) piatra(34, y, 50, 32);
  for (let y = 470; y > 340; y -= 34) piatra(172, y, 50, 32);
  const cx = 128, cy = 266, R0 = 44, R1 = 94, n = 11;
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI - (i * Math.PI) / n, a1 = a0 - Math.PI / n;
    g.beginPath(); g.moveTo(cx + Math.cos(a0) * R0, cy - Math.sin(a0) * R0); g.lineTo(cx + Math.cos(a0) * R1, cy - Math.sin(a0) * R1); g.lineTo(cx + Math.cos(a1) * R1, cy - Math.sin(a1) * R1); g.lineTo(cx + Math.cos(a1) * R0, cy - Math.sin(a1) * R0); g.closePath();
    g.fillStyle = lin(g, cx - R1, cy - R1, cx + R1 * 0.4, cy, [[0, "#d2c6b4"], [1, "#8a7e6e"]]); g.fill(); g.strokeStyle = "rgba(60,50,40,.45)"; g.lineWidth = 1.5; g.stroke();
  }
  // stâlpul din dreapta: rupt, cu bucăți căzute
  g.fillStyle = "#8a7e6e"; poli(g, [172, 369, 172, 356, 184, 344, 198, 354, 210, 336, 222, 352, 222, 369]); g.fill();
  for (const [x, y, l, h, a] of [[150, 488, 36, 22, 0.4], [206, 492, 28, 16, -0.5], [112, 494, 20, 12, 0.2]]) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = lin(g, -l / 2, 0, l / 2, 0, [[0, "#cfc4b6"], [1, "#6e6458"]]); g.fillRect(-l / 2, -h / 2, l, h); g.restore();
  }
  // iederă pe stâlpul din stânga
  for (let i = 0; i < 70; i++) { const y = 250 + r() * 240, x = 38 + r() * 40 + (y - 250) * 0.02; g.fillStyle = `rgba(${40 + r() * 30 | 0},${100 + r() * 50 | 0},${50 + r() * 20 | 0},.85)`; g.beginPath(); g.ellipse(x, y, 4 + r() * 3, 2.5 + r() * 2, r() * 3, 0, 6.2832); g.fill(); }
}
function zid(g) {
  umbra(g, 128, 120, 0.4);
  const r = noroc(3);
  // conturul rupt al zidului și fereastra arcuită (golul se vede prin el)
  const sus = [20, 504, 20, 250, 40, 236, 54, 258, 76, 220, 98, 232, 122, 196, 146, 214, 168, 190, 190, 226, 212, 214, 236, 262, 236, 504];
  g.save(); poli(g, sus); g.clip();
  for (let y = 504, rnd = 0; y > 180; y -= 22, rnd++) for (let x = 20 - (rnd % 2) * 18; x < 240; x += 36) {
    const v = r();
    g.fillStyle = v < 0.06 ? "#3a332c" : `rgb(${150 + v * 40 | 0},${132 + v * 36 | 0},${112 + v * 30 | 0})`;
    g.fillRect(x + 1, y - 21, 34, 20);
  }
  g.fillStyle = lin(g, 20, 0, 236, 0, [[0, "rgba(255,240,220,.18)"], [0.5, "rgba(0,0,0,0)"], [1, "rgba(20,10,0,.45)"]]); g.fillRect(20, 180, 216, 330);
  g.restore();
  // fereastra: golul (transparent), cu umbra din grosimea zidului
  g.save(); g.globalCompositeOperation = "destination-out";
  g.beginPath(); g.moveTo(104, 420); g.lineTo(104, 330); g.arc(132, 330, 28, Math.PI, 0); g.lineTo(160, 420); g.closePath(); g.fill(); g.restore();
  g.fillStyle = "rgba(40,30,20,.55)"; g.beginPath(); g.moveTo(104, 420); g.lineTo(104, 330); g.arc(132, 330, 28, Math.PI, 0); g.lineTo(160, 420); g.lineTo(154, 420); g.lineTo(154, 330); g.arc(132, 332, 22, 0, Math.PI, true); g.lineTo(110, 420); g.closePath(); g.fill();
  // iederă
  for (let i = 0; i < 60; i++) { const x = 170 + r() * 60, y = 220 + r() * 160; g.fillStyle = `rgba(${40 + r() * 30 | 0},${100 + r() * 50 | 0},${50 + r() * 20 | 0},.85)`; g.beginPath(); g.ellipse(x, y, 4 + r() * 3, 2.5 + r() * 2, r() * 3, 0, 6.2832); g.fill(); }
}

// ---------- oceanul ----------
function geamandura(g) {
  spuma(g, 128, 70);
  // corpul: un con roșu cu dungi albe, partea din apă mai întunecată
  const corp = [80, 492, 176, 492, 158, 330, 98, 330];
  g.save(); poli(g, corp); g.clip();
  g.fillStyle = lin(g, 80, 0, 176, 0, [[0, "#e46a5c"], [0.35, "#d8453a"], [1, "#7a1f1a"]]); g.fillRect(70, 320, 120, 180);
  g.fillStyle = lin(g, 80, 0, 176, 0, [[0, "#ffffff"], [0.35, "#eeeae2"], [1, "#9a958c"]]); g.fillRect(70, 386, 120, 34);
  g.fillStyle = "rgba(10,30,50,.4)"; g.fillRect(70, 470, 120, 30);
  g.restore();
  // turnulețul de zăbrele și becul
  g.strokeStyle = "#3a3f4a"; g.lineWidth = 4; g.lineCap = "round";
  g.beginPath(); g.moveTo(104, 330); g.lineTo(118, 84); g.moveTo(152, 330); g.lineTo(138, 84); g.stroke();
  g.lineWidth = 2; for (let y = 300; y > 100; y -= 44) { g.beginPath(); g.moveTo(105 + (330 - y) * 0.055, y); g.lineTo(151 - (330 - y) * 0.055, y - 40); g.moveTo(151 - (330 - y) * 0.055, y); g.lineTo(105 + (330 - y) * 0.055, y - 40); g.stroke(); }
  g.fillStyle = "#2a2e38"; g.fillRect(110, 74, 36, 12);
  g.fillStyle = rad(g, 128, 64, 0, 14, [[0, "#ffffff"], [0.4, "#ffb0a8"], [1, "#d8453a"]]); g.beginPath(); g.arc(128, 64, 11, 0, 6.2832); g.fill();
  g.fillStyle = "#2a2e38"; g.fillRect(118, 48, 20, 6);
}
function stalpi(g) {
  spuma(g, 128, 104);
  const par = (x, y, l, a, c) => {
    g.save(); g.translate(x, CH - 12); g.rotate(a);
    g.fillStyle = lin(g, -l / 2, 0, l / 2, 0, [[0, "#8a6a50"], [0.35, "#a5876a"], [1, "#4a3628"]]); g.fillRect(-l / 2, -(CH - 12 - y), l, CH - 12 - y);
    g.fillStyle = "#c2a688"; g.beginPath(); g.ellipse(0, -(CH - 12 - y), l / 2, l / 6, 0, 0, 6.2832); g.fill();
    g.fillStyle = "rgba(20,50,60,.45)"; g.fillRect(-l / 2, -30, l, 30);                   // partea udă, de jos
    g.restore(); return c;
  };
  par(66, 250, 26, -0.05); par(128, 196, 30, 0.02); par(194, 290, 24, 0.07);
  // frânghia, atârnată între stâlpi
  g.strokeStyle = "#d8c8a8"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(68, 280); g.quadraticCurveTo(98, 320, 128, 230); g.quadraticCurveTo(162, 320, 192, 310); g.stroke();
  // un pescăruș pe stâlpul din mijloc
  g.fillStyle = "#f4f2ee"; g.beginPath(); g.ellipse(128, 184, 13, 8, 0, 0, 6.2832); g.fill();
  g.beginPath(); g.arc(138, 174, 6, 0, 6.2832); g.fill();
  g.fillStyle = "#8a8f9a"; poli(g, [116, 182, 124, 176, 132, 186]); g.fill();
  g.fillStyle = "#f2b33a"; poli(g, [143, 173, 151, 175, 143, 177]); g.fill();
  g.fillStyle = "#222"; g.beginPath(); g.arc(139.5, 172.5, 1.3, 0, 6.2832); g.fill();
}
function marcaj(g) {
  spuma(g, 128, 44);
  // stâlpul verde, cu inele albe, și semnul triunghiular
  cilindru(g, 118, 70, 20, 430, "#4fbf78", "#2c8a52", "#145030");
  g.fillStyle = "#eeeae2"; for (const y of [180, 300, 420]) g.fillRect(118, y, 20, 10);
  g.fillStyle = "rgba(10,30,50,.4)"; g.fillRect(118, 470, 20, 32);
  g.fillStyle = lin(g, 84, 0, 172, 0, [[0, "#5fd88a"], [1, "#1f7a44"]]); poli(g, [128, 92, 172, 168, 84, 168]); g.fill();
  g.strokeStyle = "#eeeae2"; g.lineWidth = 4; poli(g, [128, 100, 164, 162, 92, 162]); g.stroke();
  // becul
  g.fillStyle = "#2a2e38"; g.fillRect(116, 44, 24, 26);
  g.fillStyle = rad(g, 128, 36, 0, 12, [[0, "#ffffff"], [0.4, "#b8ffcc"], [1, "#2fd46a"]]); g.beginPath(); g.arc(128, 36, 10, 0, 6.2832); g.fill();
}
function stancaM(g) {
  spuma(g, 128, 112);
  const r = noroc(17);
  // stânca: conturul, umplut întunecat; peste el, fețe colțuroase: sus și în stânga luminate, în dreapta în umbră
  const contur = [24, 498, 34, 446, 58, 404, 92, 372, 110, 336, 140, 322, 166, 336, 178, 360, 204, 384, 222, 430, 234, 498];
  g.fillStyle = lin(g, 0, 320, 0, 500, [[0, "#4a5060"], [1, "#22262f"]]); poli(g, contur); g.fill();
  g.save(); poli(g, contur); g.clip();
  for (const [p, c] of [
    [[34, 446, 58, 404, 92, 372, 104, 420, 70, 470], "rgba(150,165,190,.45)"],
    [[92, 372, 110, 336, 140, 322, 132, 372, 104, 420], "rgba(185,200,225,.5)"],
    [[140, 322, 166, 336, 178, 360, 150, 392, 132, 372], "rgba(110,120,140,.35)"],
    [[178, 360, 204, 384, 222, 430, 186, 446, 150, 392], "rgba(10,12,20,.35)"],
    [[104, 420, 132, 372, 150, 392, 186, 446, 140, 470], "rgba(60,66,82,.3)"],
  ]) { g.fillStyle = c; poli(g, p); g.fill(); }
  g.restore();
  // luciul ud, sus pe stânga, și crăpăturile
  g.fillStyle = "rgba(220,235,255,.2)"; poli(g, [62, 408, 94, 376, 112, 344, 104, 372, 76, 404]); g.fill();
  g.strokeStyle = "rgba(15,18,26,.5)"; g.lineWidth = 1.5;
  for (const [x, y, dx, dy] of [[120, 350, -6, 40], [160, 360, 8, 36], [90, 410, 12, 30], [190, 410, -4, 40]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); }
  // scoicile de jos, unde bate apa
  for (let i = 0; i < 40; i++) { const x = 34 + r() * 190, y = 452 + r() * 34; g.fillStyle = `rgba(${200 + r() * 40 | 0},${200 + r() * 30 | 0},${190 + r() * 30 | 0},${0.35 + r() * 0.3})`; g.beginPath(); g.arc(x, y, 1.5 + r() * 2.5, 0, 6.2832); g.fill(); }
  g.fillStyle = "rgba(10,30,50,.45)"; g.fillRect(20, 480, 220, 22);
  // două păsări pe vârf
  for (const [x, y] of [[132, 316], [154, 326]]) {
    g.fillStyle = "#f4f2ee"; g.beginPath(); g.ellipse(x, y, 9, 6, 0, 0, 6.2832); g.fill(); g.beginPath(); g.arc(x + 7, y - 7, 4.5, 0, 6.2832); g.fill();
    g.fillStyle = "#8a8f9a"; poli(g, [x - 9, y - 1, x - 2, y - 5, x + 2, y + 2]); g.fill();
    g.fillStyle = "#f2b33a"; poli(g, [x + 11, y - 8, x + 16, y - 7, x + 11, y - 6]); g.fill();
  }
}

// ---------- insulele ----------
/* O bucată de pământ care plutește: iarba sus, piatra în con, rădăcini care atârnă. */
function bulgare(g, cx, cy, l, h, sem) {
  const r = noroc(sem);
  g.fillStyle = lin(g, cx - l, 0, cx + l, 0, [[0, "#7a7398"], [0.4, "#5d5a7a"], [1, "#2e2c44"]]);
  g.beginPath(); g.moveTo(cx - l, cy); g.bezierCurveTo(cx - l * 0.8, cy + h * 0.5, cx - l * 0.25, cy + h * 0.9, cx + l * 0.05, cy + h); g.bezierCurveTo(cx + l * 0.3, cy + h * 0.8, cx + l * 0.85, cy + h * 0.45, cx + l, cy); g.closePath(); g.fill();
  // straturi de piatră
  g.strokeStyle = "rgba(30,28,50,.35)"; g.lineWidth = 1.5;
  for (let i = 1; i < 4; i++) { const y = cy + (h * i) / 4.5; g.beginPath(); g.moveTo(cx - l * (1 - i * 0.2), y); g.quadraticCurveTo(cx, y + 6, cx + l * (1 - i * 0.2), y - 2); g.stroke(); }
  // rădăcini
  g.strokeStyle = "#4a3b5a"; g.lineWidth = 2; g.lineCap = "round";
  for (let i = 0; i < 5; i++) { const x = cx - l * 0.6 + r() * l * 1.2, y = cy + h * (0.4 + r() * 0.3); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 20, y + 20, x + (r() - 0.5) * 14, y + 30 + r() * 30); g.stroke(); }
  // iarba de sus, cu marginea zimțată
  g.fillStyle = lin(g, 0, cy - 12, 0, cy + 10, [[0, "#8ff0a0"], [1, "#3fa868"]]);
  g.beginPath(); g.moveTo(cx - l - 4, cy + 4);
  for (let x = cx - l - 4; x <= cx + l + 4; x += 6) g.lineTo(x, cy - 6 - r() * 8);
  g.lineTo(cx + l + 4, cy + 6); g.quadraticCurveTo(cx, cy + 14, cx - l - 4, cy + 4); g.fill();
}
function plutitor(g) {
  bulgare(g, 128, 300, 92, 170, 21);
  // câteva flori și pietricele pe iarbă
  for (const [x, c] of [[90, "#ffe48a"], [150, "#ff9ad0"], [176, "#ffe48a"]]) { g.fillStyle = c; g.beginPath(); g.arc(x, 290, 4, 0, 6.2832); g.fill(); }
}
function copac(g) {
  bulgare(g, 128, 330, 84, 150, 33);
  // trunchiul, ușor strâmb
  g.fillStyle = lin(g, 116, 0, 142, 0, [[0, "#8a6a58"], [0.4, "#a88770"], [1, "#4e3a30"]]);
  g.beginPath(); g.moveTo(114, 330); g.quadraticCurveTo(122, 260, 112, 200); g.lineTo(136, 200); g.quadraticCurveTo(134, 270, 144, 330); g.fill();
  // coroana: bulgări de frunze, luminați din stânga sus
  for (const [x, y, rr] of [[96, 190, 46], [160, 180, 50], [128, 142, 56], [104, 128, 38], [156, 124, 40]]) {
    g.fillStyle = rad(g, x - rr * 0.35, y - rr * 0.4, rr * 0.1, rr * 1.1, [[0, "#b6f5a0"], [0.55, "#5cc276"], [1, "#2b7a52"]]);
    g.beginPath(); g.arc(x, y, rr, 0, 6.2832); g.fill();
  }
  // fructe care lucesc
  for (const [x, y] of [[110, 214], [154, 186], [132, 120]]) { g.fillStyle = rad(g, x, y, 0, 7, [[0, "#ffffff"], [0.5, "#f6ffb0"], [1, "#d8e86a"]]); g.beginPath(); g.arc(x, y, 6, 0, 6.2832); g.fill(); }
}
function felinarI(g) {
  bulgare(g, 110, 420, 56, 80, 45);
  // prăjina de bambus, arcuită, cu noduri
  g.strokeStyle = "#9ab86a"; g.lineWidth = 9; g.lineCap = "round";
  g.beginPath(); g.moveTo(104, 420); g.bezierCurveTo(96, 300, 110, 150, 186, 120); g.stroke();
  g.strokeStyle = "#6a8a48"; g.lineWidth = 3;
  for (const t of [0.2, 0.42, 0.62, 0.8]) {
    const x = (1 - t) ** 3 * 104 + 3 * (1 - t) ** 2 * t * 96 + 3 * (1 - t) * t * t * 110 + t ** 3 * 186, y = (1 - t) ** 3 * 420 + 3 * (1 - t) ** 2 * t * 300 + 3 * (1 - t) * t * t * 150 + t ** 3 * 120;
    g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.stroke();
  }
  // felinarul de hârtie
  g.strokeStyle = "#3a3048"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(184, 122); g.lineTo(184, 128); g.stroke();
  g.fillStyle = rad(g, 180, 150, 2, 30, [[0, "#f8ffe0"], [0.5, "#c8ff9a"], [1, "#6ac85a"]]);
  g.beginPath(); g.ellipse(184, 152, 20, 26, 0, 0, 6.2832); g.fill();
  g.strokeStyle = "rgba(60,90,40,.5)"; g.lineWidth = 1.2; for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.ellipse(184, 152, 20 * Math.abs(Math.cos(k * 1.4)), 26, 0, 0, 6.2832); g.stroke(); }
  g.fillStyle = "#3a3048"; g.fillRect(176, 124, 16, 5); g.fillRect(178, 176, 12, 5);
  g.strokeStyle = "#e86a8a"; g.lineWidth = 2; g.beginPath(); g.moveTo(184, 181); g.lineTo(182, 204); g.stroke();
}
function pastai(g) {
  bulgare(g, 128, 410, 70, 90, 57);
  // tulpinile curbate, cu păstăile care lucesc la capăt
  const tulpina = (x0, x1, y1, c) => {
    g.strokeStyle = "#5a9a72"; g.lineWidth = 5; g.lineCap = "round";
    g.beginPath(); g.moveTo(x0, 410); g.quadraticCurveTo(x0 + (x1 - x0) * 0.2, y1 + 80, x1, y1 + 14); g.stroke();
    g.fillStyle = rad(g, x1 - 4, y1 - 4, 1, 22, [[0, "#ffffff"], [0.45, c], [1, "#2a8a6a"]]);
    g.beginPath(); g.ellipse(x1, y1, 15, 20, 0, 0, 6.2832); g.fill();
    g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x1, y1 - 18); g.lineTo(x1, y1 + 18); g.stroke();
  };
  tulpina(110, 76, 190, "#9affd8"); tulpina(126, 140, 138, "#b6ff9a"); tulpina(140, 190, 220, "#9affd8"); tulpina(120, 106, 280, "#b6ff9a");
  // frunze la bază
  for (const [x, a] of [[100, -0.9], [150, 0.8], [126, -0.2]]) { g.save(); g.translate(x, 404); g.rotate(a); g.fillStyle = lin(g, 0, 0, 0, -40, [[0, "#3f8a5e"], [1, "#8fe8a8"]]); g.beginPath(); g.ellipse(0, -22, 9, 26, 0, 0, 6.2832); g.fill(); g.restore(); }
}

// ---------- reperele ----------
function statuia(g) {
  umbra(g, 128, 120, 0.55);
  // soclul în trepte, cu o bandă de inscripție aprinsă
  g.fillStyle = lin(g, 20, 0, 236, 0, [[0, "#9aa0b4"], [0.45, "#7c8296"], [1, "#3c4050"]]); g.fillRect(24, 476, 208, 28);
  g.fillStyle = lin(g, 40, 0, 216, 0, [[0, "#a6acc0"], [0.45, "#878da2"], [1, "#454a5a"]]); g.fillRect(44, 400, 168, 78);
  g.fillStyle = lin(g, 52, 0, 204, 0, [[0, "#b2b8cc"], [0.45, "#9298ac"], [1, "#4c5162"]]); g.fillRect(56, 384, 144, 18);
  g.fillStyle = "#2a2d38"; g.fillRect(64, 428, 128, 16);
  g.fillStyle = "#ffd27a"; for (let x = 70; x < 186; x += 9) g.fillRect(x, 433, 5, 6);
  // trupul: o mantie care cade în falduri, lărgită jos; brațele ridicate, în mâneci largi, țin o carte deschisă deasupra capului
  const piatra = (x0, x1) => lin(g, x0, 0, x1, 0, [[0, "#dfe3ee"], [0.3, "#bcc2d2"], [0.72, "#80869a"], [1, "#575c6e"]]);
  g.fillStyle = piatra(70, 186);
  g.beginPath(); g.moveTo(70, 384); g.bezierCurveTo(76, 330, 88, 262, 96, 214); g.bezierCurveTo(100, 196, 110, 188, 128, 188); g.bezierCurveTo(146, 188, 156, 196, 160, 214); g.bezierCurveTo(168, 262, 180, 330, 186, 384); g.closePath(); g.fill();
  // faldurile: linii de umbră și de lumină, care se lărgesc spre poale
  for (const [x0, x1, c] of [[110, 92, "rgba(60,64,80,.4)"], [122, 116, "rgba(255,255,255,.18)"], [136, 142, "rgba(60,64,80,.4)"], [150, 166, "rgba(60,64,80,.45)"], [102, 82, "rgba(255,255,255,.14)"]]) {
    g.strokeStyle = c; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0 + (128 - x0) * 0.2, 214); g.quadraticCurveTo(x0, 300, x1, 382); g.stroke();
  }
  g.fillStyle = "rgba(40,44,58,.35)"; g.beginPath(); g.moveTo(70, 384); g.quadraticCurveTo(128, 370, 186, 384); g.lineTo(186, 386); g.lineTo(70, 386); g.fill();
  // brațele, în mâneci care cad spre umeri
  const brat = (sg) => {
    const x = (v) => 128 + sg * v;
    g.fillStyle = piatra(sg < 0 ? 84 : 120, sg < 0 ? 136 : 172);
    g.beginPath(); g.moveTo(x(18), 196); g.bezierCurveTo(x(40), 180, x(44), 140, x(38), 112); g.lineTo(x(30), 84); g.lineTo(x(18), 86); g.bezierCurveTo(x(22), 112, x(20), 140, x(10), 168); g.closePath(); g.fill();
    // mâneca: un fald larg sub cot
    g.fillStyle = sg < 0 ? "rgba(255,255,255,.12)" : "rgba(50,54,70,.3)";
    g.beginPath(); g.moveTo(x(40), 150); g.quadraticCurveTo(x(50), 176, x(34), 198); g.lineTo(x(24), 190); g.quadraticCurveTo(x(36), 172, x(36), 150); g.fill();
    // mâna
    g.fillStyle = "#c8cede"; g.beginPath(); g.ellipse(x(24), 84, 7, 9, 0, 0, 6.2832); g.fill();
  };
  brat(-1); brat(1);
  // umerii și gâtul
  g.fillStyle = piatra(96, 160); g.beginPath(); g.ellipse(128, 196, 34, 13, 0, 0, 6.2832); g.fill();
  g.fillStyle = "#a8aec0"; g.fillRect(122, 168, 12, 22);
  // capul: fața ușor întoarsă spre lumină, părul strâns
  g.fillStyle = rad(g, 122, 150, 2, 22, [[0, "#e6e9f2"], [0.6, "#aeb4c6"], [1, "#6e7488"]]); g.beginPath(); g.ellipse(128, 152, 14, 17, 0, 0, 6.2832); g.fill();
  g.fillStyle = "#8a90a4"; g.beginPath(); g.ellipse(129, 142, 15, 10, 0, 3.3, 6.2); g.fill();
  g.beginPath(); g.ellipse(140, 150, 6, 9, 0.3, 0, 6.2832); g.fill();
  g.fillStyle = "rgba(60,64,80,.35)"; g.beginPath(); g.ellipse(124, 158, 2.5, 1.6, 0, 0, 6.2832); g.fill();
  // cartea deschisă, cu paginile care lucesc cald
  g.fillStyle = "#8a6a4a"; poli(g, [78, 80, 128, 90, 178, 80, 178, 70, 128, 80, 78, 70]); g.fill();
  g.fillStyle = lin(g, 80, 0, 128, 0, [[0, "#fff2d0"], [1, "#e8c890"]]); poli(g, [82, 72, 128, 82, 128, 50, 82, 40]); g.fill();
  g.fillStyle = lin(g, 128, 0, 176, 0, [[0, "#f0d8a8"], [1, "#c8a470"]]); poli(g, [128, 82, 174, 72, 174, 40, 128, 50]); g.fill();
  g.strokeStyle = "rgba(120,90,50,.5)"; g.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(88, 50 + i * 5); g.lineTo(122, 58 + i * 5); g.moveTo(134, 58 + i * 5); g.lineTo(168, 50 + i * 5); g.stroke(); }
}
function statia(g) {
  // celula e dublă: 512 × 512
  const cx = 256, cy = 256;
  // panourile solare, pe o grindă
  g.fillStyle = "#6a7080"; g.fillRect(40, cy - 5, 432, 10);
  for (const x of [44, 132, 316, 404]) {
    g.fillStyle = lin(g, x, cy - 60, x + 70, cy + 60, [[0, "#3a6ad8"], [0.5, "#1f3f9a"], [1, "#122660"]]); g.fillRect(x, cy - 62, 66, 124);
    g.strokeStyle = "rgba(160,200,255,.4)"; g.lineWidth = 1;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + (66 * i) / 4, cy - 62); g.lineTo(x + (66 * i) / 4, cy + 62); g.stroke(); }
    for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(x, cy - 62 + (124 * i) / 8); g.lineTo(x + 66, cy - 62 + (124 * i) / 8); g.stroke(); }
    g.strokeStyle = "#8a90a0"; g.lineWidth = 2; g.strokeRect(x, cy - 62, 66, 124);
  }
  // roata: un inel văzut puțin de sus, cu spițe și ferestre luminate
  g.lineWidth = 26; g.strokeStyle = lin(g, cx - 150, 0, cx + 150, 0, [[0, "#c8ccd8"], [0.5, "#9aa0b0"], [1, "#5a6070"]]);
  g.beginPath(); g.ellipse(cx, cy, 150, 52, 0, 0, 6.2832); g.stroke();
  g.lineWidth = 3; g.strokeStyle = "#7a8090";
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 48); g.stroke(); }
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 6.2832, x = cx + Math.cos(a) * 150, y = cy + Math.sin(a) * 52;
    if (Math.sin(a) < -0.2 || i % 3 === 0) continue;
    g.fillStyle = i % 5 ? "#ffe2a0" : "#bfe8ff"; g.fillRect(x - 2.5, y - 1.5, 5, 3);
  }
  // butucul din mijloc
  g.fillStyle = lin(g, cx - 34, 0, cx + 34, 0, [[0, "#e0e4ee"], [0.4, "#b8bece"], [1, "#5c6272"]]);
  g.beginPath(); g.roundRect(cx - 34, cy - 70, 68, 140, 20); g.fill();
  g.fillStyle = "#bfe8ff"; for (const y of [-40, -10, 20, 50]) g.fillRect(cx - 18, cy + y - 3, 36, 6);
  g.fillStyle = "#8a90a0"; g.fillRect(cx - 4, cy - 110, 8, 40);
  g.fillStyle = "#c8ccd8"; g.beginPath(); g.ellipse(cx, cy - 112, 22, 8, 0, 0, 6.2832); g.fill();
}

function balena(g) {
  // celula e dublă: 512 × 512; balena înoată spre dreapta, din lumină (pe cer se adună peste nebuloasă, ca o nălucă)
  const corp = () => {
    g.beginPath();
    g.moveTo(492, 250);                                         // botul
    g.bezierCurveTo(490, 205, 440, 186, 380, 190);              // fruntea
    g.bezierCurveTo(300, 194, 210, 214, 150, 236);              // spatele
    g.bezierCurveTo(120, 246, 100, 252, 84, 256);               // coada subțire
    g.bezierCurveTo(100, 262, 122, 268, 150, 276);
    g.bezierCurveTo(230, 300, 330, 318, 400, 310);              // burta
    g.bezierCurveTo(450, 304, 488, 288, 492, 250);
    g.closePath();
  };
  g.save();
  g.shadowColor = "rgba(120, 220, 255, 0.55)"; g.shadowBlur = 26;
  g.fillStyle = lin(g, 0, 186, 0, 316, [[0, "rgba(40, 110, 170, 0.75)"], [0.45, "rgba(70, 170, 220, 0.7)"], [0.8, "rgba(150, 230, 255, 0.75)"], [1, "rgba(190, 245, 255, 0.8)"]]);
  // aripioara de pe piept, în jos și înapoi (întâi ea, ca trupul s-o acopere unde se prinde)
  g.beginPath(); g.moveTo(380, 296); g.bezierCurveTo(352, 330, 318, 352, 292, 358); g.bezierCurveTo(312, 336, 326, 312, 334, 292); g.closePath(); g.fill();
  g.shadowBlur = 0; g.fillStyle = "rgba(20, 60, 110, 1)"; corp(); g.globalCompositeOperation = "destination-out"; g.fill(); g.globalCompositeOperation = "source-over";
  g.shadowBlur = 26;
  g.fillStyle = lin(g, 0, 186, 0, 316, [[0, "rgba(40, 110, 170, 0.75)"], [0.45, "rgba(70, 170, 220, 0.7)"], [0.8, "rgba(150, 230, 255, 0.75)"], [1, "rgba(190, 245, 255, 0.8)"]]);
  corp(); g.fill();
  // coada: două lobi, întinși în sus și în jos
  g.beginPath();
  g.moveTo(92, 256);
  g.bezierCurveTo(70, 238, 46, 206, 22, 196); g.bezierCurveTo(40, 222, 48, 244, 60, 256);
  g.bezierCurveTo(48, 268, 40, 290, 22, 316); g.bezierCurveTo(46, 306, 70, 274, 92, 256);
  g.closePath(); g.fill();
  g.restore();
  // lumina dinăuntru: mai tare spre cap
  g.save(); corp(); g.clip();
  g.fillStyle = rad(g, 410, 250, 4, 200, [[0, "rgba(200, 250, 255, 0.45)"], [1, "rgba(200, 250, 255, 0)"]]); g.fillRect(150, 180, 360, 150);
  // dungile de sub bărbie, lungi, până spre mijloc
  g.strokeStyle = "rgba(220, 250, 255, 0.4)"; g.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(482 - i * 3, 268 + i * 5); g.bezierCurveTo(430, 292 + i * 3, 360, 304 + i * 2, 300, 300 + i * 2); g.stroke(); }
  g.restore();
  // ochiul și gura
  g.fillStyle = "rgba(10, 30, 60, 0.75)"; g.beginPath(); g.ellipse(446, 262, 4.5, 3.5, 0, 0, 6.2832); g.fill();
  g.fillStyle = "rgba(230, 255, 255, 0.9)"; g.beginPath(); g.arc(447.5, 261, 1.3, 0, 6.2832); g.fill();
  g.strokeStyle = "rgba(20, 60, 100, 0.55)"; g.lineWidth = 2; g.beginPath(); g.moveTo(490, 262); g.bezierCurveTo(470, 270, 448, 274, 426, 272); g.stroke();
  // petele de lumină de pe flanc
  for (const [x, y, r] of [[430, 240, 4], [368, 216, 3.6], [318, 212, 3.4], [266, 218, 3.2], [216, 228, 3], [170, 240, 2.6], [128, 248, 2.2]]) {
    g.fillStyle = rad(g, x, y, 0, r * 2.4, [[0, "rgba(230, 255, 255, 0.95)"], [0.4, "rgba(150, 235, 255, 0.5)"], [1, "rgba(150, 235, 255, 0)"]]);
    g.beginPath(); g.arc(x, y, r * 2.4, 0, 6.2832); g.fill();
  }
}
function racheta(g) {
  // racheta de marfă: albă, cu o dungă, hublouri, aripioare; ajutajul jos (flacăra o pune scena, ca lumină)
  const cx = 128, sus = 70, jos = 452, l = 30;
  g.fillStyle = lin(g, cx - l, 0, cx + l, 0, [[0, "#9aa0ae"], [0.35, "#f4f6fa"], [0.7, "#d6dae4"], [1, "#7c8292"]]);
  g.beginPath(); g.moveTo(cx - l, jos); g.lineTo(cx - l, sus + 110); g.bezierCurveTo(cx - l, sus + 40, cx - 8, sus + 4, cx, sus); g.bezierCurveTo(cx + 8, sus + 4, cx + l, sus + 40, cx + l, sus + 110); g.lineTo(cx + l, jos); g.closePath(); g.fill();
  // vârful, roșu
  g.save(); g.clip();
  g.fillStyle = lin(g, cx - l, 0, cx + l, 0, [[0, "#8a2430"], [0.4, "#e0485a"], [1, "#6a1a24"]]); g.fillRect(cx - l, sus - 2, 2 * l, 62);
  // dunga și cusăturile
  g.fillStyle = lin(g, cx - l, 0, cx + l, 0, [[0, "#22305a"], [0.4, "#3a58a8"], [1, "#1a2448"]]); g.fillRect(cx - l, 300, 2 * l, 22);
  g.strokeStyle = "rgba(60, 70, 90, 0.35)"; g.lineWidth = 1.2;
  for (const y of [190, 250, 360, 410]) { g.beginPath(); g.moveTo(cx - l, y); g.lineTo(cx + l, y); g.stroke(); }
  g.restore();
  // hubloul
  g.fillStyle = "#3a4258"; g.beginPath(); g.arc(cx, 232, 9, 0, 6.2832); g.fill();
  g.fillStyle = rad(g, cx - 2, 230, 0, 8, [[0, "#fff4cc"], [1, "#e0a850"]]); g.beginPath(); g.arc(cx, 232, 6.5, 0, 6.2832); g.fill();
  // aripioarele
  g.fillStyle = lin(g, 0, 380, 0, 470, [[0, "#c03848"], [1, "#6a1a24"]]);
  poli(g, [cx - l, 390, cx - l - 34, 452, cx - l - 34, 474, cx - l, 452]); g.fill();
  poli(g, [cx + l, 390, cx + l + 34, 452, cx + l + 34, 474, cx + l, 452]); g.fill();
  g.fillStyle = "#8a2430"; g.fillRect(cx - 3, 400, 6, 70);
  // ajutajul
  g.fillStyle = lin(g, cx - 24, 0, cx + 24, 0, [[0, "#3a3e48"], [0.4, "#8a8e98"], [1, "#2a2e36"]]);
  poli(g, [cx - 16, jos, cx + 16, jos, cx + 24, 488, cx - 24, 488]); g.fill();
}
function coada(g) {
  // coada cometei, culcată: capul în dreapta (strâmt, alb), coada spre stânga, tot mai lată și mai stinsă, fără margini tari
  g.save();
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 72; i++) {
    const k = i / 71, x = 500 - k * 500, ry = 4 + k * 70, rx = 10 + k * 26, a = 0.16 * Math.pow(1 - k, 1.6) + 0.012 * (1 - k);
    const r_ = Math.round(225 - 95 * k), v_ = Math.round(242 - 62 * k);
    g.save(); g.translate(x, 256); g.scale(rx / ry, 1);
    g.fillStyle = rad(g, 0, 0, 0, ry, [[0, `rgba(${r_}, ${v_}, 255, ${a})`], [0.55, `rgba(${r_}, ${v_}, 255, ${a * 0.45})`], [1, "rgba(120, 170, 255, 0)"]]);
    g.beginPath(); g.arc(0, 0, ry, 0, 6.2832); g.fill(); g.restore();
  }
  // dârele subțiri ale cozii de gaz, ușor desfăcute
  g.lineWidth = 1.3;
  for (const [dy, a] of [[-30, 0.12], [-14, 0.18], [4, 0.16], [18, 0.12], [34, 0.08]]) {
    g.strokeStyle = lin(g, 0, 0, 512, 0, [[0, "rgba(140, 200, 255, 0)"], [0.65, `rgba(170, 215, 255, ${a})`], [1, "rgba(220, 240, 255, 0)"]]);
    g.beginPath(); g.moveTo(496, 256); g.quadraticCurveTo(260, 256 + dy * 0.5, 0, 256 + dy * 2); g.stroke();
  }
  g.restore();
}

const DESENE = { neon, piramida, panou, cub, cactus, stanca, obelisc, felinarD, ciorchine, ciuperci, lampaC, ac, coloana, felinarO, arc, zid, geamandura, stalpi, marcaj, stancaM, plutitor, copac, felinarI, pastai, statuia, statia, balena, racheta, coada };

/** Atlasul: un canvas de 2048 × 2048 (scara 1) ori 1024 × 1024 (scara 0,5), cu toate obiectele. */
export function faAtlas(scara = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = Math.round(2048 * scara);
  const g = c.getContext("2d");
  for (const [nume, f] of Object.entries(FELURI)) {
    const [col, rand] = f.c;
    g.save();
    g.translate(col * CW * scara, rand * CH * scara); g.scale(scara, scara);
    g.beginPath(); g.rect(0, 0, CW * (f.c[2] || 1), CH); g.clip();
    DESENE[nume](g);
    g.restore();
  }
  return c;
}
