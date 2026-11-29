/* „Vezi lecțiile” (bannerul de pe Acasă): când treci cu mouse-ul, butonul se preface într-o
   panglică-săgeată cu „Către lecții” scris pe ea. Când pleci cu mouse-ul, totul se întoarce,
   prin aceleași stări, înapoi.

   Cum se face:
   1. Prefacerea (magia): lângă capătul cozii se deschide o gaură în pagină („pământul”), iar
      butonul curge în ea, întâi partea cea mai apropiată, ultima cea mai depărtată; din aceeași
      gaură răsare panglica, crescând din capătul cozii, ca un copac. Literele sar de pe buton, cresc,
      zboară și se ciocnesc între ele după legile fizicii; la fiecare lovitură se turtesc,
      tremură și se prefac tot mai mult (morphing prin câmpuri de distanță, ca la
      interpolarea fonturilor), până ajung pe bandă: „Către lecții”. „e” de la capăt zboară
      peste toate și devine „e” din „Către”, iar „l” se lovește de ultimul „i” și se contopește
      cu el. La întoarcere, literele se scutură de culoare: tremură, iar verdele de pe ele se
      desprinde în grăunțe foarte fine, mai fine ca nisipul, care cad pe toată pagina, până
      jos de tot, răspândindu-se și tot mai rare.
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
        mari se mișcă mai lent, cele mici mai repede; o undă trece prin bandă și se stinge;
      - cât stai cu mouse-ul pe ea, aripioarele vârfului bat din aripi, fără oprire, ca ale unei
        păsări (în jos mai repede, în sus mai încet).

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
/* Prefacerea conturului, fină: cele două contururi (al butonului și al benzii) sunt luate în
   câte 500 de puncte, pereche cu pereche. Fiecare punct pleacă puțin după vecinul lui (întâi
   cele din dreapta, spre vârf, ultimele cele din capătul cozii), pe un drum ușor arcuit, și
   ajunge lin; așa conturul trece prin sute de forme, una după alta, ca o curgere. */
const NPC = 500;
const bez = (q, s) => {
  const r = 1 - s, a = r * r * r, b = 3 * r * r * s, c = 3 * r * s * s, d = s * s * s;
  return [a * q[0][0] + b * q[1][0] + c * q[2][0] + d * q[3][0], a * q[0][1] + b * q[1][1] + c * q[2][1] + d * q[3][1]];
};
function puncteContur(A, B) {
  const lung = (q) => { let L = 0, o = q[0]; for (let i = 1; i <= 16; i++) { const z = bez(q, i / 16); L += Math.hypot(z[0] - o[0], z[1] - o[1]); o = z; } return L; };
  const L = A.map((q, n) => Math.max(lung(q), lung(B[n]))), tot = L.reduce((a, b) => a + b, 0), pt = [];
  A.forEach((q, n) => {
    const k = Math.max(2, Math.round((NPC * L[n]) / tot));
    for (let i = 0; i < k; i++) pt.push({ a: bez(q, i / k), b: bez(B[n], i / k) });
  });
  const xs = pt.map((o) => o.b[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const yc = pt.reduce((a, o) => a + o.b[1], 0) / pt.length;
  pt.forEach((o) => {
    o.d = (x1 - o.b[0]) / (x1 - x0 || 1);                 // cât întârzie: coada, ultima
    // drumul se umflă puțin în afară (în sus pentru marginea de sus, în jos pentru cea de jos),
    // ca marginile să nu se încrucișeze
    o.n = [0, o.b[1] < yc ? -1 : 1];
    o.amp = 0.06 * Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]);
  });
  return pt;
}
// punctul cel mai de jos de pe ecran (capătul cozii, la săgeată)
const celMaiJos = (poligoane) => {
  let b = [0, 0], y = -Infinity;
  for (const q of poligoane) for (const P of q) if (P[1] > y) { y = P[1]; b = P; }
  return b;
};
const caleDin = (q) => q.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("") + "Z";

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
   interpolarea fonturilor). Fiecare literă de pe buton și litera în care se preface sunt
   desenate mari pe aceeași grilă, cu centrele de greutate suprapuse, iar pentru
   fiecare punct al grilei se ține minte cât de departe e de marginea literei: negativ
   înăuntru, pozitiv afară. Forma de la mijloc e locul unde amestecul celor două distanțe trece
   prin zero: o literă se topește lin în cealaltă, cu margini curate, chiar dacă au găuri ori
   bucăți diferite (ca „e” și „ă”). */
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
/* Literele se ciocnesc. Fiecare literă de pe buton e un corp moale: sare de pe buton, zboară
   (cu gravitație), crește cât zboară, se lovește de celelalte după legile ciocnirilor (impuls,
   cu puțină pierdere de energie, iar frecarea o pune să se rotească) și fiecare lovitură o
   turtește pe direcția loviturii (apoi tremură, ca o gelatină) și o preface mai departe spre
   litera ei de pe bandă. Spre sfârșit, un resort tot mai tare o trage pe locul ei. Simularea se
   face o dată, cu pas fix, și se ține minte; animația o redă după cât de departe a ajuns
   (înapoi, de-a-ndoaselea). */
