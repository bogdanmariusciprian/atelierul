/* „Vezi lecțiile” (bannerul de pe Acasă): când treci cu mouse-ul, butonul se preface într-o
   panglică-săgeată cu „Către lecții” scris pe ea. Când pleci cu mouse-ul, totul se întoarce,
   prin aceleași stări, înapoi.

   Cum se face:
   1. Prefacerea (magia): conturul butonului curge în conturul unei benzi drepte, din aceleași
      12 bucăți curbe; culorile trec în mentă și lavandă. Literele se prefac (morphing prin
      câmpuri de distanță, ca la interpolarea fonturilor), trecând prin forme care se
      recunosc: „Vezi” se contopește într-un ochi, care crește și clipește, apoi se face
      săgeată, țâșnește și se desface în „Către”; „lecțiile” se strânge într-o carte închisă,
      care crește, se deschide, apoi se desface în „lecții”.
   2. De aici, panglica e o foaie adevărată și se mișcă după legile ei:
      - nu se întinde: orice formă e aceeași foaie, îndoită ori pliată, cu aceeași lungime;
      - se îndoaie doar în jurul unor linii drepte puse de-a curmezișul (generatoarele), deci
        lumina e aceeași pe fiecare astfel de linie și se schimbă doar în lungul benzii;
      - vârful stă pliat în spatele benzii și se rotește în afară în jurul liniei de pliu,
        apoi se desfac și aripile lui; coada (o fâșie care se îngustează spre capăt) se pliază
        de trei ori, în zigzag, tot mai în spate, deci bucățile ei sunt tot mai mici, iar
        perspectiva le micșorează și ea;
      - e hârtie: mată, cu fibre; lumina vine de sus din stânga și fiecare față plată are tonul
        ei, după cât e de întoarsă spre lumină; dosul e mai închis; fiecare bucată își lasă
        umbra pe cea din spatele ei;
      - mișcările pornesc încet, trec puțin de capăt și revin ca un resort amortizat; părțile
        mari se mișcă mai lent, cele mici mai repede; o undă trece prin bandă și se stinge.

   Fără JavaScript ori pentru cine a cerut mișcare redusă, butonul rămâne cum e. */

const NS = "http://www.w3.org/2000/svg";
const lerp = (a, b, t) => a + (b - a) * t;
const strans = (v) => Math.max(0, Math.min(1, v));
const fereastra = (p, a, b) => strans((p - a) / (b - a));
const lin = (t) => t * t * (3 - 2 * t);
// un resort amortizat lăsat liber (de la 0 la 1): pornește încet, trece de capăt, revine,
// și fiecare oscilație e mai mică decât cea dinainte, în aceeași proporție
const resort = (t, a, om) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-a * t) * (Math.cos(om * t) + (a / om) * Math.sin(om * t)));

// o bucată de contur dreaptă, scrisă ca o curbă (ca să se poată transforma în una arcuită)
const drept = (a, b) => [a, [lerp(a[0], b[0], 1 / 3), lerp(a[1], b[1], 1 / 3)], [lerp(a[0], b[0], 2 / 3), lerp(a[1], b[1], 2 / 3)], b];

// conturul butonului: dreptunghi cu colțuri rotunjite, pornind din mijlocul laturii din stânga
function conturButon(w, h, R) {
  R = Math.min(R, h / 2, w / 4);
  const k = 0.5523 * R, x7 = 0.7 * w;
  return [
    drept([0, h / 2], [0, R]),
    [[0, R], [0, R - k], [R - k, 0], [R, 0]],
    drept([R, 0], [x7, 0]),
    drept([x7, 0], [w - R, 0]),
    [[w - R, 0], [w - R + k, 0], [w, R - k], [w, R]],
    drept([w, R], [w, h / 2]),
    drept([w, h / 2], [w, h - R]),
    [[w, h - R], [w, h - R + k], [w - R + k, h], [w - R, h]],
    drept([w - R, h], [x7, h]),
    drept([x7, h], [R, h]),
    [[R, h], [R - k, h], [0, h - R + k], [0, h - R]],
    drept([0, h - R], [0, h / 2]),
  ];
}
// conturul benzii drepte în care se preface butonul: lată cât banda pe porțiunea din față,
// apoi tot mai îngustă spre capătul cozii, care e tăiat în vârf
function conturBanda(G) {
  const P = (u, v) => [G.x0 + u, G.yc + v];
  const a = G.uE, c = G.uE + G.varfC, b = G.Lb, s = -G.hw0, j = G.hw0, t = G.hwT, d = Math.min(6, b * 0.05);
  const ms = P(c / 2, (-t + s) / 2), mj = P(c / 2, (t + j) / 2);
  return [
    drept(P(a, 0), P(c, -t)), drept(P(c, -t), ms), drept(ms, P(0, s)), drept(P(0, s), P(b - d, s)),
    drept(P(b - d, s), P(b, s)), drept(P(b, s), P(b, 0)), drept(P(b, 0), P(b, j)), drept(P(b, j), P(b - d, j)),
    drept(P(b - d, j), P(0, j)), drept(P(0, j), mj), drept(mj, P(c, t)), drept(P(c, t), P(a, 0)),
  ];
}
const cale = (A, B, t) => {
  let d = "";
  A.forEach((sa, n) => {
    const sb = B[n], q = sa.map((pt, i) => [lerp(pt[0], sb[i][0], t), lerp(pt[1], sb[i][1], t)]);
    if (!n) d += `M${q[0][0].toFixed(2)} ${q[0][1].toFixed(2)}`;
    d += `C${q[1][0].toFixed(2)} ${q[1][1].toFixed(2)} ${q[2][0].toFixed(2)} ${q[2][1].toFixed(2)} ${q[3][0].toFixed(2)} ${q[3][1].toFixed(2)}`;
  });
  return d + "Z";
};

// culorile: ale butonului și ale panglicii, de la coadă la vârf: mentă pastel pe 90% din ea,
// abia spre vârf se îmbujorează în lavandă
const DIN = [[14, 169, 123], [59, 130, 246], [34, 211, 238]];
const PANGLICA = [[0, [178, 234, 212]], [0.55, [160, 226, 200]], [0.84, [168, 228, 208]], [1, [206, 192, 246]]];
const SCRIS = { text: "Către lecții" };

// lumina: x spre dreapta, y în jos, z spre cel care privește
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const LUM = norm([-0.45, -0.3, 0.84]);
const RECE = [62, 140, 118];   // spre ce se trage dosul (mentă umbrită)

// culoarea materialului e lipită de foaie: depinde doar de locul de pe ea (t: 0 coada, 1 vârful)
const material = (t) => {
  let i = 1;
  while (i < PANGLICA.length - 1 && t > PANGLICA[i][0]) i++;
  const [o0, a] = PANGLICA[i - 1], [o1, b] = PANGLICA[i], o = lin(strans((t - o0) / (o1 - o0)));
  return [0, 1, 2].map((k) => lerp(a[k], b[k], o));
};
// hârtie: mată (lumina se împrăștie, nu strălucește); fiecare față plată are tonul ei, după cât
// e de întoarsă spre lumină; dosul e mai închis
const lumineaza = (c, n) => {
  if (n[2] >= 0) {
    const k = 0.72 + 0.32 * Math.max(0, dot3(n, LUM));
    return c.map((x) => Math.min(255, x * k));
  }
  const k = 0.74 * (0.72 + 0.32 * Math.max(0, -dot3(n, LUM)));
  return c.map((x, i) => Math.min(255, lerp(x, RECE[i], 0.3) * k));
};

// rotații în spațiu (pliurile): matrice 3x3, pe rânduri, și transformări rigide { R, t }
const rotatie = ([x, y, z], a) => {
  const c = Math.cos(a), s = Math.sin(a), C = 1 - c;
  return [c + x * x * C, x * y * C - z * s, x * z * C + y * s,
    y * x * C + z * s, c + y * y * C, y * z * C - x * s,
    z * x * C - y * s, z * y * C + x * s, c + z * z * C];
};
const mm = (A, B) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => A[3 * i] * B[j] + A[3 * i + 1] * B[3 + j] + A[3 * i + 2] * B[6 + j]));
const mv = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
const I3 = { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] };
const compune = (T, U) => ({ R: mm(T.R, U.R), t: mv(T.R, U.t).map((x, i) => x + T.t[i]) });
const aplica = (T, p) => mv(T.R, p).map((x, i) => x + T.t[i]);
// rotația în jurul unei linii de pliu (prin punctul c, de-a lungul lui l, în planul foii)
const inJurul = (c, l, a) => {
  const R = rotatie([l[0], l[1], 0], a), Rc = mv(R, c);
  return { R, t: [c[0] - Rc[0], c[1] - Rc[1], c[2] - Rc[2]] };
};
// unde ajunge bucata n a cozii, după primele n pliuri (fiecare cu unghiul lui)
const lant = (pliuri, unghiuri, n) => {
  let T = I3;
  for (let k = 0; k < n; k++) T = compune(T, inJurul([pliuri[k].M, 0, 0], pliuri[k].l, unghiuri[k]));
  return T;
};

