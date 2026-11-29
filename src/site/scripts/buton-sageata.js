/* „Vezi lecțiile” (bannerul de pe Acasă): când treci cu mouse-ul, butonul se preface într-o
   panglică-săgeată cu „Către lecții” scris pe ea. Când pleci cu mouse-ul, totul se întoarce,
   prin aceleași stări, înapoi.

   Cum se face:
   1. Prefacerea (magia): conturul butonului curge în conturul unei benzi drepte, din aceleași
      12 bucăți curbe; culorile trec în mentă și lavandă. Literele „Vezi lecțiile” se prefac,
      cu contururile lor adevărate, în „Către lecții” (morphing): se îngroașă, se lățesc ori
      se îngustează, își schimbă forma, iar „l” și „e” de la capăt se topesc în „i”.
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

/* Literele care se prefac unele în altele. Contururile lor sunt cele adevărate, din fontul cu
   care sunt scrise: fiecare literă e desenată mare pe o pânză ascunsă și i se urmărește
   conturul pe unde opacitatea trece de jumătate (exteriorul și găurile, ca la „e”). Fiecare
   contur e împărțit în același număr de puncte, la distanțe egale, iar perechile (exterior cu
   exterior, gaură cu gaură, după loc și mărime) trec una în alta punct cu punct, pornind din
   punctele care își corespund cel mai bine. Un contur fără pereche se strânge într-un punct
   al literei în care se topește (ori crește dintr-unul). */
