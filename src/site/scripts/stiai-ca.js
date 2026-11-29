// =========================================================
// „Știai că…”: un bilețel lipit în colțul bannerului de pe Acasă.
// Trei fapte pe zi, schimbate la 6:00, 14:00 și 19:00 (ora locală);
// între miezul nopții și 6:00 rămâne cel de la 19:00 din ziua dinainte.
// =========================================================
import { STIAI_CA } from "../../shared/scripts/stiai-ca-data.js";
import { QUOTES } from "../../shared/scripts/news-data.js";
import { localDayNumber } from "../../shared/scripts/format.js";

const ORE = [6, 14, 19];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* al câtelea fapt e acum: 3 pe zi, același pentru toți la aceeași oră */
function faptulAcum(acum = new Date()) {
  const zi = Math.floor(Date.UTC(acum.getFullYear(), acum.getMonth(), acum.getDate()) / 86400000);
  const h = acum.getHours();
  const tura = h >= ORE[2] ? 2 : h >= ORE[1] ? 1 : h >= ORE[0] ? 0 : -1; // -1: încă e tura de seară de ieri
  const n = zi * 3 + tura;
  return ((n % STIAI_CA.length) + STIAI_CA.length) % STIAI_CA.length;
}

/* cât mai e până la următoarea schimbare */
function panaLaUrmatoarea(acum = new Date()) {
  const urm = new Date(acum);
  const ora = ORE.find((o) => o > acum.getHours());
  if (ora == null) { urm.setDate(urm.getDate() + 1); urm.setHours(ORE[0], 0, 0, 0); }
  else urm.setHours(ora, 0, 0, 0);
  return Math.max(1000, urm - acum + 500);
}

export function renderStiaiCa() {
  const hero = document.querySelector(".page-hero");
  if (!hero || !STIAI_CA.length || hero.querySelector(".stiai")) return;
  renderColtulCuCitat(hero);

  const bilet = document.createElement("aside");
  bilet.className = "stiai";
  bilet.setAttribute("aria-label", "Știai că");
  hero.classList.add("page-hero--cu-bilet");
  hero.append(bilet);

  const arata = () => {
    const f = STIAI_CA[faptulAcum()];
    const sursa = f.sursa
      ? f.link
        ? `<a class="stiai__sursa" href="${esc(f.link)}" target="_blank" rel="noopener">sursa: ${esc(f.sursa)} ↗</a>`
        : `<span class="stiai__sursa">sursa: ${esc(f.sursa)}</span>`
      : "";
    bilet.innerHTML = `
      <p class="stiai__cap">Știai că…</p>
      <p class="stiai__text">${esc(f.text)}</p>
      ${sursa ? `<div class="stiai__jos">${sursa}</div>` : ""}`;
  };
  arata();

  // dacă pagina stă deschisă peste ora de schimbare, bilețelul se schimbă singur
  const programeaza = () => setTimeout(() => { arata(); programeaza(); }, panaLaUrmatoarea());
  programeaza();
}

/* =========================================================
   Colțul din stânga-jos al bannerului se dezlipește ca o foaie subțire și
   lasă să se vadă, pe hârtia de dedesubt, citatul zilei. În repaus se vede
   doar începutul; cu mausul deasupra, colțul se ridică mai mult.

   Colțul e o plasă de puncte în 3D (x spre dreapta, y în sus, z spre cel care
   privește), desenată pe un canvas, pătrățel cu pătrățel. Ce e luat din fizică:
   FORMA
   · hârtia nu se întinde: fiecare fâșie perpendiculară pe pliu își păstrează
     lungimea, doar se îndoaie;
   · se rulează pe un con, nu pe un cilindru: strâns spre capetele pliului,
     larg la mijloc, unde s-a ridicat mai multă hârtie;
   · e moale: curbura pornește de la zero la pliu, crește lin, apoi scade spre vârf;
     când tragi de ea, ruloul se lărgește;
   · gravitația lasă vârful puțin în jos;
   · ține minte: după ce a fost ridicată, rămâne un timp ușor ondulată;
   · fibrele o fac puțin asimetrică (se îndoaie mai ușor într-o parte).
   MIȘCAREA
   · inerția la scroll: când pagina pornește ori se oprește, colțul rămâne în
     urmă, apoi se leagănă;
   · aerul frânează mișcările repezi și, la scroll iute, o face să fluture;
   · foaia nu e lipită, doar stă pe masă: se ridică lin, fără muchie la pliu,
     și se așază la loc încet, pe perna de aer de dedesubt;
   · revine ca un arc (trece puțin de poziție, apoi se așază);
   · o clapă mai mare se leagănă mai rar decât una mică;
   · paralaxa: ce e ridicat e mai aproape de ochi, deci se mișcă altfel la scroll.
   LUMINA (vine din stânga-sus și din față)
   · grosimea hârtiei apare ca o muchie fină, luminată ori umbrită, doar unde
     marginea e întoarsă spre noi (fără contur desenat);
   · fiecare pătrățel e luminat după cât de drept stă spre lumină (Lambert);
   · hârtia e translucidă: pe dos se zărește mov-ul bannerului unde fața lui
     primește lumină;
   · umbra e clară lângă pliu și tot mai difuză acolo unde hârtia e mai sus;
   · în rulou, aproape de foaie, lumina ajunge greu (ocluzie);
   · foaia crem de dedesubt reflectă o lumină caldă pe rulou.
   ========================================================= */