const TS = 1.6, PASI = 400, NR = 8;   // secunde, pași, mărimi ținute minte la fiecare pas
// un număr „la întâmplare”, dar mereu același
const zar = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7 + 0.37) * 43758.5453; return v - Math.floor(v); };
// cât a crescut litera în zbor și cât a trecut de la mărimea de pe buton la cea de pe bandă
const zoomLa = (t) => 1 + 0.85 * Math.sin(Math.PI * fereastra(t, 0.04, 1.3));
const spreBanda = (t) => lin(fereastra(t, 0.2, 1.3));
function simuleaza(cp, sus, jos) {
  const n = cp.length, dt = TS / PASI, R = new Float32Array(n * (PASI + 1) * NR);
  const xc = cp.reduce((a, c) => a + c.x0, 0) / n;
  const S = cp.map((c, i) => {
    const g = 60 * c.fs, tu = 0.2 + 0.12 * (i % 2) + 0.06 * zar(i, 1);
    return {
      x: c.x0, y: c.y0, vx: (c.x1 - c.x0) / 1.0 + (xc - c.x0) * 0.45 + (zar(i, 2) - 0.5) * 5 * c.fs, vy: -g * tu,
      a: 0, w: (zar(i, 3) - 0.5) * 9, m: 0, mT: 0, ev: [], g,
    };
  });
  const departe = new Uint8Array(n * n), lipit = new Uint8Array(n * n);
  const scrie = (pas, t) => {
    for (let i = 0; i < n; i++) {
      const b = S[i], o = (i * (PASI + 1) + pas) * NR;
      // turtirea: fiecare lovitură turtește litera pe direcția ei și o lățește de-a curmezișul,
      // apoi tremură și se stinge
      let d00 = 1, d01 = 0, d11 = 1;
      for (const e of b.ev) {
        const z = t - e.t; if (z < 0) continue;
        const k = e.st * 0.6 * Math.exp(-8 * z) * Math.cos(32 * z), cx = Math.cos(e.u), sy = Math.sin(e.u);
        d00 += k * (-cx * cx + 0.7 * sy * sy); d11 += k * (-sy * sy + 0.7 * cx * cx); d01 += k * (-1.7 * cx * sy);
      }
      R[o] = b.x; R[o + 1] = b.y; R[o + 2] = b.a; R[o + 3] = b.m;
      R[o + 4] = d00; R[o + 5] = d01; R[o + 6] = d11; R[o + 7] = zoomLa(t);
    }
  };
  scrie(0, 0);
  for (let pas = 1; pas <= PASI; pas++) {
    const t = pas * dt, kk = lin(fereastra(t, 0.15, 1.15));
    const gr = 1 - lin(fereastra(t, 0.5, 1.05)), om = lerp(2.5, 17, kk), ze = lerp(0.08, 1, kk);
    const activ = 1 - fereastra(t, 1.0, 1.28), z = zoomLa(t);
    for (let i = 0; i < n; i++) {
      const b = S[i], c = cp[i];
      // gravitația (care se stinge), resortul spre locul de pe bandă (tot mai tare) și rotirea
      // care se îndreaptă
      const ax = -om * om * (b.x - c.x1) - 2 * ze * om * b.vx, ay = b.g * gr - om * om * (b.y - c.y1) - 2 * ze * om * b.vy;
      b.vx += ax * dt; b.vy += ay * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      b.w += (-om * om * b.a - 2 * Math.max(ze, 0.3) * om * b.w) * dt; b.a += b.w * dt;
      // tavanul pânzei: se lovește de el ca de un perete
      const r = 0.34 * c.fs * z;
      if (b.y < sus + r && b.vy < 0) { b.vy = -0.7 * b.vy; b.y = sus + r; }
      // și podeaua (fața butonului, apoi a benzii): sar pe ea, ca o minge
      if (b.y > jos - r && b.vy > 0 && t < 1.05) {
        const st = Math.min(1, b.vy / (9 * c.fs));
        b.vy = -0.62 * b.vy; b.y = jos - r; b.vx *= 0.9;
        if (st > 0.04) { b.ev.push({ t, u: Math.PI / 2, st }); b.mT = Math.min(0.9, b.mT + 0.04 + 0.08 * st); }
      }
      b.r = r * lerp(1, c.fsT / c.fs, spreBanda(t)) * activ;
    }
    // ciocnirile, două câte două
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const A = S[i], B = S[j], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-6, rr = A.r + B.r, ij = i * n + j;
        if (d > rr) { departe[ij] = 1; continue; }
        if (!departe[ij] || lipit[ij] || rr <= 0) continue;
        const nx = dx / d, ny = dy / d, ma = A.r * A.r, mb = B.r * B.r;
        // se despart (fiecare cât îi dă masa)
        const pen = rr - d;
        A.x -= nx * pen * mb / (ma + mb); A.y -= ny * pen * mb / (ma + mb);
        B.x += nx * pen * ma / (ma + mb); B.y += ny * pen * ma / (ma + mb);
        const vr = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
        if (vr >= 0) continue;
        // două litere care devin una se lipesc și se contopesc
        if (cp[i].tinta === cp[j].tinta) {
          lipit[ij] = 1;
          const vx = (A.vx * ma + B.vx * mb) / (ma + mb), vy = (A.vy * ma + B.vy * mb) / (ma + mb);
          A.vx = B.vx = vx; A.vy = B.vy = vy;
        } else {
          // impulsul, cu puțină pierdere de energie; frecarea le rotește
          const J = (-(1 + 0.8) * vr) / (1 / ma + 1 / mb);
          A.vx -= (J / ma) * nx; A.vy -= (J / ma) * ny; B.vx += (J / mb) * nx; B.vy += (J / mb) * ny;
          const vt = (B.vx - A.vx) * -ny + (B.vy - A.vy) * nx;
          A.w += (0.25 * vt) / A.r; B.w += (0.25 * vt) / B.r;
        }
        const st = Math.min(1, -vr / (9 * cp[i].fs)), u = Math.atan2(ny, nx);
        if (st > 0.04) {
          for (const b of [A, B]) { b.ev.push({ t, u, st }); b.mT = Math.min(0.9, b.mT + 0.05 + 0.1 * st); }
        }
      }
    }
    // prefacerea: curge încet și lin pe tot zborul (sute de trepte mici), iar fiecare lovitură
    // o împinge puțin înainte; la sfârșit ajunge sigur
    for (const b of S) {
      b.mT = Math.max(b.mT, 0.9 * fereastra(t, 0.04, 1.3), lin(fereastra(t, 1.05, 1.45)));
      b.m += (b.mT - b.m) * (1 - Math.exp(-dt / 0.12));
    }
    scrie(pas, t);
  }
  return R;
}
// un câmp de distanță citit între punctele grilei (în afara ei: foarte departe)
const citeste = (F, W, H, x, y) => {
  if (x < 0 || y < 0 || x > W - 1.001 || y > H - 1.001) return 1e3;
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, k = j * W + i;
  return (F[k] * (1 - fx) + F[k + 1] * fx) * (1 - fy) + (F[k + W] * (1 - fx) + F[k + W + 1] * fx) * fy;
};

