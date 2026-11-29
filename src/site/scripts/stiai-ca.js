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
   · e moale: curbura scade lin de la pliu spre vârf, nu se frânge într-o muchie;
     când tragi de ea, ruloul se lărgește;
   · gravitația lasă vârful puțin în jos;
   · ține minte: după ce a fost ridicată, rămâne un timp ușor ondulată;
   · fibrele o fac puțin asimetrică (se îndoaie mai ușor într-o parte).
   MIȘCAREA
   · inerția la scroll: când pagina pornește ori se oprește, colțul rămâne în
     urmă, apoi se leagănă;
   · aerul frânează mișcările repezi și, la scroll iute, o face să fluture;
   · lipiciul: se dezlipește greu la început, apoi deodată, și se lipește la
     loc încet;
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
  M: 40, K: 20,              // fâșii de-a lungul pliului × puncte pe fâșie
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
  const lam = Math.max(3, 0.62 * r * th), SUB = 3, h = dm / (K * SUB);
  let u = 0, z = 0, d = 0;
  U[off] = 0; Z[off] = 0;
  for (let j = 1; j <= K; j++) {
    for (let q = 0; q < SUB; q++) {
      const dm2 = d + h / 2;
      const phi = Math.min(Math.PI - 0.04, th * (1 - Math.exp(-dm2 / lam)) + kapa * dm2);
      u += Math.cos(phi) * h; z += Math.sin(phi) * h; d += h;
    }
    U[off + j] = u; Z[off + j] = z;
  }
}
/* raza și unghiul fiecărei fâșii: con (mai strâns spre capete) și fibre (asimetrie) */
const razaFasiei = (r, dm, D, p, L) => r * (0.38 + 0.62 * Math.pow(Math.min(1, dm / D), 0.75)) * (1 + 0.07 * (2 * p / L - 1));
const unghiulFasiei = (th, p, L) => th * (1 + 0.05 * Math.sin((p / L) * Math.PI * 2.3 + 0.7));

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
  let dpr = 1;
  const marime = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";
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
  const U = new Float32Array(NP), Z = new Float32Array(NP);
  const X3 = new Float32Array(NP), Y3 = new Float32Array(NP), Z3 = new Float32Array(NP);
  const SX = new Float32Array(NP), SY = new Float32Array(NP);     // pe ecran
  const UX = new Float32Array(NP), UY = new Float32Array(NP);     // umbra pe foaie
  const ordine = [];
  for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) ordine.push({ i, j, z: 0, c: "" });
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

  const culoare = (i, j) => {
    const k00 = i * (K + 1) + j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
    const v1 = [X3[k10] - X3[k00] + X3[k11] - X3[k01], Y3[k10] - Y3[k00] + Y3[k11] - Y3[k01], Z3[k10] - Z3[k00] + Z3[k11] - Z3[k01]];
    const v2 = [X3[k01] - X3[k00] + X3[k11] - X3[k10], Y3[k01] - Y3[k00] + Y3[k11] - Y3[k10], Z3[k01] - Z3[k00] + Z3[k11] - Z3[k10]];
    // normala feței bannerului (la hârtia plată iese +z)
    const nf = unitar([-(v1[1] * v2[2] - v1[2] * v2[1]), -(v1[2] * v2[0] - v1[0] * v2[2]), -(v1[0] * v2[1] - v1[1] * v2[0])]);
    const zm = (Z3[k00] + Z3[k10] + Z3[k01] + Z3[k11]) / 4;
    const dm = j / K;
    const dosul = nf[2] < 0;
    const N = dosul ? [-nf[0], -nf[1], -nf[2]] : nf;
    const lam = Math.max(0, N[0] * LUM[0] + N[1] * LUM[1] + N[2] * LUM[2]);
    let I = (AMB + DIF * lam) / PLAT;
    // ocluzie: în rulou, aproape de foaie (dar nu chiar la pliu, ca să nu se vadă o dungă)
    I *= 1 - 0.3 * Math.exp(-zm / 6) * (1 - Math.exp(-(dm * 40) / 4));
    let c = (dosul ? DOS : FATA).map((v) => v * I);
    if (dosul) {
      const prin = Math.max(0, nf[0] * LUM[0] + nf[1] * LUM[1] + nf[2] * LUM[2]); // lumina pe fața ascunsă
      const t = 0.42 * prin;
      c = c.map((v, n) => lerp(v, MOV[n], t));
    }
    const spreFoaie = Math.max(0, N[0] * geo.mx + N[1] * geo.my);
    const ref = 0.42 * spreFoaie * Math.max(0, 1 - zm / 45);
    c = c.map((v, n) => lerp(v, CREM[n], ref));
    return { z: zm, c: `rgb(${c.map((v) => Math.round(strans(v, 0, 255))).join(" ")})` };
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
    ctx.beginPath(); ctx.moveTo(0, H - a); ctx.lineTo(b, H); ctx.lineTo(0, H); ctx.closePath();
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

    // 2. umbra: trei benzi după înălțime, tot mai difuze
    const BENZI = [[0, 8, 2, 0.30], [8, 26, 6, 0.2], [26, 1e9, 13, 0.13]];
    const DEP = 3000;
    for (const [z0, z1, blur, alfa] of BENZI) {
      ctx.save();
      ctx.beginPath();
      let ceva = false;
      for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) {
        const k00 = i * (K + 1) + j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
        const zm = (Z3[k00] + Z3[k10] + Z3[k01] + Z3[k11]) / 4;
        if (zm < z0 || zm >= z1) continue;
        ceva = true;
        ctx.moveTo(UX[k00] - DEP, UY[k00]); ctx.lineTo(UX[k10] - DEP, UY[k10]);
        ctx.lineTo(UX[k11] - DEP, UY[k11]); ctx.lineTo(UX[k01] - DEP, UY[k01]); ctx.closePath();
      }
      if (ceva) {
        ctx.shadowColor = `rgb(45 30 70 / ${alfa})`;
        ctx.shadowBlur = blur * dpr;
        ctx.shadowOffsetX = DEP * dpr;
        ctx.fillStyle = "#000";
        ctx.fill("nonzero");
      }
      ctx.restore();
    }

    // 3. hârtia ridicată: pătrățelele de la cel mai jos la cel mai sus
    for (const o of ordine) { const c = culoare(o.i, o.j); o.z = c.z; o.c = c.c; }
    ordine.sort((u, v) => u.z - v.z);
    ctx.lineWidth = 0.7; ctx.lineJoin = "round";
    for (const o of ordine) {
      const k00 = o.i * (K + 1) + o.j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
      ctx.beginPath();
      ctx.moveTo(SX[k00], SY[k00]); ctx.lineTo(SX[k10], SY[k10]); ctx.lineTo(SX[k11], SY[k11]); ctx.lineTo(SX[k01], SY[k01]);
      ctx.closePath();
      ctx.fillStyle = o.c; ctx.strokeStyle = o.c;
      ctx.fill(); ctx.stroke();   // aceeași culoare pe margine: fără fire între pătrățele
    }

    // 4. grosimea hârtiei: muchia liberă, doar unde e întoarsă spre noi
    for (let i = 0; i < M; i++) {
      const kA = i * (K + 1) + K, kB = kA + K + 1;
      const e = unitar([X3[kA] - X3[kA - 1] + X3[kB] - X3[kB - 1], Y3[kA] - Y3[kA - 1] + Y3[kB] - Y3[kB - 1], Z3[kA] - Z3[kA - 1] + Z3[kB] - Z3[kB - 1]]);
      if (e[2] < 0.05) continue;
      const lam = Math.max(0, e[0] * LUM[0] + e[1] * LUM[1] + e[2] * LUM[2]);
      const I = (AMB + DIF * lam) / PLAT;
      const c = DOS.map((v) => Math.round(strans(v * (0.72 + 0.34 * I), 0, 255)));
      ctx.strokeStyle = `rgb(${c.join(" ")} / ${(0.35 + 0.6 * e[2]).toFixed(2)})`;
      ctx.lineWidth = 0.4 + 1.1 * e[2];
      ctx.beginPath(); ctx.moveTo(SX[kA], SY[kA]); ctx.lineTo(SX[kB], SY[kB]); ctx.stroke();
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
  let ruleaza = false, ultim = 0;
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
    let Fs = T > st.s ? ks * (T - st.s) * (1 - 0.65 * Math.exp(-Math.max(0, st.s - st.mem) / 0.05)) : ks * 0.35 * (T - st.s);
    if (T < st.s && st.s - st.mem < 0.06) Fs += ks * 0.8 * (T - st.s);           // se prinde la loc
    Fs += -cs * st.vs - 1.5 * st.vs * Math.abs(st.vs) - aPag * 0.00003;
    st.vs += Fs * dt; st.s += st.vs * dt; st.s = strans(st.s, -0.2, 1.4);
    // unghiul ruloului: arc mai moale, frecvența după mărime, aer și flutur la scroll iute
    const thT = lerp(P0.t, R.t, strans(st.s, 0, 1.2));
    const kt = 48 * mar * mar, ct = 5.5 * mar;
    const vant = Math.abs(st.vScroll);
    let Ft = kt * (thT - st.th) - ct * st.vth - 0.9 * st.vth * Math.abs(st.vth);
    Ft += aPag * 0.00012 + strans(vant * vant * 2.5e-7, 0, 6) * zgomot(st.timp);
    st.vth += Ft * dt; st.th += st.vth * dt; st.th = strans(st.th, 1.2, 2.9);
    // vârful lăsat de gravitație, împins în plus de inerție
    const Fg = -60 * st.gy - 7 * st.vgy - aPag * 0.0009;
    st.vgy += Fg * dt; st.gy += st.vgy * dt; st.gy = strans(st.gy, -1.5, 1.5);
    cadru();
    const energie = Math.abs(T - st.s) + Math.abs(st.vs) + Math.abs(thT - st.th) + Math.abs(st.vth) + Math.abs(st.gy) + Math.abs(st.vgy) + vant / 500 + Math.abs(tm - st.mem);
    if (energie > 0.002 || acum - st.tScroll < 200) requestAnimationFrame(pas);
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
  const refa = () => { potrivesteCitatul(); cadru(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refa);
  window.matchMedia("(min-width: 1100px)").addEventListener("change", () => { marime(); refa(); });
  window.addEventListener("resize", () => { if (Math.min(2, window.devicePixelRatio || 1) !== dpr) { marime(); refa(); } });
}