const COLT = {
  repaus: { a: 150, b: 240, r: 15, t: 2.0 },
  ridicat: { a: 132, b: 600, r: 21, t: 1.85 },
  W: 640, H: 300,
  M: 32, K: 24,              // fâșii de-a lungul pliului × puncte pe fâșie
};
const lerp = (x, y, k) => x + (y - x) * k;
const strans = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const unitar = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const LUM = unitar([-0.42, 0.55, 0.72]);           // spre lumină
const LUM_U = unitar([-0.3, 0.38, 0.88]);          // pentru umbre, puțin mai din față
const AMB = 0.55, DIF = 0.45, PLAT = AMB + DIF * LUM[2];
const FATA = [237, 239, 247];                      // fața bannerului, la colț
const DOS = [251, 250, 255];                       // dosul hârtiei
const MOV = [204, 192, 246];                       // lumina trecută prin hârtie
const CREM = [255, 236, 198];                      // lumina reflectată de foaia de dedesubt

/* Profilul unei fâșii lungi de dm: unghiul crește lin, φ(d) = θ(1 − e^(−d/λ)) + κd,
   deci curbura e cea mai mare la pliu și se stinge spre vârf. Întoarce U (cât
   înaintează spre colț) și Z (cât se ridică) în K+1 puncte egal depărtate. */
function fasie(dm, r, th, kapa, K, U, Z, off) {
  const lam = Math.max(2, 0.31 * r * th), SUB = 3, h = dm / (K * SUB);
  let u = 0, z = 0, d = 0;
  U[off] = 0; Z[off] = 0;
  for (let j = 1; j <= K; j++) {
    for (let q = 0; q < SUB; q++) {
      const dm2 = d + h / 2, x = dm2 / lam;
      // foaia stă pe masă, nu e lipită: la linia de unde se ridică, curbura e zero
      // și crește lin (nicio muchie acolo); cea mai strânsă e puțin mai încolo
      const phi = Math.min(Math.PI - 0.04, th * (1 - Math.exp(-x) * (1 + x)) + kapa * dm2 * x / (1 + x));
      u += Math.cos(phi) * h; z += Math.sin(phi) * h; d += h;
    }
    U[off + j] = u; Z[off + j] = z;
  }
}
/* raza și unghiul fiecărei fâșii: con (mai strâns spre capete) și fibre (asimetrie) */
const razaFasiei = (r, dm, D, p, L) => r * (0.38 + 0.62 * Math.pow(Math.min(1, dm / D), 0.75)) * (1 + 0.07 * (2 * p / L - 1));
const unghiulFasiei = (th, p, L) => th * (1 + 0.05 * Math.sin((p / L) * Math.PI * 2.3 + 0.7));

/* ---- hârtia ridicată pe placa video (WebGL) ----
   Lumina se calculează pe fiecare pixel, din normala netezită a hârtiei: umbrirea
   iese perfect lină, fără fațete ori fire, și desenul costă aproape nimic. Adâncimea
   (z) hotărăște singură ce strat al ruloului e deasupra. */
