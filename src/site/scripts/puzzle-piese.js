// =========================================================
// ALBUMUL: cum se taie o imagine în piese.
//
// FORMA PIESELOR NU SE ȚINE NICĂIERI. Iese mereu aceeași din numărul imaginii (samanta): piesa a
// șaptea are aceeași formă la elev, la profesor și peste un an. Deci taie() nu se mai schimbă. În
// bază stau numai numerele pieselor câștigate, iar în galeată, desenul fiecăreia (bucatile()).
//
// Unitatea de măsură: lățimea imaginii = 1, cu y în jos. Piesele se numără de la 0, pe rânduri.
// Din ele fac: motorul 3D (puzzle-3d.js), corpuri cu grosime; albumul (album.js), șanțurile în
// care cad.
// =========================================================

/* Întâmplare care iese mereu la fel din aceeași sămânță. */
function zaruri(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PE_CURBA = 11; // puncte de fiecare treime de muchie

/* Muchia dintre două piese, de la (0, 0) la (lung, 0), cu limba spre y pozitiv. `s`: latura
   unei piese. Trei curbe: umărul, capul limbii, celălalt umăr. */
function muchie(lung, s, zar) {
  const putin = (k) => (zar() - 0.5) * k * s;
  const m = lung / 2 + putin(0.13), c = putin(0.05), k = 1.02 + zar() * 0.2;
  const st = [m - 0.1 * s, 0.1 * s + c], dr = [m + 0.1 * s, 0.1 * s + c];       // gâtul
  const ust = [m + putin(0.07), -0.085 * s + c], udr = [m + putin(0.07), -0.085 * s + c];
  // capul continuă direcția gâtului: fără colțuri
  const prel = (g, u) => [g[0] + (g[0] - u[0]) * k * 1.12, g[1] + (g[1] - u[1]) * k * 1.12];
  const curbe = [[[0, 0], [lung * 0.22, putin(0.1)], ust, st], [st, prel(st, ust), prel(dr, udr), dr], [dr, udr, [lung * 0.78, putin(0.1)], [lung, 0]]];
  const p = [[0, 0]];
  for (const [a, b, d, e] of curbe) {
    for (let i = 1; i <= PE_CURBA; i++) {
      const t = i / PE_CURBA, u = 1 - t, q = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      p.push([0, 1].map((x) => a[x] * q[0] + b[x] * q[1] + d[x] * q[2] + e[x] * q[3]));
    }
  }
  return p;
}

/** Taie. `raport`: înălțimea imaginii față de lățime. Întoarce `piese`: { i, rand, coloana, cx, cy (mijlocul
 *  locului ei), contur: [[x, y], …] }, în sensul acelor de ceasornic, și `muchii`: liniile dintre piese. */
export function taie({ coloane, randuri, raport, samanta }) {
  const zar = zaruri(samanta * 7919 + coloane * 31 + randuri);
  const l = 1 / coloane, h = raport / randuri, s = Math.min(l, h);
  const culcate = [], drepte = []; // culcate[rand][coloana] = muchia de SUB piesă; drepte[rand][coloana] = cea din dreapta ei
  for (let r = 0; r < randuri; r++) {
    culcate.push([]); drepte.push([]);
    for (let c = 0; c < coloane; c++) {
      const incotro = () => (zar() < 0.5 ? 1 : -1);
      if (r < randuri - 1) { const k = incotro(); culcate[r].push(muchie(l, s, zar).map(([u, v]) => [c * l + u, (r + 1) * h + v * k])); }
      if (c < coloane - 1) { const k = incotro(); drepte[r].push(muchie(h, s, zar).map(([u, v]) => [(c + 1) * l + v * k, r * h + u])); }
    }
  }
  const piese = [];
  for (let r = 0; r < randuri; r++) for (let c = 0; c < coloane; c++) {
    const sus = r ? culcate[r - 1][c] : [[c * l, 0], [(c + 1) * l, 0]];
    const dreapta = c < coloane - 1 ? drepte[r][c] : [[1, r * h], [1, (r + 1) * h]];
    const jos = [...(r < randuri - 1 ? culcate[r][c] : [[c * l, raport], [(c + 1) * l, raport]])].reverse();
    const stanga = [...(c ? drepte[r][c - 1] : [[0, r * h], [0, (r + 1) * h]])].reverse();
    piese.push({ i: r * coloane + c, rand: r, coloana: c, cx: (c + 0.5) * l, cy: (r + 0.5) * h,
      contur: [sus, dreapta, jos, stanga].flatMap((m) => m.slice(0, -1)) });
  }
  return { coloane, randuri, raport, latura: s, piese, muchii: [...culcate.flat(), ...drepte.flat()] };
}

/** Un șir de puncte, ca drum de SVG, la o mie de unități lățime. */
export const drum = (puncte, inchis = false) =>
  `M${puncte.map(([x, y]) => `${(x * 1000).toFixed(1)} ${(y * 1000).toFixed(1)}`).join("L")}${inchis ? "Z" : ""}`;

// ---------- desenul fiecărei piese, ca fișier separat ----------

const PESTE = 3; // cu câți pixeli trece desenul peste contur: la margine, culorile nu se amestecă cu golul

/** Dreptunghiul din imagine în care încape piesa, în pixeli: [x, y, lățime, înălțime]. */
export function cutia({ contur }, latime, inaltime) {
  const x = contur.map((p) => p[0] * latime), y = contur.map((p) => p[1] * latime);
  const [x0, y0] = [Math.max(0, Math.floor(Math.min(...x)) - PESTE), Math.max(0, Math.floor(Math.min(...y)) - PESTE)];
  return [x0, y0, Math.min(latime, Math.ceil(Math.max(...x)) + PESTE) - x0, Math.min(inaltime, Math.ceil(Math.max(...y)) + PESTE) - y0];
}

/** Taie desenul fiecărei piese, după conturul ei: [{ i, blob }]. Se cheamă numai la profesor. */
export async function bucatile(taiere, poza) {
  const { width: l, height: h } = poza, iese = [];
  for (const p of taiere.piese) {
    const [x, y, w, inalt] = cutia(p, l, h), c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = w; c.height = inalt;
    g.translate(-x, -y);
    g.beginPath();
    p.contur.forEach(([u, v], k) => g[k ? "lineTo" : "moveTo"](u * l, v * l));
    g.closePath();
    g.lineWidth = PESTE * 2; g.lineJoin = "round";
    g.fill(); g.stroke();
    g.globalCompositeOperation = "source-in";
    g.drawImage(poza, 0, 0);
    iese.push({ i: p.i, blob: await new Promise((gata) => c.toBlob(gata, "image/webp", 0.92)) });
  }
  return iese;
}

/** E punctul înăuntrul conturului? */
export function inauntru(contur, x, y) {
  let da = false;
  for (let i = 0, j = contur.length - 1; i < contur.length; j = i++) {
    const [xi, yi] = contur[i], [xj, yj] = contur[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) da = !da;
  }
  return da;
}

/* Conturul, umplut cu triunghiuri: se tot taie câte o „ureche”. */
function triunghiuri(p) {
  const cruce = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const raman = p.map((_, i) => i), iese = [];
  let k = 0, degeaba = 0;
  while (raman.length > 3 && degeaba < raman.length) {
    const n = raman.length, ia = raman[(k + n - 1) % n], ib = raman[k % n], ic = raman[(k + 1) % n];
    const a = p[ia], b = p[ib], c = p[ic];
    const ureche = cruce(a, b, c) > 1e-12 && !raman.some((i) => i !== ia && i !== ib && i !== ic
      && cruce(a, b, p[i]) >= 0 && cruce(b, c, p[i]) >= 0 && cruce(c, a, p[i]) >= 0);
    if (ureche) { iese.push(ia, ib, ic); raman.splice(k % n, 1); degeaba = 0; } else degeaba += 1;
    k = (k + 1) % raman.length;
  }
  return [...iese, ...raman.slice(0, 3)];
}

/** Piesele, ca un singur corp pentru placa video: fața (cu muchia teșită), marginea de carton și spatele.
 *  Vârful: x, y, z, normala, u, v, felul (0 fața, 1 marginea, 2 spatele). Locurile sunt față de mijlocul piesei.
 *  `felii[i]` spune de unde până unde sunt triunghiurile piesei i, iar `umbra`, numai ale siluetei. */
export function corpuri({ piese, raport, latura }, gros = latura * 0.15) {
  const tesit = latura * 0.034, v = [], idx = [], felii = [];
  for (const { contur, cx, cy } of piese) {
    const n = contur.length, de = idx.length, baza = v.length / 9;
    const directii = contur.map((p, i) => {
      const q = contur[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], lung = Math.hypot(dx, dy) || 1;
      return [dy / lung, -dx / lung]; // în afară
    });
    const inele = [[], [], [], [], []]; // marginea feței, umărul teșit, sus pe cant, jos pe cant, spatele
    contur.forEach(([x, y], i) => {
      const a = directii[(i + n - 1) % n], b = directii[i];
      let nx = a[0] + b[0], ny = a[1] + b[1];
      const lung = Math.hypot(nx, ny) || 1;
      nx /= lung; ny /= lung;
      const colt = tesit / Math.max(0.5, nx * b[0] + ny * b[1]);
      const pune = (inel, px, py, z, normala, fel) => inele[inel].push([px - cx, py - cy, z, ...normala, px, py / raport, fel]);
      pune(0, x - nx * colt, y - ny * colt, gros, [0, 0, 1], 0);
      pune(1, x, y, gros - tesit * 0.8, [nx * 0.82, ny * 0.82, 0.57], 0);
      pune(2, x, y, gros - tesit * 0.8, [nx, ny, 0], 1);
      pune(3, x, y, 0, [nx, ny, 0], 1);
      pune(4, x, y, 0, [0, 0, -1], 2);
    });
    inele.forEach((inel) => inel.forEach((p) => v.push(...p)));
    const t = triunghiuri(contur);
    t.forEach((i) => idx.push(baza + i));
    const dupaFata = idx.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (const [x, y] of [[0, 1], [2, 3]]) idx.push(baza + x * n + i, baza + y * n + i, baza + y * n + j, baza + x * n + i, baza + y * n + j, baza + x * n + j);
    }
    t.forEach((i) => idx.push(baza + 4 * n + i));
    felii.push({ de, cate: idx.length - de, umbra: dupaFata - de });
  }
  return { varfuri: new Float32Array(v), idx: new Uint16Array(idx), felii, gros };
}
