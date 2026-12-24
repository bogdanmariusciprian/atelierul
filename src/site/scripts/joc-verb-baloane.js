// =========================================================
// BALOANELE ASTRONAUTULUI din VerbGame: ce spune el după un răspuns, într-un balon cu forma și
// culorile lui. Optsprezece forme, toate de pe cer: balon de neon, nebuloasă, stea, planetă cu inel,
// Lună, rachetă, cometă, farfurie zburătoare, hublou, ecran de navă, semnal radio, constelație,
// centura zodiacului, Soare, gaură neagră, auroră, galaxie, satelit. Vorbele: joc-verb-vorbe.js.
//
// Balonul iese din casca astronautului și își caută singur loc: de partea lui, cât mai aproape, de
// preferat deasupra căștii, fără să acopere nimic de citit (bordul, întrebarea, verbul, sensul, variantele,
// verdictul) și fără ca, de la el la cască, coada să treacă peste ele ori peste trupul astronautului. Dacă
// nu încape, își strânge podoabele, se întinde pe un rând, micșorează puțin litera, ia o formă mai strânsă
// ori o vorbă mai scurtă din aceeași listă. Cu cât șirul e mai lung, cu atât balonul e mai mare și are mai
// multe în jur: sclipiri, praf de stele, stele căzătoare, planete pe orbită. Cine a cerut mai puțină
// mișcare îl vede, dar nemișcat. Stilurile: joc-verb-baloane.css.
// =========================================================
import { calm, amesteca, puneStilul } from "./joc-comun.js";
import { VORBE } from "./joc-verb-vorbe.js";
import { ecran } from "./joc-ecran.js";

puneStilul("joc-verb-baloane.css")?.catch(() => {});

const TAU = Math.PI * 2, RAD = Math.PI / 180, SQ2 = Math.SQRT2;
const intre = (a, b) => a + Math.random() * (b - a), unul = (l) => l[Math.floor(Math.random() * l.length)];
const la = (v, a, b) => Math.min(b, Math.max(a, v));
const f1 = (v) => String(Math.round(v * 10) / 10);
const pt = (x, y) => `${f1(x)} ${f1(y)}`;

// ---------- culorile ----------
/* f: umplutura, de sus în jos; l: conturul; g: strălucirea din jur; t: literele; u: conturul literelor
   (null: litere închise la culoare, pe un fond deschis); a: un accent (inel, aripioare, raze…). */
const PAL = {
  neon: { f: ["#2c1c80", "#150a45"], l: "#5cf2ff", g: "#5cf2ff", t: "#ffffff", u: "#090330", a: "#ff5a94" },
  roz: { f: ["#ff74a8", "#c22d6b"], l: "#ffd6e6", g: "#ff5a94", t: "#ffffff", u: "#5c0b30", a: "#ffe27a" },
  violet: { f: ["#a07cff", "#5b30d4"], l: "#ece3ff", g: "#a98bff", t: "#ffffff", u: "#250c70", a: "#5cf2ff" },
  albastru: { f: ["#4fc3ff", "#2257e0"], l: "#d8f3ff", g: "#4fc3ff", t: "#ffffff", u: "#0a2366", a: "#ffe27a" },
  turcoaz: { f: ["#2fe0cf", "#0c8f9e"], l: "#d4fff8", g: "#2fe0cf", t: "#ffffff", u: "#04404a", a: "#ffe27a" },
  aur: { f: ["#fff4b8", "#ffb400"], l: "#fffbe6", g: "#ffd23f", t: "#5a2400", u: null, a: "#ff8a00" },
  marte: { f: ["#ff9a6a", "#cf3e28"], l: "#ffe0d2", g: "#ff7a4a", t: "#ffffff", u: "#5e1208", a: "#ffe9c9" },
  saturn: { f: ["#f7e1ae", "#c98d3c"], l: "#fff3d6", g: "#ffcf7a", t: "#4a2600", u: null, a: "#fff0c9" },
  neptun: { f: ["#8cbcff", "#2b4fd8"], l: "#dceaff", g: "#86b8ff", t: "#ffffff", u: "#0c1d66", a: "#d3e4ff" },
  exo: { f: ["#a9f8c7", "#1f9e6a"], l: "#e6fff0", g: "#5cf2a6", t: "#04331f", u: null, a: "#e6fff0" },
  luna: { f: ["#f7f4fc", "#c2bad6"], l: "#ffffff", g: "#e8e4ff", t: "#26135e", u: null, a: "#7d739e" },
  gheata: { f: ["#ffffff", "#a8e8ff"], l: "#ffffff", g: "#9be9ff", t: "#0b2f5e", u: null, a: "#bfefff" },
  sticla: { f: ["#2b468f", "#0b1434"], l: "#dfe7f5", g: "#7fb2ff", t: "#ffffff", u: "#050a24", a: "#c7d2e6" },
  hud: { f: ["rgba(8,44,68,.92)", "rgba(3,16,34,.94)"], l: "#5cf2ff", g: "#5cf2ff", t: "#b8fbff", u: null, a: "#5cf2ff" },
  ambra: { f: ["rgba(60,34,6,.92)", "rgba(30,15,2,.94)"], l: "#ffb347", g: "#ffb347", t: "#ffe2b8", u: null, a: "#ffb347" },
  noapte: { f: ["#271c74", "#110a3a"], l: "#ffe27a", g: "#ffe27a", t: "#ffe27a", u: "#07031f", a: "#ffffff" },
  zodiac: { f: ["#3f1e92", "#1c0c50"], l: "#ffe27a", g: "#c9a6ff", t: "#ffffff", u: "#12063a", a: "#ffe27a" },
  zodiacRoz: { f: ["#2c1964", "#120a34"], l: "#ff9fc2", g: "#ff9fc2", t: "#ffffff", u: "#0a0526", a: "#ff9fc2" },
  soare: { f: ["#fffbe0", "#ffb000"], l: "#fffbe6", g: "#ffc23a", t: "#5a2400", u: null, a: "#ff9d1f" },
  gaura: { f: ["#1b0f3a", "#05020c"], l: "#fff1c4", g: "#ff9d1f", t: "#ffffff", u: "#000000", a: "#ffb347" },
  aurora: { f: ["#8a52ff", "#0c6670"], l: "#d9fff2", g: "#3dffc0", t: "#ffffff", u: "#06363d", a: "#7dffc9" },
  galaxie: { f: ["#8f62ff", "#2f1484"], l: "#f0e2ff", g: "#c77dff", t: "#ffffff", u: "#1c0756", a: "#ff9fe0" },
  argint: { f: ["#f0f4fa", "#a3afc6"], l: "#ffffff", g: "#cfe0ff", t: "#17204a", u: null, a: "#2f6bff" },
  racheta: { f: ["#fdfbff", "#d0c7ea"], l: "#ffffff", g: "#ffb3c1", t: "#23125a", u: null, a: "#ff4b5c" },
  rachetaNoapte: { f: ["#2c1c80", "#150a45"], l: "#c9b8ff", g: "#ff5a94", t: "#ffffff", u: "#090330", a: "#ff5a94" },
  ploaie: { f: ["#9cb0d2", "#5d7196"], l: "#e3ebf7", g: "#9aaed0", t: "#ffffff", u: "#223152", a: "#dbe6ff" },
  ozn: { f: ["#a2f8c2", "#1f9e6a"], l: "#eafff2", g: "#7cf0a8", t: "#04301b", u: null, a: "#ffe27a" },
  cometaVerde: { f: ["#f5fff8", "#86f0b2"], l: "#ffffff", g: "#9dfcc6", t: "#0b4a2a", u: null, a: "#c8ffe0" },
};

// ---------- formele, în jurul unui text de w × h (fs: mărimea literei) ----------

const elipsa = (a, b, x = 0, y = 0) => `M${pt(x - a, y)}A${f1(a)} ${f1(b)} 0 1 1 ${pt(x + a, y)}A${f1(a)} ${f1(b)} 0 1 1 ${pt(x - a, y)}Z`;
const dreptunghi = (hw, hh, r) => {
  r = Math.min(r, hw, hh);
  return `M${pt(-hw + r, -hh)}H${f1(hw - r)}A${f1(r)} ${f1(r)} 0 0 1 ${pt(hw, -hh + r)}V${f1(hh - r)}A${f1(r)} ${f1(r)} 0 0 1 ${pt(hw - r, hh)}H${f1(-hw + r)}A${f1(r)} ${f1(r)} 0 0 1 ${pt(-hw, hh - r)}V${f1(-hh + r)}A${f1(r)} ${f1(r)} 0 0 1 ${pt(-hw + r, -hh)}Z`;
};
const inchis = (p) => `M${p.map(([x, y]) => pt(x, y)).join("L")}Z`;
/* Elipsa cea mai mică în care încape un dreptunghi are semiaxele de √2 ori jumătățile lui. */
const inElipsa = (w, h, fs, mx, my, rotund = 0) => { const a = SQ2 * (w / 2 + mx * fs); return [a, Math.max(SQ2 * (h / 2 + my * fs), rotund * a)]; };
/* Steluța cu patru colțuri, în jurul lui (x, y). */
const steluta = (x, y, m) => inchis(Array.from({ length: 8 }, (_, i) => { const u = (i / 8) * TAU - TAU / 4, r = i % 2 ? m * 0.24 : m; return [x + Math.cos(u) * r, y + Math.sin(u) * r]; }));
const PRAF = (id, c = "#fff") => `<pattern id="${id}p" width="34" height="29" patternUnits="userSpaceOnUse"><circle cx="5" cy="6" r=".9" fill="${c}"/><circle cx="22" cy="3" r=".6" fill="${c}"/><circle cx="14" cy="18" r="1.1" fill="${c}"/><circle cx="29" cy="22" r=".7" fill="${c}"/><circle cx="3" cy="25" r=".5" fill="${c}"/></pattern>`;

/* Fiecare formă: { corp(w, h, fs, p, id, s) → { d: conturul, ext: [x0, y0, x1, y1] cu tot ce are în jur,
   spate: ce stă în spatele balonului, peste: ce stă pe el (sub litere), html: ce se pune peste, cu HTML },
   pal: culorile ei, coada: „pana”, „bule”, „linie”, „unde” ori „raza”, mx/my: cât de lată e coada }. */