// fibrele hârtiei: o textură mică, mereu aceeași, care se repetă (se înmulțește cu culoarea)
let FIBRE = null;
const fibre = () => {
  if (FIBRE) return FIBRE;
  const N = 128, c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d"), img = x.createImageData(N, N);
  let sem = 12345;
  const r = () => (sem = (sem * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const P = 8, grila = Array.from({ length: P * P }, r), la = (a, b) => grila[(b % P) * P + (a % P)];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const gx = (i / N) * P, gy = (j / N) * P, ix = Math.floor(gx), iy = Math.floor(gy), fx = lin(gx - ix), fy = lin(gy - iy);
    const nor = lerp(lerp(la(ix, iy), la(ix + 1, iy), fx), lerp(la(ix, iy + 1), la(ix + 1, iy + 1), fx), fy);
    const v = 255 - 8 * nor - 13 * r() ** 3, o = 4 * (j * N + i);
    img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  x.globalAlpha = 0.07; x.strokeStyle = "#000"; x.lineWidth = 0.6;
  for (let k = 0; k < 46; k++) {
    const a = 8 + r() * (N - 16), b = 8 + r() * (N - 16), u = r() * 6.283, l = 3 + r() * 8;
    x.beginPath(); x.moveTo(a, b);
    x.quadraticCurveTo(a + (Math.cos(u) * l) / 2 + (r() - 0.5) * 3, b + (Math.sin(u) * l) / 2 + (r() - 0.5) * 3, a + Math.cos(u) * l, b + Math.sin(u) * l);
    x.stroke();
  }
  return (FIBRE = c);
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/* Degradeul unei piese, plate ori arcuite: culoarea e aceeași pe fiecare linie de-a curmezișul
   foii (dv: direcția ei pe ecran) și se schimbă doar perpendicular pe ea. puncte: [loc pe ecran,
   culoare], în ordine în lungul foii. */
function degrade(S0, dv, puncte) {
  let n = norm([dv[1], -dv[0]]);
  const ofs = (P) => (P[0] - S0[0]) * n[0] + (P[1] - S0[1]) * n[1];
  let L = ofs(puncte[puncte.length - 1][0]);
  if (L < 0) { n = [-n[0], -n[1]]; L = -L; }
  if (L < 0.4) return { plin: puncte[Math.floor(puncte.length / 2)][1] };
  let ult = 0;
  const opriri = puncte.map(([P, c]) => { ult = Math.max(ult, strans(ofs(P) / L)); return [ult, c]; });
  return { a: S0, b: [S0[0] + n[0] * L, S0[1] + n[1] * L], opriri };
}
const rgb = (c) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;

// un poligon tăiat cu o dreaptă: rămâne partea unde f >= 0; întoarce și punctele tăieturii
function taie(poli, f) {
  const r = [], taietura = [];
  for (let i = 0; i < poli.length; i++) {
    const a = poli[i], b = poli[(i + 1) % poli.length], fa = f(a), fb = f(b);
    if (fa >= 0) r.push(a);
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb), q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
      r.push(q); taietura.push(q);
    }
  }
  return { poli: r.length >= 3 ? r : [], taietura };
}
// un poligon cu laturile împărțite în bucăți mici, ca să se poată curba odată cu foaia
function des(poli, pas = 3) {
  const r = [];
  for (let i = 0; i < poli.length; i++) {
    const a = poli[i], b = poli[(i + 1) % poli.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / pas));
    for (let k = 0; k < n; k++) r.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  return r;
}
// un poligon (convex) tăiat în fâșii de-a curmezișul, între u0 și u1
function felii(poli, u0, u1, n) {
  const r = [];
  for (let i = 0; i < n; i++) {
    const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n);
    let q = taie(poli, (p) => p[0] - a).poli;
    if (q.length) q = taie(q, (p) => b - p[0]).poli;
    if (q.length) r.push({ poli: q, u: (a + b) / 2 });
  }
  return r;
}

/* Literele care se prefac unele în altele, prin câmpuri de distanță (tehnica folosită la
   interpolarea fonturilor). Fiecare grup de litere, cel de pe buton și cel de pe bandă, e
   desenat mare pe aceeași grilă (cel de pe buton, întins cât cel de pe bandă), iar pentru
   fiecare punct al grilei se ține minte cât de departe e de marginea literei: negativ
   înăuntru, pozitiv afară. Forma de la mijloc e locul unde amestecul celor două distanțe trece
   prin zero: o literă se topește lin în cealaltă, cu margini curate, chiar dacă au găuri ori
   bucăți diferite (ca „e” și „ă”). Grila se așază pe ecran trecând lin din locul literelor de
   pe buton în locul lor de pe bandă, în perspectiva ei. */
const RM = 56, INF = 1e20;   // puncte de grilă pe em
let urmaritor = null;
// distanța (la pătrat) până la cel mai apropiat punct marcat, pe un rând (Felzenszwalb)
function dt1(f, n, d, v, z) {
  let k = 0;
  v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) {
    let r = v[k], s = (f[q] + q * q - f[r] - r * r) / (2 * (q - r));
    while (s <= z[k]) { k--; r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * (q - r)); }
    k++; v[k] = q; z[k] = s; z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
}
function dt2(g, W, H) {
  const n = Math.max(W, H), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) f[y] = g[y * W + x]; dt1(f, H, d, v, z); for (let y = 0; y < H; y++) g[y * W + x] = d[y]; }
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) f[x] = g[y * W + x]; dt1(f, W, d, v, z); for (let x = 0; x < W; x++) g[y * W + x] = d[x]; }
}
// câmpul de distanță al unei imagini (opacitate 0–255): negativ înăuntru, pozitiv afară
function campDistanta(al, W, H) {
  const N = W * H, a = new Float64Array(N), b = new Float64Array(N);
  for (let i = 0; i < N; i++) { const ins = al[i] >= 128; a[i] = ins ? 0 : INF; b[i] = ins ? INF : 0; }
  dt2(a, W, H); dt2(b, W, H);
  const r = new Float32Array(N);
  for (let i = 0; i < N; i++) r[i] = a[i] > 0 ? Math.sqrt(a[i]) - 0.5 : 0.5 - Math.sqrt(b[i]);
  return r;
}
// o mărime care trece prin mai multe trepte: [[u, valoare], ...], lin între ele
const chei = (u, k) => {
  if (u <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (u <= k[i][0]) { const [a, va] = k[i - 1], [b, vb] = k[i]; return lerp(va, vb, lin((u - a) / (b - a))); }
  }
  return k[k.length - 1][1];
};
/* Formele în care se contopesc literele: desenate în em (1 em = mărimea literelor), cu
   mijlocul pe la jumătatea literelor mici. */