const NM = 64, SM = 96;
let urmaritor = null;
const centru = (q) => [q.reduce((a, x) => a + x[0], 0) / q.length, q.reduce((a, x) => a + x[1], 0) / q.length];
function reesantioneaza(q, N) {
  const n = q.length, L = [0];
  for (let k = 1; k <= n; k++) { const a = q[k - 1], b = q[k % n]; L.push(L[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const r = [];
  let k = 0;
  for (let i = 0; i < N; i++) {
    const d = (L[n] * i) / N;
    while (k < n - 1 && L[k + 1] < d) k++;
    const a = q[k], b = q[(k + 1) % n], t = (d - L[k]) / (L[k + 1] - L[k] || 1);
    r.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
  }
  return r;
}
// conturul unei litere, în em, față de originea ei (pe linia de bază), y în jos
function glifa(ch, font) {
  const c = urmaritor || (urmaritor = document.createElement("canvas"));
  const x = c.getContext("2d", { willReadFrequently: true });
  x.font = font;
  const m = x.measureText(ch), A = m.fontBoundingBoxAscent || 0.95 * SM, D = m.fontBoundingBoxDescent || 0.3 * SM;
  const pad = 4, ox = pad + 0.2 * SM, oy = pad + A;
  const W = Math.ceil(m.width + 0.4 * SM + 2 * pad), H = Math.ceil(A + D + 2 * pad);
  c.width = W; c.height = H;
  x.font = font; x.textBaseline = "alphabetic"; x.fillStyle = "#000";
  x.fillText(ch, ox, oy);
  const px = x.getImageData(0, 0, W, H).data;
  const v = (i, j) => px[(j * W + i) * 4 + 3] / 255;
  const id = (i, j, d) => (j * W + i) * 2 + d;
  // unde taie conturul o latură a unui pătrățel (la jumătatea opacității, interpolat)
  const pe = (e) => {
    const d = e & 1, k = e >> 1, i = k % W, j = (k - i) / W;
    const a = v(i, j), b = d ? v(i, j + 1) : v(i + 1, j), t = strans((0.5 - a) / (b - a || 1e-9));
    return d ? [i, j + t] : [i + t, j];
  };
  // fiecare bucățică de contur, orientată mereu la fel (plinul literei e în dreapta ei)
  const seg = new Map();
  const leaga = (e1, e2, c0, inauntru) => {
    const a = pe(e1), b = pe(e2), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const s = (b[0] - a[0]) * (c0[1] - my) - (b[1] - a[1]) * (c0[0] - mx);
    if ((s > 0) === inauntru) seg.set(e1, e2); else seg.set(e2, e1);
  };
  for (let j = 0; j < H - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      const val = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)], ins = val.map((a) => a >= 0.5);
      const n = ins.filter(Boolean).length;
      if (n === 0 || n === 4) continue;
      const T = id(i, j, 0), R = id(i + 1, j, 1), B = id(i, j + 1, 0), L = id(i, j, 1);
      const colt = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], muchii = [[T, L], [T, R], [R, B], [B, L]];
      const taie = (k) => leaga(muchii[k][0], muchii[k][1], colt[k], ins[k]);
      if (n === 1) taie(ins.indexOf(true));
      else if (n === 3) taie(ins.indexOf(false));
      else if (ins[0] === ins[2]) {
        // în șa (două colțuri opuse): după mijlocul pătrățelului
        const mijloc = (val[0] + val[1] + val[2] + val[3]) / 4 >= 0.5;
        for (let k = 0; k < 4; k++) if (ins[k] !== mijloc) taie(k);
      } else {
        const tai = [[T, 0, 1], [R, 1, 2], [B, 3, 2], [L, 0, 3]].filter(([, a, b]) => ins[a] !== ins[b]).map(([e]) => e);
        const k = [0, 1, 2, 3].filter((q) => ins[q]);
        leaga(tai[0], tai[1], [(colt[k[0]][0] + colt[k[1]][0]) / 2, (colt[k[0]][1] + colt[k[1]][1]) / 2], true);
      }
    }
  }
  // bucățelele, legate în bucle închise
  const vazut = new Set(), bucle = [];
  for (const s0 of seg.keys()) {
    if (vazut.has(s0)) continue;
    const q = [];
    let e = s0;
    while (e !== undefined && !vazut.has(e)) { vazut.add(e); const a = pe(e); q.push([(a[0] - ox) / SM, (a[1] - oy) / SM]); e = seg.get(e); }
    if (q.length < 4) continue;
    let ar = 0;
    for (let k = 0; k < q.length; k++) { const a = q[k], b = q[(k + 1) % q.length]; ar += a[0] * b[1] - b[0] * a[1]; }
    if (Math.abs(ar / 2) < 0.0006) continue;
    const r = reesantioneaza(q, NM);
    bucle.push({ p: r, ar: ar / 2, a: Math.abs(ar / 2), c: centru(r) });
  }
  // cea mai mare buclă e sigur un exterior; cele întoarse invers sunt găuri
  const mare = bucle.reduce((b, x) => (!b || x.a > b.a ? x : b), null);
  bucle.forEach((b) => { b.gaura = mare ? Math.sign(b.ar) !== Math.sign(mare.ar) : false; });
  return { bucle, adv: m.width / SM, A: A / SM, D: D / SM };
}
// cu cât trebuie rotit T (ca listă circulară) ca fiecare punct să meargă cât mai puțin: punctele
// își găsesc perechea după loc (în spațiul comun al grupului), ca literele să se prefacă pe loc,
// fără să se răsucească
function aliniaza(S, T) {
  let best = 0, bv = Infinity;
  for (let k = 0; k < NM; k++) {
    let d = 0;
    for (let i = 0; i < NM && d < bv; i++) { const a = S[i], b = T[(i + k) % NM]; d += (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; }
    if (d < bv) { bv = d; best = k; }
  }
  return best;
}
// perechile de contururi dintr-un grup: exterior cu exterior, gaură cu gaură, după loc și mărime
function perechi(S, T) {
  const rez = [];
  for (const g of [false, true]) {
    const s = S.map((x, i) => [x, i]).filter(([x]) => x.gaura === g), t = T.map((x, i) => [x, i]).filter(([x]) => x.gaura === g);
    const cost = (a, b) => (a.c[0] - b.c[0]) ** 2 + (a.c[1] - b.c[1]) ** 2 + (Math.sqrt(a.a) - Math.sqrt(b.a)) ** 2;
    const mic = s.length <= t.length ? s : t, mare = mic === s ? t : s;
    let best = [], bv = Infinity;
    const incearca = (k, folosit, ales, val) => {
      if (val >= bv) return;
      if (k === mic.length) { bv = val; best = [...ales]; return; }
      for (let j = 0; j < mare.length; j++) {
        if (folosit[j]) continue;
        folosit[j] = true; ales.push(j);
        incearca(k + 1, folosit, ales, val + (mic === s ? cost(mic[k][0], mare[j][0]) : cost(mare[j][0], mic[k][0])));
        ales.pop(); folosit[j] = false;
      }
    };
    incearca(0, [], [], 0);
    mic.forEach(([, i], k) => { const j = mare[best[k]][1]; rez.push(mic === s ? [i, j] : [j, i]); });
    mare.forEach(([, j], k) => { if (!best.includes(k)) rez.push(mic === s ? [null, j] : [j, null]); });
  }
  return rez;
}
// cum se grupează literele: câte litere din „Vezi lecțiile” devin câte litere din „Către lecții”
// (V→C, e→ă, z→t, i→re; apoi lecți→lecți, iar „ile” de la capăt se topesc într-un singur „i”)
const GRUP_DIN = [1, 1, 1, 1, 1, 1, 1, 1, 1, 3], GRUP_IN = [1, 1, 1, 2, 1, 1, 1, 1, 1, 1];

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

  // deasupra ei: literele care se prefac (o singură formă, cu un relief alb dedesubt) și
  // scânteile
  const svg = el("svg", { class: "magie__fundal", "aria-hidden": "true", focusable: "false" });
  const defs = el("defs", {}, svg);
  const cuvant = el("path", { id: `${id}m` }, defs);
  const scris = el("g", { opacity: "0" }, svg);
  const relief = [3, 2, 1].map(() => el("use", { href: `#${id}m`, fill: "#ffffff", "fill-opacity": "0.55" }, scris));
  const fataScris = el("use", { href: `#${id}m`, fill: "#ffffff" }, scris);
  let morf = null;   // { din: [{x, y}], fs, fsT, tinte: [{cu}], cont: [{s, t, a, b}] }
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
    // morphing-ul: contururile literelor de pe buton și ale celor de pe bandă, în perechi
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
    const fontD = `${cs.fontStyle} ${cs.fontWeight} ${SM}px ${cs.fontFamily}`;
    const fontI = `800 ${SM}px ${getComputedStyle(btn).fontFamily}`;
    // de unde pleacă: fiecare literă de pe buton, la originea ei (linia de bază)
    const ox0 = text.offsetLeft, oy0 = text.offsetTop;
    const din = litere.map((s) => {
      const g = glifa(s.textContent, fontD);
      return { g, x: ox0 + s.offsetLeft, y: oy0 + s.offsetTop + (s.offsetHeight - (g.A + g.D) * fs) / 2 + g.A * fs };
    });
    // unde ajunge: „Către lecții”, cât încape pe bandă, centrat pe ea
    const cx = urmaritor.getContext("2d"), lat = (t) => { cx.font = fontI; return cx.measureText(t).width / SM; };
    const tot = [...SCRIS.text], L0 = lat(SCRIS.text);
    const fsT = Math.min(G.H * 0.6, (0.9 * (G.Lb - 0.6 * G.oT)) / (L0 + (0.2 / 20) * (tot.length - 1)));
    const ls = 0.2 / fsT, W = L0 + ls * (tot.length - 1), tinte = [];
    tot.forEach((ch, i) => {
      if (ch === " ") return;
      const g = glifa(ch, fontI), xo = lat(tot.slice(0, i).join("")) + ls * i - W / 2;
      tinte.push({ g, xo, cu: xo + g.adv / 2 });
    });
    // grupurile (dacă textele nu se potrivesc cu ele, totul e un singur grup)
    let gd = GRUP_DIN, gi = GRUP_IN;
    if (gd.reduce((a, b) => a + b, 0) !== din.length || gi.reduce((a, b) => a + b, 0) !== tinte.length) { gd = [din.length]; gi = [tinte.length]; }
    const cont = [];
    let id0 = 0, it0 = 0;
    gd.forEach((nd, gr) => {
      const ni = gi[gr], a = 0.05 + (0.3 * gr) / gd.length, b = a + 0.52;
      // contururile, în em, într-un spațiu comun al grupului (de la prima lui literă)
      const S = [], T = [];
      for (let li = id0; li < id0 + nd; li++) {
        const dx = (din[li].x - din[id0].x) / fs;
        din[li].g.bucle.forEach((q) => S.push({ ...q, li, loc: q.p, c: [q.c[0] + dx, q.c[1]], pg: q.p.map(([x, y]) => [x + dx, y]) }));
      }
      for (let li = it0; li < it0 + ni; li++) {
        const t = tinte[li], dx = t.xo - tinte[it0].xo, dy = (t.g.A - t.g.D) / 2;
        t.g.bucle.forEach((q) => T.push({ ...q, li, loc: q.p.map(([x, y]) => [x - t.g.adv / 2, y + dy]), c: [q.c[0] + dx, q.c[1]], pg: q.p.map(([x, y]) => [x + dx, y]) }));
      }
      const cel = (lista, c) => {
        let best = null, bd = Infinity;
        lista.forEach((q) => q.pg.forEach((x, k) => { const d = (x[0] - c[0]) ** 2 + (x[1] - c[1]) ** 2; if (d < bd) { bd = d; best = [q, k]; } }));
        return best;
      };
      perechi(S, T).forEach(([i, j]) => {
        if (i !== null && j !== null) {
          const k = aliniaza(S[i].pg, T[j].pg);
          cont.push({ s: { li: S[i].li, p: S[i].loc }, t: { li: T[j].li, p: T[j].loc.map((_, q) => T[j].loc[(q + k) % NM]) }, a, b });
        }
        else if (i !== null && T.length) { const [q, k] = cel(T, S[i].c); cont.push({ s: { li: S[i].li, p: S[i].loc }, t: { li: q.li, pt: q.loc[k] }, a, b }); }
        else if (j !== null && S.length) { const [q, k] = cel(S, T[j].c); cont.push({ s: { li: q.li, pt: q.loc[k] }, t: { li: T[j].li, p: T[j].loc }, a, b }); }
      });
      id0 += nd; it0 += ni;
    });
    return { din, fs, fsT, tinte, cont };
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

    /* Literele: „Vezi lecțiile” se prefac, contur cu contur, în „Către lecții”. Fiecare punct
       pleacă de pe litera lui de pe buton și ajunge pe litera lui de pe bandă (care se mișcă și
       ea, în perspectiva benzii). Înapoi, la fel, de-a-ndoaselea. */
    const intra = fereastra(p, 0, 0.035);
    litere.forEach((s) => { s.style.opacity = morf ? (1 - intra).toFixed(3) : ""; });
    if (morf && intra > 0) {
      const { din, fs, fsT, tinte, cont } = morf;
      const cadre = tinte.map((l) => sc.peBanda(G.uTxt + l.cu * fsT));
      let d = "";
      for (const k of cont) {
        const t = lin(fereastra(p, k.a, k.b)), s0 = din[k.s.li], [P, a, b] = cadre[k.t.li];
        for (let i = 0; i < NM; i++) {
          const q = k.s.p ? k.s.p[i] : k.s.pt, r = k.t.p ? k.t.p[i] : k.t.pt;
          const xs = s0.x + q[0] * fs, ys = s0.y + q[1] * fs, xl = r[0] * fsT, yl = r[1] * fsT;
          const x = lerp(xs, P[0] + a[0] * xl + b[0] * yl, t), y = lerp(ys, P[1] + a[1] * xl + b[1] * yl, t);
          d += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
        }
        d += "Z";
      }
      cuvant.setAttribute("d", d);
      // culoarea: din albul butonului în menta închisă a benzii; relieful crește la sfârșit
      const c = lin(fereastra(p, 0.03, 0.28)), adanc = 0.22 * lin(fereastra(p, 0.45, 0.85));
      fataScris.setAttribute("fill", rgb([255, 255, 255].map((x, i) => lerp(x, [31, 110, 89][i], c))));
      relief.forEach((r, i) => { const k = (3 - i) * adanc; r.setAttribute("transform", `translate(${k.toFixed(2)} ${(k * 1.15).toFixed(2)})`); r.setAttribute("fill-opacity", (0.55 * c).toFixed(3)); });
      scris.setAttribute("opacity", intra.toFixed(3));
    } else scris.setAttribute("opacity", "0");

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
    p = tinta > p ? Math.min(tinta, p + dt / 1.15) : Math.max(tinta, p - dt / 0.7);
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