const FORME = {
  bula: {
    pal: ["neon", "roz", "violet", "albastru"], coada: "pana",
    corp(w, h, fs, p, id, s, st = 0) { const hw = w / 2 + 0.8 * fs, hh = h / 2 + 0.5 * fs; return { d: dreptunghi(hw, hh, Math.min(hh, 1.15 * fs)), ext: [-hw, -hh, hw, hh] }; },
  },
  nebuloasa: {
    pal: ["roz", "violet", "albastru", "turcoaz"], coada: "bule",
    corp(w, h, fs, p, id, s, st = 0) {
      const [a, b] = inElipsa(w, h, fs, 0.42 - 0.1 * st, 0.3 - 0.1 * st), per = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
      const n = la(Math.round(per / (2.25 * fs)), 8, 17), u0 = intre(0, TAU / n);
      const q = Array.from({ length: n }, (_, i) => { const u = u0 + (i / n) * TAU, k = 1 + intre(-0.04, 0.04); return [Math.cos(u) * a * k, Math.sin(u) * b * k]; });
      let d = `M${pt(...q[0])}`, umfla = 0;
      for (let i = 0; i < n; i++) {
        const [x0, y0] = q[i], [x1, y1] = q[(i + 1) % n], c = Math.hypot(x1 - x0, y1 - y0), r = c * intre(0.56, 0.64);
        umfla = Math.max(umfla, r - Math.sqrt(Math.max(0, r * r - (c * c) / 4)));
        d += `A${f1(r)} ${f1(r)} 0 0 1 ${pt(x1, y1)}`;
      }
      const e = umfla + 0.05 * Math.max(a, b);
      // înăuntru, nori de gaz care se văd prin el
      const gaz = `<g clip-path="url(#${id}c)" opacity=".5">${[[-0.45, -0.3, p.a], [0.4, 0.25, p.l], [0.1, -0.55, "#ffffff"]].map(([x, y, c], i) => `<ellipse cx="${f1(x * a)}" cy="${f1(y * b)}" rx="${f1(a * 0.55)}" ry="${f1(b * 0.5)}" fill="url(#${id}n${i})"/><radialGradient id="${id}n${i}"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("")}</g>`;
      return { d: d + "Z", ext: [-a - e, -b - e, a + e, b + e], peste: gaz };
    },
  },
  stea: {
    pal: ["aur", "roz", "albastru", "violet"], coada: "pana",
    corp(w, h, fs, p, id, s, st = 0) {
      const n = la(Math.round((w + h) / (1.05 * fs)), 13, 22), k = 1 / Math.cos(Math.PI / n), [a, b] = inElipsa(w, h, fs, 0.32, 0.22).map((v) => v * k);
      let L = 0;
      const q = Array.from({ length: n * 2 }, (_, i) => {
        const u = (i / (n * 2)) * TAU - TAU / 4, x = Math.cos(u) * a, y = Math.sin(u) * b;
        if (i % 2) return [x, y];
        const r = Math.hypot(x, y), l = fs * intre(0.85, 1.25) * (1 - 0.5 * st);
        L = Math.max(L, l);
        return [x * (1 + l / r), y * (1 + l / r)];
      });
      return { d: inchis(q), ext: [-a - L, -b - L, a + L, b + L] };
    },
  },
  planeta: {
    pal: ["saturn", "neptun", "marte", "exo"], coada: "pana", rotund: true,
    corp(w, h, fs, p, id, s, st = 0) {
      const [a, b] = inElipsa(w, h, fs, 0.36, 0.22, 0.5 - 0.2 * st), rx = a + Math.max(0.7 * b, 1.3 * fs) * (1 - 0.3 * st), ry = Math.max(b * 0.34, 0.55 * fs) * (1 - 0.15 * st), cy = b * 0.46, rot = -6 * s, gros = 0.46 * fs;
      const arc = (sus) => `M${pt(-rx, cy)}A${f1(rx)} ${f1(ry)} 0 0 ${sus ? 1 : 0} ${pt(rx, cy)}`;
      const inel = (sus) => `<g transform="rotate(${rot} 0 ${f1(cy)})"><path d="${arc(sus)}" fill="none" stroke="${p.a}" stroke-width="${f1(gros)}" stroke-linecap="round" opacity=".95"/><path d="${arc(sus)}" fill="none" stroke="rgba(40,20,0,.32)" stroke-width="1.1"/><path d="${arc(sus)}" transform="translate(0 ${f1(-gros * 0.32)})" fill="none" stroke="#fff" stroke-width=".9" opacity=".55"/></g>`;
      const benzi = `<g clip-path="url(#${id}c)">${[-0.62, -0.3, 0.06, 0.38].map((y, i) => `<ellipse cx="0" cy="${f1(y * b)}" rx="${f1(a * 1.2)}" ry="${f1(0.075 * b + 1)}" fill="${i % 2 ? "#ffffff" : "#3a1a00"}" opacity="${i % 2 ? 0.16 : 0.1}"/>`).join("")}<ellipse cx="${f1(-0.35 * a)}" cy="${f1(-0.42 * b)}" rx="${f1(a * 0.5)}" ry="${f1(b * 0.32)}" fill="#fff" opacity=".14"/></g>`;
      return { d: elipsa(a, b), ext: [-rx - gros, -b, rx + gros, Math.max(b, cy + ry + gros) + 0.12 * rx], spate: inel(true), peste: benzi + inel(false) };
    },
  },
  luna: {
    pal: ["luna"], coada: "pana", rotund: true,
    corp(w, h, fs, p, id, s, st = 0) {
      const [a, b] = inElipsa(w, h, fs, 0.36, 0.26, 0.48 - 0.18 * st), m = Math.min(a, b);
      const cratere = Array.from({ length: 7 }, (_, i) => {
        const u = ((i + intre(0.15, 0.85)) / 7) * TAU, k = intre(0.74, 0.88), r = m * intre(0.07, 0.13), x = Math.cos(u) * a * k, y = Math.sin(u) * b * k;
        return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${p.a}" opacity=".2"/><path d="M${pt(x - r * 0.8, y + r * 0.45)}A${f1(r)} ${f1(r)} 0 0 0 ${pt(x + r * 0.8, y + r * 0.45)}" fill="none" stroke="#fff" stroke-width="1" opacity=".7"/>`;
      }).join("");
      const umbra = `<linearGradient id="${id}t" x1="${s > 0 ? 1 : 0}" x2="${s > 0 ? 0 : 1}"><stop offset="0" stop-color="#2a1770" stop-opacity=".34"/><stop offset=".42" stop-color="#2a1770" stop-opacity="0"/></linearGradient>`;
      return { d: elipsa(a, b), ext: [-a, -b, a, b], peste: `<g clip-path="url(#${id}c)">${cratere}<rect x="${f1(-a)}" y="${f1(-b)}" width="${f1(2 * a)}" height="${f1(2 * b)}" fill="url(#${id}t)"/></g>${umbra}` };
    },
  },
  racheta: {
    pal: ["racheta", "rachetaNoapte"], coada: "pana",
    corp(w, h, fs, p, id, s, st = 0) {
      const hw = w / 2 + 0.75 * fs, hh = h / 2 + 0.5 * fs, nas = 1.75 * hh, X = (x) => x * s;
      const d = `M${pt(X(-hw), -hh)}L${pt(X(hw), -hh)}C${pt(X(hw + 0.55 * nas), -hh)} ${pt(X(hw + 0.92 * nas), -0.42 * hh)} ${pt(X(hw + nas), 0)}C${pt(X(hw + 0.92 * nas), 0.42 * hh)} ${pt(X(hw + 0.55 * nas), hh)} ${pt(X(hw), hh)}L${pt(X(-hw), hh)}A${f1(hh)} ${f1(hh)} 0 0 ${s > 0 ? 1 : 0} ${pt(X(-hw), -hh)}Z`;
      const ar = 0.85 - 0.3 * st, aripa = (v) => inchis([[X(-hw + 0.45 * hh), v * (hh - 1)], [X(-hw - 0.45 * hh), v * (hh + ar * hh)], [X(-hw - 0.98 * hh), v * (hh + (ar - 0.13) * hh)], [X(-hw - 0.62 * hh), v * (hh * 0.35)]]);
      const coada = X(-hw - 0.7 * hh), foc = (k, c) => `<path d="M${pt(coada, -0.52 * hh * k)}C${pt(X(-hw - (1.2 + 1.2 * k) * hh), -0.5 * hh * k)} ${pt(X(-hw - (1.6 + 2 * k) * hh), -0.08 * hh)} ${pt(X(-hw - (1.7 + 2.1 * k) * hh), 0)}C${pt(X(-hw - (1.6 + 2 * k) * hh), 0.08 * hh)} ${pt(X(-hw - (1.2 + 1.2 * k) * hh), 0.5 * hh * k)} ${pt(coada, 0.52 * hh * k)}Z" fill="${c}"/>`;
      const spate = `<g class="vbl-flacara" style="--o:${s > 0 ? "100%" : "0%"} 50%">${foc(1, "#ff7a1a")}${foc(0.62, "#ffd23f")}${foc(0.3, "#fffbe6")}</g>${[1, -1].map((v) => `<path d="${aripa(v)}" fill="${p.a}" stroke="rgba(20,0,30,.35)" stroke-width="1.2" stroke-linejoin="round"/>`).join("")}`;
      const geam = X(hw + 0.3 * nas), rg = 0.34 * hh;
      const peste = `<g clip-path="url(#${id}c)"><rect x="${f1(Math.min(X(-hw - 0.06 * fs), X(-hw + 0.26 * fs)))}" y="${f1(-hh)}" width="${f1(0.32 * fs)}" height="${f1(2 * hh)}" fill="${p.a}" opacity=".9"/></g><circle cx="${f1(geam)}" cy="0" r="${f1(rg)}" fill="#7fd8ff" stroke="#fff" stroke-width="1.6"/><circle cx="${f1(geam - rg * 0.3)}" cy="${f1(-rg * 0.3)}" r="${f1(rg * 0.3)}" fill="#fff" opacity=".8"/>`;
      const x0 = X(-hw - 3.9 * hh), x1 = X(hw + nas);
      return { d, ext: [Math.min(x0, x1), -hh - (ar + 0.01) * hh, Math.max(x0, x1), hh + (ar + 0.01) * hh], spate, peste };
    },
  },
  cometa: {
    pal: ["gheata", "cometaVerde"], coada: "pana", rotund: true,
    corp(w, h, fs, p, id, s, st = 0) {
      const [a, b] = inElipsa(w, h, fs, 0.36, 0.24, 0.42 - 0.14 * st), u = 13 * RAD, dx = Math.cos(u) * s, dy = -Math.sin(u), L = 0.95 * a + 2.4 * fs, nx = -dy, ny = dx;
      const capat = [dx * (a + L), dy * (a + L)], lat = 0.95 * b;
      const gaz = inchis([[nx * lat, ny * lat], [capat[0] + nx * lat * 0.18, capat[1] + ny * lat * 0.18], [capat[0] - nx * lat * 0.18, capat[1] - ny * lat * 0.18], [-nx * lat, -ny * lat]]);
      const grad = `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${f1(capat[0])}" y2="${f1(capat[1])}"><stop offset=".25" stop-color="${p.a}" stop-opacity=".85"/><stop offset="1" stop-color="${p.a}" stop-opacity="0"/></linearGradient>`;
      const dare = [-0.55, -0.15, 0.3, 0.62].map((k) => `<path d="M${pt(nx * lat * k * 0.8, ny * lat * k * 0.8)}L${pt(capat[0] + nx * lat * k * 0.55, capat[1] + ny * lat * k * 0.55)}" stroke="url(#${id}g)" stroke-width="1.2" opacity=".9"/>`).join("");
      const miez = `<radialGradient id="${id}m"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><g clip-path="url(#${id}c)"><ellipse cx="${f1(-dx * a * 0.55)}" cy="${f1(-dy * b * 0.3)}" rx="${f1(a * 0.62)}" ry="${f1(b * 0.75)}" fill="url(#${id}m)" opacity=".7"/></g>`;
      const xs = [-a, a, capat[0] - lat * 0.2, capat[0] + lat * 0.2], ys = [-b, b, capat[1] - lat * 0.3, capat[1] + lat * 0.3];
      return { d: elipsa(a, b), ext: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], spate: grad + `<path d="${gaz}" fill="url(#${id}g)"/>` + dare, peste: miez };
    },
  },
  ozn: {
    pal: ["ozn", "argint"], coada: "raza",
    corp(w, h, fs, p, id, s, st = 0) {
      const [a, b] = inElipsa(w, h, fs, 0.3, 0.14), dx = la(0.3 * a, 1.7 * fs, 3.1 * fs), dy = (1.05 - 0.35 * st) * fs, cy = -0.6 * b - (0.3 - 0.15 * st) * fs;
      const cupola = `<linearGradient id="${id}q" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6fdff"/><stop offset="1" stop-color="#4fc3ff"/></linearGradient><path d="${elipsa(dx, dy, 0, cy)}" fill="url(#${id}q)" stroke="${p.l}" stroke-width="2.2" opacity=".95"/><ellipse cx="${f1(-dx * 0.35)}" cy="${f1(cy - dy * 0.4)}" rx="${f1(dx * 0.26)}" ry="${f1(dy * 0.18)}" fill="#fff" opacity=".75"/>`;
      const bord = `<path d="${elipsa(a * 1.13, b * 0.24, 0, b * 0.2)}" fill="${p.f[1]}" stroke="${p.l}" stroke-width="2"/>`;
      const lumini = Array.from({ length: 7 }, (_, i) => { const u = (25 + (130 * i) / 6) * RAD; return `<circle class="vbl-clipeste" style="animation-delay:${i * 0.12}s" cx="${f1(Math.cos(u) * a * 0.9)}" cy="${f1(Math.sin(u) * b * 0.9)}" r="${f1(0.13 * fs)}" fill="${["#ffe27a", "#ff5a94", "#5cf2ff"][i % 3]}"/>`; }).join("");
      return { d: elipsa(a, b), ext: [-a * 1.13, cy - dy, a * 1.13, b], spate: cupola + bord, peste: lumini };
    },
  },
  hublou: {
    pal: ["sticla", "noapte"], coada: "pana", rotund: true,
    corp(w, h, fs, p, id, s, st = 0) {
      const [a, b] = inElipsa(w, h, fs, 0.42, 0.3, 0.45 - 0.15 * st), gros = 0.44 * fs, per = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))), n = la(Math.round(per / (1.5 * fs)), 10, 24);
      const metal = `<linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#9aa6bf"/><stop offset=".6" stop-color="#eef2f8"/><stop offset="1" stop-color="#6f7c98"/></linearGradient>`;
      const nituri = Array.from({ length: n }, (_, i) => { const u = (i / n) * TAU; return `<circle cx="${f1(Math.cos(u) * a)}" cy="${f1(Math.sin(u) * b)}" r="${f1(0.085 * fs + 0.4)}" fill="#fff" stroke="rgba(20,20,40,.45)" stroke-width=".8"/>`; }).join("");
      const luciu = `<path d="M${pt(Math.cos(205 * RAD) * a * 0.8, Math.sin(205 * RAD) * b * 0.8)}A${f1(a * 0.8)} ${f1(b * 0.8)} 0 0 1 ${pt(Math.cos(250 * RAD) * a * 0.8, Math.sin(250 * RAD) * b * 0.8)}" fill="none" stroke="#fff" stroke-width="${f1(0.14 * fs)}" stroke-linecap="round" opacity=".35"/>`;
      return { d: elipsa(a, b), ext: [-a - gros / 2, -b - gros / 2, a + gros / 2, b + gros / 2], peste: metal + luciu + `<path d="${elipsa(a, b)}" fill="none" stroke="url(#${id}r)" stroke-width="${f1(gros)}"/><path d="${elipsa(a - gros / 2, b - gros / 2)}" fill="none" stroke="rgba(10,10,30,.4)" stroke-width="1"/>` + nituri, fara: true };
    },
  },
  ecran: {
    pal: ["hud"], coada: "linie",
    corp(w, h, fs, p, id, s, st = 0) {
      const hw = w / 2 + 0.85 * fs, hh = h / 2 + 0.55 * fs, c = 0.62 * fs, o = (0.34 - 0.12 * st) * fs, l = 0.85 * fs;
      const colt = (sx, sy) => `<path d="M${pt(sx * (hw + o), sy * (hh + o - l))}L${pt(sx * (hw + o), sy * (hh + o))}L${pt(sx * (hw + o - l), sy * (hh + o))}" fill="none" stroke="${p.l}" stroke-width="2.2" stroke-linecap="round"/>`;
      const linii = `<pattern id="${id}s" width="4" height="3.2" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="${p.l}"/></pattern>`;
      const bare = [0, 1, 2].map((i) => `<rect x="${f1(hw - 1.55 * fs + i * 0.32 * fs)}" y="${f1(-hh + 0.62 * fs - (i + 1) * 0.12 * fs)}" width="${f1(0.18 * fs)}" height="${f1((i + 1) * 0.12 * fs + 1)}" fill="${p.l}" opacity="${0.5 + i * 0.25}"/>`).join("");
      return {
        d: inchis([[-hw + c, -hh], [hw - c, -hh], [hw, -hh + c], [hw, hh - c], [hw - c, hh], [-hw + c, hh], [-hw, hh - c], [-hw, -hh + c]]),
        ext: [-hw - o - 1, -hh - o - 1, hw + o + 1, hh + o + 1],
        peste: linii + `<rect x="${f1(-hw)}" y="${f1(-hh)}" width="${f1(2 * hw)}" height="${f1(2 * hh)}" fill="url(#${id}s)" opacity=".13" clip-path="url(#${id}c)"/><circle class="vbl-clipeste" cx="${f1(-hw + 0.62 * fs)}" cy="${f1(-hh + 0.5 * fs)}" r="${f1(0.13 * fs)}" fill="${p.l}"/>` + bare + [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => colt(a, b)).join(""),
      };
    },
  },
  semnal: {
    pal: ["turcoaz", "violet", "neon"], coada: "unde",
    corp(w, h, fs, p, id, s, st = 0) {
      const hw = w / 2 + 0.8 * fs, hh = h / 2 + 0.5 * fs, x = -s * (hw - 1.15 * fs), sus = -hh - (1.05 - 0.4 * st) * fs;
      const antena = `<path d="M${pt(x, -hh + 2)}L${pt(x, sus + 0.3 * fs)}" stroke="${p.l}" stroke-width="2" stroke-linecap="round"/><path d="M${pt(x - 0.5 * fs, sus + 0.05 * fs)}Q${pt(x, sus + 0.75 * fs)} ${pt(x + 0.5 * fs, sus + 0.05 * fs)}" fill="none" stroke="${p.l}" stroke-width="2" stroke-linecap="round"/><circle class="vbl-clipeste" cx="${f1(x)}" cy="${f1(sus)}" r="${f1(0.17 * fs)}" fill="${p.a}"/>`;
      return { d: dreptunghi(hw, hh, 0.75 * fs), ext: [-hw, sus - 0.2 * fs, hw, hh], spate: antena };
    },
  },
  constelatie: {
    pal: ["noapte"], coada: "pana",
    corp(w, h, fs, p, id, s, st = 0) {
      const hw = w / 2 + 0.9 * fs, hh = h / 2 + 0.62 * fs, o = (0.28 - 0.1 * st) * fs, j = () => intre(-0.25, 0.25) * fs * (1 - 0.5 * st);
      const q = [[-hw - o * 0.5, -hh * 0.35], [-hw * 0.58, -hh - o], [-hw * 0.02, -hh - o * 0.3], [hw * 0.6, -hh - o * 1.1], [hw + o * 0.6, hh * 0.1], [hw * 0.5, hh + o], [-hw * 0.12, hh + o * 0.55], [-hw * 0.66, hh + o * 0.35]].map(([x, y]) => [x + j(), y + j()]);
      const L = q.reduce((s_, [x, y], i) => { const [x2, y2] = q[(i + 1) % q.length]; return s_ + Math.hypot(x2 - x, y2 - y); }, 0);
      const linii = `<path class="vbl-linii" style="--L:${f1(L)}" d="${inchis(q)}" fill="none" stroke="${p.l}" stroke-width="1.1" opacity=".7"/>`;
      const stele = q.map(([x, y], i) => `<path class="vbl-sclipeste" style="animation-delay:${f1(-i * 0.37)}s" d="${steluta(x, y, fs * (i % 3 ? 0.26 : 0.38))}" fill="${i % 2 ? "#ffffff" : p.l}"/>`).join("");
      return { d: dreptunghi(hw, hh, 0.7 * fs), ext: [-hw - o * 1.6 - (0.4 - 0.15 * st) * fs, -hh - o * 1.6 - (0.4 - 0.15 * st) * fs, hw + o * 1.6 + (0.4 - 0.15 * st) * fs, hh + o * 1.6 + (0.4 - 0.15 * st) * fs], peste: linii + stele };
    },
  },
  zodiac: {
    pal: ["zodiac", "zodiacRoz"], coada: "pana",
    corp(w, h, fs, p, id, s, st = 0) {
      const banda = (0.8 - 0.12 * st) * fs, hw = w / 2 + 0.95 * fs, hh = h / 2 + 0.36 * fs + banda, r = 0.75 * fs, x0 = -hw + r * 0.5, lat = 2 * hw - r;
      const desp = [-1, 1].map((v) => `<path d="M${pt(x0, v * (hh - banda))}H${f1(x0 + lat)}" stroke="${p.l}" stroke-width="1" opacity=".55"/>`).join("");
      // centura zodiacului: semnele trec încet, cele de sus într-o parte, cele de jos în cealaltă
      const semne = "♈︎♉︎♊︎♋︎♌︎♍︎♎︎♏︎♐︎♑︎♒︎♓︎", ciclu = 12 * 1.22 * 0.6 * fs, ori = Math.ceil((lat + 30) / ciclu), sir = semne.repeat(ori * 2), t = f1((ori * ciclu) / 16);
      const banda_ = (jos) => `<div class="vbl-zod${jos ? " vbl-zod--jos" : ""}" style="left:${f1(x0)}px;width:${f1(lat)}px;top:${f1(jos ? hh - banda + 0.05 * fs : -hh + 0.06 * fs)}px;height:${f1(banda - 0.11 * fs)}px;color:${p.a};font-size:${f1(0.6 * fs)}px"><span style="--t:${t}s">${sir}</span></div>`;
      return { d: dreptunghi(hw, hh, r), ext: [-hw, -hh, hw, hh], peste: desp, html: banda_(false) + banda_(true) };
    },
  },
  soare: {
    pal: ["soare"], coada: "pana", rotund: true,
    corp(w, h, fs, p, id, s, st = 0) {
      const [a, b] = inElipsa(w, h, fs, 0.36, 0.24, 0.5 - 0.2 * st), n = la(Math.round((a + b) / (0.62 * fs)), 14, 26), L = [0.7 * fs, 1.1 * fs].map((v) => v * (1 - 0.4 * st));
      const raze = Array.from({ length: n }, (_, i) => {
        const u = ((i + 0.5) / n) * TAU, e = (0.42 * Math.PI) / n, P = (v) => [Math.cos(v) * a * 0.97, Math.sin(v) * b * 0.97];
        const [x, y] = P(u), N = [Math.cos(u) / a, Math.sin(u) / b], k = Math.hypot(...N), l = L[i % 2];
        return inchis([P(u - e), [x + (N[0] / k) * l, y + (N[1] / k) * l], P(u + e)]);
      }).join("");
      const coroana = `<radialGradient id="${id}k"><stop offset=".55" stop-color="${p.g}" stop-opacity=".55"/><stop offset="1" stop-color="${p.g}" stop-opacity="0"/></radialGradient><ellipse cx="0" cy="0" rx="${f1(a + 1.6 * fs)}" ry="${f1(b + 1.6 * fs)}" fill="url(#${id}k)"/>`;
      const miez = `<radialGradient id="${id}m"><stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient><ellipse cx="0" cy="${f1(-0.1 * b)}" rx="${f1(a * 0.7)}" ry="${f1(b * 0.62)}" fill="url(#${id}m)"/>`;
      return { d: elipsa(a, b), ext: [-a - L[1], -b - L[1], a + L[1], b + L[1]], spate: coroana + `<g class="vbl-raze"><path d="${raze}" fill="${p.a}" stroke="#ffe27a" stroke-width="1" stroke-linejoin="round"/></g>`, peste: miez, radial: true };
    },
  },
  gaura: {
    pal: ["gaura"], coada: "pana", rotund: true,
    corp(w, h, fs, p, id, s, st = 0) {
      const [a, b] = inElipsa(w, h, fs, 0.36, 0.24, 0.46 - 0.16 * st), rx = 1.5 * a, ry = Math.max(0.3 * b, 0.5 * fs), cy = 0.5 * b, gros = 0.52 * fs;
      const disc = `<linearGradient id="${id}d" gradientUnits="userSpaceOnUse" x1="${f1(-rx)}" x2="${f1(rx)}" y1="0" y2="0"><stop offset="0" stop-color="#ff5a00"/><stop offset=".22" stop-color="#ffb347"/><stop offset=".5" stop-color="#fff6dc"/><stop offset=".78" stop-color="#ffb347"/><stop offset="1" stop-color="#ff5a00"/></linearGradient>`;
      const arc = (sus) => `M${pt(-rx, cy)}A${f1(rx)} ${f1(ry)} 0 0 ${sus ? 1 : 0} ${pt(rx, cy)}`;
      const inel = (sus) => `<path d="${arc(sus)}" fill="none" stroke="url(#${id}d)" stroke-width="${f1(gros)}" stroke-linecap="round"/><path class="vbl-disc" d="${arc(sus)}" fill="none" stroke="#fff" stroke-width="${f1(gros * 0.25)}" stroke-dasharray="${f1(fs * 0.5)} ${f1(fs * 1.4)}" opacity=".35"/>`;
      // lumina discului din spate, adusă peste gaură de gravitație
      const lentila = `<path d="M${pt(-a * 1.05, 0)}A${f1(a * 1.05)} ${f1(b * 1.14)} 0 0 1 ${pt(a * 1.05, 0)}" fill="none" stroke="url(#${id}d)" stroke-width="${f1(gros * 0.55)}" opacity=".9"/>`;
      return { d: elipsa(a, b), ext: [-rx - gros, -b * 1.14 - gros, rx + gros, Math.max(b, cy + ry + gros)], spate: disc + lentila + inel(true), peste: inel(false), radial: true };
    },
  },
  aurora: {
    pal: ["aurora"], coada: "pana",
    corp(w, h, fs, p, id, s, st = 0) {
      const hw = w / 2 + 0.85 * fs, hh = h / 2 + 0.55 * fs, A = (0.32 - 0.1 * st) * fs, r = 0.62 * fs, k = la(Math.round(hw / (1.25 * fs)), 2, 6) * 2;
      let d = `M${pt(-hw, hh - r)}V${f1(-hh)}`;
      for (let i = 0; i < k; i++) { const x0 = -hw + (i / k) * 2 * hw, x1 = -hw + ((i + 1) / k) * 2 * hw; d += `Q${pt((x0 + x1) / 2, -hh + (i % 2 ? A : -A) * 1.6)} ${pt(x1, -hh)}`; }
      d += `V${f1(hh - r)}A${f1(r)} ${f1(r)} 0 0 1 ${pt(hw - r, hh)}H${f1(-hw + r)}A${f1(r)} ${f1(r)} 0 0 1 ${pt(-hw, hh - r)}Z`;
      const perdea = `<pattern id="${id}v" width="${f1(1.1 * fs)}" height="10" patternUnits="userSpaceOnUse"><rect x="0" width="${f1(0.16 * fs)}" height="10" fill="#fff" opacity=".22"/><rect x="${f1(0.5 * fs)}" width="${f1(0.07 * fs)}" height="10" fill="#fff" opacity=".18"/>${calm() ? "" : `<animateTransform attributeName="patternTransform" type="translate" values="0 0;${f1(0.55 * fs)} 0;0 0" dur="3.2s" repeatCount="indefinite"/>`}</pattern>`;
      const lum = `<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#9dffd7" stop-opacity=".28"/><stop offset="1" stop-color="#9dffd7" stop-opacity="0"/></linearGradient>`;
      return { d, ext: [-hw, -hh - A * 1.7, hw, hh], peste: perdea + lum + `<g clip-path="url(#${id}c)"><rect x="${f1(-hw)}" y="${f1(-hh - A * 2)}" width="${f1(2 * hw)}" height="${f1(2 * hh + A * 2)}" fill="url(#${id}v)"/><rect x="${f1(-hw)}" y="${f1(-hh - A * 2)}" width="${f1(2 * hw)}" height="${f1(2 * hh + A * 2)}" fill="url(#${id}w)"/></g>` };
    },
  },
  galaxie: {
    pal: ["galaxie"], coada: "pana", rotund: true,
    corp(w, h, fs, p, id, s, st = 0) {
      const [a, b] = inElipsa(w, h, fs, 0.36, 0.24, 0.46 - 0.16 * st), R = (1.5 - 0.2 * st) * a, sy = b / a;
      // Două brațe în spirală, groase lângă miez și subțiri spre capăt, cu stele pe ele; cea mai mare parte iese de sub
      // balon, care e miezul galaxiei. (Se desenează în cerc, apoi se turtesc cât balonul.)
      const pas = 1.45 * Math.PI, r0 = 0.48, gros = (fs / sy ** 0.35) * 0.78;
      const punct = (f, t) => { const u = f + t * pas, r = R * (r0 + (1 - r0) * t); return [Math.cos(u) * r, Math.sin(u) * r, u, r]; };
      const brat = (f) => {
        const st_ = [], dr = [], mijloc = [];
        for (let i = 0; i <= 48; i++) {
          const t = i / 48, [x, y, u, r] = punct(f, t), dx = (1 - r0) * R * Math.cos(u) - r * pas * Math.sin(u), dy = (1 - r0) * R * Math.sin(u) + r * pas * Math.cos(u);
          const L = Math.hypot(dx, dy), g = gros * (1 - 0.68 * t);
          st_.push(pt(x - (dy / L) * g, y + (dx / L) * g)); dr.push(pt(x + (dy / L) * g, y - (dx / L) * g)); mijloc.push(pt(x, y));
        }
        return [`M${st_.join("L")}L${dr.reverse().join("L")}Z`, `M${mijloc.join("L")}`];
      };
      const brate = [0, Math.PI].map((f) => {
        const [contur, linie] = brat(f);
        return `<path d="${contur}" fill="${p.g}" stroke="${p.g}" stroke-width="${f1(0.5 * fs)}" stroke-linejoin="round" opacity=".38"/>`
          + `<path d="${contur}" fill="${p.a}" opacity=".78"/><path d="${linie}" fill="none" stroke="#fff" stroke-width="${f1(0.13 * fs)}" stroke-linecap="round" opacity=".8"/>`;
      }).join("");
      const praf = [0, Math.PI].flatMap((f) => Array.from({ length: 14 }, () => {
        const t = intre(0.05, 1), [x, y] = punct(f, t), j = gros * (1 - 0.68 * t) * intre(-1.6, 1.6);
        return `<circle cx="${f1(x + j * 0.6)}" cy="${f1(y + j * 0.6)}" r="${f1(intre(0.55, 1.5) / sy ** 0.5)}" fill="#fff" opacity="${f1(intre(0.55, 1))}"/>`;
      })).join("");
      const miez = `<radialGradient id="${id}m"><stop offset="0" stop-color="#ffe9fb" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9fb" stop-opacity="0"/></radialGradient><ellipse cx="0" cy="0" rx="${f1(a * 0.75)}" ry="${f1(b * 0.7)}" fill="url(#${id}m)"/>`;
      return { d: elipsa(a, b), ext: [-R - 0.5 * fs, -R * sy - 0.5 * fs, R + 0.5 * fs, R * sy + 0.5 * fs], spate: `<radialGradient id="${id}h"><stop offset=".55" stop-color="${p.g}" stop-opacity=".42"/><stop offset="1" stop-color="${p.g}" stop-opacity="0"/></radialGradient><g transform="scale(1 ${f1(sy * 100) / 100})"><circle r="${f1(R * 1.04)}" fill="url(#${id}h)"/><g class="vbl-gira">${brate}${praf}</g></g>`, peste: miez, radial: true };
    },
  },
  satelit: {
    pal: ["argint"], coada: "pana",
    corp(w, h, fs, p, id, s, st = 0) {
      const hw = w / 2 + 0.75 * fs, hh = h / 2 + 0.48 * fs, pw = 1.75 * fs, ph = 2 * hh * 0.9, g = 0.55 * fs;
      const panou = (v) => {
        const x0 = v > 0 ? hw + g : -hw - g - pw, celule = [1, 2].map((i) => `<path d="M${pt(x0 + (i * pw) / 3, -ph / 2)}V${f1(ph / 2)}" stroke="#d6e4ff" stroke-width=".9" opacity=".6"/>`).join("");
        return `<path d="M${pt(v * hw, 0)}H${f1(v * (hw + g))}" stroke="#c7d2e6" stroke-width="${f1(0.22 * fs)}"/><rect x="${f1(x0)}" y="${f1(-ph / 2)}" width="${f1(pw)}" height="${f1(ph)}" rx="2" fill="url(#${id}s)" stroke="#d6e4ff" stroke-width="1.2"/>${celule}<path d="M${pt(x0, 0)}H${f1(x0 + pw)}" stroke="#d6e4ff" stroke-width=".9" opacity=".6"/>`;
      };
      const grad = `<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a96ff"/><stop offset="1" stop-color="#1a3a9e"/></linearGradient>`;
      const ax = 0.42 * hw, an = (0.85 - 0.35 * st) * fs, antena = `<path d="M${pt(ax, -hh + 1)}L${pt(ax + 0.35 * fs, -hh - an)}" stroke="#c7d2e6" stroke-width="1.8"/><circle class="vbl-clipeste" cx="${f1(ax + 0.35 * fs)}" cy="${f1(-hh - an)}" r="${f1(0.15 * fs)}" fill="#ff5a5a"/>`;
      return { d: dreptunghi(hw, hh, 0.45 * fs), ext: [-hw - g - pw, -hh - an - 0.2 * fs, hw + g + pw, hh], spate: grad + panou(1) + panou(-1) + antena };
    },
  },
};
/* Ce forme are fiecare fel de vorbă, dacă vorba nu-și cere singură una. */
const POTRIVITE = {
  bun: ["bula", "nebuloasa", "stea", "planeta", "luna", "racheta", "cometa", "ozn", "hublou", "ecran", "semnal", "constelatie", "zodiac", "aurora", "galaxie", "satelit"],
  aur: ["stea", "soare"],
  gresit: ["nebuloasa", "luna", "ecran", "semnal", "bula"],
  scut: ["ecran", "planeta", "hublou"],
  liber: ["bula", "ecran", "semnal", "hublou", "nebuloasa"],
};
/* Când e strâmt: formele care nu cer loc în plus. */
const STRANSE = ["bula", "ecran", "semnal", "constelatie", "nebuloasa"];