const GL_HARTIE_V = `
attribute vec2 aP; attribute float aZ; attribute vec3 aN; attribute float aD; attribute float aQ;
uniform vec2 uR;
varying vec3 vN; varying float vZ; varying float vD; varying float vQ;
void main() {
  vN = aN; vZ = aZ; vD = aD; vQ = aQ;
  gl_Position = vec4(aP.x / uR.x * 2.0 - 1.0, 1.0 - aP.y / uR.y * 2.0, clamp(0.9 - aZ / 400.0, 0.0, 1.0), 1.0);
}`;
const GL_HARTIE_F = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN; varying float vZ; varying float vD; varying float vQ;
uniform vec3 uL; uniform vec2 uM;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float zg(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec3 nf = normalize(vN);
  bool dos = nf.z < 0.0;                       // vedem dosul hârtiei
  vec3 N = dos ? -nf : nf;
  // hârtia e mată: lumina „se înfășoară” peste rotunjime, fără treceri bruște ori luciu
  float w = max(0.0, (dot(N, uL) + 0.4) / 1.4);
  float w0 = (uL.z + 0.4) / 1.4;
  float I = (0.7 + 0.3 * w) / (0.7 + 0.3 * w0);
  vec3 c;
  if (dos) {
    c = vec3(248.0, 247.0, 250.0) / 255.0 * I;
    // translucență: puțină lumină trece prin hârtie dinspre fața ascunsă
    c = mix(c, vec3(226.0, 220.0, 245.0) / 255.0, 0.22 * max(0.0, dot(nf, uL)));
  } else {
    I = 1.0 - 0.22 * (1.0 - I);   // fața bannerului rămâne aproape de culoarea lui
    // ocluzie: în rulou, aproape de foaie
    I *= 1.0 - 0.12 * exp(-vZ / 8.0) * (1.0 - exp(-vD / 6.0));
    c = vec3(237.0, 239.0, 247.0) / 255.0 * I;
  }
  // lumina caldă reflectată de foaia crem de dedesubt
  c = mix(c, vec3(255.0, 238.0, 205.0) / 255.0, 0.3 * max(0.0, dot(N.xy, uM)) * max(0.0, 1.0 - vZ / 45.0));
  // fibrele hârtiei: abia vizibile, alungite în lungul pliului, legate de hârtie (se mișcă odată cu ea)
  vec2 q = vec2(vQ, vD);
  float fibre = 0.6 * zg(q * vec2(0.22, 0.8)) + 0.4 * zg(q * vec2(0.7, 2.1));
  c *= 0.988 + 0.024 * fibre;
  gl_FragColor = vec4(c, 1.0);
}`;
const GL_MUCHIE_V = `
attribute vec2 aP; attribute float aZ; attribute vec4 aC;
uniform vec2 uR;
varying vec4 vC;
void main() {
  vC = aC;
  gl_Position = vec4(aP.x / uR.x * 2.0 - 1.0, 1.0 - aP.y / uR.y * 2.0, clamp(0.9 - aZ / 400.0 - 0.003, 0.0, 1.0), 1.0);
}`;
const GL_MUCHIE_F = `
precision mediump float;
varying vec4 vC;
void main() { gl_FragColor = vec4(vC.rgb * vC.a, vC.a); }`;

function programGL(gl, vs, fs, atribute) {
  const sh = (tip, src) => { const o = gl.createShader(tip); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return null;
  const pr = gl.createProgram();
  gl.attachShader(pr, v); gl.attachShader(pr, f);
  atribute.forEach((n, i) => gl.bindAttribLocation(pr, i, n));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  return { pr, uR: gl.getUniformLocation(pr, "uR"), uL: gl.getUniformLocation(pr, "uL"), uM: gl.getUniformLocation(pr, "uM") };
}

function pregatesteGL(gl, M, K) {
  const hartie = programGL(gl, GL_HARTIE_V, GL_HARTIE_F, ["aP", "aZ", "aN", "aD", "aQ"]);
  const muchie = programGL(gl, GL_MUCHIE_V, GL_MUCHIE_F, ["aP", "aZ", "aC"]);
  if (!hartie || !muchie) return null;
  const idx = [];
  for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) {
    const k00 = i * (K + 1) + j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
    idx.push(k00, k10, k11, k00, k11, k01);
  }
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  return {
    hartie, muchie, ib, nIdx: idx.length,
    vb: gl.createBuffer(), eb: gl.createBuffer(),
    date: new Float32Array((M + 1) * (K + 1) * 8),
    muchii: new Float32Array(M * 6 * 7),
  };
}

function renderColtulCuCitat(hero) {
  if (!QUOTES || !QUOTES.length || hero.querySelector(".colt")) return;
  const q = QUOTES[localDayNumber() % QUOTES.length];
  const { W, H, M, K } = COLT;
  const R = COLT.ridicat, P0 = COLT.repaus;

  const colt = document.createElement("div");
  colt.className = "colt";
  colt.setAttribute("role", "img");
  colt.setAttribute("aria-label", `Citatul zilei: „${q.text}”, ${q.author}`);
  colt.style.cssText = `--cw:${W}px;--ch:${H}px`;
  const cv = document.createElement("canvas");
  cv.className = "colt__canvas";
  colt.append(cv);
  hero.classList.add("page-hero--cu-bilet");
  hero.append(colt);
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const umbre = [0, 1, 2].map(() => document.createElement("canvas"));
  // hârtia ridicată, pe placa video, într-un canvas deasupra; fără WebGL, rămâne pe cel de jos
  const cvGL = document.createElement("canvas");
  cvGL.className = "colt__canvas colt__canvas--sus";
  let gl = null, glP = null;
  try { gl = cvGL.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true }); } catch { gl = null; }
  if (gl) glP = pregatesteGL(gl, M, K);
  if (glP) colt.append(cvGL); else gl = null;
  cvGL.addEventListener("webglcontextlost", () => { gl = null; glP = null; cvGL.remove(); if (geo) deseneaza(); });
  let dpr = 1;
  const marime = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [cv, cvGL]) {
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      c.style.width = W + "px"; c.style.height = H + "px";
    }
  };
  marime();

  /* ---- citatul: pe foaie, paralel cu pliul ridicat ---- */
  const LR = Math.hypot(R.a, R.b), hR = R.a * R.b / LR;
  const tx = R.b / LR, ty = -R.a / LR;                     // în lungul pliului ridicat
  const unghi = Math.atan2(R.a, R.b);
  const INSET = 24;
  // cât acoperă ruloul în repaus, pe fâșia din dreptul unui punct (fără mișcare)
  const LP = Math.hypot(P0.a, P0.b), DP = P0.a * P0.b / LP;
  const U1 = new Float32Array(K + 1), Z1 = new Float32Array(K + 1);
  const vizibilInRepaus = (x, y) => {
    const pp = strans(x * (P0.b / LP) + (y - P0.a) * (-P0.a / LP), 0, LP); // proiecția pe pliu, de la (0, a)
    const delta = (P0.a * P0.b - (P0.a * x + P0.b * y)) / LP; // depărtarea de pliu, spre colț
    const dm = Math.max(0.5, Math.min(pp * P0.b / P0.a, (LP - pp) * P0.a / P0.b));
    fasie(dm, razaFasiei(P0.r, dm, DP, pp, LP), unghiulFasiei(P0.t, pp, LP), 1 / 320, K, U1, Z1, 0);
    let hi = 0; for (let j = 0; j <= K; j++) hi = Math.max(hi, U1[j]);
    return delta > hi + 4;
  };
  let e1 = hR - R.r - 16;
  while (e1 > 60) {
    const de = INSET + 70, x = de * tx, y = ((e1 + 12) * LR) / R.b + de * ty;
    if (vizibilInRepaus(x, y)) break;
    e1 -= 1;
  }
  const e2 = e1 - 16;
  let fontCitat = 14.5;
  const potrivesteCitatul = () => {
    const loc = (e1 / hR) * LR - INSET * 2;
    fontCitat = 14.5;
    ctx.font = `italic ${fontCitat}px Georgia, "Times New Roman", serif`;
    while (ctx.measureText(`„${q.text}”`).width > loc && fontCitat > 10) {
      fontCitat -= 0.5;
      ctx.font = `italic ${fontCitat}px Georgia, "Times New Roman", serif`;
    }
  };
  potrivesteCitatul();

  /* ---- starea mișcării ---- */
  const linistit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const st = {
    s: 0, vs: 0,               // cât s-a dezlipit (0 = repaus, 1 = ridicat)
    th: P0.t, vth: 0,          // unghiul până la care se rulează
    gy: 0, vgy: 0,             // lăsarea vârfului în planul ecranului (gravitație + inerție)
    mem: 0,                    // memoria hârtiei
    tinta: 0, peste: false,
    vScroll: 0, aScroll: 0, ultimScroll: window.scrollY, tScroll: performance.now(), scrollPana: 0,
    timp: 0,
  };

  /* ---- plasa (refolosită de la un cadru la altul) ---- */
  const NP = (M + 1) * (K + 1);
  const U = new Float32Array(NP), Z = new Float32Array(NP), DMV = new Float32Array(M + 1);
  const X3 = new Float32Array(NP), Y3 = new Float32Array(NP), Z3 = new Float32Array(NP);
  const SX = new Float32Array(NP), SY = new Float32Array(NP);     // pe ecran
  const UX = new Float32Array(NP), UY = new Float32Array(NP);     // umbra pe foaie
  const ordine = [];
  for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) ordine.push({ i, j, z: 0, dosul: false, c0: "", c1: "" });
  let geo = null;

  const cadru = () => {
    const s = st.s;
    const a = lerp(P0.a, R.a, s), b = lerp(P0.b, R.b, s), r = lerp(P0.r, R.r, strans(s, 0, 1.3));
    const L = Math.hypot(a, b), D = a * b / L;
    const ux = b / L, uy = -a / L, mx = -a / L, my = -b / L;
    const kapa = 1 / 320 + strans(-st.vth * 0.006, -0.004, 0.008);
    const rect = cv.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight, FOC = 2000;
    const G = 1 + st.gy;
    for (let i = 0; i <= M; i++) {
      const p = (i / M) * L;
      const dm = Math.max(0.6, Math.min(p * b / a, (L - p) * a / b));
      const off = i * (K + 1);
      DMV[i] = dm;
      fasie(dm, razaFasiei(r, dm, D, p, L), unghiulFasiei(st.th, p, L), kapa, K, U, Z, off);
      for (let j = 0; j <= K; j++) {
        const k = off + j, d = (dm * j) / K, w = (d / D) * (d / D);
        const x = p * ux + U[k] * mx, y = a + p * uy + U[k] * my - G * w * D * 0.05, z = Z[k];
        X3[k] = x; Y3[k] = y; Z3[k] = z;
        // perspectivă: ce e mai sus pe z se depărtează de centrul ecranului
        const cx = H - y; // y pe canvas
        SX[k] = x + (z / FOC) * (rect.left + x - vw / 2);
        SY[k] = cx + (z / FOC) * (rect.top + cx - vh / 2);
        // umbra: punctul dus pe foaie, după lumină
        UX[k] = x - z * (LUM_U[0] / LUM_U[2]);
        UY[k] = H - (y - z * (LUM_U[1] / LUM_U[2]));
      }
    }
    geo = { a, b, r, L, D, mx, my, ux, uy };
    deseneaza();
  };

  /* Umbrirea e netedă: fiecare punct al plasei are normala lui (din vecini),
     iar fiecare bucată se colorează cu un degrade între culorile capetelor ei,
     în lungul fâșiei, acolo unde lumina se schimbă. Așa nu se văd fațete. */
  const NX = new Float32Array(NP), NY = new Float32Array(NP), NZ = new Float32Array(NP);
  const normale = () => {
    for (let i = 0; i <= M; i++) for (let j = 0; j <= K; j++) {
      const k = i * (K + 1) + j;
      const ia = Math.max(0, i - 1), ib = Math.min(M, i + 1), ja = Math.max(0, j - 1), jb = Math.min(K, j + 1);
      const ka = ia * (K + 1) + j, kb = ib * (K + 1) + j, kc = i * (K + 1) + ja, kd = i * (K + 1) + jb;
      const v1 = [X3[kb] - X3[ka], Y3[kb] - Y3[ka], Z3[kb] - Z3[ka]];
      const v2 = [X3[kd] - X3[kc], Y3[kd] - Y3[kc], Z3[kd] - Z3[kc]];
      const n = unitar([-(v1[1] * v2[2] - v1[2] * v2[1]), -(v1[2] * v2[0] - v1[0] * v2[2]), -(v1[0] * v2[1] - v1[1] * v2[0])]);
      NX[k] = n[0]; NY[k] = n[1]; NZ[k] = n[2];
    }
  };
  // culoarea unui punct, văzut pe față ori pe dos
  const nuanta = (k, j, dosul) => {
    const nf = [NX[k], NY[k], NZ[k]];
    const N = dosul ? [-nf[0], -nf[1], -nf[2]] : nf;
    const lam = Math.max(0, N[0] * LUM[0] + N[1] * LUM[1] + N[2] * LUM[2]);
    let I = (AMB + DIF * lam) / PLAT;
    if (!dosul) {
      // fața bannerului, înclinată: doar puțin mai umbrită decât restul bannerului
      I = 1 - 0.22 * (1 - I);
      // ocluzie: pe fața dinăuntrul ruloului, aproape de foaie, după depărtarea reală de pliu
      const d = (DMV[Math.floor(k / (K + 1))] * j) / K;
      I *= 1 - 0.12 * Math.exp(-Z3[k] / 8) * (1 - Math.exp(-d / 6));
    }
    let c = (dosul ? DOS : FATA).map((v) => v * I);
    if (dosul) {
      const prin = Math.max(0, nf[0] * LUM[0] + nf[1] * LUM[1] + nf[2] * LUM[2]); // lumina pe fața ascunsă
      c = c.map((v, n) => lerp(v, MOV[n], 0.42 * prin));
    }
    const spreFoaie = Math.max(0, N[0] * geo.mx + N[1] * geo.my);
    const ref = 0.42 * spreFoaie * Math.max(0, 1 - Z3[k] / 45);
    return c.map((v, n) => lerp(v, CREM[n], ref));
  };
  const rgb = (c) => `rgb(${Math.round(strans(c[0], 0, 255))} ${Math.round(strans(c[1], 0, 255))} ${Math.round(strans(c[2], 0, 255))})`;
  const medie = (x, y) => [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2, (x[2] + y[2]) / 2];
  const pregateste = (o) => {
    const { i, j } = o;
    const k00 = i * (K + 1) + j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
    o.z = (Z3[k00] + Z3[k10] + Z3[k01] + Z3[k11]) / 4;
    // ce parte se vede: după normala bucății
    o.dosul = (NZ[k00] + NZ[k10] + NZ[k01] + NZ[k11]) < 0;
    o.c0 = rgb(medie(nuanta(k00, j, o.dosul), nuanta(k10, j, o.dosul)));
    o.c1 = rgb(medie(nuanta(k01, j + 1, o.dosul), nuanta(k11, j + 1, o.dosul)));
  };

  // grosimea hârtiei: pe muchia liberă, doar unde e întoarsă spre noi
  const muchia = (i) => {
    const kA = i * (K + 1) + K, kB = kA + K + 1;
    const e = unitar([X3[kA] - X3[kA - 1] + X3[kB] - X3[kB - 1], Y3[kA] - Y3[kA - 1] + Y3[kB] - Y3[kB - 1], Z3[kA] - Z3[kA - 1] + Z3[kB] - Z3[kB - 1]]);
    if (e[2] < 0.05) return null;
    const lam = Math.max(0, e[0] * LUM[0] + e[1] * LUM[1] + e[2] * LUM[2]);
    const I = (AMB + DIF * lam) / PLAT;
    return { kA, kB, c: DOS.map((v) => strans(v * (0.72 + 0.34 * I), 0, 255)), alfa: 0.35 + 0.6 * e[2], lat: 0.4 + 1.1 * e[2] };
  };

  const desenGL = () => {
    normale();
    const A = glP.date;
    for (let i = 0; i <= M; i++) for (let j = 0; j <= K; j++) {
      const k = i * (K + 1) + j, o = k * 8;
      A[o] = SX[k]; A[o + 1] = SY[k]; A[o + 2] = Z3[k];
      A[o + 3] = NX[k]; A[o + 4] = NY[k]; A[o + 5] = NZ[k];
      A[o + 6] = (DMV[i] * j) / K;
      A[o + 7] = (i / M) * geo.L;
    }
    gl.viewport(0, 0, cvGL.width, cvGL.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.disable(gl.BLEND);
    const h = glP.hartie;
    gl.useProgram(h.pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, glP.vb);
    gl.bufferData(gl.ARRAY_BUFFER, A, gl.DYNAMIC_DRAW);
    for (let n = 0; n < 5; n++) gl.enableVertexAttribArray(n);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 32, 8);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 32, 24);
    gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 32, 28);
    gl.uniform2f(h.uR, W, H);
    gl.uniform3f(h.uL, LUM[0], LUM[1], LUM[2]);
    gl.uniform2f(h.uM, geo.mx, geo.my);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, glP.ib);
    gl.drawElements(gl.TRIANGLES, glP.nIdx, gl.UNSIGNED_SHORT, 0);
    gl.disableVertexAttribArray(3); gl.disableVertexAttribArray(4);

    // muchia: fâșii subțiri, cu lățimea și lumina după cât de întoarsă e spre noi
    const E = glP.muchii;
    let n = 0;
    for (let i = 0; i < M; i++) {
      const m = muchia(i);
      if (!m) continue;
      const ax = SX[m.kA], ay = SY[m.kA], bx = SX[m.kB], by = SY[m.kB];
      const l = Math.hypot(bx - ax, by - ay) || 1, px = (-(by - ay) / l) * m.lat / 2, py = ((bx - ax) / l) * m.lat / 2;
      const za = Z3[m.kA], zb = Z3[m.kB];
      const c = [m.c[0] / 255, m.c[1] / 255, m.c[2] / 255, m.alfa];
      for (const [x, y, z] of [[ax - px, ay - py, za], [bx - px, by - py, zb], [bx + px, by + py, zb], [ax - px, ay - py, za], [bx + px, by + py, zb], [ax + px, ay + py, za]]) {
        E[n++] = x; E[n++] = y; E[n++] = z; E[n++] = c[0]; E[n++] = c[1]; E[n++] = c[2]; E[n++] = c[3];
      }
    }
    if (n) {
      const u = glP.muchie;
      gl.useProgram(u.pr);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.bindBuffer(gl.ARRAY_BUFFER, glP.eb);
      gl.bufferData(gl.ARRAY_BUFFER, E.subarray(0, n), gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 28, 8);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 12);
      gl.uniform2f(u.uR, W, H);
      gl.drawArrays(gl.TRIANGLES, 0, n / 7);
      gl.depthMask(true);
    }
  };

  const deseneaza = () => {
    const { a, b, r, mx, my } = geo;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    // colțul rotunjit al bannerului
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(10, H); ctx.arcTo(0, H, 0, H - 10, 10); ctx.closePath();
    ctx.clip();

    // 1. foaia descoperită, cu citatul
    ctx.save();
    // (cu 1,5 px înăuntru: la marginea hârtiei ridicate nu se zărește foaia întunecată de sub ea)
    const ins = 1.5 * Math.hypot(a, b) / b, insb = 1.5 * Math.hypot(a, b) / a;
    ctx.beginPath(); ctx.moveTo(0, H - a + ins); ctx.lineTo(b - insb, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.clip();
    const pc = geo.L * a * a / (a * a + b * b);
    const fx = pc * geo.ux, fy = H - (a + pc * geo.uy);
    const gf = ctx.createLinearGradient(fx, fy, 0, H);
    gf.addColorStop(0, "#efe6cf"); gf.addColorStop(0.25, "#f7f0dd"); gf.addColorStop(1, "#fdf9ef");
    ctx.fillStyle = gf; ctx.fillRect(0, 0, W, H);
    ctx.save();
    const x0 = INSET * tx, y0 = (e1 * LR) / R.b + INSET * ty;
    ctx.translate(x0, H - y0); ctx.rotate(unghi);
    ctx.fillStyle = "#4a3f2e";
    ctx.font = `italic ${fontCitat}px Georgia, "Times New Roman", serif`;
    ctx.fillText(`„${q.text}”`, 0, 0);
    ctx.restore();
    ctx.save();
    const xa = (INSET + 34) * tx, ya = (e2 * LR) / R.b + (INSET + 34) * ty;
    ctx.translate(xa, H - ya); ctx.rotate(unghi);
    ctx.fillStyle = "#8a7556";
    ctx.font = `600 11px Georgia, "Times New Roman", serif`;
    ctx.fillText(`— ${q.author}`, 0, 0);
    ctx.restore();
    // ocluzia de sub rulou: foaia se întunecă lângă pliu
    const g0x = fx, g0y = fy, g1x = fx + mx * r * 1.4, g1y = fy - my * r * 1.4;
    const go = ctx.createLinearGradient(g0x, g0y, g1x, g1y);
    go.addColorStop(0, "rgb(70 50 20 / 0.30)"); go.addColorStop(1, "rgb(70 50 20 / 0)");
    ctx.fillStyle = go; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 2. umbra: trei benzi după înălțime, tot mai difuze. Fiecare se desenează pe
    //    o pânză mică (1/3, 1/6, 1/12) și se întinde la loc: se estompează singură.
    //    Unde hârtia încă atinge masa (mai jos de 2 px) nu e nicio umbră: altfel umbra
    //    estompată ar ieși peste banner, ca un fir de-a lungul pliului.
    const BENZI = [[2, 8, 0.34, 0.2], [8, 26, 0.17, 0.12], [26, 1e9, 0.085, 0.06]];
    BENZI.forEach(([z0, z1, sc, alfa], n) => {
      const oc = umbre[n], ox = oc.getContext("2d");
      const w = Math.ceil(W * sc * dpr), h = Math.ceil(H * sc * dpr);
      if (oc.width !== w || oc.height !== h) { oc.width = w; oc.height = h; }
      ox.setTransform(1, 0, 0, 1, 0, 0);
      ox.clearRect(0, 0, oc.width, oc.height);
      ox.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0);
      ox.beginPath();
      let ceva = false;
      for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) {
        const k00 = i * (K + 1) + j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
        const zm = (Z3[k00] + Z3[k10] + Z3[k01] + Z3[k11]) / 4;
        if (zm < z0 || zm >= z1) continue;
        ceva = true;
        ox.moveTo(UX[k00], UY[k00]); ox.lineTo(UX[k10], UY[k10]); ox.lineTo(UX[k11], UY[k11]); ox.lineTo(UX[k01], UY[k01]); ox.closePath();
      }
      if (!ceva) return;
      ox.fillStyle = `rgb(45 30 70 / ${alfa})`;
      ox.fill("nonzero");
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(oc, 0, 0, W * sc * dpr, H * sc * dpr, 0, 0, W, H);
    });

    if (glP) { ctx.restore(); desenGL(); return; }

    // 3. (fără WebGL) hârtia ridicată, fâșie cu fâșie, de la pliu spre vârf: de-a lungul unei fâșii
    //    hârtia urcă tot mai sus, deci ce vine după e deasupra. Fiecare bucată se
    //    întinde puțin sub următoarea (spre vârf și spre fâșia vecină), ca să nu
    //    rămână fire între ele.
    normale();
    const ESTE = 0.6;
    const spre = (kx, kf) => {              // cât se împinge punctul kx, dinspre kf
      const dx = SX[kx] - SX[kf], dy = SY[kx] - SY[kf], l = Math.hypot(dx, dy) || 1;
      return [dx / l * ESTE, dy / l * ESTE];
    };
    for (const o of ordine) {
      pregateste(o);
      const k00 = o.i * (K + 1) + o.j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
      const ultimaI = o.i === M - 1, ultimaJ = o.j === K - 1;
      const bI = ultimaI ? [0, 0] : spre(k10, k00), cI = ultimaI ? [0, 0] : spre(k11, k01);
      const dJ = ultimaJ ? [0, 0] : spre(k01, k00), cJ = ultimaJ ? [0, 0] : spre(k11, k10);
      const g = ctx.createLinearGradient((SX[k00] + SX[k10]) / 2, (SY[k00] + SY[k10]) / 2, (SX[k01] + SX[k11]) / 2, (SY[k01] + SY[k11]) / 2);
      g.addColorStop(0, o.c0); g.addColorStop(1, o.c1);
      ctx.beginPath();
      ctx.moveTo(SX[k00], SY[k00]);
      ctx.lineTo(SX[k10] + bI[0], SY[k10] + bI[1]);
      ctx.lineTo(SX[k11] + cI[0] + cJ[0], SY[k11] + cI[1] + cJ[1]);
      ctx.lineTo(SX[k01] + dJ[0], SY[k01] + dJ[1]);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
    }

    // 4. grosimea hârtiei: muchia liberă, doar unde e întoarsă spre noi
    for (let i = 0; i < M; i++) {
      const m = muchia(i);
      if (!m) continue;
      ctx.strokeStyle = `rgb(${m.c.map(Math.round).join(" ")} / ${m.alfa.toFixed(2)})`;
      ctx.lineWidth = m.lat;
      ctx.beginPath(); ctx.moveTo(SX[m.kA], SY[m.kA]); ctx.lineTo(SX[m.kB], SY[m.kB]); ctx.stroke();
    }
    ctx.restore();
  };

  /* ---- e mausul pe colț? (foaia descoperită ori hârtia ridicată) ---- */
  const inQuad = (px, py, k) => {
    const xs = [SX[k[0]], SX[k[1]], SX[k[2]], SX[k[3]]], ys = [SY[k[0]], SY[k[1]], SY[k[2]], SY[k[3]]];
    let in_ = false;
    for (let m = 0, n = 3; m < 4; n = m++) {
      if ((ys[m] > py) !== (ys[n] > py) && px < ((xs[n] - xs[m]) * (py - ys[m])) / (ys[n] - ys[m]) + xs[m]) in_ = !in_;
    }
    return in_;
  };
  const peColt = (px, py) => {
    if (!geo || px < 0 || py < 0 || px > W || py > H) return false;
    const x = px, y = H - py;
    if (x / geo.b + y / geo.a <= 1.04) return true;
    for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) {
      const k00 = i * (K + 1) + j, k10 = k00 + K + 1;
      if (inQuad(px, py, [k00, k10, k10 + 1, k00 + 1])) return true;
    }
    return false;
  };

  /* ---- mișcarea ---- */
  let ruleaza = false, ultim = 0, ultimDesen = 0, vizibil = true;
  // adierea: o rafală lentă care poartă o tremurare mică (vânt ușor)
  const adiere = (t, faza) => {
    const rafala = 0.55 + 0.45 * Math.sin(t * 0.31 + faza) * Math.sin(t * 0.113 + 1.7);
    return rafala * (Math.sin(t * 1.9 + faza) + 0.5 * Math.sin(t * 3.3 + 0.4 + faza) + 0.25 * Math.sin(t * 5.7 + 2.1));
  };
  const batesteVantul = () => !linistit && vizibil && document.visibilityState === "visible" && !!colt.offsetWidth;
  const zgomot = (t) => Math.sin(13 * t) + 0.6 * Math.sin(21.7 * t + 1) + 0.4 * Math.sin(33.1 * t + 2);
  const pas = (acum) => {
    const dt = Math.min(0.033, (acum - ultim) / 1000 || 0.016); ultim = acum; st.timp += dt;
    if (!colt.offsetWidth) { ruleaza = false; return; }
    const D = geo ? geo.D : 120, mar = strans(130 / D, 0.6, 1.6);
    // scrollul: viteza se stinge dacă nu mai vin evenimente
    if (acum - st.tScroll > 90) { st.aScroll = (0 - st.vScroll) / 0.12; st.vScroll *= Math.exp(-dt / 0.06); }
    const aPag = strans(st.aScroll, -60000, 60000);   // pagina urcă pe ecran când derulezi în jos
    // memoria: ridicată de mult, rămâne puțin ridicată; apoi își revine încet
    const tm = st.s > 0.55 ? 0.2 : 0;
    st.mem += (tm - st.mem) * Math.min(1, dt / (tm > st.mem ? 1.2 : 14));
    const T = st.peste ? st.tinta : st.mem;
    // dezlipirea: lipiciul ține la început, apoi cedează; înapoi se lipește încet
    const ks = 70 * mar * mar, cs = 1.1 * Math.sqrt(ks);
    // fără lipici: se ridică lin; la coborâre aerul de sub foaie o lasă să se așeze încet
    let Fs = T > st.s ? ks * (T - st.s) : ks * 0.5 * (T - st.s);
    Fs += -cs * st.vs - 1.5 * st.vs * Math.abs(st.vs) - aPag * 0.00003 + ks * 0.006 * adiere(st.timp, 2.4);
    st.vs += Fs * dt; st.s += st.vs * dt; st.s = strans(st.s, -0.2, 1.4);
    // unghiul ruloului: arc mai moale, frecvența după mărime, aer și flutur la scroll iute
    const thT = lerp(P0.t, R.t, strans(st.s, 0, 1.2));
    const kt = 48 * mar * mar, ct = 5.5 * mar;
    const vant = Math.abs(st.vScroll);
    let Ft = kt * (thT - st.th) - ct * st.vth - 0.9 * st.vth * Math.abs(st.vth);
    Ft += aPag * 0.00012 + strans(vant * vant * 2.5e-7, 0, 6) * zgomot(st.timp) + kt * 0.02 * adiere(st.timp, 0);
    st.vth += Ft * dt; st.th += st.vth * dt; st.th = strans(st.th, 1.2, 2.9);
    // vârful lăsat de gravitație, împins în plus de inerție
    const Fg = -60 * st.gy - 7 * st.vgy - aPag * 0.0009 + 60 * 0.15 * adiere(st.timp, 1.1);
    st.vgy += Fg * dt; st.gy += st.vgy * dt; st.gy = strans(st.gy, -1.5, 1.5);
    const energie = Math.abs(T - st.s) + Math.abs(st.vs) + Math.abs(thT - st.th) + Math.abs(st.vth) + Math.abs(st.vgy) / 4 + vant / 500 + Math.abs(tm - st.mem);
    const vantul = batesteVantul();
    // când doar adie vântul, ajung 30 de cadre pe secundă
    if (energie > 0.02 || acum - st.tScroll < 200 || acum - ultimDesen > 30) { cadru(); ultimDesen = acum; }
    if (energie > 0.002 || acum - st.tScroll < 200 || vantul) requestAnimationFrame(pas);
    else ruleaza = false;
  };
  const porneste = () => {
    if (linistit) { st.s = st.peste ? st.tinta : 0; st.th = lerp(P0.t, R.t, strans(st.s, 0, 1)); cadru(); return; }
    if (!ruleaza) { ruleaza = true; ultim = performance.now(); requestAnimationFrame(pas); }
  };

  hero.addEventListener("pointermove", (e) => {
    const bx = cv.getBoundingClientRect();
    const px = e.clientX - bx.left, py = e.clientY - bx.top;
    const pe = peColt(px, py);
    // cu cât te apropii de colț, cu atât se mai ridică puțin
    const t = pe ? 1 + 0.12 * Math.max(0, 1 - Math.hypot(px, H - py) / 260) : 0;
    if (pe !== st.peste || Math.abs(t - st.tinta) > 0.01) { st.peste = pe; st.tinta = t; porneste(); }
  });
  hero.addEventListener("pointerleave", () => { if (st.peste) { st.peste = false; st.tinta = 0; porneste(); } });
  window.addEventListener("scroll", () => {
    if (linistit || !colt.offsetWidth) return;
    const acum = performance.now(), y = window.scrollY;
    const dt = Math.max(0.008, (acum - st.tScroll) / 1000);
    const v = (y - st.ultimScroll) / dt;
    const vNou = lerp(st.vScroll, v, 0.5);
    st.aScroll = lerp(st.aScroll, (vNou - st.vScroll) / dt, 0.5);
    st.vScroll = vNou; st.ultimScroll = y; st.tScroll = acum;
    porneste();
  }, { passive: true });

  cadru();
  // vântul bate doar cât bannerul se vede și pagina e deschisă în față
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((intrari) => { vizibil = intrari[0].isIntersecting; if (vizibil) porneste(); }).observe(hero);
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") porneste(); });
  porneste();
  const refa = () => { potrivesteCitatul(); cadru(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refa);
  window.matchMedia("(min-width: 1100px)").addEventListener("change", () => { marime(); refa(); });
  window.addEventListener("resize", () => { if (Math.min(2, window.devicePixelRatio || 1) !== dpr) { marime(); refa(); } });
}
