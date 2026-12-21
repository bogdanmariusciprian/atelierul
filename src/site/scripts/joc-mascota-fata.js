// =========================================================
// FAȚA mascotelor: pictată la fiecare cadru pe o pânză mică, lipită apoi pe cap (joc-mascota-corp.js).
//
// Nu există „fața veselă” și „fața tristă”. Sunt vreo treizeci de mușchi, fiecare cu numărul lui, ca la
// un om: sprânceana dinăuntru și cea dinafară, pleoapa de sus și cea de jos, colțurile gurii, buza,
// falca. Un zâmbet adevărat ridică obrajii și strânge pleoapa de jos; frica ridică sprâncenele, dar le și
// trage una spre alta. De aceea orice expresie trece firesc în alta și se poate opri la mijloc.
//
// Numerele se socotesc în unitățile capului, cu y în sus. 0 = în stânga ecranului, 1 = în dreapta.
// =========================================================

const prins = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, k) => a + (b - a) * k;
const lin = (a, b, x) => { const t = prins((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** O culoare #rrggbb, cu atâta transparență. */
const culoareA = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

/** Mușchii feței și valorile lor în repaus. */
export const REPAUS = {
  si0: 0, si1: 0, se0: 0, se1: 0, // sprânceana: capătul dinăuntru, capătul dinafară (−1 coborât … 1 ridicat)
  sq: 0,                          // sprâncenele trase una spre alta
  ps0: 1, ps1: 1,                 // pleoapa de sus: 0 închis, 1 firesc, 1.3 larg deschis
  pi0: 0.08, pi1: 0.08,           // pleoapa de jos, împinsă de obraz
  pu: 0,                          // pleoapa lăsată: spre nas (încruntat, +) ori spre tâmplă (trist, −)
  gx: 0, gy: 0, pup: 1, stral: 0, // privirea, pupila, strălucirea
  co0: 0.48, co1: 0.48,           // colțurile gurii
  lat: 0, sus: 0, desc: 0,        // gura: lățimea, urcarea, deschiderea
  ds: 0, dj: 0, cl: 0,            // dinții de sus, de jos, strânși
  li: 0, lc: 0,                   // limba (1 = în gură, 2 = scoasă) și limba la colțul gurii
  bot: 0, asim: 0, mus: 0,        // buza de jos împinsă, gura trasă într-o parte, buza mușcată
  rosu: 0.2, pal: 0, lac: 0, nas: 0,
  mari: 0, ini: 0,               // ochii mai mari (la mirare și la încântare, ca la cei mici), pupilele-inimioare
};

/** Cum arată fața fiecăruia: unde sunt ochii și gura, cât de mari, ce culori au. */
export const STILURI = {
  verb: {
    u: 0.52, loc: [0, -0.01, 0.27, 0.27], ochi3d: true, ox: 0.194, oy: 0.022, ow: 0.132, oh: 0.106, ir: 0.086, migdala: 1,
    iris: ["#123a55", "#2a93ae", "#8fe6ee"], pupila: "#0b1226", alb: "#fdfbff", albUmbra: "rgba(90,60,120,.34)", pleoapa: "#e9a98c", gene: "#2c1430", gena: 0.02,
    sprC: "#3b1d44", sy: 0.178, sg: 0.041, sc: 1.02,
    gx: 0, gy: -0.292, gw: 0.118, gh: 0.235, buza: "#8a3a42", linie: 0.0165, colt: 0.05,
    adanc: ["#3b0a22", "#8d2140"], limba: ["#ff8593", "#e2566c"], rosu: "255,78,100", rosuK: 0.6, obraz: [0.27, -0.12, 0.12, 0.075], riduri: "rgba(160,72,62,",
    nas: [0, -0.155], contur: 0,
  },
  flash: {
    loc: [-0.07, 1.46, 0.62, 0.62], cx: -0.07, cy: 1.5, ox: 0.176, oy: 0.06, ow: 0.142, oh: 0.176, ir: 0.098,
    iris: ["#150a2e", "#3a1f86", "#7b5cff"], pupila: "#0d0620", alb: "#ffffff", albUmbra: "rgba(60,30,120,.3)", pleoapa: "#7a3fe0", gene: "#1a1033", gena: 0.03,
    sprC: "#1a1033", sy: 0.352, sg: 0.046, sc: 1.02,
    gx: 0.0, gy: -0.235, gw: 0.15, gh: 0.27, buza: "#1a1033", linie: 0.03, colt: 0.07,
    adanc: ["#4a0620", "#a3163f"], limba: ["#ff7d92", "#e2456a"], rosu: "255,90,60", obraz: [0.36, -0.14, 0.13, 0.08], riduri: "rgba(200,110,0,",
    masca: ["#8a4bf0", "#5a24b8"], contur: 0.026,
  },
};

/** Punctele pleoapelor unui ochi: [cea de sus, cea de jos], de la nas (−1) spre tâmplă (1), în jumătăți de ochi. */
const CATE = 20;
function pleoape(s, f, i) {
  const a = 1 - f[`ps${i}`], larg = prins(-a, 0, 0.5), inchis = prins(a), b = prins(f[`pi${i}`]);
  const sus = [], jos = [];
  for (let k = 0; k <= CATE; k++) {
    const u = -1 + (2 * k) / CATE, q = 1 - u * u, cerc = s.migdala ? Math.pow(1 - Math.abs(u + 0.12 * q) ** 2.15, 0.72) : Math.sqrt(q), urc = s.migdala ? 0.2 * u : 0; // colțul dinafară, puțin mai sus
    const lene = -0.3 - 0.2 * q, zambet = -0.15 + 0.5 * q; // linia ochiului închis: adormit, ori strâns de zâmbet
    const yj = mix(mix(-0.95 * cerc * (1 + larg * 0.16), lene, 0.92 * lin(0, 1, inchis)), zambet, b);
    let ys = mix(cerc * (1 + larg * 0.5), yj, inchis);
    if (f.pu > 0) ys = Math.min(ys, 1.02 - f.pu * 0.92 * (1 - u) * 0.75);
    if (f.pu < 0) ys = Math.min(ys, 1.02 + f.pu * 0.82 * (1 + u) * 0.75);
    sus.push([u, Math.max(ys, yj) + urc]); jos.push([u, yj + urc]);
  }
  return [sus, jos];
}

/** O linie care se subțiază: `gros(u)` pentru u de la 0 la 1. */
function pana(g, puncte, gros) {
  const n = puncte.length - 1, st = [], dr = [];
  puncte.forEach(([x, y], k) => {
    const a = puncte[Math.max(0, k - 1)], b = puncte[Math.min(n, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = gros(k / n) / 2;
    st.push([x - (dy / l) * t, y + (dx / l) * t]); dr.push([x + (dy / l) * t, y - (dx / l) * t]);
  });
  g.beginPath(); st.forEach((p, k) => g[k ? "lineTo" : "moveTo"](...p)); dr.reverse().forEach((p) => g.lineTo(...p)); g.closePath(); g.fill();
}

function ochi(g, s0, f, i) {
  const s = f.mari > 0.01 ? { ...s0, ow: s0.ow * (1 + 0.07 * f.mari), oh: s0.oh * (1 + 0.08 * f.mari), ir: s0.ir * (1 + 0.12 * f.mari) } : s0;
  const sg = i ? 1 : -1, cx = (s.cx || 0) + sg * s.ox, cy = (s.cy || 0) + s.oy, w = s.ow, h = s.oh;
  const [sus, jos] = pleoape(s, f, i), la = ([u, y]) => [cx + sg * u * w, cy + y * h];
  const S = sus.map(la), J = jos.map(la), inchis = prins(1 - f[`ps${i}`]);
  const gol = Math.max(...sus.map(([, y], k) => y - jos[k][1])) < 0.06;
  // Pleoapele: sus, pielea pleoapei coborâte peste ochi; jos, umflătura împinsă de obraz. Se pierd în piele, fără margini.
  const tare = prins(Math.max(inchis, Math.abs(f.pu), f[`pi${i}`]) * 4) * (s.contur ? 1 : 0.55);
  if (tare > 0.01) {
    const arc = Array.from({ length: 17 }, (_, k) => { const t = (sg > 0 ? k : 16 - k) * (Math.PI / 16); return [cx + Math.cos(t) * w * 1.04, cy + Math.sin(t) * h * 1.08]; });
    const p = g.createLinearGradient(0, cy, 0, cy + h * 1.08); p.addColorStop(0, culoareA(s.pleoapa, 1)); p.addColorStop(0.55, culoareA(s.pleoapa, 0.85)); p.addColorStop(1, culoareA(s.pleoapa, 0));
    g.globalAlpha = tare; g.fillStyle = p; g.beginPath(); [...S, ...arc].forEach((q, k) => g[k ? "lineTo" : "moveTo"](...q)); g.closePath(); g.fill();
    const b = lin(0.15, 0.6, f[`pi${i}`]);
    if (b > 0) {
      const j = g.createLinearGradient(0, cy - h * 0.55, 0, cy - h * 1.15); j.addColorStop(0, culoareA(s.pleoapaJos || s.pleoapa, 0.9)); j.addColorStop(1, culoareA(s.pleoapaJos || s.pleoapa, 0));
      g.globalAlpha = tare * b; g.fillStyle = j; g.beginPath(); J.forEach((q, k) => g[k ? "lineTo" : "moveTo"](...q)); [...J].reverse().forEach(([x, y], k) => g.lineTo(x, y - h * 0.34 * Math.sin(((CATE - k) / CATE) * Math.PI))); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
  }
  if (!gol) {
    g.save();
    g.beginPath(); S.forEach((p, k) => g[k ? "lineTo" : "moveTo"](...p)); [...J].reverse().forEach((p) => g.lineTo(...p)); g.closePath(); g.clip();
    g.fillStyle = s.alb; g.fillRect(cx - w * 1.3, cy - h * 1.5, w * 2.6, h * 3);
    const r = s.ir * (1 + 0.05 * (f.pup - 1)), ix = cx + f.gx * w * 0.46, iy = cy + f.gy * h * 0.42;
    // irisul: inel închis, lumină jos, raze
    const gi = g.createRadialGradient(ix, iy - r * 0.45, r * 0.1, ix, iy, r);
    gi.addColorStop(0, s.iris[2]); gi.addColorStop(0.55, s.iris[1]); gi.addColorStop(0.86, s.iris[1]); gi.addColorStop(1, s.iris[0]);
    g.fillStyle = gi; g.beginPath(); g.arc(ix, iy, r, 0, 7); g.fill();
    g.strokeStyle = s.iris[0]; g.lineWidth = r * 0.16; g.beginPath(); g.arc(ix, iy, r * 0.94, 0, 7); g.stroke();
    g.globalAlpha = 0.35; g.lineWidth = r * 0.05; g.strokeStyle = s.iris[0];
    for (let k = 0; k < 14; k++) { const u = k * 0.449 + 0.2; g.beginPath(); g.moveTo(ix + Math.cos(u) * r * 0.55, iy + Math.sin(u) * r * 0.55); g.lineTo(ix + Math.cos(u) * r * 0.86, iy + Math.sin(u) * r * 0.86); g.stroke(); }
    g.globalAlpha = 1;
    const rp = r * prins(0.52 * f.pup, 0.16, 0.86), ini = prins(f.ini || 0);
    g.fillStyle = s.pupila; g.globalAlpha = 1 - ini; g.beginPath(); g.arc(ix, iy, rp * (1 - 0.3 * ini), 0, 7); g.fill(); g.globalAlpha = 1;
    if (ini > 0.02) inimioara(g, ix, iy, rp * (0.6 + 0.62 * ini), -1, ini);
    // luminile din ochi: cea mare stă spre lampă, oriîncotro s-ar uita ochiul, ca pe o bilă de sticlă umedă; cea mică merge cu irisul
    const st = f.stral * (1 - 0.55 * ini), lx = cx + (ix - cx) * 0.35, ly = cy + (iy - cy) * 0.35, hx = lx - r * 0.32, hy = ly + r * 0.38;
    g.fillStyle = "#fff"; g.beginPath(); g.ellipse(hx, hy, r * (0.28 + st * 0.08), r * (0.32 + st * 0.08), 0.5, 0, 7); g.fill();
    g.globalAlpha = 0.9; g.beginPath(); g.arc(ix + r * 0.36, iy - r * 0.42, r * (0.13 + st * 0.09), 0, 7); g.fill(); g.globalAlpha = 1;
    if (st > 0.05) { // mirare: steluțe în ochi
      const stea = (x, y, q) => { g.beginPath(); for (let k = 0; k < 8; k++) { const u = (k * Math.PI) / 4, d = k % 2 ? q * 0.3 : q; g[k ? "lineTo" : "moveTo"](x + Math.cos(u) * d, y + Math.sin(u) * d); } g.closePath(); g.fill(); };
      stea(ix + r * 0.3, iy + r * 0.2, r * 0.36 * st); stea(ix - r * 0.26, iy - r * 0.4, r * 0.28 * st);
    }
    // umbra pleoapei de sus pe alb
    const um = g.createLinearGradient(0, cy + h, 0, cy + h * 0.1); um.addColorStop(0, s.albUmbra); um.addColorStop(1, "rgba(96,70,150,0)");
    g.fillStyle = um; g.beginPath(); S.forEach((p, k) => g[k ? "lineTo" : "moveTo"](...p)); [...S].reverse().forEach(([x, y]) => g.lineTo(x, y - h * 0.42)); g.closePath(); g.fill();
    if (f.lac > 0.02) { // lacrimile se adună pe pleoapa de jos
      g.fillStyle = "rgba(190,238,255,.85)"; g.beginPath(); J.forEach((p, k) => g[k ? "lineTo" : "moveTo"](...p)); [...J].reverse().forEach(([x, y], k) => g.lineTo(x, y + h * 0.34 * f.lac * Math.sin((k / CATE) * Math.PI))); g.closePath(); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.ellipse(cx + w * 0.3, J[CATE >> 1][1] + h * 0.13 * f.lac, w * 0.16, h * 0.05, 0, 0, 7); g.fill();
    }
    g.restore();
  }
  // linia genelor: subțire la nas, groasă spre tâmplă, cu vârful ridicat
  g.fillStyle = s.gene;
  const varf = la([1.13, sus[CATE][1] + 0.06 - inchis * 0.1]);
  pana(g, [...S, varf], (u) => s.gena * (0.45 + 0.85 * Math.sin(Math.min(1, u * 1.04) * Math.PI * 0.86) + (gol ? 0.1 : 0)));
  if (s.contur) { g.fillStyle = s.gene; pana(g, J, (u) => s.gena * 0.62 * Math.sin(prins(u, 0.02, 0.98) * Math.PI) + 0.008); }
  else { g.globalAlpha = 0.5; pana(g, J.slice(CATE * 0.35), (u) => 0.0085 * Math.sin(prins(u, 0.05, 0.95) * Math.PI)); g.globalAlpha = 1; }
  if (!s.contur) {
    // cuta pleoapei, două gene și umflătura de sub ochi, împinsă de obraz
    g.strokeStyle = s.riduri + (0.5 * prins(1.2 - inchis * 1.1)) + ")"; g.lineWidth = 0.009; g.lineCap = "round";
    g.beginPath(); sus.slice(4, CATE - 1).forEach(([u, y], k) => g[k ? "lineTo" : "moveTo"](...la([u * 1.02, Math.max(y + 0.22, Math.sqrt(Math.max(0, 1 - u * u)) * (0.92 - inchis * 0.2) + 0.12)]))); g.stroke();
    g.strokeStyle = s.gene; g.lineWidth = 0.0105;
    for (const [k, dx, dy] of [[CATE - 3, 0.13, 0.11]]) { const [x, y] = S[k]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sg * w * dx * 0.7, y + h * dy * 0.4, x + sg * w * dx, y + h * (gol && f[`pi${i}`] < 0.5 ? -dy * 0.6 : dy)); g.stroke(); }
  }
  const umf = lin(0.25, 0.8, f[`pi${i}`]);
  if (umf > 0) { g.strokeStyle = s.riduri + 0.55 * umf + ")"; g.lineWidth = 0.011; g.lineCap = "round"; g.beginPath(); jos.slice(4, CATE - 3).forEach(([u, y], k) => g[k ? "lineTo" : "moveTo"](...la([u, y - 0.2 - 0.06 * (1 - u * u)]))); g.stroke(); }
}

function spranceana(g, s, f, i) {
  const sg = i ? 1 : -1, cx = (s.cx || 0) + sg * s.ox, w = s.ow, b = (s.cy || 0) + s.sy, si = f[`si${i}`], se = f[`se${i}`], R = s.oh * 0.62;
  const x0 = cx - sg * (w * 0.92 + f.sq * w * 0.42), x2 = cx + sg * w * 1.22;
  const y0 = b + si * R * (si < 0 ? 0.95 : 1) - f.sq * 0.008, y2 = b - 0.022 + se * R * 0.8, ym = mix(y0, y2, 0.5) + 0.034 + Math.max(0, se) * 0.02 - Math.max(0, f.sq) * 0.012 - Math.max(0, -si) * 0.006;
  const p = [];
  for (let k = 0; k <= 14; k++) { const t = k / 14, u = 1 - t, xm = mix(x0, x2, 0.48), cy2 = 2 * ym - (y0 + y2) / 2; p.push([u * u * x0 + 2 * u * t * xm + t * t * x2, u * u * y0 + 2 * u * t * cy2 + t * t * y2]); }
  g.fillStyle = s.sprC; pana(g, p, (u) => s.sg * (0.62 + 0.55 * Math.sin(Math.min(1, u * 1.5 + 0.18) * Math.PI * 0.5) - 0.95 * u * u));
  if (s.contur) return;
  // cute pe frunte când sprâncenele urcă, și între ele când se strâng
  const cute = lin(0.45, 1, (si + se) / 2);
  g.lineCap = "round";
  if (cute > 0) { g.strokeStyle = s.riduri + 0.3 * cute + ")"; g.lineWidth = 0.009; g.beginPath(); g.moveTo(cx - sg * w * 0.9, Math.max(y0, y2) + 0.052); g.quadraticCurveTo(cx, ym + 0.07, cx + sg * w * 0.8, Math.max(y0, y2) + 0.034); g.stroke(); }
  const inc = lin(0.35, 1, f.sq);
  if (inc > 0) { g.strokeStyle = s.riduri + 0.6 * inc + ")"; g.lineWidth = 0.011; g.beginPath(); g.moveTo(x0 - sg * 0.022, y0 + 0.024); g.quadraticCurveTo(x0 - sg * 0.032, y0, x0 - sg * 0.02, y0 - 0.034); g.stroke(); }
}

function nasul(g, s, f) {
  if (!s.nas) return;
  const [x, y0] = s.nas, y = y0 + f.nas * 0.014, l = 1 + f.nas * 0.18;
  g.lineCap = "round";
  // umbra de pe o parte a nasului, aripile și nările, lumina din vârf
  const um = g.createLinearGradient(x - 0.01, 0, x + 0.07, 0); um.addColorStop(0, s.riduri + "0)"); um.addColorStop(0.45, s.riduri + "0.1)"); um.addColorStop(1, s.riduri + "0)");
  g.fillStyle = um; g.beginPath(); g.moveTo(x + 0.02, y + 0.21); g.quadraticCurveTo(x + 0.03, y + 0.08, x + 0.062 * l, y); g.lineTo(x + 0.01, y - 0.012); g.quadraticCurveTo(x + 0.006, y + 0.1, x + 0.02, y + 0.21); g.fill();
  g.strokeStyle = s.riduri + "0.7)"; g.lineWidth = 0.0115;
  for (const q of [-1, 1]) { g.beginPath(); g.moveTo(x + q * 0.052 * l, y + 0.022); g.quadraticCurveTo(x + q * 0.07 * l, y + 0.002, x + q * 0.046 * l, y - 0.013); g.stroke(); }
  g.beginPath(); g.moveTo(x - 0.02, y - 0.017); g.quadraticCurveTo(x, y - 0.029, x + 0.02, y - 0.017); g.stroke();
  g.fillStyle = "rgba(110,40,44,.6)"; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(x + q * 0.028 * l, y - 0.011, 0.0125 * l, 0.0058, q * 0.3, 0, 7); g.fill(); }
  g.fillStyle = "rgba(255,255,255,.22)"; g.beginPath(); g.ellipse(x - 0.008, y + 0.03, 0.011, 0.016, 0.2, 0, 7); g.fill(); // umbra și lumina adevărate le dă forma nasului
  if (f.nas > 0.15) { g.strokeStyle = s.riduri + 0.6 * f.nas + ")"; g.lineWidth = 0.0095; for (const q of [-1, 1]) for (const d of [0, 0.026]) { g.beginPath(); g.moveTo(x + q * 0.018, y + 0.12 + d); g.lineTo(x + q * 0.042, y + 0.102 + d); g.stroke(); } }
}

function gura(g, s, f) {
  const c0 = s.cx || 0, cy = (s.cy || 0) + s.gy, o = Math.max(0, f.desc), H = s.gh * o;
  const cx = c0 + s.gx + f.asim * s.gw * 0.6, W = s.gw * Math.max(0.28, 1 + 0.55 * f.lat);
  const sus = cy + H * 0.3 + f.sus * s.gh * 0.16 + f.nas * 0.008, jos = sus - H;
  const colt = (v) => mix(sus, jos, prins(0.5 - 0.62 * v)) + v * s.colt;
  const yl = colt(f.co0), yr = colt(f.co1), my = sus + f.bot * s.colt * 0.75 - (o < 0.02 ? 0 : 0.0), mj = o < 0.02 ? my : jos + f.bot * s.colt * 0.5;
  const c = (f.co0 + f.co1) / 2, rot = prins(o * 1.8), kx = mix(0.52, 1, rot * prins(1 - Math.abs(c) * 1.15)); // rotundă la mirare, ca o felie la râs
  const kj = mix(kx, c > 0 ? 0.9 : kx, rot);
  const xl = cx - W, xr = cx + W, ctrl = (y) => (8 * y - yl - yr) / 6;
  const cs = ctrl(my), cj = ctrl(mj), px = W * kx, pj = W * kj;
  const linia = (y, d, invers, p = px) => { const a = [cx - p, ctrl(y) + d], b = [cx + p, ctrl(y) + d]; if (invers) g.bezierCurveTo(...b, ...a, xl, yl + d); else g.bezierCurveTo(...a, ...b, xr, yr + d); };
  const forma = () => { g.beginPath(); g.moveTo(xl, yl); linia(my, 0); linia(mj, 0, true, pj); g.closePath(); };
  g.lineJoin = g.lineCap = "round";
  if (H > 0.008) {
    g.save(); forma(); g.clip();
    const ad = g.createLinearGradient(0, Math.max(sus, yl, yr), 0, jos); ad.addColorStop(0, s.adanc[0]); ad.addColorStop(1, s.adanc[1]);
    g.fillStyle = ad; g.fillRect(cx - W * 1.3, jos - 0.1, W * 2.6, H + 0.3);
    if (f.li > 0.02) { // limba, cu șanțul ei
      const lh = Math.min(H * 0.62, 0.13) * Math.min(1, f.li), ly = jos + lh * 0.42;
      const gl = g.createLinearGradient(0, ly + lh, 0, jos); gl.addColorStop(0, s.limba[0]); gl.addColorStop(1, s.limba[1]);
      g.fillStyle = gl; g.beginPath(); g.ellipse(cx, ly, W * 0.64, lh * 0.75, 0, 0, 7); g.fill();
      g.strokeStyle = "rgba(150,30,60,.45)"; g.lineWidth = 0.008; g.beginPath(); g.moveTo(cx, ly + lh * 0.45); g.lineTo(cx, ly - lh * 0.5); g.stroke();
      g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(cx - W * 0.25, ly + lh * 0.38, W * 0.16, lh * 0.12, 0.2, 0, 7); g.fill();
    }
    const dinti = "#fffdf6";
    const hs = Math.max(s.gh * 0.27 * f.ds * Math.min(1, o * 3.2), f.cl * H * 0.52), hj = Math.max(s.gh * 0.17 * f.dj * Math.min(1, o * 3), f.cl * H * 0.52);
    if (hs > 0.004) {
      g.fillStyle = dinti; g.beginPath(); g.moveTo(xl, yl); linia(my, 0); g.lineTo(xr, yr - hs); linia(my, -hs, true); g.closePath(); g.fill();
      g.strokeStyle = "rgba(120,90,150,.35)"; g.lineWidth = 0.0065; for (const q of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(cx + q * W, my + 0.03); g.lineTo(cx + q * W * 0.98, my - hs * (q ? 0.8 : 0.96)); g.stroke(); }
      const um = g.createLinearGradient(0, my + 0.02, 0, my - hs); um.addColorStop(0, "rgba(90,40,90,.35)"); um.addColorStop(0.5, "rgba(90,40,90,0)"); g.fillStyle = um; g.beginPath(); g.moveTo(xl, yl); linia(my, 0); g.lineTo(xr, yr - hs); linia(my, -hs, true); g.closePath(); g.fill();
    }
    if (hj > 0.004) {
      g.fillStyle = f.cl > 0.5 ? dinti : "#f3ecf7"; g.beginPath(); g.moveTo(xl, yl); g.bezierCurveTo(cx - pj, cj, cx + pj, cj, xr, yr); g.lineTo(xr, yr + hj); g.bezierCurveTo(cx + pj, cj + hj, cx - pj, cj + hj, xl, yl + hj); g.closePath(); g.fill();
      g.strokeStyle = "rgba(120,90,150,.35)"; g.lineWidth = 0.0065; for (const q of [-0.34, 0.34]) { g.beginPath(); g.moveTo(cx + q * W, mj - 0.01); g.lineTo(cx + q * W, mj + hj * 0.9); g.stroke(); }
    }
    if (f.cl > 0.3) { g.globalAlpha = f.cl; g.strokeStyle = "rgba(90,50,110,.75)"; g.lineWidth = 0.009; const ym = (my + mj) / 2; g.beginPath(); g.moveTo(xl, (yl + yr) / 2); for (let k = 1; k <= 12; k++) g.lineTo(xl + (2 * W * k) / 12, mix(yl, yr, k / 12) + (ym - (yl + yr) / 2) * Math.sin((k / 12) * Math.PI) + (k % 2 ? 0.004 : -0.004)); g.stroke(); g.globalAlpha = 1; }
    g.restore();
    g.strokeStyle = s.buza; g.lineWidth = s.linie; forma(); g.stroke();
    if (!s.contur) { g.strokeStyle = "rgba(214,96,104,.5)"; g.lineWidth = 0.016; g.beginPath(); g.moveTo(cx - W * 0.5, mix(jos, (yl + yr) / 2, 0.14) - 0.017); g.quadraticCurveTo(cx, jos - 0.034, cx + W * 0.5, mix(jos, (yl + yr) / 2, 0.14) - 0.017); g.stroke(); }
    if (f.li > 1.05) { // limba scoasă
      const q = f.li - 1, lw = W * 0.5, ly = jos - 0.11 * q; const gl = g.createLinearGradient(0, jos + 0.03, 0, ly); gl.addColorStop(0, s.limba[1]); gl.addColorStop(1, s.limba[0]);
      g.fillStyle = gl; g.strokeStyle = s.buza; g.lineWidth = s.linie * 0.8; g.beginPath(); g.moveTo(cx - lw, jos + 0.02); g.bezierCurveTo(cx - lw, ly - 0.03, cx + lw, ly - 0.03, cx + lw, jos + 0.02); g.fill(); g.stroke();
      g.strokeStyle = "rgba(150,30,60,.5)"; g.lineWidth = 0.008; g.beginPath(); g.moveTo(cx, jos + 0.01); g.lineTo(cx, ly + 0.03); g.stroke();
    }
  } else {
    if (f.lc > 0.03) { // limba la colțul gurii: se străduiește
      const x = cx + W * 0.5, y = mix(my, yr, 0.45) - 0.004, r = 0.036 * f.lc * (s.contur ? 1.5 : 1);
      g.fillStyle = s.limba[0]; g.strokeStyle = s.buza; g.lineWidth = s.linie * 0.75; g.beginPath(); g.ellipse(x, y - r * 0.35, r * 0.95, r * 1.15, 0.35, Math.PI, Math.PI * 2, false); g.ellipse(x, y - r * 0.35, r * 0.95, r * 1.15, 0.35, 0, Math.PI); g.fill(); g.stroke();
    }
    const p = []; for (let k = 0; k <= 16; k++) { const t = k / 16, u = 1 - t; p.push([u * u * u * xl + 3 * u * u * t * (cx - px) + 3 * u * t * t * (cx + px) + t * t * t * xr, u * u * u * yl + 3 * u * u * t * cs + 3 * u * t * t * cs + t * t * t * yr]); }
    if (f.mus > 0.05) { g.fillStyle = "#fffdf6"; g.strokeStyle = s.buza; g.lineWidth = s.linie * 0.6; g.beginPath(); const mw = W * 0.42, mh = 0.042 * f.mus * (s.contur ? 1.4 : 1); g.moveTo(cx - mw, my); g.lineTo(cx + mw, my); g.lineTo(cx + mw * 0.9, my - mh); g.quadraticCurveTo(cx, my - mh * 1.2, cx - mw * 0.9, my - mh); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(cx, my); g.lineTo(cx, my - mh); g.stroke(); }
    g.fillStyle = s.buza; pana(g, p, (u) => s.linie * (0.55 + 0.6 * Math.sin(u * Math.PI)));
    if (!s.contur) { g.strokeStyle = "rgba(206,92,98," + (0.3 + 0.35 * Math.max(0, f.bot)) + ")"; g.lineWidth = 0.015 + 0.012 * Math.max(0, f.bot); g.beginPath(); g.moveTo(cx - W * 0.42, mix(my, (yl + yr) / 2, 0.2) - 0.031); g.quadraticCurveTo(cx, my - 0.043 - f.bot * 0.01, cx + W * 0.42, mix(my, (yl + yr) / 2, 0.2) - 0.031); g.stroke(); }
  }
  // gropițele de la colțuri, cutele zâmbetului și bărbia strânsă
  for (const [v, x, y, q] of [[f.co0, xl, yl, -1], [f.co1, xr, yr, 1]]) {
    const z = lin(0.25, 0.95, v);
    if (z > 0) { g.strokeStyle = s.riduri + 0.75 * z + ")"; g.lineWidth = s.contur ? 0.016 : 0.0105; g.beginPath(); g.moveTo(x + q * 0.016, y + 0.028 * z + 0.004); g.quadraticCurveTo(x + q * (0.034 + 0.01 * z), y, x + q * 0.014, y - 0.03 * z - 0.004); g.stroke(); }
    const t = lin(0.25, 0.9, -v);
    if (t > 0) { g.strokeStyle = s.riduri + 0.65 * t + ")"; g.lineWidth = s.contur ? 0.015 : 0.0105; g.beginPath(); g.moveTo(x + q * 0.012, y - 0.002); g.quadraticCurveTo(x + q * 0.024, y - 0.02, x + q * 0.016, y - 0.04 * t); g.stroke(); }
  }
  const b = lin(0.3, 1, f.bot);
  if (b > 0) { g.strokeStyle = s.riduri + 0.6 * b + ")"; g.lineWidth = s.contur ? 0.016 : 0.011; g.beginPath(); g.moveTo(cx - W * 0.34, my - 0.082); g.quadraticCurveTo(cx, my - 0.062, cx + W * 0.34, my - 0.082); g.stroke(); }
}

/** Pictează fața `f` pe pânza `g`, de latura `F`, cu înfățișarea `s`. */
export function picteaza(g, F, s, f) {
  const [lx, ly, dx, dy] = s.loc, kx = F / (2 * dx), ky = F / (2 * dy), u = s.u || 1;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, F, F);
  g.setTransform(kx * u, 0, 0, -ky * u, F / 2 - lx * kx, F / 2 + ly * ky);
  const x0 = s.cx || 0, y0 = s.cy || 0, [ox, oy, ow, oh] = s.obraz;
  if (f.pal > 0.02) { const p = g.createLinearGradient(0, y0 + 0.34, 0, y0 - 0.2); p.addColorStop(0, `rgba(120,140,235,${0.55 * f.pal})`); p.addColorStop(1, "rgba(150,170,240,0)"); g.fillStyle = p; g.fillRect(x0 - 0.55, y0 - 0.3, 1.1, 0.75); }
  for (const q of [-1, 1]) { // obrajii
    const x = x0 + q * ox, y = y0 + oy + 0.022 * Math.max(f.pi0, f.pi1), r = g.createRadialGradient(x, y, 0, x, y, ow);
    const a = prins(0.1 + 0.62 * f.rosu) * (1 - 0.8 * f.pal) * (s.rosuK || 1); r.addColorStop(0, `rgba(${s.rosu},${a})`); r.addColorStop(0.5, `rgba(${s.rosu},${a * 0.62})`); r.addColorStop(1, `rgba(${s.rosu},0)`);
    g.save(); g.translate(0, y * (1 - oh / ow)); g.scale(1, oh / ow); g.fillStyle = r; g.beginPath(); g.arc(x, y, ow, 0, 7); g.fill(); g.restore();
    if (s.pistrui) { g.fillStyle = s.pistrui; for (const [a1, b1] of [[-0.035, 0.012], [0.008, 0.026], [0.04, 0.004], [0.004, -0.016]]) { g.beginPath(); g.arc(x + a1 - q * 0.05, y + b1 + 0.02, 0.0062, 0, 7); g.fill(); } }
  }
  if (s.masca) { // masca de supererou se mișcă odată cu sprâncenele
    const u = (i) => [f[`si${i}`] * 0.05, f[`se${i}`] * 0.06], [a0, b0] = u(0), [a1, b1] = u(1), Y = y0 + s.oy;
    g.beginPath(); g.moveTo(x0 - 0.5, Y + 0.16 + b0); g.bezierCurveTo(x0 - 0.36, Y + 0.27 + b0, x0 - 0.16, Y + 0.25 + a0, x0, Y + 0.13 + (a0 + a1) / 2);
    g.bezierCurveTo(x0 + 0.16, Y + 0.25 + a1, x0 + 0.36, Y + 0.27 + b1, x0 + 0.5, Y + 0.16 + b1);
    g.bezierCurveTo(x0 + 0.47, Y - 0.12, x0 + 0.34, Y - 0.27, x0 + 0.17, Y - 0.235); g.bezierCurveTo(x0 + 0.09, Y - 0.22, x0 + 0.05, Y - 0.12, x0, Y - 0.11);
    g.bezierCurveTo(x0 - 0.05, Y - 0.12, x0 - 0.09, Y - 0.22, x0 - 0.17, Y - 0.235); g.bezierCurveTo(x0 - 0.34, Y - 0.27, x0 - 0.47, Y - 0.12, x0 - 0.5, Y + 0.16 + b0); g.closePath();
    const p = g.createLinearGradient(0, Y + 0.3, 0, Y - 0.25); p.addColorStop(0, s.masca[0]); p.addColorStop(1, s.masca[1]); g.fillStyle = p; g.fill(); g.strokeStyle = s.gene; g.lineWidth = s.contur; g.lineJoin = "round"; g.stroke();
  }
  gura(g, s, f); nasul(g, s, f);
  if (!s.ochi3d) { ochi(g, s, f, 0); ochi(g, s, f, 1); } // ochii adevărați (3D) nu se pictează pe față
  spranceana(g, s, f, 0); spranceana(g, s, f, 1);
}

/** O pupilă-inimioară, la încântarea mare: roșie, cu o lucire mică. `sus` = −1 când y crește în sus (fața), 1 când crește în jos (irisul). */
function inimioara(g, x, y, q, sus, a) {
  const Y = (v) => y + v * q * sus;
  g.save(); g.globalAlpha = a;
  g.beginPath(); g.moveTo(x, Y(-0.32));
  g.bezierCurveTo(x + q * 0.14, Y(-0.86), x + q * 1.04, Y(-0.78), x + q * 0.96, Y(-0.12));
  g.bezierCurveTo(x + q * 0.9, Y(0.32), x + q * 0.36, Y(0.6), x, Y(0.96));
  g.bezierCurveTo(x - q * 0.36, Y(0.6), x - q * 0.9, Y(0.32), x - q * 0.96, Y(-0.12));
  g.bezierCurveTo(x - q * 1.04, Y(-0.78), x - q * 0.14, Y(-0.86), x, Y(-0.32));
  g.closePath();
  const p = g.createLinearGradient(x, Y(-0.8), x, Y(0.96)); p.addColorStop(0, "#ff6a9e"); p.addColorStop(1, "#d3124f");
  g.fillStyle = p; g.fill();
  g.globalAlpha = a * 0.9; g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x - q * 0.46, Y(-0.4), q * 0.18, q * 0.11, -0.6, 0, 7); g.fill();
  g.restore();
}

/** Irisul ochilor adevărați: un disc cât pânza, cu pupila, inelul și razele lui; lumina de pe el o pune placa video. */
export function picteazaIrisul(g, F, s, f) {
  const r = F / 2;
  g.setTransform(1, 0, 0, 1, r, r); g.clearRect(-r, -r, F, F);
  const gi = g.createRadialGradient(0, r * 0.42, r * 0.06, 0, 0, r); // lumina intră pe sus și luminează irisul jos
  gi.addColorStop(0, s.iris[2]); gi.addColorStop(0.5, s.iris[1]); gi.addColorStop(0.84, s.iris[1]); gi.addColorStop(1, s.iris[0]);
  g.fillStyle = gi; g.beginPath(); g.arc(0, 0, r * 0.985, 0, 7); g.fill();
  g.globalAlpha = 0.32; g.strokeStyle = s.iris[0]; g.lineWidth = r * 0.035;
  for (let k = 0; k < 26; k++) { const u = k * 0.2417 + 0.13, a = 0.5 + 0.06 * Math.sin(k * 2.3); g.beginPath(); g.moveTo(Math.cos(u) * r * a, Math.sin(u) * r * a); g.lineTo(Math.cos(u) * r * 0.86, Math.sin(u) * r * 0.86); g.stroke(); }
  g.globalAlpha = 0.5; g.strokeStyle = s.iris[2]; g.lineWidth = r * 0.03; // un inel mai deschis, în jurul pupilei
  g.beginPath(); g.arc(0, 0, r * prins(0.5 * f.pup, 0.16, 0.86) * 1.22, 0, 7); g.stroke();
  g.globalAlpha = 1; g.strokeStyle = s.iris[0]; g.lineWidth = r * 0.13; g.beginPath(); g.arc(0, 0, r * 0.92, 0, 7); g.stroke();
  const rp = r * prins(0.5 * f.pup, 0.16, 0.86), ini = prins(f.ini || 0);
  g.fillStyle = s.pupila; g.globalAlpha = 1 - ini; g.beginPath(); g.arc(0, 0, rp * (1 - 0.3 * ini), 0, 7); g.fill(); g.globalAlpha = 1;
  if (ini > 0.02) inimioara(g, 0, 0, rp * (0.62 + 0.62 * ini), 1, ini);
  if (f.stral > 0.05) { // mirare: steluțe în ochi
    const stea = (x, y, q) => { g.beginPath(); for (let k = 0; k < 8; k++) { const u = (k * Math.PI) / 4, d = k % 2 ? q * 0.3 : q; g[k ? "lineTo" : "moveTo"](x + Math.cos(u) * d, y + Math.sin(u) * d); } g.closePath(); g.fill(); };
    const st = f.stral * (1 - 0.55 * ini);
    g.fillStyle = "#fff"; g.globalAlpha = Math.min(1, st * 1.5); stea(r * 0.34, r * 0.3, r * 0.4 * st); stea(-r * 0.3, -r * 0.36, r * 0.3 * st); g.globalAlpha = 1;
  }
}

/** Expresiile. Fiecare scrie numai mușchii care ies din repaus; `a: [st, dr]` = diferit la stânga și la dreapta. */
export const EXPRESII = {
  bine: {},
  atent: { si: 0.22, se: 0.22, ps: 1.06, co: 0.22 },
  zambet: { si: 0.18, se: 0.22, ps: 0.96, pi: 0.36, co: 0.78, lat: 0.3, rosu: 0.4 },
  bucuros: { si: 0.4, se: 0.42, ps: 0.94, pi: 0.5, co: 1, lat: 0.5, desc: 0.62, ds: 1, li: 1, rosu: 0.55, pup: 1.12, mari: 0.25 },
  rade: { si: 0.55, se: 0.35, ps: 0, pi: 1, co: 1, lat: 0.55, desc: 0.95, ds: 1, li: 1, rosu: 0.8, nas: 0.35 },
  ranjet: { si: 0.1, se: 0.45, ps: 0.84, pi: 0.55, co: 1, lat: 0.7, desc: 0.34, ds: 1, dj: 1, cl: 1, rosu: 0.45 },
  incantat: { si: 0.85, se: 0.8, ps: 1.2, pi: 0.18, pup: 1.36, stral: 1, co: 0.85, lat: 0.15, desc: 0.5, ds: 0.9, li: 1, rosu: 0.65, mari: 1 },
  uimit: { si: 1, se: 1, ps: 1.3, pi: 0, pup: 0.92, co: 0, lat: -0.42, desc: 0.78, li: 0.5, mari: 0.75 },
  tresarit: { si: 1, se: 1, ps: 1.42, pi: 0, pup: 0.5, co: -0.15, lat: -0.15, desc: 0.55, dj: 0.4, pal: 0.25, mari: 0.45 },
  frica: { si: 1, se: 0.25, sq: 0.75, ps: 1.32, pi: 0.22, pup: 0.5, co: -0.55, lat: 0.62, desc: 0.4, ds: 1, dj: 1, cl: 1, pal: 0.7, rosu: 0 },
  panica: { si: 1, se: 0.55, sq: 0.5, ps: 1.36, pi: 0.1, pup: 0.46, co: -0.35, lat: 0.35, desc: 0.95, ds: 0.6, dj: 0.7, li: 0.8, pal: 0.45, rosu: 0.1 },
  au: { si: -0.55, se: -0.1, sq: 1, a: { ps: [0, 0.3], pi: [0.95, 0.7] }, co: -0.15, lat: 0.6, desc: 0.36, ds: 1, dj: 1, cl: 1, nas: 1 },
  trist: { si: 0.95, se: -0.45, sq: 0.45, ps: 0.82, pu: -0.5, pi: 0.16, gy: -0.45, pup: 1.2, co: -0.85, lat: -0.1, bot: 0.75, lac: 0.55, rosu: 0.2 },
  necaz: { si: 0.6, se: -0.25, sq: 0.5, ps: 0.66, pu: -0.3, pi: 0.2, gy: -0.3, co: -0.6, lat: 0.15, bot: 0.3 },
  ofteaza: { si: 0.7, se: -0.2, sq: 0.2, ps: 0.12, pi: 0.12, co: -0.25, lat: -0.6, desc: 0.2 },
  cald: { si: 0.5, se: 0.15, ps: 0.92, pi: 0.42, co: 0.82, lat: 0.22, rosu: 0.5, pup: 1.15, mari: 0.3 },
  incurajare: { si: 0.55, se: 0.3, ps: 0.96, pi: 0.4, co: 0.95, lat: 0.35, desc: 0.34, ds: 1, li: 0.8, rosu: 0.5, pup: 1.12 },
  gandeste: { a: { si: [0.75, -0.35], se: [0.85, -0.1], ps: [1.02, 0.78], pi: [0.12, 0.38], co: [0.05, -0.25] }, sq: 0.25, gx: 0.75, gy: 0.75, lat: -0.35, asim: 0.55, bot: 0.25 },
  incordat: { si: -0.55, se: 0.05, sq: 0.6, ps: 0.76, pu: 0.35, pi: 0.4, co: 0.1, lat: -0.15, lc: 1, asim: 0.12 },
  hotarat: { si: -0.8, se: 0.4, sq: 0.55, ps: 0.86, pu: 0.5, pi: 0.34, co: 0.55, lat: 0.15, asim: 0.15, pup: 0.9 },
  indoiala: { a: { si: [0.9, -0.55], se: [0.95, -0.3], ps: [1.08, 0.62], pi: [0.1, 0.5], co: [0.1, -0.3] }, sq: 0.2, lat: -0.1, asim: 0.45 },
  plictisit: { si: -0.12, se: -0.15, ps: 0.46, pi: 0.04, gx: 0.6, gy: 0.35, co: -0.22, lat: -0.05, asim: 0.2 },
  casca: { si: 0.75, se: 0.25, sq: 0.55, ps: 0, pi: 0.72, co: -0.1, lat: -0.28, desc: 1.32, ds: 0.5, dj: 0.3, li: 0.9, lac: 0.6, nas: 0.5 },
  somnoros: { si: 0.35, se: 0, ps: 0.24, pi: 0.06, co: 0.05, lat: -0.1, desc: 0.08 },
  doarme: { si: 0.2, se: 0, ps: 0, pi: 0, co: 0.18, lat: -0.35, desc: 0.2 },
  mandru: { a: { si: [0.1, -0.25], se: [0.7, 0.25], co: [0.6, 1] }, ps: 0.74, pi: 0.46, lat: 0.25, asim: 0.2, rosu: 0.45 },
  cuochiul: { a: { si: [0.35, -0.1], se: [0.5, 0], ps: [1, 0], pi: [0.35, 0.9], co: [0.75, 1] }, lat: 0.3, asim: 0.25, rosu: 0.4, desc: 0.22, ds: 1 },
  asculta: { si: 0.45, se: 0.3, ps: 0, pi: 0.75, co: 0.85, lat: 0.15, rosu: 0.45 },
  usurat: { si: 0.6, se: 0.2, ps: 0, pi: 0.35, co: 0.1, lat: -0.62, desc: 0.24 },
  lesinat: { si: 0.5, se: -0.2, ps: 0.2, pi: 0.05, gy: 1, pup: 0.7, co: -0.4, lat: 0.1, desc: 0.34, li: 1, pal: 0.6, rosu: 0 },
  ametit: { a: { ps: [1.1, 0.7], gx: [0, 0] }, si: 0.6, se: 0.1, gy: 0.5, co: -0.1, lat: 0.1, desc: 0.2, li: 1.6, pal: 0.3 },
  frig: { si: 0.7, se: -0.05, sq: 0.45, ps: 0.72, pi: 0.3, co: -0.2, lat: 0.45, desc: 0.14, ds: 1, dj: 1, cl: 0.7, pal: 0.45, rosu: 0.55 }, // îi clănțăne dinții, fruntea albăstrie, obrajii roșii
};

/** O expresie întreagă, cu toți mușchii, gata de dat arcurilor. */
const gata = {};
export function expresia(nume) {
  if (gata[nume]) return gata[nume];
  const e = EXPRESII[nume], f = { ...REPAUS };
  for (const [k, v] of Object.entries(e)) {
    if (k === "a") for (const [q, [st, dr]] of Object.entries(v)) { if (`${q}0` in f) { f[`${q}0`] = st; f[`${q}1`] = dr; } }
    else if (`${k}0` in f) f[`${k}0`] = f[`${k}1`] = v; else f[k] = v;
  }
  return (gata[nume] = f);
}