// ---------- coada balonului: spre cască ----------

/* B: unde iese din balon (pe margine); T: vârful, lângă cască; spre: unitar, de la B la T. */
function coada(fel, B, T, fs, p, id) {
  const dx = T[0] - B[0], dy = T[1] - B[1], L = Math.hypot(dx, dy) || 1, u = [dx / L, dy / L], n = [-u[1], u[0]];
  if (fel === "bule") {
    const cer = [[0.2, 0.44], [0.55, 0.31], [0.86, 0.2]].map(([t, r]) => [B[0] + dx * t, B[1] + dy * t, Math.min(r * fs, L * 0.16)]);
    const c = cer.map(([x, y, r]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}"/>`).join("");
    return { contur: `<g fill="none" stroke="${p.l}" stroke-width="5">${c}</g>`, umplut: `<g fill="url(#${id}f)">${c}</g>` };
  }
  if (fel === "linie") {
    const C = [B[0] + u[0] * Math.min(0.9 * fs, L * 0.4), B[1] + u[1] * Math.min(0.9 * fs, L * 0.4)];
    return { spate: `<path d="M${pt(...B)}L${pt(...C)}L${pt(...T)}" fill="none" stroke="${p.l}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="${f1(T[0])}" cy="${f1(T[1])}" r="3" fill="${p.l}"/><circle class="vbl-unda" cx="${f1(T[0])}" cy="${f1(T[1])}" r="7" fill="none" stroke="${p.l}" stroke-width="1.2"/>` };
  }
  if (fel === "unde") {
    const v = Math.atan2(-dy, -dx), e = 30 * RAD;
    return { spate: [0.3, 0.55, 0.8].map((k, i) => { const r = L * k; return `<path class="vbl-unda" style="animation-delay:${i * 0.16}s" d="M${pt(T[0] + Math.cos(v - e) * r, T[1] + Math.sin(v - e) * r)}A${f1(r)} ${f1(r)} 0 0 1 ${pt(T[0] + Math.cos(v + e) * r, T[1] + Math.sin(v + e) * r)}" fill="none" stroke="${p.l}" stroke-width="2.8" stroke-linecap="round"/>`; }).join("") };
  }
  if (fel === "raza") {
    const b0 = la(0.5 * fs + 0.1 * L, 7, 26), b1 = la(0.9 * fs + 0.18 * L, 12, 40), I = [B[0] - u[0] * 0.3 * fs, B[1] - u[1] * 0.3 * fs];
    const raza = inchis([[I[0] + n[0] * b0, I[1] + n[1] * b0], [T[0] + n[0] * b1, T[1] + n[1] * b1], [T[0] - n[0] * b1, T[1] - n[1] * b1], [I[0] - n[0] * b0, I[1] - n[1] * b0]]);
    return { spate: `<linearGradient id="${id}z" gradientUnits="userSpaceOnUse" x1="${f1(I[0])}" y1="${f1(I[1])}" x2="${f1(T[0])}" y2="${f1(T[1])}"><stop offset="0" stop-color="#e6ffef" stop-opacity=".75"/><stop offset="1" stop-color="#b9ffd2" stop-opacity=".08"/></linearGradient><path class="vbl-raza" d="${raza}" fill="url(#${id}z)"/>` };
  }
  // pana: un vârf ușor curbat, care pornește din balon
  const b = la(0.58 * fs, 6, 13), I = [B[0] - u[0] * 0.45 * fs, B[1] - u[1] * 0.45 * fs], V = [T[0] - u[0] * 1.5, T[1] - u[1] * 1.5], k = 0.22 * b;
  const B1 = [I[0] + n[0] * b, I[1] + n[1] * b], B2 = [I[0] - n[0] * b, I[1] - n[1] * b];
  const Q1 = [(B1[0] + V[0]) / 2 + n[0] * k, (B1[1] + V[1]) / 2 + n[1] * k], Q2 = [(B2[0] + V[0]) / 2 + n[0] * k, (B2[1] + V[1]) / 2 + n[1] * k];
  const d = `M${pt(...B1)}Q${pt(...Q1)} ${pt(...V)}Q${pt(...Q2)} ${pt(...B2)}Z`;
  return { contur: `<path d="${d}" fill="none" stroke="${p.l}" stroke-width="5" stroke-linejoin="round"/>`, umplut: `<path d="${d}" fill="url(#${id}f)"/>` };
}

/* Unde iese coada din balon: pe drumul de la mijloc spre T, ultimul punct dinăuntru. */
let proba = null; // o cale ascunsă, ca să întrebăm browserul ce e înăuntru
function margine(d, T, ext) {
  try {
    if (!proba) {
      const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("style", "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden");
      proba = document.createElementNS("http://www.w3.org/2000/svg", "path");
      s.append(proba);
      document.body.append(s);
    }
    if (!proba.isConnected) document.body.append(proba.ownerSVGElement);
    proba.setAttribute("d", d);
    let a = 0, b = 1;
    for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (proba.isPointInFill(new DOMPoint(T[0] * m, T[1] * m))) a = m; else b = m; }
    return [T[0] * a, T[1] * a];
  } catch {
    // fără isPointInFill: marginea dreptunghiului în care stă
    const k = Math.min(...[[ext[2], T[0]], [-ext[0], -T[0]], [ext[3], T[1]], [-ext[1], -T[1]]].map(([e, t]) => (t > 0 ? e / t : Infinity)));
    return [T[0] * k * 0.92, T[1] * k * 0.92];
  }
}