/* Pulberea: grăunțele de culoare scuturate de pe litere cad peste toată pagina, până jos de
   tot. Fiecare cade lin, frânată de aer, cu viteza ei; se leagănă și se depărtează de celelalte
   cu cât coboară (pulberea se răspândește ca un con), iar fiecare se stinge la adâncimea ei:
   multe aproape de buton, tot mai puține mai jos, câteva până la capătul paginii. Se desenează
   pe o pânză întinsă peste fereastră, prin care se poate da clic. */
const praf = { lista: [], cv: null, ctx: null, cadru: 0, ora: null };
const oraPraf = () => praf.ora ?? performance.now();
function deseneazaPraf() {
  const c = praf.cv;
  if (!c) return;
  const dpr = window.devicePixelRatio || 1, W = window.innerWidth, H = window.innerHeight;
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  const x = praf.ctx, sx = window.scrollX, sy = window.scrollY;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
  x.setTransform(dpr, 0, 0, dpr, -sx * dpr, -sy * dpr);
  const acum = oraPraf(), jos = document.documentElement.scrollHeight - 2;
  let j = 0;
  for (const q of praf.lista) {
    const t = (acum - q.t0) / 1000;
    if (t < 0) { praf.lista[j++] = q; continue; }
    // în jos: pornește cu avântul de la scuturat, apoi cade cu viteza ei (frânată de aer)
    const f = (1 - Math.exp(-3 * t)) / 3, y = q.y + q.vy * f + q.vt * (t - f), dy = Math.max(0, y - q.y);
    if (dy > q.D || y > jos) continue;
    praf.lista[j++] = q;
    if (y < sy - 4 || y > sy + H + 4) continue;
    // în lături: se depărtează cu cât coboară și se leagănă tot mai larg
    const xx = q.x + q.vx * f + q.dr * t + q.sp * dy + (3 + 0.04 * dy) * Math.sin(q.om * t + q.fi);
    x.globalAlpha = 0.9 * Math.min(1, (q.D - dy) / (0.25 * q.D + 1));
    x.fillStyle = q.c;
    x.fillRect(xx - q.s / 2, y - q.s / 2, q.s, q.s);
  }
  praf.lista.length = j;
}
function pasPraf() {
  deseneazaPraf();
  praf.cadru = praf.lista.length && praf.ora == null ? requestAnimationFrame(pasPraf) : 0;
}
// un grăunte nou, desprins în (x, y), pe pagină
function adaugaPraf(q) {
  if (!praf.cv) {
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000";
    document.body.append(c);
    praf.cv = c; praf.ctx = c.getContext("2d");
  }
  const D = document.documentElement.scrollHeight - 2 - q.y;
  praf.lista.push({
    ...q, vt: 70 + 190 * Math.random(), dr: (Math.random() - 0.5) * 20, sp: (Math.random() - 0.5) * 0.55,
    om: 2 + 4 * Math.random(), fi: 6.3 * Math.random(),
    // adâncimea la care se stinge: cele mai multe aproape, tot mai puține mai jos
    D: Math.max(10, D * (1 - Math.sqrt(Math.random()))),
  });
  if (!praf.cadru && praf.ora == null) praf.cadru = requestAnimationFrame(pasPraf);
}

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
  // viteza aleasă: de 1,2^5 (cam 2,5) ori mai repede decât prima variantă grăbită (data-viteza:
  // încă de câte ori, pentru încercări)
  const viteza = (parseFloat(btn.dataset.viteza) || 1) * 1.2 ** 5;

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
  // la întoarcere: scuturatul (când a început) și grăunțele de culoare care cad
  let scut = null, ceasOprit = null;
  const ceas = () => ceasOprit ?? performance.now();
  const scantei = [0, 1, 2, 3, 4, 5].map(() => el("path", { fill: "#fff" }, svg));
  btn.prepend(svg);
  btn.prepend(panza);
  btn.classList.add("btn--magie-gata");

  let w = 0, h = 0, A = null, B = null, PC = null, G = null, mx = 0, my = 0, varfFinal = [0, 0];
  let GX = 0, GY = 0, dpr = 1, raza0 = 10;
  // gaura din pagină, sub capătul cozii (centrul și razele, la deschiderea deplină)
  let gaura = null;
  // aripioarele vârfului: cât bat (0 deloc, 1 de tot) și de cât timp
  let zbor = 0, faza = 0;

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
        poli, z: pts3.reduce((a, P) => a + P[2], 0) / Math.max(1, pts3.length), tex: textura(W, 0, 0), capat: E(Wc(G.uE, 0)),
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
        poli: [pts.map(E)], z: pts.reduce((a, P) => a + P[2], 0) / pts.length, tex: textura(W, 0, 0), capat: k === 3 ? E(W(G.uE, 0)) : null,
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
      banda, coada, cap, aripi, pliu, cuta: strans(st.fi[0] * 3), tot, capat: coada.find((c) => c.capat)?.capat ?? null,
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
    ctx.shadowColor = "rgba(22, 72, 58, 0.38)"; ctx.shadowBlur = 5 * dpr;
    ctx.shadowOffsetX = 0.8 * dpr; ctx.shadowOffsetY = 2 * dpr;
    ctx.fillStyle = stil; ctx.fill(forma);
    ctx.restore();
    ctx.strokeStyle = stil; ctx.lineWidth = 0.7; ctx.lineJoin = "round"; ctx.stroke(forma);
    fibreLa(forma, pc.tex, ctx.globalAlpha);
  };
  /* Umbra, ca a unui copac pe pământ. „Pământul” e planul cel mai de jos al săgeții: cel pe
     care stă capătul cozii (linia orizontală prin punctul ei cel mai de jos). Fiecare punct al
     panglicii e cu atât mai sus deasupra lui cu cât e mai sus pe ecran, iar umbra lui cade pe
     pământ, spre dreapta (lumina vine de sus din stânga), cu atât mai departe cu cât punctul e
     mai sus, și puțin în față (pământul se vede turtit, în perspectivă). Se păstrează doar
     umbra de lângă „trunchi”, sub capătul cozii: pronunțată și clară, apoi se stinge scurt.
     Din umbră se vede doar umbra (forma e mutată departe, în afara pânzei, iar umbra e adusă
     înapoi). */
  const strat = document.createElement("canvas");
  const umbraPePamant = (poligoane, ridicare, tarie) => {
    if (tarie <= 0 || !poligoane.length) return;
    // pământul: sub punctul cel mai de jos; trunchiul: acel punct
    const baza = celMaiJos(poligoane);
    const yP = baza[1], kx = 0.12 + 0.2 * ridicare, ky = 0.05 + 0.07 * ridicare, forma = new Path2D();
    let x1 = baza[0];
    for (const q of poligoane) {
      q.forEach((P, k) => {
        const H = yP - P[1], x = P[0] + kx * H, y = yP + ky * H;
        if (x > x1) x1 = x;
        if (k) forma.lineTo(x, y); else forma.moveTo(x, y);
      });
      forma.closePath();
    }
    // doar umbra de lângă „trunchi”: clară și închisă sub capătul cozii, apoi se stinge scurt,
    // fără să se mai întindă difuz spre dreapta
    const x0 = baza[0], lat = x1 - x0 || 1, D = 20000, W = panza.width, H = panza.height;
    if (strat.width !== W || strat.height !== H) { strat.width = W; strat.height = H; }
    const xs = strat.getContext("2d");
    xs.setTransform(1, 0, 0, 1, 0, 0); xs.globalCompositeOperation = "source-over"; xs.clearRect(0, 0, W, H);
    xs.setTransform(dpr, 0, 0, dpr, GX * dpr, GY * dpr);
    xs.save();
    xs.fillStyle = "#000";
    xs.shadowColor = `rgba(16, 56, 46, ${(0.46 * tarie).toFixed(3)})`;
    xs.shadowBlur = 1.6 * dpr; xs.shadowOffsetX = D * dpr; xs.shadowOffsetY = 0;
    xs.translate(-D, 0); xs.fill(forma);
    xs.restore();
    const L = -GX - 50, R = w + GX + 50, g = xs.createLinearGradient(L, 0, R, 0), f = (x) => strans((x - L) / (R - L));
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(f(x0 + 0.03 * lat), "rgba(0,0,0,1)");
    g.addColorStop(f(x0 + 0.09 * lat), "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    xs.globalCompositeOperation = "destination-in"; xs.fillStyle = g; xs.fillRect(L, -GY - 50, R - L, h + 2 * GY + 100);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(strat, 0, 0);
    ctx.restore();
  };
  /* Gaura: o deschidere în pagină. Înăuntru e întuneric (peretele din spate, sus, mai prinde
     puțină lumină); marginea din spate e în umbră, iar buza din față, muchia paginii tăiate,
     prinde lumina. Ce intră în ea se pierde în întuneric, apoi trece sub buza din față. */
  const fundGaura = (x, y, rx, ry) => {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    const g = ctx.createLinearGradient(0, y - ry, 0, y + ry);
    g.addColorStop(0, "rgba(40, 92, 76, 0.94)"); g.addColorStop(0.4, "rgba(12, 40, 32, 0.96)"); g.addColorStop(1, "rgba(4, 20, 16, 0.98)");
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI, 2 * Math.PI);
    ctx.strokeStyle = "rgba(10, 44, 36, 0.55)"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  };
  const intunericGaura = (x, y, rx, ry) => {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI); ctx.clip();
    const g = ctx.createLinearGradient(0, y - ry, 0, y + ry);
    g.addColorStop(0, "rgba(4, 20, 16, 0)"); g.addColorStop(1, "rgba(4, 20, 16, 0.7)");
    ctx.fillStyle = g; ctx.fillRect(x - rx, y - ry, 2 * rx, 2 * ry);
    ctx.restore();
  };
  const buzaGaura = (x, y, rx, ry) => {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)"; ctx.lineWidth = 1.1; ctx.lineCap = "round"; ctx.stroke();
    ctx.restore();
  };
  // sub pământ: ce e sub buza din față a găurii (de acolo în jos, cât e de lată gaura)
  const subPamant = (x, y, rx, ry) => {
    const c = new Path2D();
    c.rect(-1e4, -1e4, 2e4, 2e4);
    c.moveTo(x - rx, y); c.ellipse(x, y, rx, ry, 0, Math.PI, 0, true);
    c.lineTo(x + rx, y + 1e4); c.lineTo(x - rx, y + 1e4); c.closePath();
    return c;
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
    PC = puncteContur(A, B);
    marime();
    // morphing-ul: câmpurile de distanță ale literelor de pe buton și ale celor de pe bandă
    try { morf = pregatesteMorf(); } catch { morf = null; }
    const fin = scena(stare(1));
    varfFinal = fin.varf;
    /* Gaura: la capătul cozii, o deschidere eliptică (pagina se vede turtită, în perspectivă).
       Fiecare punct al conturului butonului alunecă pe pagină până la gura ei, apoi cade
       înăuntru: întâi cele mai apropiate, ultimele cele mai depărtate. */
    const jos = fin.capat ?? celMaiJos([...fin.coada, fin.tot].flatMap((pc) => pc?.poli || []));
    gaura = { x: jos[0], y: jos[1], rx: 0.13 * w, ry: 0.042 * w };
    const dm = Math.max(1, ...PC.map((o) => Math.hypot(o.a[0] - gaura.x, o.a[1] - gaura.y)));
    PC.forEach((o) => {
      // (de la stânga la dreapta butonului, de la stânga la dreapta găurii)
      const rel = Math.max(-1, Math.min(1, (o.a[0] - w / 2) / (w / 2))), ex = gaura.x + 0.7 * gaura.rx * rel;
      o.s0 = 0.02 + 0.12 * (Math.hypot(o.a[0] - gaura.x, o.a[1] - gaura.y) / dm);
      o.c = [ex, gaura.y];
      o.e = [ex, gaura.y + 2.5 * h];
    });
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
    if (!din.length || !tinte.length) return null;
    // care literă în care se preface: „Vezi lecțiile” → „Către lecții”: „e” de la capăt zboară și
    // devine „e” din „Către”, „l” de la capăt se contopește cu ultimul „i”; altfel, în ordine
    // (mai multe într-una se contopesc, una în mai multe se desface)
    const sD = din.map((l) => l.ch).join(""), sT = tinte.map((l) => l.ch).join("");
    let per;
    if (sD === "Vezilecțiile" && sT === "Cătrelecții") per = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 10, 4].map((t, i) => [i, t]);
    else if (din.length >= tinte.length) per = din.map((_, i) => [i, Math.round((i * (tinte.length - 1)) / Math.max(1, din.length - 1))]);
    else per = tinte.map((_, t) => [Math.round((t * (din.length - 1)) / Math.max(1, tinte.length - 1)), t]);
    const fin = scena(stare(1)), dyT = (AI - DI) / 2;
    const HH = Math.max(AD, AI) + 0.3;
    const vazut = new Set();
    const corpuri = per.map(([i, t]) => {
      const S = din[i], T = tinte[t];
      // grila literei: pătrată în jurul centrului ei de greutate (al cernelii)
      const W = Math.ceil((Math.max(S.w / fs, T.adv) + 1.0) * RM), H = Math.ceil(2 * HH * RM);
      c.width = W; c.height = H;
      const camp = (font, ch, adv) => {
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
        x.font = font; x.textBaseline = "alphabetic"; x.fillStyle = "#000";
        const ox = (W - adv * RM) / 2, oy = H / 2 + 0.3 * RM;
        x.fillText(ch, ox, oy);
        let px = x.getImageData(0, 0, W, H).data, sa = 0, sx = 0, sy = 0;
        for (let y = 0, k = 3; y < H; y++) for (let xx = 0; xx < W; xx++, k += 4) { const a = px[k]; sa += a; sx += a * xx; sy += a * y; }
        const cx = sa ? sx / sa : W / 2, cy = sa ? sy / sa : H / 2;
        x.clearRect(0, 0, W, H);
        x.fillText(ch, ox + W / 2 - cx, oy + H / 2 - cy);
        px = x.getImageData(0, 0, W, H).data;
        const al = new Uint8Array(W * H);
        for (let k = 0; k < W * H; k++) al[k] = px[k * 4 + 3];
        // unde e centrul de greutate față de originea literei (în em)
        return { F: campDistanta(al, W, H), ex: (cx - ox) / RM, ey: (cy - oy) / RM };
      };
      const a = camp(fD, S.ch, S.w / fs), b = camp(fI, T.ch, T.adv);
      const uT = T.xo + b.ex, vT = dyT + b.ey;
      const [P, ea, eb] = fin.peBanda(G.uTxt + uT * fsT);
      const cv = [0, 1].map(() => { const e = document.createElement("canvas"); e.width = W; e.height = H; return e; });
      const prim = !vazut.has(t); vazut.add(t);
      return {
        W, H, Fs: a.F, Ft: b.F, cv, im: cv.map((e) => e.getContext("2d").createImageData(W, H)), cheie: "", tinta: t, prim,
        x0: S.x + a.ex * fs, y0: S.y + a.ey * fs, uT, vT,
        x1: P[0] + eb[0] * vT * fsT, y1: P[1] + eb[1] * vT * fsT,
        fs, fsT: fsT * Math.sqrt(Math.abs(ea[0] * eb[1] - ea[1] * eb[0])),
      };
    });
    const R = simuleaza(corpuri, -0.92 * GY, 1.02 * h);
    return { fs, fsT, corpuri, R };
  };

  // literele care zboară, se ciocnesc și se prefac, desenate pe pânză (peste panglică)
  const deseneazaScris = (sc) => {
    const intra = fereastra(p, 0, 0.035);
    litere.forEach((l) => { l.style.opacity = morf ? (1 - intra).toFixed(3) : ""; });
    if (!morf || intra <= 0) return;
    const { fs, fsT, corpuri, R } = morf;
    const adanc = 0.22 * lin(fereastra(p, 0.45, 0.85)), cP = fereastra(p, 0.03, 0.85);
    // unde a ajuns simularea (între doi pași, lin) și cât s-a așezat pe bandă
    const u = fereastra(p, 0.03, 0.97), f = u * PASI, i0 = Math.min(PASI - 1, Math.floor(f)), fr = f - i0, t = u * TS;
    const gata = lin(fereastra(u, 0.88, 1)), lipire = lin(fereastra(p, 0.3, 0.97)), wL = spreBanda(t);
    // scuturatul: cât a trecut de când a început (în secunde, după viteza butonului)
    // întâi tremură (pornește repede, ține, apoi se liniștește), abia apoi se desprinde culoarea
    const acum = ceas(), e = scut ? ((acum - scut.t0) / 1000) * viteza : -1,
      am = scut ? lin(fereastra(e, 0, 0.1)) * (1 - lin(fereastra(e, 0.5, 0.7))) : 0, scurs = scut ? lin(fereastra(e, 0.16, 0.62)) : 0;
    const pus = corpuri.map((b, k) => {
      const o = (k * (PASI + 1) + i0) * NR, v = (j) => lerp(R[o + j], R[o + NR + j], fr);
      // locul de pe bandă, acum (banda încă se mișcă) și cum se văd acolo literele
      const [P, a, bb] = sc.peBanda(G.uTxt + b.uT * fsT);
      const Xt = P[0] + bb[0] * b.vT * fsT, Yt = P[1] + bb[1] * b.vT * fsT;
      let X = v(0) + (Xt - b.x1) * lipire, Y = v(1) + (Yt - b.y1) * lipire;
      X = lerp(X, Xt, gata); Y = lerp(Y, Yt, gata);
      const ung = lerp(v(2), 0, gata), m = lerp(v(3), 1, gata), z = lerp(v(7), 1, gata);
      const d00 = lerp(v(4), 1, gata), d01 = lerp(v(5), 0, gata), d11 = lerp(v(6), 1, gata);
      // em → ecran: de la litera de pe buton la cea de pe bandă (în perspectiva ei), apoi rotită,
      // crescută și turtită de lovituri
      const F = [lerp(fs, a[0] * fsT, wL), lerp(0, a[1] * fsT, wL), lerp(0, bb[0] * fsT, wL), lerp(fs, bb[1] * fsT, wL)];
      const cr = Math.cos(ung) * z, sr = Math.sin(ung) * z;
      const Rf = [cr * F[0] - sr * F[1], sr * F[0] + cr * F[1], cr * F[2] - sr * F[3], sr * F[2] + cr * F[3]];
      let L = [d00 * Rf[0] + d01 * Rf[1], d01 * Rf[0] + d11 * Rf[1], d00 * Rf[2] + d01 * Rf[3], d01 * Rf[2] + d11 * Rf[3]].map((q) => q / RM);
      if (am > 0) {
        // tremură: se zgâlțâie repede, încolo și încoace, și se clatină puțin
        // (larg: câțiva pixeli în fiecare parte și o clătinare de vreo 10 grade)
        X += 3.6 * am * Math.sin(e * 70 + k * 7.3); Y += 2.3 * am * Math.cos(e * 61 + k * 3.1);
        const fi = 0.18 * am * Math.sin(e * 53 + k * 5.7), c1 = Math.cos(fi), s1 = Math.sin(fi);
        L = [c1 * L[0] - s1 * L[1], s1 * L[0] + c1 * L[1], c1 * L[2] - s1 * L[3], s1 * L[2] + c1 * L[3]];
      }
      const M = [L[0], L[1], L[2], L[3], X - (L[0] * b.W + L[2] * b.H) / 2, Y - (L[1] * b.W + L[3] * b.H) / 2];
      // forma: unde amestecul distanțelor celor două litere trece prin zero, cu marginea
      // netezită pe un pixel
      const px = dpr * Math.sqrt(Math.abs(L[0] * L[3] - L[1] * L[2]));
      // culoarea: din alb în mentă închisă, încet, pe tot drumul (odată cu prefacerea literei)
      // (la întoarcere, culoarea se scurge de pe ea odată cu grăunțele care se desprind)
      let cc = lin(0.5 * cP + 0.5 * m);
      if (scut) cc = Math.min(cc, b.cc0 * (1 - scurs));
      b.ccUltim = cc;
      const cul = [255, 255, 255].map((q, i) => Math.round(lerp(q, [31, 110, 89][i], cc)));
      // grăunțele care s-au desprins acum pleacă din locul lor de pe literă
      if (scut && b.boabe) {
        // de pe buton pe pagină (pagina poate fi mărită ori micșorată)
        const rb = btn.getBoundingClientRect(), kb = rb.width / (w || 1);
        for (const g of b.boabe) {
          if (g.nascut || e < g.r) continue;
          g.nascut = true;
          const x = M[0] * g.gx + M[2] * g.gy + M[4], y = M[1] * g.gx + M[3] * g.gy + M[5];
          let ox = x - X, oy = y - Y; const d = Math.hypot(ox, oy) || 1; ox /= d; oy /= d;
          const v = 18 + 50 * Math.random();
          adaugaPraf({
            x: rb.left + window.scrollX + x * kb, y: rb.top + window.scrollY + y * kb,
            vx: (ox * v + (Math.random() - 0.5) * 30) * kb, vy: (oy * v - 25 * Math.random()) * kb,
            t0: scut.t0 + (g.r * 1000) / viteza, s: 0.45 + 0.55 * Math.random(), c: g.c,
          });
        }
      }
      const cheie = `${m.toFixed(3)}|${px.toFixed(3)}|${cul}`;
      if (cheie !== b.cheie) {
        b.cheie = cheie;
        const d0 = b.im[0].data, d1 = b.im[1].data, Fs = b.Fs, Ft = b.Ft, N = b.W * b.H;
        for (let i = 0, j = 0; i < N; i++, j += 4) {
          let o = 0.5 - lerp(Fs[i], Ft[i], m) * px;
          o = o <= 0 ? 0 : o >= 1 ? 255 : o * 255;
          d0[j] = 255; d0[j + 1] = 255; d0[j + 2] = 255; d0[j + 3] = o;
          d1[j] = cul[0]; d1[j + 1] = cul[1]; d1[j + 2] = cul[2]; d1[j + 3] = o;
        }
        b.cv[0].getContext("2d").putImageData(b.im[0], 0, 0);
        b.cv[1].getContext("2d").putImageData(b.im[1], 0, 0);
      }
      // o literă contopită cu alta se stinge la sfârșit, când stau una peste alta
      return { b, M, al: b.prim ? 1 : 1 - lin(fereastra(u, 0.86, 0.97)) };
    });
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    const pune = (M, dx, dy) => ctx.setTransform(dpr * M[0], dpr * M[1], dpr * M[2], dpr * M[3], dpr * (M[4] + GX + dx), dpr * (M[5] + GY + dy));
    // întâi relieful alb al tuturor, apoi fețele (ca literele lipite să pară una)
    if (adanc > 0) {
      for (const q of pus) {
        ctx.globalAlpha = 0.55 * intra * q.al;
        for (const k of [3, 2, 1]) { pune(q.M, k * adanc, k * adanc * 1.15); ctx.drawImage(q.b.cv[0], 0, 0); }
      }
    }
    for (const q of pus) { ctx.globalAlpha = intra * q.al; pune(q.M, 0, 0); ctx.drawImage(q.b.cv[1], 0, 0); }
    ctx.restore();
  };

  /* Scuturatul, la întoarcere: fiecare literă își alege, din pixelii ei colorați, grăunțele care
     se vor desprinde (cu atât mai multe cu cât e mai verde), fiecare la clipa ei. */
  const incepeScuturat = () => {
    scut = { t0: ceas() };
    morf.corpuri.forEach((b) => {
      b.cc0 = b.ccUltim ?? 0;
      b.boabe = [];
      const N = Math.round(420 * b.cc0), al = b.im[1].data;
      for (let i = 0; i < N * 30 && b.boabe.length < N; i++) {
        const x = (Math.random() * b.W) | 0, y = (Math.random() * b.H) | 0;
        if (al[(y * b.W + x) * 4 + 3] < 150) continue;
        const z = Math.random();
        b.boabe.push({
          gx: x + Math.random(), gy: y + Math.random(), r: 0.16 + 0.44 * Math.pow(Math.random(), 0.8), nascut: false,
          // mentă închisă, unele grăunțe mai deschise ori mai închise
          c: z < 0.6 ? "rgb(31,110,89)" : z < 0.85 ? "rgb(52,150,118)" : "rgb(18,84,66)",
        });
      }
    });
  };

  // p: cât de departe e transformarea (0 buton, 1 săgeată); se mișcă spre ținta ei
  let p = 0, tinta = 0, ultim = 0, cadru = 0;
  const deseneaza = () => {
    if (!A) return;
    if ((window.devicePixelRatio || 1) !== dpr) marime();
    const st = stare(p);
    if (zbor > 0) {
      /* Cât stai pe săgeată, aripioarele bat din aripi, împreună, ca ale unei păsări: se rotesc
         în jurul marginilor vârfului, spre spate și înapoi spre tine; în jos (bătaia) mai
         repede, în sus mai încet. Un bătai cam la 0,6 s. */
      const fi = (2 * Math.PI * faza) / 0.6, b = zbor * (0.25 + 1.15 * Math.sin(fi + 0.45 * Math.sin(fi)));
      st.phiS += b; st.phiJ += b;
    }
    const sc = scena(st);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, panza.width, panza.height);
    ctx.setTransform(dpr, 0, 0, dpr, GX * dpr, GY * dpr);

    // gaura: se deschide la început, apoi, cât capătul cozii stă înfipt în ea, se strânge în
    // jurul lui
    const gs = gaura ? lin(fereastra(p, 0, 0.06)) * lerp(1, 0.55, lin(fereastra(p, 0.45, 1))) : 0;
    const gx = gaura?.x ?? 0, gy = gaura?.y ?? 0, grx = (gaura?.rx ?? 0) * gs, gry = (gaura?.ry ?? 0) * gs;
    if (gs > 0) fundGaura(gx, gy, grx, gry);

    if (p < 0.345) {
      // 1. butonul curge în gaură: fiecare punct al conturului alunecă spre gura ei și cade
      // înăuntru; ce a trecut de buza din față nu se mai vede
      const pf = PC.map((o) => {
        const t = fereastra(p, o.s0, o.s0 + 0.2);
        if (t <= 0) return o.a;
        // alunecă până la gură (lin), apoi cade, tot mai repede
        if (t < 0.65) { const k = lin(t / 0.65); return [lerp(o.a[0], o.c[0], k), lerp(o.a[1], o.c[1], k)]; }
        const k = ((t - 0.65) / 0.35) ** 2;
        return [o.c[0], lerp(o.c[1], o.e[1], k)];
      });
      const forma = new Path2D(caleDin(pf));
      ctx.save();
      if (gs > 0) ctx.clip(subPamant(gx, gy, grx, gry), "evenodd");
      ctx.fillStyle = degradeCutie(0, 0, w, h, [[0, rgb(DIN[0])], [0.6, rgb(DIN[1])], [1, rgb(DIN[2])]]);
      ctx.fill(forma);
      ctx.restore();
      if (gs > 0) intunericGaura(gx, gy, grx, gry);
    }

    // 2. foaia răsare din gaură, crescând din capătul cozii (înfipt în ea), ca un copac; apoi
    // bucățile, de la cea mai din spate la cea din față (banda, cu vârful și aripile)
    // (capătul cozii stă tot timpul în gaură; literele care s-au așezat pe bandă merg odată cu ea)
    const cr = resort(fereastra(p, 0.2, 0.5), 6, 10), J = sc.capat ?? [gx, gy], ox = gx - cr * J[0], oy = gy - cr * J[1];
    const pb = sc.peBanda;
    sc.peBanda = (u) => {
      const [P, a, b] = pb(u), k = lin(fereastra(p, 0.3, 0.97)), c = lerp(1, cr, k);
      return [[lerp(P[0], ox + cr * P[0], k), lerp(P[1], oy + cr * P[1], k)], [a[0] * c, a[1] * c], [b[0] * c, b[1] * c]];
    };
    if (cr > 0) {
      const poligoane = [...sc.coada, sc.tot].flatMap((pc) => pc?.poli || []);
      // întâi umbra panglicii, întinsă pe planul cel mai de jos, de sub capătul cozii
      umbraPePamant(poligoane.map((q) => q.map((P) => [ox + cr * P[0], oy + cr * P[1]])), lin(fereastra(p, 0.27, 0.9)), strans(cr));
      ctx.save();
      ctx.transform(cr, 0, 0, cr, ox, oy);
      const fataG = { z: 0.5, desen: () => piesa(sc.tot) };
      [...sc.coada.map((c) => ({ z: c.z, desen: () => piesa(c) })), fataG].sort((a, b) => a.z - b.z).forEach((o) => o.desen());
      // pliurile prind lumina: o linie fină pe muchie
      if (sc.pliu && sc.cuta > 0) linie(sc.pliu, `rgba(255,255,255,${(0.5 * sc.cuta).toFixed(3)})`, 0.9);
      ctx.restore();
    }
    if (gs > 0) buzaGaura(gx, gy, grx, gry);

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
    // înainte cam 0,58 s, înapoi cam 0,33 s (1,6 s și 0,9 s, grăbite de 1,1 × viteza ori)
    p = tinta > p ? Math.min(tinta, p + (dt * 1.1 * viteza) / 1.6) : Math.max(tinta, p - (dt * 1.1 * viteza) / 0.9);
    // aripioarele: încep să bată când săgeata e gata și cât rămâi pe ea; când pleci, se opresc
    const vrea = tinta === 1 && p >= 0.985;
    zbor = vrea ? Math.min(1, zbor + dt * 2.5) : Math.max(0, zbor - dt * 5);
    faza = zbor > 0 ? faza + dt : 0;
    deseneaza();
    cadru = p !== tinta || zbor > 0 || vrea ? requestAnimationFrame(pas) : 0;
  };
  const spre = (t) => {
    // la întoarcere, literele se scutură de culoare; dacă pornește iar spre săgeată, nu mai
    // (grăunțele deja căzute își termină drumul)
    if (t < p && !scut && morf && p > 0.06) incepeScuturat();
    if (t > p) scut = null;
    tinta = t;
    if (!cadru) { ultim = performance.now(); cadru = requestAnimationFrame(pas); }
  };
  btn.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") spre(1); });
  btn.addEventListener("pointerleave", () => spre(0));
  btn.addEventListener("focus", () => { if (btn.matches(":focus-visible")) spre(1); });
  btn.addEventListener("blur", () => spre(0));
  // pentru verificare: arată transformarea oprită într-un punct (0 buton, 1 săgeată)
  btn.falfaieLa = (t) => { p = tinta = 1; zbor = 1; faza = t; deseneaza(); };
  btn.magieLa = (v) => { p = tinta = v; zbor = 0; scut = null; ceasOprit = null; praf.ora = null; praf.lista.length = 0; deseneazaPraf(); deseneaza(); };
  // și scuturatul oprit: plecat de la săgeată, după e secunde, cu p ajuns la v
  btn.scuturaLa = (e, v) => {
    praf.lista.length = 0; praf.ora = 1e6; scut = null; ceasOprit = 1e6; p = tinta = 1; deseneaza();
    incepeScuturat(); ceasOprit = praf.ora = 1e6 + Math.min(e, 0.62) * 1000; p = tinta = Math.max(v, 1 - 1.22 * Math.min(e, 0.62)); deseneaza();
    ceasOprit = praf.ora = 1e6 + e * 1000; p = tinta = v; deseneaza(); deseneazaPraf();
  };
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