const FORME = {
  // un ochi: migdala (conturul), irisul plin, cu o sclipire
  ochi: (x) => {
    x.beginPath(); x.moveTo(-0.72, 0); x.quadraticCurveTo(0, -0.64, 0.72, 0); x.quadraticCurveTo(0, 0.64, -0.72, 0); x.closePath();
    x.lineWidth = 0.11; x.lineJoin = "round"; x.stroke();
    x.beginPath(); x.arc(0, 0, 0.22, 0, 2 * Math.PI); x.fill();
    x.globalCompositeOperation = "destination-out";
    x.beginPath(); x.arc(0.075, -0.075, 0.07, 0, 2 * Math.PI); x.fill();
    x.globalCompositeOperation = "source-over";
  },
  // o săgeată groasă, spre dreapta
  sageata: (x) => {
    x.beginPath();
    x.moveTo(-0.72, -0.1); x.lineTo(0.18, -0.1); x.lineTo(0.18, -0.32); x.lineTo(0.74, 0);
    x.lineTo(0.18, 0.32); x.lineTo(0.18, 0.1); x.lineTo(-0.72, 0.1); x.closePath(); x.fill();
  },
  // o carte deschisă: două pagini curbate, cu rânduri pe ele
  carte: (x) => {
    for (const sg of [-1, 1]) {
      x.beginPath(); x.moveTo(sg * 0.04, -0.24); x.quadraticCurveTo(sg * 0.36, -0.44, sg * 0.74, -0.32);
      x.lineTo(sg * 0.74, 0.32); x.quadraticCurveTo(sg * 0.36, 0.2, sg * 0.04, 0.38); x.closePath(); x.fill();
    }
    x.globalCompositeOperation = "destination-out"; x.lineWidth = 0.05; x.lineCap = "round";
    for (const sg of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const y = -0.13 + k * 0.15;
        x.beginPath(); x.moveTo(sg * 0.16, y); x.quadraticCurveTo(sg * 0.38, y - 0.1, sg * 0.6, y - 0.05); x.stroke();
      }
    }
    x.globalCompositeOperation = "source-over";
  },
};
/* Cuvintele: câte litere de pe buton devin câte litere de pe bandă, prin ce forme trec (în
   ordine) și coregrafia lor, în trepte (u: 0 începe, 1 a ajuns). m = la ce formă a ajuns
   (0 cuvântul de pe buton, 1 prima formă, ...), pos = cât a mers spre bandă, s = cât a crescut
   (zoom), sx/sy = cât s-a lățit și înălțat, rot = rotirea, hop = saltul (în em, negativ în sus),
   dil = cât s-a umflat, sw = vârtejul, bul = bombarea (ca sub o lupă). */
const CUVINTE = [
  {
    // „Vezi” → ochi (crește, clipește, se uită) → săgeată (se trage înapoi și țâșnește) → „Către”
    din: 4, in: 5, forme: ["ochi", "sageata"],
    coreg: (u) => ({
      m: chei(u, [[0.04, 0], [0.24, 1], [0.42, 1], [0.55, 2], [0.7, 2], [0.92, 3]]),
      pos: chei(u, [[0, 0], [0.24, 0.12], [0.55, 0.3], [0.63, 0.22], [0.75, 0.8], [0.94, 1]]),
      s: chei(u, [[0.02, 1], [0.24, 2.1], [0.55, 2.1], [0.7, 1.8], [0.94, 1]]),
      sx: chei(u, [[0.58, 1], [0.64, 0.8], [0.73, 1.4], [0.82, 1]]),
      sy: chei(u, [[0.29, 1], [0.33, 0.08], [0.37, 1], [0.58, 1], [0.64, 1.12], [0.73, 0.78], [0.82, 1]]),
      rot: chei(u, [[0.42, 0], [0.47, 0.12], [0.52, -0.06], [0.56, 0]]),
      hop: chei(u, [[0, 0], [0.24, -0.55], [0.7, -0.55], [0.94, 0]]),
      dil: 0, sw: 0, bul: chei(u, [[0.16, 0], [0.24, 0.35], [0.31, 0]]),
    }),
  },
  {
    // „lecțiile” → carte (se strânge închisă, crește, se deschide, se clatină) → „lecții”
    din: 8, in: 6, forme: ["carte"],
    coreg: (u) => ({
      m: chei(u, [[0.1, 0], [0.3, 1], [0.66, 1], [0.94, 2]]),
      pos: chei(u, [[0.08, 0], [0.3, 0.2], [0.66, 0.42], [0.95, 1]]),
      s: chei(u, [[0.08, 1], [0.3, 1.9], [0.66, 1.9], [0.95, 1]]),
      sx: chei(u, [[0.08, 1], [0.28, 0.22], [0.36, 0.22], [0.48, 1.12], [0.54, 0.96], [0.6, 1]]),
      sy: 1,
      rot: chei(u, [[0.56, 0], [0.6, -0.08], [0.64, 0.04], [0.68, 0]]),
      hop: chei(u, [[0.08, 0], [0.3, 0.5], [0.66, 0.5], [0.95, 0]]),
      dil: 0, sw: 0, bul: 0,
    }),
  },
];
// un câmp de distanță citit între punctele grilei (în afara ei: foarte departe)
const citeste = (F, W, H, x, y) => {
  if (x < 0 || y < 0 || x > W - 1.001 || y > H - 1.001) return 1e3;
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, k = j * W + i;
  return (F[k] * (1 - fx) + F[k + 1] * fx) * (1 - fy) + (F[k + W] * (1 - fx) + F[k + W + 1] * fx) * fy;
};

const el = (tip, atr = {}, parinte) => {
  const e = document.createElementNS(NS, tip);
  for (const [k, v] of Object.entries(atr)) e.setAttribute(k, v);
  if (parinte) parinte.append(e);
  return e;
};