// ---------- unde stă ----------

const taie = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
/* Trece segmentul P–Q prin dreptunghiul R, lărgit cu m? (puncte la cel mult 6 px unul de altul) */
const prin = (P, Q, R, m = 0) => {
  const n = Math.max(4, Math.ceil(Math.hypot(Q[0] - P[0], Q[1] - P[1]) / 6));
  for (let i = 1; i < n; i++) { const t = i / n, x = P[0] + (Q[0] - P[0]) * t, y = P[1] + (Q[1] - P[1]) * t; if (x > R[0] - m && x < R[2] + m && y > R[1] - m && y < R[3] + m) return true; }
  return false;
};

/* Cel mai bun loc pentru mijlocul balonului. E: ce cuprinde balonul, față de mijloc; C: casca [x, y, r];
   Z: unde are voie; tari: ce nu acoperă deloc; moi: ce poate acoperi, dacă n-are încotro; s: partea
   pe care ar sta firesc (1 = la dreapta căștii). Fără loc: null. */
function aseaza(E, C, Z, tari, moi, s, fs) {
  const [hx, hy, hr] = C, cap = [hx - hr * 0.95, hy - hr * 1.05, hx + hr * 0.95, hy + hr * 3.2], toate = [...tari, cap];
  // coada: cel mult cât câteva căști (pe telefon, scurtă) și niciodată de-a curmezișul trupului
  const trup = [hx - hr * 0.6, hy + hr * 1.2, hx + hr * 0.6, hy + hr * 3.2];
  const maxCoada = Math.min(7 * fs + 110, 4.7 * hr), ideal = hy - hr - (E[3] - E[1]) / 2 - 0.5 * fs;
  // locurile încercate: o grilă, plus cele lipite de marginile a ce trebuie ocolit (fâșiile înguste nu cad între două trepte)
  const locuri = (a, b, pas, lipit) => {
    const v = [];
    for (let x = a; x <= b; x += pas) v.push(x);
    for (const x of lipit) if (x >= a && x <= b) v.push(x);
    return v;
  };
  const xs = locuri(Z[0] - E[0], Z[2] - E[2], 6, toate.flatMap((o) => [o[2] - E[0], o[0] - E[2]]));
  const ys = locuri(Z[1] - E[1], Z[3] - E[3], 5, [ideal, ...toate.flatMap((o) => [o[3] - E[1], o[1] - E[3]])]);
  let bun = null;
  for (const cx of xs) {
    for (const cy of ys) {
      const R = [cx + E[0], cy + E[1], cx + E[2], cy + E[3]];
      if (toate.some((o) => taie(R, o) > 0)) continue;
      // Coada merge din mijlocul balonului spre cască și se vede de unde iese din el: pe linia asta se măsoară și tot ea
      // nu trece peste nimic de citit (cu o margine cât grosimea ei) și nici peste trup.
      const L = Math.hypot(hx - cx, hy - cy), ux = (hx - cx) / L, uy = (hy - cy) / L;
      const iese = Math.min(Math.abs(ux) > 1e-6 ? (ux > 0 ? E[2] : -E[0]) / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-6 ? (uy > 0 ? E[3] : -E[1]) / Math.abs(uy) : Infinity);
      const varf = L - hr * 0.82, dist = varf - iese;
      if (dist < 3 || dist > maxCoada) continue;
      const M = [cx, cy], V = [cx + ux * varf, cy + uy * varf];
      if (prin(M, V, trup) || tari.some((o) => prin(M, V, o, 0.3 * fs))) continue;
      const scor = dist + moi.reduce((a, o) => a + taie(R, o), 0) * 0.02 + ((cx - hx) * s < 0 ? 46 : 0) + Math.abs(cy - ideal) * 0.22 + (cy > hy ? 30 : 0);
      if (!bun || scor < bun.scor) bun = { cx, cy, scor, R };
    }
  }
  return bun;
}

// ---------- ce se întâmplă în jur ----------

/* Un punct pe marginea balonului (elipsa în care stă), la unghiul u. */
const peMargine = (E, u, k = 1) => [(E[0] + E[2]) / 2 + Math.cos(u) * ((E[2] - E[0]) / 2) * k, (E[1] + E[3]) / 2 + Math.sin(u) * ((E[3] - E[1]) / 2) * k];
const bucata = (el, cls, css, cadre, o) => { const i = document.createElement("i"); i.className = cls; Object.assign(i.style, css); el.append(i); i.animate(cadre, { fill: "both", ...o }); return i; };
const sus_ = () => intre(-Math.PI * 0.96, -Math.PI * 0.04); // jumătatea de sus: dedesubt e verbul
const EFECTE = {
  sclipiri(el, E, n, c, cat) {
    for (let i = 0; i < n; i++) {
      const [x, y] = peMargine(E, i % 3 === 2 ? intre(-0.35, 0.35) + (Math.random() < 0.5 ? 0 : Math.PI) : sus_(), intre(0.96, 1.18)), m = intre(9, 16);
      bucata(el, "vbl-sc", { left: `${f1(x)}px`, top: `${f1(y)}px`, "--m": `${f1(m)}px`, "--c": unul(c) }, [{ transform: "scale(0) rotate(0deg)", opacity: 0 }, { transform: "scale(1) rotate(45deg)", opacity: 1, offset: 0.45 }, { transform: "scale(0) rotate(90deg)", opacity: 0 }], { duration: intre(520, 820), delay: intre(60, cat * 0.6) });
    }
  },
  praf(el, E, n, c, cat) {
    for (let i = 0; i < n; i++) {
      const u = sus_(), [x, y] = peMargine(E, u, 0.95), d = intre(16, 34), m = intre(2.5, 4.5);
      bucata(el, "vbl-pr", { left: `${f1(x)}px`, top: `${f1(y)}px`, "--m": `${f1(m)}px`, "--c": unul(c) }, [{ transform: "translate(0,0) scale(.4)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: `translate(${f1(Math.cos(u) * d)}px,${f1(Math.sin(u) * d)}px) scale(1)`, opacity: 0 }], { duration: intre(800, 1200), delay: intre(0, cat * 0.35), easing: "cubic-bezier(.2,.7,.3,1)" });
    }
  },
  stele(el, E, n, c, cat) {
    for (let i = 0; i < n; i++) {
      const u = sus_(), [x, y] = peMargine(E, u, 0.9), d = intre(28, 62), m = intre(9, 15), r = intre(-200, 200);
      bucata(el, "vbl-st", { left: `${f1(x)}px`, top: `${f1(y)}px`, "--m": `${f1(m)}px`, "--c": unul(c) }, [{ transform: "translate(0,0) scale(.2) rotate(0deg)", opacity: 0 }, { transform: `translate(${f1(Math.cos(u) * d * 0.7)}px,${f1(Math.sin(u) * d * 0.7)}px) scale(1) rotate(${f1(r * 0.7)}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${f1(Math.cos(u) * d)}px,${f1(Math.sin(u) * d + 10)}px) scale(.6) rotate(${f1(r)}deg)`, opacity: 0 }], { duration: intre(760, 1050), delay: intre(40, 220), easing: "cubic-bezier(.15,.75,.35,1)" });
    }
  },
  cazatoare(el, E, n, c, cat) {
    for (let i = 0; i < n; i++) {
      const v = Math.random() < 0.5 ? 1 : -1, y = E[1] - intre(6, 26), x0 = v > 0 ? E[0] - 30 : E[2] + 30, x1 = v > 0 ? E[2] + 10 : E[0] - 10, l = intre(54, 86), u = Math.atan2(22, x1 - x0);
      bucata(el, "vbl-cz", { left: `${f1(x0)}px`, top: `${f1(y)}px`, "--l": `${f1(l)}px`, "--c": unul(c) }, [{ transform: `translate(0,0) rotate(${f1(u / RAD)}deg) scaleX(.3)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${f1(x1 - x0)}px,22px) rotate(${f1(u / RAD)}deg) scaleX(1)`, opacity: 0 }], { duration: intre(560, 720), delay: intre(150, cat * 0.45) + i * 260, easing: "cubic-bezier(.4,0,.8,.6)" });
    }
  },
  orbita(el, E, n, c, cat) {
    const cx = (E[0] + E[2]) / 2, cy = (E[1] + E[3]) / 2, a = (E[2] - E[0]) / 2 + 14, b = (E[3] - E[1]) / 2 * 0.62 + 8;
    for (let i = 0; i < n; i++) {
      const m = intre(7, 12), f0 = (i / n) * TAU, dur = intre(1500, 2000), cadre = Array.from({ length: 25 }, (_, k) => {
        const u = f0 + (k / 24) * TAU, z = Math.sin(u), q = 0.78 + 0.3 * z;
        return { transform: `translate(${f1(cx + Math.cos(u) * a)}px,${f1(cy + z * b)}px) scale(${f1(q)})`, zIndex: z > 0 ? 2 : -1, opacity: k === 0 ? 0 : k === 24 ? 0.4 : 1 };
      });
      bucata(el, "vbl-pl", { "--m": `${f1(m)}px`, "--c": c[i % c.length] }, cadre, { duration: dur, iterations: Math.max(1, Math.floor(cat / dur)), delay: 120 });
    }
  },
  puls(el, E, n, c) {
    const cx = (E[0] + E[2]) / 2, cy = (E[1] + E[3]) / 2, a = (E[2] - E[0]) / 2, b = (E[3] - E[1]) / 2;
    for (let i = 0; i < n; i++) bucata(el, "vbl-pu", { left: `${f1(cx - a)}px`, top: `${f1(cy - b)}px`, width: `${f1(2 * a)}px`, height: `${f1(2 * b)}px`, "--c": unul(c) }, [{ transform: "scale(.9)", opacity: 0.9 }, { transform: "scale(1.45)", opacity: 0 }], { duration: 760, delay: 140 + i * 260, easing: "cubic-bezier(.2,.7,.3,1)" });
  },
  nova(el, E, n, c) {
    const cx = (E[0] + E[2]) / 2, cy = (E[1] + E[3]) / 2, R = Math.max(E[2] - E[0], E[3] - E[1]) * 0.62;
    bucata(el, "vbl-nv", { left: `${f1(cx - R)}px`, top: `${f1(cy - R)}px`, width: `${f1(2 * R)}px`, height: `${f1(2 * R)}px`, "--c": c[0] }, [{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(.8)", opacity: 0.9, offset: 0.3 }, { transform: "scale(1.25)", opacity: 0 }], { duration: 820, delay: 60 });
  },
  pepite(el, E, n, c, cat) {
    for (let i = 0; i < n; i++) {
      const x = intre(E[0] + 10, E[2] - 10), y = E[1] + intre(4, 14), dx = intre(-36, 36), up = intre(26, 52), m = intre(8, 13);
      bucata(el, "vbl-st", { left: `${f1(x)}px`, top: `${f1(y)}px`, "--m": `${f1(m)}px`, "--c": unul(c) }, [{ transform: "translate(0,0) scale(.3) rotate(0deg)", opacity: 0 }, { transform: `translate(${f1(dx * 0.6)}px,${f1(-up)}px) scale(1) rotate(160deg)`, opacity: 1, offset: 0.45, easing: "ease-in" }, { transform: `translate(${f1(dx)}px,${f1(-up * 0.35)}px) scale(.7) rotate(300deg)`, opacity: 0 }], { duration: intre(820, 1100), delay: intre(80, cat * 0.4), easing: "cubic-bezier(.2,.8,.4,1)" });
    }
  },
};
/* Ce se întâmplă în jur, pe trepte: 1 = la început, 4 = de la zece la rând. */
const IN_JUR = {
  1: () => unul([[["sclipiri", 3]], [["praf", 6]], []]),
  2: () => unul([[["sclipiri", 5], ["praf", 6]], [["puls", 1], ["sclipiri", 4]], [["praf", 10]]]),
  3: () => unul([[["stele", 7], ["sclipiri", 5]], [["cazatoare", 1], ["sclipiri", 6], ["praf", 6]], [["orbita", 2], ["sclipiri", 5]]]),
  4: () => [["nova", 1], ["orbita", 3], ["stele", 9], ["cazatoare", 2], ["sclipiri", 7]],
  aur: () => [["nova", 1], ["pepite", 10], ["sclipiri", 8]],
  treapta: () => [["praf", 10], ["cazatoare", 1], ["sclipiri", 4]],
  viata: () => [["puls", 2], ["sclipiri", 5]],
  scut: () => [["puls", 2]],
  gresit: () => [],
};

// ---------- literele ----------

/* i: a câta literă; p: pasul dintre ele (ms), cu atât mai mic cu cât vorba e mai lungă: toate pornesc într-o jumătate de secundă. */
const LITERE = {
  val: (i, p) => [[{ transform: "none" }, { transform: "translateY(-.26em)" }, { transform: "none" }], { delay: 140 + i * p, duration: 420, easing: "ease-in-out" }],
  sar: (i) => [[{ transform: "none" }, { transform: "translateY(-.32em) scale(.95,1.1)" }, { transform: "translateY(0) scale(1.1,.88)" }, { transform: "none" }], { delay: 180 + (i % 3) * 90, duration: 380, easing: "ease-in-out" }],
  rotesc: (i, p) => [[{ transform: "perspective(3em) rotateY(-180deg) scale(.5)", opacity: 0 }, { transform: "none", opacity: 1 }], { delay: 60 + i * p, duration: 340, easing: "cubic-bezier(.3,1.5,.5,1)", fill: "backwards" }],
  scrie: (i, p) => [[{ opacity: 0, transform: "scale(1.6)" }, { opacity: 1, transform: "none" }], { delay: 80 + i * p, duration: 110, fill: "backwards" }],
  sclipesc: () => [[{ filter: "none" }, { filter: "brightness(1.7) drop-shadow(0 0 .18em #fff)" }, { filter: "none" }], { delay: intre(200, 900), duration: 380 }],
  warp: (i, p, s) => [[{ transform: `translateX(${-s * 1.6}em) scaleX(2.4)`, opacity: 0, filter: "blur(.1em)" }, { transform: "none", opacity: 1, filter: "none" }], { delay: 40 + i * p * 0.7, duration: 300, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }],
  plutesc: (i) => [[{ transform: "translateY(.05em)" }, { transform: "translateY(-.09em)" }], { duration: 520, iterations: 3, direction: "alternate", delay: (i % 2) * 130, easing: "ease-in-out" }],
  cad: (i, p) => [[{ transform: "translateY(-1.4em)", opacity: 0 }, { transform: "translateY(0) scale(1.1,.86)", opacity: 1, offset: 0.7 }, { transform: "none" }], { delay: 60 + i * p, duration: 340, fill: "backwards", easing: "ease-in" }],
};
/* Cum intră balonul (pornește din vârful cozii) și cum pleacă. */
const INTRA = {
  pocneste: () => [[{ transform: "scale(.12)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1, offset: 0.55 }, { transform: "scale(.96)", offset: 0.8 }, { transform: "none", opacity: 1 }], 380],
  umfla: () => [[{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1.2)", opacity: 1, offset: 0.42 }, { transform: "scale(.93)", offset: 0.66 }, { transform: "scale(1.03)", offset: 0.84 }, { transform: "none", opacity: 1 }], 560],
  warp: (s) => [[{ transform: `translateX(${-s * 40}px) scale(2.2,.3)`, opacity: 0, filter: "blur(5px)" }, { transform: "scale(.96,1.04)", opacity: 1, filter: "blur(0px)", offset: 0.7 }, { transform: "none", opacity: 1, filter: "none" }], 420],
  teleport: () => [[{ transform: "scale(1,.05)", opacity: 0 }, { transform: "scale(1,.05)", opacity: 1, offset: 0.2 }, { transform: "scale(1,1.08)", opacity: 0.6, offset: 0.5 }, { transform: "scale(1,.98)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], 420],
  leagan: (s) => [[{ transform: `rotate(${-s * 28}deg) scale(.4)`, opacity: 0 }, { transform: `rotate(${s * 6}deg) scale(1.05)`, opacity: 1, offset: 0.55 }, { transform: `rotate(${-s * 2}deg)`, offset: 0.8 }, { transform: "none", opacity: 1 }], 600],
  cade: () => [[{ transform: "translateY(-46px) scale(.9)", opacity: 0 }, { transform: "translateY(4px) scale(1.04,.95)", opacity: 1, offset: 0.65 }, { transform: "none", opacity: 1 }], 480],
  bland: () => [[{ transform: "translateY(12px) scale(.88)", opacity: 0 }, { transform: "none", opacity: 1 }], 380],
};
const PLEACA = {
  stinge: () => [[{ opacity: 1 }, { transform: "scale(1.05)", opacity: 0 }], 220],
  inapoi: () => [[{ opacity: 1 }, { transform: "scale(.1)", opacity: 0 }], 240],
  urca: () => [[{ opacity: 1 }, { transform: "translateY(-22px)", opacity: 0 }], 260],
  warp: (s) => [[{ opacity: 1 }, { transform: `translateX(${s * 50}px) scale(1.8,.4)`, opacity: 0, filter: "blur(4px)" }], 220],
};

// ---------- spune ----------

const pungi = new Map();
function dinPunga(cheie, lista, inafara) {
  let p = pungi.get(cheie);
  if (!p?.length) { p = amesteca(lista); pungi.set(cheie, p); }
  // nu de două ori la rând același lucru, nici când se reface punga
  if (p.length > 1 && inafara != null && p.at(-1) === inafara) p.unshift(p.pop());
  return p.pop();
}
let acum = null, ultimaForma = null, ultimaPaleta = null, nr = 0;

/** Astronautul spune ceva, într-un balon.
 *  cine: { capul() → [x, y, r] pe ecran (mijlocul căștii și raza), buze(text, ms) };
 *  unde: { loc (elementul în care se pune balonul), zona (cât are voie: dreptunghiul unui element),
 *          feri (elementele pe care nu le acoperă), lasa (pe care le poate acoperi: se sting cât stă el) };
 *  ce: { fel: o listă din VORBE („t1”…„t4”, „aur”, „treapta”, „primul”, „viata”, „scut”, „gresit”) ori
 *        null, cu `text`; sir, x: șirul și înmulțitorul, pentru {n} și {x}; treapta: 1–4, cât de bogat;
 *        cat: cât stă (ms); forma, paleta: numai pentru probe }. */
export function spune(cine, unde, ce = {}) {
  taci(true);
  const { loc } = unde;
  if (!loc?.isConnected) return null;
  const C0 = cine.capul?.();
  if (!C0 || !C0[2]) return null;
  const linistit = calm(), fel = ce.fel || null;
  // Vorba: cea dată ori una din listă; pentru cazul în care nu încape, încă trei, mai scurte, din aceeași listă.
  const vorbe = [];
  if (ce.text) vorbe.push([ce.text, null], ...(ce.rezerve || []).map((x) => [x, null])); // `rezerve`: mai scurte, dacă nu încape
  else if (fel && VORBE[fel]) {
    const v = dinPunga(fel, VORBE[fel]), cu = (x) => (Array.isArray(x) ? x : [x, null]);
    vorbe.push(cu(v), ...amesteca(VORBE[fel].map(cu).filter((x) => x[0] !== cu(v)[0])).slice(0, 8).sort((a, b) => a[0].length - b[0].length).slice(0, 3));
  }
  if (!vorbe.length) return null;
  const n = ce.sir || 0;
  const completeaza = (x) => x.replace("{n stele}", `${n}${n % 100 >= 20 || (n >= 100 && n % 100 === 0) ? " de" : ""} stele`).replace("{n}", n).replace("{x}", ce.x || 2);
  const tip = fel === "aur" || fel === "perfect" ? "aur" : fel === "gresit" || fel === "pierdut" ? "gresit" : fel === "scut" ? "scut" : fel ? "bun" : "liber";
  const treapta = la(ce.treapta || 1, 1, 4);
  const alege = (f) => ce.paleta || (tip === "aur" && f !== "soare" ? "aur" : tip === "gresit" && f === "ecran" ? "ambra" : tip === "gresit" && f === "bula" ? "ploaie" : null) || dinPunga(`p-${f}`, FORME[f].pal, ultimaPaleta);

  // locul: totul în coordonatele lui `loc`
  const L = loc.getBoundingClientRect(), rel = (r) => [r.left - L.left, r.top - L.top, r.right - L.left, r.bottom - L.top];
  const Zr = (unde.zona || loc).getBoundingClientRect(), Z = rel(Zr).map((v, i) => v + (i < 2 ? 6 : -6));
  const vazut = (e) => e && e.isConnected && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden";
  const tari = (unde.feri || []).filter(vazut).map((e) => rel(e.getBoundingClientRect())).filter((r) => r[2] > r[0] && r[3] > r[1]);
  // moi: le poate acoperi, dacă n-are încotro; cele din `lasa` se și sting cât stă balonul peste ele, cele din `peste` nu
  const lasa = (unde.lasa || []).filter(vazut), moi = [...lasa, ...(unde.peste || []).filter(vazut)].map((e) => rel(e.getBoundingClientRect()));
  const C = [C0[0] - L.left, C0[1] - L.top, C0[2]];
  const s = ce.spre || ((Z[0] + Z[2]) / 2 >= C[0] ? 1 : -1);

  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.style.visibility = "hidden";
  const t = document.createElement("p");
  t.className = "vbl-text";
  el.append(t);
  loc.append(el);
  const scrie = (x) => { t.innerHTML = x.split(" ").map((c) => `<span class="vbl-cuv">${[...c].map((l) => `<span class="vbl-l">${l}</span>`).join("")}</span>`).join(" "); };

  // Mărimea crește cu treapta. Locul cel mai bun e deasupra căștii: dacă acolo nu încape, balonul se strânge (litera
  // puțin mai mică, apoi tot ce are în jur mai aproape); abia apoi stă alături ori mai jos. Forma cerută de vorbă
  // rămâne oriunde ar sta; cea aleasă la întâmplare lasă locul unei forme mai strânse, dacă aceea încape sus.
  const mic = Math.min(ecran.latime(), 1100) < 600, baza = (mic ? 14.5 : 16.5) * ecran.k * [1, 1.06, 1.13, 1.22][treapta - 1] * (tip === "aur" ? 1.08 : 1); // ecranul ales în „Setări” (joc-ecran.js)
  let fs = baza, w = 0, h = 0, forma = "bula", paleta = "neon", text = "", masurat = new Map();
  let lin = 0; // 1: tot pe un rând, pentru fâșiile înguste de lângă cască
  const masoara = () => {
    const lat = lin ? 40 : (mic ? 10.5 : 12) * (FORME[forma].rotund ? 0.7 : 1), cheie = `${f1(fs)}|${lat}`;
    if (!masurat.has(cheie)) {
      Object.assign(t.style, { fontSize: `${f1(fs)}px`, width: "max-content", maxWidth: `${lat}em` }); // (într-un punct, altfel s-ar rupe la fiecare cuvânt)
      const r = document.createRange();
      r.selectNodeContents(t);
      masurat.set(cheie, [Math.ceil(r.getBoundingClientRect().width) + 2, Math.ceil(t.getBoundingClientRect().height), lat]);
    }
    [w, h] = masurat.get(cheie);
    Object.assign(t.style, { fontSize: `${f1(fs)}px`, maxWidth: `${masurat.get(cheie)[2]}em` });
  };
  const incearca = (f, k, st, l) => {
    fs = baza * k; lin = l;
    masoara();
    const corp_ = FORME[f].corp(w, h, fs, PAL[paleta], `vb${nr}`, s, st), poz_ = aseaza(corp_.ext.map((v, i) => v + (i < 2 ? -3 : 3)), C, Z, tari, moi, s, fs);
    if (window.PROBA) (window.PROBA.baloaneDbg ||= []).push({ f, k, st, l, fs: Math.round(fs), w, h, E: corp_.ext.map(Math.round), poz: poz_ && [Math.round(poz_.cx), Math.round(poz_.cy)] });
    return poz_ && { forma: f, paleta, fs, lin: l, text, corp: corp_, poz: poz_, sus: poz_.cy < C[1] - 0.2 * C[2] };
  };
  if (window.PROBA) window.PROBA.baloaneDbg = [{ Z: Z.map(Math.round), C: C.map(Math.round), tari: tari.map((r) => r.map(Math.round)) }];
  // [litera, podoabe strânse, pe un rând]: întâi se strâng podoabele (raze, inele, aripi), apoi vorba se întinde pe un
  // rând, abia apoi scade litera, nu mai mică de atât: să se citească. Formele rotunde nu se întind pe un rând.
  const TREPTE = mic ? [[1, 0, 0], [1, 1, 0], [1, 1, 1], [0.93, 1, 1], [0.86, 1, 1], [0.93, 1, 0], [0.86, 1, 0]]
    : [[1, 0, 0], [1, 1, 0], [1, 1, 1], [0.9, 0, 0], [0.9, 1, 0], [0.9, 1, 1], [0.82, 1, 0], [0.82, 1, 1]];
  // Prima vorbă care stă lângă cască, deasupra; dacă nu e niciuna, cea dintâi care a găsit loc, oriunde.
  let ales = null;
  for (const [x, cerut] of vorbe) {
    text = completeaza(x);
    scrie(text);
    masurat = new Map();
    const ceruta = ce.forma || cerut;
    let f0 = ceruta || dinPunga(`f-${tip}`, POTRIVITE[tip], ultimaForma);
    if (!FORME[f0]) f0 = "bula";
    const p0 = alege(f0);
    let gasit = null;
    for (const f of [f0, ...amesteca(STRANSE.filter((y) => y !== f0)).slice(0, 2)]) {
      forma = f; paleta = f === f0 ? p0 : alege(f);
      for (const [k, st, l] of TREPTE) {
        if (l && FORME[f].rotund) continue;
        const v = incearca(f, k, st, l);
        if (v && (!gasit || (v.sus && !gasit.sus))) gasit = v;
        if (gasit?.sus) break;
      }
      if (gasit?.sus || (gasit && ceruta && f === f0)) break;
    }
    if (gasit && (!ales || (gasit.sus && !ales.sus))) ales = gasit;
    if (ales?.sus) break;
  }
  if (!ales) { el.remove(); return null; }
  ({ forma, paleta, fs, text, lin } = ales);
  const { corp, poz } = ales;
  scrie(text); masurat = new Map(); masoara(); // textul ales, la mărimea aleasă
  el.className = `vbl vbl--${forma}`;
  nr += 1;
  ultimaForma = forma; ultimaPaleta = paleta;
  const p = PAL[paleta], id = `vb${nr - 1}`, F = FORME[forma], E = corp.ext;
  const { cx, cy } = poz, T0 = [C[0] - cx, C[1] - cy], dT = Math.hypot(...T0);
  const T = [T0[0] - (T0[0] / dT) * C[2] * 0.82, T0[1] - (T0[1] / dT) * C[2] * 0.82]; // vârful cozii: lângă cască, nu în ea
  const B = margine(corp.d, T, E), cd = coada(F.coada, B, T, fs, p, id);
  // pânza: cât balonul, coada și strălucirea
  const M = 26, V = [Math.min(E[0], T[0]) - M, Math.min(E[1], T[1]) - M, Math.max(E[2], T[0]) + M, Math.max(E[3], T[1]) + M];
  const gr = F.radial
    ? `<radialGradient id="${id}f" gradientUnits="userSpaceOnUse" cx="0" cy="${f1(-0.15 * (E[3] - E[1]) / 2)}" r="${f1(Math.max(E[2] - E[0], E[3] - E[1]) / 2)}"><stop offset="0" stop-color="${p.f[0]}"/><stop offset=".8" stop-color="${p.f[1]}"/></radialGradient>`
    : `<linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(E[1])}" x2="0" y2="${f1(E[3])}"><stop offset="0" stop-color="${p.f[0]}"/><stop offset="1" stop-color="${p.f[1]}"/></linearGradient>`;
  const luciu = F.fara ? "" : `<ellipse cx="${f1(-(E[2] - E[0]) * 0.16)}" cy="${f1(E[1] * 0.62)}" rx="${f1((E[2] - E[0]) * 0.3)}" ry="${f1((E[3] - E[1]) * 0.16)}" fill="#fff" opacity=".13"/>`;
  const svg = `<svg class="vbl-forma" viewBox="${f1(V[0])} ${f1(V[1])} ${f1(V[2] - V[0])} ${f1(V[3] - V[1])}" style="left:${f1(V[0])}px;top:${f1(V[1])}px;width:${f1(V[2] - V[0])}px;height:${f1(V[3] - V[1])}px;--g:${p.g}">
    <defs>${gr}<clipPath id="${id}c"><path d="${corp.d}"/></clipPath>${PRAF(id)}</defs>
    ${cd.spate || ""}${corp.spate || ""}
    ${cd.contur || ""}<path d="${corp.d}" fill="none" stroke="${p.l}" stroke-width="5" stroke-linejoin="round"/>
    ${cd.umplut || ""}<path d="${corp.d}" fill="url(#${id}f)"/>
    <g clip-path="url(#${id}c)">${luciu}<rect x="${f1(E[0])}" y="${f1(E[1])}" width="${f1(E[2] - E[0])}" height="${f1(E[3] - E[1])}" fill="url(#${id}p)" opacity="${p.u ? 0.55 : 0.3}"/></g>
    ${corp.peste || ""}
  </svg>`;
  el.insertAdjacentHTML("afterbegin", svg + (corp.html || ""));
  Object.assign(t.style, { width: `${w}px`, left: `${f1(-w / 2)}px`, top: `${f1(-h / 2 + 0.04 * fs)}px`, color: p.t });
  t.classList.add(p.u ? "vbl-text--u" : "vbl-text--d");
  t.style.setProperty("--u", p.u || "transparent");
  t.style.setProperty("--g", p.g);
  Object.assign(el.style, { left: `${f1(cx)}px`, top: `${f1(cy)}px`, transformOrigin: `${f1(T[0])}px ${f1(T[1])}px`, visibility: "" });

  // cât stă și cum se mișcă
  const cat = ce.cat || (linistit ? 3400 : 3200); // cât să apuci să citești, fără grabă (elevii spuneau că dispar prea repede)
  const [intra, litere, pleaca] = alegeMiscarea(tip, forma, treapta);
  if (!linistit) {
    const [ci, di] = INTRA[intra](s);
    el.animate(ci, { duration: di, easing: "ease-out", fill: "backwards" });
    const toate = [...t.querySelectorAll(".vbl-l")], pas = Math.min(32, 460 / Math.max(1, toate.length));
    if (litere) toate.forEach((l, i) => { const [k, o] = LITERE[litere](i, pas, s); l.animate(k, { fill: "none", ...o }); });
    const fx = el.appendChild(Object.assign(document.createElement("div"), { className: "vbl-fx" })), culori = [p.l, p.g, "#ffffff", ...(tip === "aur" ? ["#ffe27a", "#ffb400"] : [p.a])];
    const jur = fel === "treapta" || fel === "viata" ? fel : tip === "bun" ? treapta : tip;
    for (const [f, k] of IN_JUR[jur]?.() || []) EFECTE[f](fx, E, k, culori, cat);
  } else el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: "backwards" });
  lasa.forEach((e, i) => { if (taie(poz.R, moi[i]) > 0) e.classList.add("vbl-sub"); });
  cine.buze?.(text, cat);
  const [cp, dp] = PLEACA[linistit ? "stinge" : pleaca](s);
  const pleacat = setTimeout(() => { el.animate(cp, { duration: dp, easing: "ease-in", fill: "forwards" }); }, Math.max(0, cat - dp));
  const gata = setTimeout(() => taci(true), cat);
  acum = { el, lasa, stinge() { clearTimeout(pleacat); clearTimeout(gata); el.remove(); lasa.forEach((e) => e.classList.remove("vbl-sub")); } };
  const spus = { text, forma, paleta, fs: Math.round(fs * 10) / 10, loc: poz.R.map(Math.round), coada: F.coada, varf: T.map(Math.round), sus: ales.sus };
  if (window.PROBA?.baloane) (window.PROBA.baloane.spuse ||= []).push({ ...spus, t: Math.round(performance.now()) });
  return spus;
}

/* Cum intră, cum joacă literele, cum pleacă: după fel, formă și treaptă. */
function alegeMiscarea(tip, forma, treapta) {
  if (tip === "gresit") return ["bland", unul(["", "plutesc"]), "urca"];
  if (tip === "scut") return [unul(["teleport", "pocneste"]), "", "stinge"];
  if (forma === "racheta" || forma === "cometa") return ["warp", unul(["warp", "val", ""]), "warp"];
  if (forma === "ecran" || forma === "semnal" || forma === "satelit") return ["teleport", unul(["scrie", "scrie", "sclipesc"]), unul(["stinge", "inapoi"])];
  if (forma === "ozn") return ["cade", unul(["val", "plutesc"]), "urca"];
  const intra = treapta >= 3 ? unul(["umfla", "leagan", "pocneste"]) : unul(["pocneste", "umfla", "leagan", "cade"]);
  const litere = treapta >= 3 ? unul(["val", "sar", "rotesc", "sclipesc"]) : unul(["", "val", "sclipesc", "rotesc"]);
  return [intra, litere, unul(["stinge", "inapoi", "urca"])];
}

/** Balonul pleacă pe loc (vine verbul următor, se iese din joc). `iute`: fără să se mai vadă plecând. */
export function taci(iute = false) {
  const a = acum;
  acum = null;
  if (!a) return;
  // de unde a ajuns: dacă tocmai pleca (ori plecase), nu se mai aprinde la loc
  const op = +getComputedStyle(a.el).opacity;
  if (iute || calm() || !(op > 0.05)) return a.stinge();
  a.el.animate([{ opacity: op }, { opacity: 0 }], { duration: 140 * op, fill: "forwards" }).finished.then(() => a.stinge(), () => a.stinge());
  setTimeout(() => a.stinge(), 400); // și dacă nu vine niciun cadru (verbul următor se desenează), tot pleacă
}

if (window.PROBA) window.PROBA.baloane = { spune, taci, FORME: Object.keys(FORME), PAL: Object.keys(PAL) };