let nr = 0;
function pregateste(btn) {
  if (btn.dataset.magie) return;
  btn.dataset.magie = "1";
  const id = `magie${++nr}`;
  const text = btn.querySelector(".magie__text"), mica = btn.querySelector(".sageata");
  if (!text) return;
  btn.setAttribute("aria-label", text.textContent.trim());

  // literele, fiecare a ei
  const litere = [];
  const cuvinte = text.textContent;
  text.textContent = "";
  text.setAttribute("aria-hidden", "true");
  for (const ch of cuvinte) {
    if (ch === " ") { text.append(" "); continue; }
    const s = document.createElement("span");
    s.className = "magie__lit";
    s.textContent = ch;
    text.append(s);
    litere.push(s);
  }

  // panglica: pe o pânză de desen mai mare decât butonul (panglica iese din el)
  const panza = document.createElement("canvas");
  panza.className = "magie__panza";
  panza.setAttribute("aria-hidden", "true");
  const ctx = panza.getContext("2d");

  // deasupra ei: scânteile (literele care se prefac sunt desenate pe pânză, peste panglică)
  const svg = el("svg", { class: "magie__fundal", "aria-hidden": "true", focusable: "false" });
  let morf = null;
  const scantei = [0, 1, 2, 3, 4, 5].map(() => el("path", { fill: "#fff" }, svg));
  btn.prepend(svg);
  btn.prepend(panza);
  btn.classList.add("btn--magie-gata");

  let w = 0, h = 0, A = null, B = null, G = null, mx = 0, my = 0, varfFinal = [0, 0];
  let GX = 0, GY = 0, dpr = 1, raza0 = 10;

  /* Panglica, în coordonatele ei: u în lungul benzii (0 = mijlocul primului pliu), v de-a
     curmezișul (în jos). Coada e o fâșie de hârtie care se îngustează spre capăt și e pliată de
     trei ori, în zigzag, tot mai în spate: fiecare bucată e mai mică decât cea din fața ei. */
  const geometrie = () => {
    const H = 0.62 * h, hw0 = H / 2;
    const g = {
      H, hw0, hwT: 0.46 * hw0, yc: 0.38 * h, x0: 0.07 * w, Lb: 0.62 * w, Lh: 0.42 * w, Hh: 1.24 * h,
      alfaF: -Math.atan2(0.1 * h, 0.68 * w), Zc: 4.5 * h,
    };
    const lung = [0.27 * w, 0.37 * w, 0.2 * w];         // bucățile cozii, din față spre spate
    g.varfC = 0.07 * w;                                 // capătul cozii, tăiat în vârf
    g.uE = -lung.reduce((a, b) => a + b, 0) - g.varfC;
    // încotro merge fiecare bucată, pe ecran: întâi se întoarce pe sub bandă (spre dreapta, i se
    // vede dosul), apoi iese spre stânga, apoi iar spre dreapta, tot mai jos și tot mai în spate
    const dir = [[-1, 0], norm([0.9, 0.42]), norm([-0.95, 0.3]), norm([0.9, 0.42])];
    // fiecare pliu e bisectoarea dintre direcția dinainte și cea de după; în coordonatele foii,
    // îl aflăm întorcând (ca la pliatul plat) prin pliurile de dinainte
    let L = [[1, 0], [0, 1]], M = 0;
    g.pliuri = [];
    for (let k = 0; k < 3; k++) {
      const lw = norm([dir[k][0] + dir[k + 1][0], dir[k][1] + dir[k + 1][1]]);
      const l = [L[0][0] * lw[0] + L[1][0] * lw[1], L[0][1] * lw[0] + L[1][1] * lw[1]];
      let nu = [-l[1], l[0]];
      if (nu[0] < 0) nu = [-nu[0], -nu[1]];
      g.pliuri.push({ M, l, nu, unghi: Math.PI - [0.35, 0.45, 0.55][k], semn: 1 });
      const R = [[2 * l[0] * l[0] - 1, 2 * l[0] * l[1]], [2 * l[0] * l[1], 2 * l[1] * l[1] - 1]];
      L = [[L[0][0] * R[0][0] + L[0][1] * R[1][0], L[0][0] * R[0][1] + L[0][1] * R[1][1]],
        [L[1][0] * R[0][0] + L[1][1] * R[1][0], L[1][0] * R[0][1] + L[1][1] * R[1][1]]];
      M -= lung[k];
    }
    // fiecare bucată se rotește spre spate: în spatele celei din fața ei (zigzag, ca o armonică)
    for (let k = 0; k < 3; k++) {
      const ung = g.pliuri.map((f, j) => (j < k ? f.semn * f.unghi : j === k ? Math.PI / 2 : 0));
      const z1 = aplica(lant(g.pliuri, ung, k + 1), [g.pliuri[k].M - 0.2 * h, 0, 0])[2];
      const z0 = aplica(lant(g.pliuri, ung, k), [g.pliuri[k].M, 0, 0])[2];
      if (z1 > z0) g.pliuri[k].semn = -1;
    }
    g.oT = Math.abs(g.pliuri[0].l[0] / g.pliuri[0].l[1]) * hw0;   // cât e de pieziș primul pliu
    g.uB0 = g.oT + 0.15 * H;                           // de aici încolo banda se poate arcui
    g.sT = g.Lh * (1 - H / g.Hh);                      // unde ies aripile vârfului din lățimea benzii
    g.piv = [g.x0 + (g.uB0 + g.Lb) / 2, g.yc];
    g.uTxt = g.Lb / 2 + 0.03 * w;
    return g;
  };

  // p: cât de departe e transformarea (0 buton, 1 săgeată); din el, starea fiecărei părți
  const stare = (p) => ({
    m: lin(fereastra(p, 0.03, 0.27)),                                    // prefacerea
    alfa: G.alfaF * resort(fereastra(p, 0.27, 0.97), 5, 9),             // înclinarea (toată panglica: lent)
    theta: Math.PI * (1 - resort(fereastra(p, 0.28, 0.64), 6.5, 10)),   // vârful iese din spate
    phiS: Math.PI * (1 - resort(fereastra(p, 0.48, 0.78), 7, 13)),      // aripa de sus (mică: repede)
    phiJ: Math.PI * (1 - resort(fereastra(p, 0.52, 0.82), 7, 13)),      // aripa de jos, puțin după
    // pliurile cozii, unul după altul, din față spre spate; bucățile mai mici, mai repede
    fi: [[0.29, 0.7, 6], [0.37, 0.78, 7.5], [0.45, 0.86, 9]].map(([a, b, om]) => resort(fereastra(p, a, b), 7.5, om)),
    beta: 0.36 * resort(fereastra(p, 0.32, 0.95), 5, 8),                // arcuirea panglicii (cât din cilindru)
    tors: -0.55 * resort(fereastra(p, 0.34, 0.97), 5, 8),                // răsucirea, de la coadă la vârf
    pitch: 0.6 * resort(fereastra(p, 0.32, 0.95), 5, 8),                // privirea, puțin de sus
    val: fereastra(p, 0.5, 1),                                           // unda care trece prin bandă
  });

  /* Din stare: unde ajunge fiecare punct al foii (în spațiu, apoi pe ecran) și cum e luminat. */
  const scena = (st) => {
    // banda: pe porțiunea care se poate arcui, unghiul tangentei (arcuire + undă), integrat:
    // așa lungimea rămâne aceeași, orice formă ar lua
    const NB = 40, du = (G.Lb - G.uB0) / NB, X = [G.uB0], Z = [0], PS = [];
    const tau = st.val, inv = tau <= 0 ? 0 : (1 - Math.exp(-20 * tau)) * Math.exp(-3 * tau) * (1 - tau) * (1 - tau);
    for (let i = 0; i <= NB; i++) {
      const xi = i / NB;
      PS.push(0.16 * inv * Math.sin(2 * Math.PI * (1.3 * xi + 2.4 * tau)) * Math.sin(Math.PI * xi));
    }
    for (let i = 0; i < NB; i++) { const ps = (PS[i] + PS[i + 1]) / 2; X.push(X[i] + du * Math.cos(ps)); Z.push(Z[i] + du * Math.sin(ps)); }
    const ia = (u) => { const f = strans((u - G.uB0) / (G.Lb - G.uB0)) * NB, i = Math.min(NB - 1, Math.floor(f)); return [i, f - i]; };
    // începutul drept al benzii și coada pleacă în lungul tangentei de la începutul arcului
    const cb = Math.cos(PS[0]), sb = Math.sin(PS[0]);
    const prim = (dx, dz) => [G.uB0 + dx * cb - dz * sb, dx * sb + dz * cb];
    const primN = (n) => [n[0] * cb - n[2] * sb, n[1], n[0] * sb + n[2] * cb];
    const bandaP = (u, v) => {
      if (u <= G.uB0) { const [x, z] = prim(u - G.uB0, 0); return [G.x0 + x, G.yc + v, z]; }
      const [i, t] = ia(u);
      return [G.x0 + lerp(X[i], X[i + 1], t), G.yc + v, lerp(Z[i], Z[i + 1], t)];
    };
    const bandaN = (u) => {
      if (u <= G.uB0) return [-sb, 0, cb];
      const [i, t] = ia(u), ps = lerp(PS[i], PS[i + 1], t);
      return [-Math.sin(ps), 0, Math.cos(ps)];
    };

    // vârful: se rotește în jurul liniei de pliu de la capătul benzii (theta: 0 întins, π pliat în spate)
    const pe = PS[NB], T = [Math.cos(pe), 0, Math.sin(pe)], N = [-Math.sin(pe), 0, Math.cos(pe)];
    const th = st.theta, ct = Math.cos(th), sth = Math.sin(th);
    const D = [ct * T[0] - sth * N[0], 0, ct * T[2] - sth * N[2]];
    const nh = [ct * N[0] + sth * T[0], 0, ct * N[2] + sth * T[2]];
    const strans2 = (a) => Math.sin(a / 2) ** 2;     // 0 desfăcut, 1 pliat (cât stă în spate)
    const capP = (s, v) => {
      const e = 1.2 * strans2(th);
      return [G.x0 + X[NB] + s * D[0] - e * N[0], G.yc + v, Z[NB] + s * D[2] - e * N[2]];
    };
    // aripile: se rotesc în jurul marginilor vârfului (phi: 0 întinse, π pliate pe dosul lui)
    const aripa = (sus, phi) => {
      const sg = sus ? -1 : 1, cf = Math.cos(phi), sf = Math.sin(phi), e = 0.6 * strans2(phi);
      const Db = [-sf * nh[0], sg * cf, -sf * nh[2]];
      const nb = [cf * nh[0], sg * sf, cf * nh[2]];
      const P = (s, v) => {
        const q = sus ? -G.H / 2 - v : v - G.H / 2, b = capP(s, (sg * G.H) / 2);
        return [b[0] + q * Db[0] - e * nh[0], b[1] + q * Db[1], b[2] + q * Db[2] - e * nh[2]];
      };
      return { P, n: nb };
    };

    // înclinarea întregii panglici (în planul ecranului), apoi perspectiva: ce e mai în spate
    // se vede mai mic
    const ca = Math.cos(st.alfa), sa = Math.sin(st.alfa), [px, py] = G.piv;
    const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
    // centrul: la baza vârfului (vârful stă pe creștetul arcului, coada coboară și se răsucește)
    const cx = G.x0 + G.Lb + 0.25 * G.Lh, kap = (1.7 * st.beta) / w, tor = st.tors / w;
    const Df = (P) => {
      const dx = P[0] - cx, f = tor * dx, cf = Math.cos(f), sf = Math.sin(f), y = P[1] - G.yc;
      const y1 = y * cf - P[2] * sf, z1 = y * sf + P[2] * cf, a = kap * dx;
      const s1 = kap < 1e-9 ? dx : Math.sin(a) / kap, c1 = kap < 1e-9 ? 0 : (1 - Math.cos(a)) / kap;
      return [cx + s1 + z1 * Math.sin(a), G.yc + y1, z1 * Math.cos(a) - c1];
    };
    let V = null;
    const lam = 1.1 * st.fi[1];
    const E = (P0) => {
      const P = Df(P0);
      const x = (P[0] - px) * ca - (P[1] - py) * sa, y = (P[0] - px) * sa + (P[1] - py) * ca;
      const y2 = y * cp - P[2] * sp, z2 = y * sp + P[2] * cp, k = G.Zc / (G.Zc - z2);
      const r = [px + x * k, py + y2 * k], t = P0[3];
      if (!t || !V) return r;
      const f = 1 / (1 + lam * t);
      return [V[0] + (r[0] - V[0]) * f, V[1] + (r[1] - V[1]) * f];
    };
    // normala unei fețe în punctul P, după ce foaia s-a răsucit și s-a curbat
    const Rn = (n0, P) => {
      const a = Df(P), b = Df([P[0] + 0.5 * n0[0], P[1] + 0.5 * n0[1], P[2] + 0.5 * n0[2]]), n = norm(sub3(b, a));
      const y = n[0] * sa + n[1] * ca;
      return [n[0] * ca - n[1] * sa, y * cp - n[2] * sp, y * sp + n[2] * cp];
    };
    const tMat = (u) => strans((u - G.uE) / (G.Lb + G.Lh - G.uE));
    // cum stă textura hârtiei pe o față (ca să se miște odată cu ea)
    const textura = (f, u, v) => { const O = E(f(u, v)); return [O, sub(E(f(u + 1, v)), O), sub(E(f(u, v + 1)), O)]; };

    // foaia întreagă (dreaptă), apoi tăiată de pliuri în bucăți
    const foaie = [[G.uE + G.varfC, -G.hwT], [0, -G.hw0], [G.Lb, -G.hw0], [G.Lb, G.hw0], [0, G.hw0], [G.uE + G.varfC, G.hwT], [G.uE, 0]];
    const fp = (k) => (q) => (q[0] - G.pliuri[k].M) * G.pliuri[k].nu[0] + q[1] * G.pliuri[k].nu[1];
    const ung = G.pliuri.map((f, k) => f.semn * f.unghi * st.fi[k]);
    // cât de departe e un punct al cozii (0 la primul pliu, 1 la capăt) și locul spre care fuge
    const Dm = Math.max(1, ...foaie.map((q) => -fp(0)(q)));
    const departe = (u, v) => strans(-fp(0)([u, v]) / Dm);
    V = E(bandaP(-0.22 * w, -0.9 * G.hw0));
    const CEATA = [236, 246, 242];
    const ceata = (c, t) => { const a = (0.35 * lam * t) / (1 + lam * t); return c.map((x, i) => lerp(x, CEATA[i], a)); };

    // bucata din față: banda, în fâșii (ca să urmeze arcuirea), dar toate într-o singură formă
    const fata = taie(foaie, fp(0));
    const nF = Math.max(8, Math.ceil((G.Lb - G.uE) / 4)), uMin = Math.min(...fata.poli.map((q) => q[0]));
    const banda = { poli: [], tex: textura(bandaP, 0, 0) };
    for (const f of felii(fata.poli, uMin, G.Lb, nF)) banda.poli.push(f.poli.map(([u, v]) => E(bandaP(u, v))));
    // lumina benzii: câte o oprire de culoare pentru fiecare generatoare (se schimbă doar în lungul ei)
    const opriri = [];
    for (let i = 0; i <= 6; i++) { const u = lerp(uMin, G.uB0, i / 6); opriri.push([u, bandaN(u)]); }
    for (let i = 1; i <= NB; i++) { const u = G.uB0 + i * du; opriri.push([u, bandaN(u)]); }
    const S0 = E(bandaP(uMin, 0)), dvB = sub(E(bandaP(G.uB0, 1)), E(bandaP(G.uB0, 0)));
    const ptsBanda = opriri.map(([u, n]) => [E(bandaP(u, 0)), lumineaza(material(tMat(u)), Rn(n, bandaP(u, 0)))]);
    banda.grad = degrade(S0, dvB, ptsBanda);

    // capătul cozii, răsucit: d = cât e de departe de pliu, iar foaia se încovoaie tot mai mult
    // cu cât d crește (cât se pliază, atât se și răsucește)
    const rasucita = (q, Tk, W) => {
      const pf = G.pliuri[2], nu = pf.nu, l3 = [pf.l[0], pf.l[1], 0];
      const dist = (x) => -fp(2)(x), dmax = Math.max(1, ...q.map(dist)), kap = (1.1 * st.fi[2]) / dmax;
      const loc = (u, v, sg) => {
        const d = Math.max(0, dist([u, v])), a = (u - pf.M) * pf.l[0] + v * pf.l[1];
        const s1 = Math.sin(kap * d) / kap, c1 = (1 - Math.cos(kap * d)) / kap;
        return [pf.M + a * pf.l[0] - s1 * nu[0], a * pf.l[1] - s1 * nu[1], sg * c1];
      };
      // se răsucește spre spate (departe de cel care privește)
      const vf = q.reduce((b, x) => (dist(x) > dist(b) ? x : b), q[0]);
      const sg = aplica(Tk, loc(vf[0], vf[1], 1))[2] < aplica(Tk, [vf[0], vf[1], 0])[2] ? 1 : -1;
      const Wc = (u, v) => { const r = aplica(Tk, loc(u, v, sg)), [x, z] = prim(r[0] - G.uB0, r[2]); return [G.x0 + x, G.yc + r[1], z, departe(u, v)]; };
      const normala = (d, P) => {
        const dd = [-Math.cos(kap * d) * nu[0], -Math.cos(kap * d) * nu[1], sg * Math.sin(kap * d)];
        let n = [l3[1] * dd[2] - l3[2] * dd[1], l3[2] * dd[0] - l3[0] * dd[2], l3[0] * dd[1] - l3[1] * dd[0]];
        if (l3[0] * -nu[1] - l3[1] * -nu[0] < 0) n = n.map((x) => -x);
        return Rn(primN(mv(Tk.R, n)), P);
      };
      // în fâșii paralele cu pliul (ca să urmeze încovoierea), toate într-o singură formă
      const NF = 10, poli = [], pts3 = [];
      for (let i = 0; i < NF; i++) {
        let f = taie(q, (x) => dist(x) - (dmax * i) / NF).poli;
        if (f.length) f = taie(f, (x) => (dmax * (i + 1)) / NF - dist(x)).poli;
        if (!f.length) continue;
        const pts = des(f).map(([u, v]) => Wc(u, v));
        pts3.push(...pts); poli.push(pts.map(E));
      }
      const am = q.reduce((a, x) => a + (x[0] - pf.M) * pf.l[0] + x[1] * pf.l[1], 0) / q.length;
      const pe = (d) => [pf.M + am * pf.l[0] - d * nu[0], am * pf.l[1] - d * nu[1]];
      const P0 = pe(0), P1 = [P0[0] + pf.l[0], P0[1] + pf.l[1]];
      const puncte = [];
      for (let i = 0; i <= NF; i++) { const d = (dmax * i) / NF, x = pe(d); puncte.push([E(Wc(...x)), ceata(lumineaza(material(tMat(x[0])), normala(d, Wc(...x))), departe(...x))]); }
      return {
        poli, z: pts3.reduce((a, P) => a + P[2], 0) / Math.max(1, pts3.length), tex: textura(W, 0, 0),
        grad: degrade(E(Wc(...P0)), sub(E(Wc(...P1)), E(Wc(...P0))), puncte),
      };
    };

    // bucățile cozii: fiecare plată, cu tonul ei, întoarsă de pliurile dinaintea ei
    const coada = [];
    for (let k = 1; k <= 3; k++) {
      let q = taie(foaie, (x) => -fp(k - 1)(x)).poli;
      if (q.length && k < 3) q = taie(q, fp(k)).poli;
      if (!q.length) continue;
      const Tk = lant(G.pliuri, ung, k);
      const W = (u, v) => { const r = aplica(Tk, [u, v, 0]), [x, z] = prim(r[0] - G.uB0, r[2]); return [G.x0 + x, G.yc + r[1], z, departe(u, v)]; };
      if (k === 3 && st.fi[2] > 0.01) { coada.push(rasucita(q, Tk, W)); continue; }
      const pts = des(q).map(([u, v]) => W(u, v)), n = primN(mv(Tk.R, [0, 0, 1]));
      const us = q.map((x) => x[0]), u0 = Math.min(...us), u1 = Math.max(...us);
      coada.push({
        poli: [pts.map(E)], z: pts.reduce((a, P) => a + P[2], 0) / pts.length, tex: textura(W, 0, 0),
        grad: degrade(E(W(u1, 0)), sub(E(W(u1, 1)), E(W(u1, 0))), [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => lerp(u1, u0, k)).map((u) => [E(W(u, 0)), ceata(lumineaza(material(tMat(u)), Rn(n, W(u, 0))), departe(u, 0))])),
      });
    }

    // vârful și aripile lui
    const cap = { poli: [], tex: textura(capP, 0, 0) }, aripi = [];
    let ptsCap = [];
    const ascuns = (a) => a > Math.PI - 0.015;
    if (!ascuns(th)) {
      const miez = [[0, -G.H / 2], [G.sT, -G.H / 2], [G.Lh, 0], [G.sT, G.H / 2], [0, G.H / 2]];
      const cul = (s, n, P) => lumineaza(material(tMat(G.Lb + s)), Rn(n, P));
      cap.poli.push(des(miez).map(([s, v]) => E(capP(s, v))));
      ptsCap = [0, 0.25, 0.5, 0.75, 1].map((k) => [E(capP(k * G.Lh, 0)), cul(k * G.Lh, nh, capP(k * G.Lh, 0))]);
      cap.grad = degrade(E(capP(0, 0)), sub(E(capP(0, 1)), E(capP(0, 0))), ptsCap);
      [[true, st.phiS, [[0, -G.Hh / 2], [G.sT, -G.H / 2], [0, -G.H / 2]]], [false, st.phiJ, [[0, G.H / 2], [G.sT, G.H / 2], [0, G.Hh / 2]]]]
        .forEach(([sus, phi, tri]) => {
          if (ascuns(phi)) return;
          const a = aripa(sus, phi), m = sus ? -G.H / 2 : G.H / 2, sg = sus ? -1 : 1;
          aripi.push({
            poli: [des(tri).map(([s, v]) => E(a.P(s, v)))], tex: textura(a.P, 0, m),
            grad: degrade(E(a.P(0, m)), sub(E(a.P(0, m + sg)), E(a.P(0, m))), [0, 0.5, 1].map((k) => [E(a.P(k * G.sT, m)), cul(k * G.sT, a.n, a.P(k * G.sT, m))])),
          });
        });
    }

    // primul pliu, văzut pe bandă (capetele lui pe marginile ei), și linia de pliu a vârfului
    let pliu = null;
    if (fata.taietura.length >= 2 && st.fi[0] > 0.02) {
      const c = [...fata.taietura].sort((a, b) => a[1] - b[1]);
      const a = c[0], b = c[c.length - 1];
      pliu = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => E(bandaP(lerp(a[0], b[0], i / 8), lerp(a[1], b[1], i / 8))));
    }
    // banda, vârful și aripile sunt tot timpul o singură foaie: o singură formă (reuniunea
    // bucăților, toate întoarse în același sens, ca să nu se scadă una din alta), cu o singură
    // lumină, fără margini și fără umbre între ele, chiar și cât vârful se desface
    const arie = (q) => q.reduce((a, P, i) => { const R = q[(i + 1) % q.length]; return a + P[0] * R[1] - R[0] * P[1]; }, 0);
    const laFel = (q) => (arie(q) < 0 ? [...q].reverse() : q);
    const axa = norm([dvB[1], -dvB[0]]), ofs = (P) => (P[0] - S0[0]) * axa[0] + (P[1] - S0[1]) * axa[1];
    const capat = ofs(ptsBanda[ptsBanda.length - 1][0]), sens = capat < 0 ? -1 : 1;
    // din vârf, în lumină intră doar ce trece de capătul benzii (cât e pliat în spate, nu se vede)
    const dinCap = ptsCap.slice(1).filter(([P]) => sens * (ofs(P) - capat) > 0.5);
    const tot = {
      poli: [...banda.poli, ...cap.poli, ...aripi.flatMap((a) => a.poli)].map(laFel),
      tex: banda.tex, grad: degrade(S0, dvB, [...ptsBanda, ...dinCap]),
    };

    return {
      banda, coada, cap, aripi, pliu, cuta: strans(st.fi[0] * 3), tot,
      text: E(bandaP(G.uTxt, 0)), varf: E(capP(G.Lh, 0)),
      // un punct de pe mijlocul benzii și cum se văd acolo, pe ecran, un pas în lungul ei și unul
      // de-a curmezișul (literele se pictează pe bandă cu ele: se înclină, se micșorează și se
      // turtesc odată cu ea, în perspectivă)
      peBanda: (u) => {
        const P = E(bandaP(u, 0)), a = sub(E(bandaP(u + 1, 0)), E(bandaP(u - 1, 0))), b = sub(E(bandaP(u, 1)), E(bandaP(u, -1)));
        return [P, [a[0] / 2, a[1] / 2], [b[0] / 2, b[1] / 2]];
      },
    };
  };

  const poligon = (pts, dx = 0) => {
    ctx.moveTo(pts[0][0] + dx, pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + dx, pts[i][1]);
    ctx.closePath();
  };
  // o piesă a foii: plină, cu o margine subțire de aceeași culoare (văzută din profil, foaia
  // are totuși grosime); își lasă umbra pe ce e în spatele ei, iar peste culoare, fibrele hârtiei
  const hartie = ctx.createPattern(fibre(), "repeat");
  const fibreLa = (forma, tex, alfa = 1) => {
    if (!hartie || !tex || !hartie.setTransform) return;
    const [O, U, V] = tex;
    ctx.save();
    ctx.clip(forma);
    hartie.setTransform(new DOMMatrix([U[0], U[1], V[0], V[1], O[0], O[1]]));
    ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = alfa;
    ctx.fillStyle = hartie; ctx.fill(forma);
    ctx.restore();
  };
  const piesa = (pc) => {
    if (!pc || !pc.poli.length || !pc.grad) return;
    let stil;
    if (pc.grad.plin) stil = rgb(pc.grad.plin);
    else {
      stil = ctx.createLinearGradient(pc.grad.a[0], pc.grad.a[1], pc.grad.b[0], pc.grad.b[1]);
      pc.grad.opriri.forEach(([o, c]) => stil.addColorStop(o, rgb(c)));
    }
    const forma = new Path2D();
    pc.poli.forEach((q) => {
      forma.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < q.length; i++) forma.lineTo(q[i][0], q[i][1]);
      forma.closePath();
    });
    ctx.save();
    ctx.shadowColor = "rgba(28, 84, 68, 0.26)"; ctx.shadowBlur = 3 * dpr;
    ctx.shadowOffsetX = 0.4 * dpr; ctx.shadowOffsetY = 1.1 * dpr;
    ctx.fillStyle = stil; ctx.fill(forma);
    ctx.restore();
    ctx.strokeStyle = stil; ctx.lineWidth = 0.7; ctx.lineJoin = "round"; ctx.stroke(forma);
    fibreLa(forma, pc.tex, ctx.globalAlpha);
  };
  const linie = (pts, culoare, gros) => {
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]);
    ctx.strokeStyle = culoare; ctx.lineWidth = gros; ctx.lineCap = "round";
    ctx.stroke();
  };
  // degradeul butonului, ca în SVG (întins pe cutia butonului, din colț în colț)
  const degradeCutie = (bx, by, bw, bh, opriri) => {
    const kx = 1 / (2 * bw), ky = 1 / (2 * bh), k2 = kx * kx + ky * ky;
    const g = ctx.createLinearGradient(bx, by, bx + kx / k2, by + ky / k2);
    opriri.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  };

  const marime = () => {
    dpr = window.devicePixelRatio || 1;
    GX = Math.ceil(0.95 * w); GY = Math.ceil(1.0 * h);
    panza.width = Math.round((w + 2 * GX) * dpr); panza.height = Math.round((h + 2 * GY) * dpr);
    Object.assign(panza.style, { left: `${-GX}px`, top: `${-GY}px`, width: `${w + 2 * GX}px`, height: `${h + 2 * GY}px` });
  };

  const masoara = () => {
    w = btn.offsetWidth; h = btn.offsetHeight;
    if (!w || !h) return;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    raza0 = parseFloat(getComputedStyle(btn).borderTopLeftRadius) || 10;
    G = geometrie();
    A = conturButon(w, h, raza0);
    B = conturBanda(G);
    marime();
    // morphing-ul: câmpurile de distanță ale literelor de pe buton și ale celor de pe bandă
    try { morf = pregatesteMorf(); } catch { morf = null; }
    varfFinal = scena(stare(1)).varf;
    if (mica) {
      const b = btn.getBoundingClientRect(), s = mica.getBoundingClientRect();
      // în unitățile butonului (pagina poate fi mărită ori micșorată)
      const k = w / (b.width || w);
      mx = (s.left + s.width / 2 - b.left) * k; my = (s.top + s.height / 2 - b.top) * k;
    }
    deseneaza();
  };

  const pregatesteMorf = () => {
    const cs = getComputedStyle(text), fs = parseFloat(cs.fontSize) || 16;
    const fD = `${cs.fontStyle} ${cs.fontWeight} ${RM}px ${cs.fontFamily}`, fI = `800 ${RM}px ${getComputedStyle(btn).fontFamily}`;
    const c = urmaritor || (urmaritor = document.createElement("canvas")), x = c.getContext("2d", { willReadFrequently: true });
    const met = (font) => { x.font = font; const m = x.measureText("ĂȚlgy"); return [(m.fontBoundingBoxAscent || 0.95 * RM) / RM, (m.fontBoundingBoxDescent || 0.3 * RM) / RM]; };
    const [AD, DD] = met(fD), [AI, DI] = met(fI);
    // de unde pleacă: fiecare literă de pe buton, la originea ei (linia de bază)
    const ox0 = text.offsetLeft, oy0 = text.offsetTop;
    const din = litere.map((l) => ({ ch: l.textContent, x: ox0 + l.offsetLeft, w: l.offsetWidth, y: oy0 + l.offsetTop + (l.offsetHeight - (AD + DD) * fs) / 2 + AD * fs }));
    // unde ajunge: „Către lecții”, cât încape pe bandă, centrat pe ea
    const lat = (t) => { x.font = fI; return x.measureText(t).width / RM; };
    const tot = [...SCRIS.text], L0 = lat(SCRIS.text);
    const fsT = Math.min(G.H * 0.6, (0.9 * (G.Lb - 0.6 * G.oT)) / (L0 + (0.2 / 20) * (tot.length - 1)));
    const ls = 0.2 / fsT, W0 = L0 + ls * (tot.length - 1), tinte = [];
    tot.forEach((ch, i) => { if (ch !== " ") tinte.push({ ch, xo: lat(tot.slice(0, i).join("")) + ls * i - W0 / 2, adv: lat(ch) }); });
    // cuvintele (dacă textele nu se potrivesc cu ele, totul e un singur cuvânt, fără forme)
    const sum = (k) => CUVINTE.reduce((a, w0) => a + w0[k], 0);
    const cuv = sum("din") === din.length && sum("in") === tinte.length ? CUVINTE
      : [{ din: din.length, in: tinte.length, forme: [], coreg: (u) => ({ m: lin(u), pos: lin(u), s: 1, sx: 1, sy: 1, rot: 0, hop: 0, dil: 0, sw: 0, bul: 0 }) }];
    const A = Math.max(AD, AI) + 0.5, D = Math.max(DD, DI) + 0.45, grupuri = [];
    let id0 = 0, it0 = 0;
    cuv.forEach((w0) => {
      const S = din.slice(id0, id0 + w0.din), T = tinte.slice(it0, it0 + w0.in);
      id0 += w0.din; it0 += w0.in;
      if (!S.length || !T.length) return;
      // fiecare cuvânt, centrat pe grila lui; formele, tot în mijlocul ei
      const sS = S[0].x, eS = S[S.length - 1].x + S[S.length - 1].w, cS = (sS + eS) / 2, Ws = (eS - sS) / fs;
      const sT = T[0].xo, eT = T[T.length - 1].xo + T[T.length - 1].adv, cT = (sT + eT) / 2, Wt = eT - sT;
      const Wg = Math.max(Ws, Wt, 1.6) + 0.7, X0 = -Wg / 2;
      const W = Math.ceil(Wg * RM), H = Math.ceil((A + D) * RM);
      const camp = (deseneaza) => {
        c.width = W; c.height = H;
        x.fillStyle = "#000"; x.strokeStyle = "#000"; x.globalCompositeOperation = "source-over";
        deseneaza();
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over";
        const px = x.getImageData(0, 0, W, H).data, al = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) al[i] = px[i * 4 + 3];
        return campDistanta(al, W, H);
      };
      const scrie = (font, lit, xOf) => () => {
        x.setTransform(1, 0, 0, 1, -X0 * RM, A * RM);
        x.font = font; x.textBaseline = "alphabetic";
        lit.forEach((l) => x.fillText(l.ch, xOf(l) * RM, 0));
      };
      const F = [
        camp(scrie(fD, S, (l) => (l.x - cS) / fs)),
        ...w0.forme.map((f) => camp(() => { x.setTransform(RM, 0, 0, RM, -X0 * RM, (A - 0.33) * RM); FORME[f](x); })),
        camp(scrie(fI, T, (l) => l.xo - cT)),
      ];
      const cv = [0, 1].map(() => { const e = document.createElement("canvas"); e.width = W; e.height = H; return e; });
      grupuri.push({
        W, H, F, X0, cS, base: S[0].y, cu: cT, cv, im: cv.map((e) => e.getContext("2d").createImageData(W, H)), cheie: "",
        // mijlocul cuvântului pe grilă (pe la jumătatea literelor mici): în jurul lui crește,
        // se rotește, se bombează
        cx: -X0 * RM, cy: (A - 0.33) * RM, R2: (0.6 * RM) ** 2, coreg: w0.coreg,
      });
    });
    return { fs, fsT, A, dyT: (AI - DI) / 2, grupuri };
  };

  // literele care se topesc unele în altele, desenate pe pânză (peste panglică)
  const deseneazaScris = (sc) => {
    const intra = fereastra(p, 0, 0.035);
    litere.forEach((l) => { l.style.opacity = morf ? (1 - intra).toFixed(3) : ""; });
    if (!morf || intra <= 0) return;
    const { fs, fsT, A, dyT, grupuri } = morf;
    const c = lin(fereastra(p, 0.03, 0.28)), adanc = 0.22 * lin(fereastra(p, 0.45, 0.85));
    const cul = [255, 255, 255].map((v, i) => Math.round(lerp(v, [31, 110, 89][i], c)));
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    for (const g of grupuri) {
      const k = g.coreg(fereastra(p, 0.03, 0.97)), t = k.pos;
      // unde stă grila: pe buton și pe bandă (în perspectiva ei), cu mijlocul cuvântului în mijloc
      const [P, a, b] = sc.peBanda(G.uTxt + g.cu * fsT), s = fs / RM, kt = fsT / RM, Yc = -A + dyT;
      const Ms = [s, 0, 0, s, g.cS + fs * g.X0, g.base - fs * A];
      const Mt = [a[0] * kt, a[1] * kt, b[0] * kt, b[1] * kt, P[0] + (a[0] * g.X0 + b[0] * Yc) * fsT, P[1] + (a[1] * g.X0 + b[1] * Yc) * fsT];
      const M0 = Ms.map((v, i) => lerp(v, Mt[i], t));
      // treapta din coregrafie: crește (zoom), se lățește, se înalță și se rotește în jurul
      // mijlocului cuvântului, plus saltul
      const cr = Math.cos(k.rot), sr = Math.sin(k.rot), zx = k.s * k.sx, zy = k.s * k.sy;
      const la = cr * zx, lb = sr * zx, lc = -sr * zy, ld = cr * zy;
      const le = g.cx - (la * g.cx + lc * g.cy), lf = g.cy - (lb * g.cx + ld * g.cy), fsC = lerp(fs, fsT, t);
      const M = [M0[0] * la + M0[2] * lb, M0[1] * la + M0[3] * lb, M0[0] * lc + M0[2] * ld, M0[1] * lc + M0[3] * ld,
        M0[0] * le + M0[2] * lf + M0[4], M0[1] * le + M0[3] * lf + M0[5] + k.hop * fsC];
      // forma: între două forme vecine din șir, unde amestecul distanțelor (umflat, răsucit ori
      // bombat) trece prin zero, cu marginea netezită pe un pixel
      const px = dpr * Math.max(Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])), 0.35 * Math.sqrt(Math.abs(M0[0] * M0[3] - M0[1] * M0[2])));
      const cheie = [k.m, k.dil, k.sw, k.bul, px].map((v) => v.toFixed(4)).join("|") + cul;
      if (cheie !== g.cheie) {
        g.cheie = cheie;
        const nF = g.F.length - 1, mm = Math.max(0, Math.min(nF, k.m)), i0 = Math.min(nF - 1, Math.floor(mm)), m = mm - i0;
        const FA = g.F[i0], FB = g.F[i0 + 1];
        const d0 = g.im[0].data, d1 = g.im[1].data, W = g.W, H = g.H, dil = k.dil * RM, deformat = k.sw !== 0 || k.bul !== 0;
        for (let y = 0, i = 0; y < H; y++) {
          for (let x = 0; x < W; x++, i++) {
            let D;
            if (!deformat) D = lerp(FA[i], FB[i], m);
            else {
              const dx = x - g.cx, dy = y - g.cy, f = Math.exp(-(dx * dx + dy * dy) / g.R2), q = 1 - k.bul * f;
              let qx = dx * q, qy = dy * q;
              if (k.sw) { const an = k.sw * f, c1 = Math.cos(an), s1 = Math.sin(an); const r = qx * c1 - qy * s1; qy = qx * s1 + qy * c1; qx = r; }
              const sx = g.cx + qx, sy = g.cy + qy;
              D = lerp(citeste(FA, W, H, sx, sy), citeste(FB, W, H, sx, sy), m);
            }
            let o = 0.5 - (D - dil) * px;
            o = o <= 0 ? 0 : o >= 1 ? 255 : o * 255;
            const j = i * 4;
            d0[j] = 255; d0[j + 1] = 255; d0[j + 2] = 255; d0[j + 3] = o;
            d1[j] = cul[0]; d1[j + 1] = cul[1]; d1[j + 2] = cul[2]; d1[j + 3] = o;
          }
        }
        g.cv[0].getContext("2d").putImageData(g.im[0], 0, 0);
        g.cv[1].getContext("2d").putImageData(g.im[1], 0, 0);
      }
      const pune = (dx, dy) => ctx.setTransform(dpr * M[0], dpr * M[1], dpr * M[2], dpr * M[3], dpr * (M[4] + GX + dx), dpr * (M[5] + GY + dy));
      // relieful alb dedesubt, apoi fața
      if (adanc > 0) {
        ctx.globalAlpha = 0.55 * intra;
        for (const k of [3, 2, 1]) { pune(k * adanc, k * adanc * 1.15); ctx.drawImage(g.cv[0], 0, 0); }
      }
      ctx.globalAlpha = intra; pune(0, 0); ctx.drawImage(g.cv[1], 0, 0);
    }
    ctx.restore();
  };

  // p: cât de departe e transformarea (0 buton, 1 săgeată); se mișcă spre ținta ei
  let p = 0, tinta = 0, ultim = 0, cadru = 0;
  const deseneaza = () => {
    if (!A) return;
    if ((window.devicePixelRatio || 1) !== dpr) marime();
    const st = stare(p), sc = scena(st);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, panza.width, panza.height);
    ctx.setTransform(dpr, 0, 0, dpr, GX * dpr, GY * dpr);

    if (st.m < 1) {
      // 1. prefacerea: conturul butonului curge în conturul benzii, culorile trec în ale ei
      const forma = new Path2D(cale(A, B, st.m));
      ctx.fillStyle = degradeCutie(0, 0, w, h, [[0, rgb(DIN[0])], [0.6, rgb(DIN[1])], [1, rgb(DIN[2])]]);
      ctx.fill(forma);
      if (st.m > 0) {
        const x0 = G.x0 + G.uE, x1 = G.x0 + G.Lb + G.Lh, g = ctx.createLinearGradient(x0, 0, x1, 0);
        for (let i = 0; i <= 20; i++) g.addColorStop(i / 20, rgb(lumineaza(material(i / 20), [0, 0, 1])));
        ctx.globalAlpha = st.m; ctx.fillStyle = g; ctx.fill(forma); ctx.globalAlpha = 1;
        fibreLa(forma, [[G.x0, G.yc], [1, 0], [0, 1]], st.m);
      }
    } else {
      // 2. foaia: bucățile, de la cea mai din spate la cea din față (banda, cu vârful și aripile)
      const fataG = { z: 0.5, desen: () => piesa(sc.tot) };
      [...sc.coada.map((c) => ({ z: c.z, desen: () => piesa(c) })), fataG].sort((a, b) => a.z - b.z).forEach((o) => o.desen());
      // pliurile prind lumina: o linie fină pe muchie
      if (sc.pliu && sc.cuta > 0) linie(sc.pliu, `rgba(255,255,255,${(0.5 * sc.cuta).toFixed(3)})`, 0.9);    }

    /* Literele: „Vezi lecțiile” se topesc în „Către lecții” și, odată cu ele, trec de pe buton
       pe bandă. Înapoi, la fel, de-a-ndoaselea. */
    deseneazaScris(sc);

    // săgeata mică: crește spre locul vârfului și se topește în forma mare
    if (mica) {
      const t = lin(fereastra(p, 0, 0.42));
      if (t <= 0) mica.style.cssText = "";
      else {
        const dx = (varfFinal[0] - 0.1 * w - mx) * t, dy = (varfFinal[1] - my) * t;
        mica.style.cssText = `transform:translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${(1 + 2.4 * t).toFixed(3)});opacity:${(1 - t).toFixed(3)};filter:blur(${(t * 1.5).toFixed(2)}px)`;
      }
    }

    // scânteile: țâșnesc din vârf și se sting
    const sp = fereastra(p, 0.72, 1), [vx, vy] = sc.varf;
    scantei.forEach((e, i) => {
      if (sp <= 0 || sp >= 1) { e.setAttribute("opacity", 0); return; }
      const ung = -1.1 + i * 0.44, dist = (6 + 6 * (i % 3)) * lin(sp), r = (1.3 + (0.8 * ((i * 7) % 3)) / 2) * Math.sin(Math.PI * sp);
      const x = vx + Math.cos(ung) * dist, y = vy + Math.sin(ung) * dist * 1.4;
      e.setAttribute("d", `M${x} ${y - r * 2}Q${x} ${y} ${x + r * 2} ${y}Q${x} ${y} ${x} ${y + r * 2}Q${x} ${y} ${x - r * 2} ${y}Q${x} ${y} ${x} ${y - r * 2}Z`);
      e.setAttribute("opacity", (0.9 * Math.sin(Math.PI * sp)).toFixed(3));
    });
  };
  const pas = (acum) => {
    const dt = Math.max(0, Math.min(0.05, (acum - ultim) / 1000 || 0.016));
    ultim = acum;
    p = tinta > p ? Math.min(tinta, p + dt / 1.6) : Math.max(tinta, p - dt / 0.9);
    deseneaza();
    cadru = p !== tinta ? requestAnimationFrame(pas) : 0;
  };
  const spre = (t) => {
    tinta = t;
    if (!cadru) { ultim = performance.now(); cadru = requestAnimationFrame(pas); }
  };
  btn.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") spre(1); });
  btn.addEventListener("pointerleave", () => spre(0));
  btn.addEventListener("focus", () => { if (btn.matches(":focus-visible")) spre(1); });
  btn.addEventListener("blur", () => spre(0));
  // pentru verificare: arată transformarea oprită într-un punct (0 buton, 1 săgeată)
  btn.magieLa = (v) => { p = tinta = v; deseneaza(); };
  if ("ResizeObserver" in window) new ResizeObserver(masoara).observe(btn);
  masoara();
  document.fonts?.ready?.then(masoara);
}

function porneste() {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".btn--magie").forEach(pregateste);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", porneste);
else porneste();
