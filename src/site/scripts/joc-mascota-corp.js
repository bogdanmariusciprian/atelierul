// =========================================================
// CORPURILE mascotelor, în 3D: formele lor și motorul WebGL care le desenează. Fără nicio bibliotecă.
//
// FORMELE se descriu prin distanță (un număr negativ înăuntru, pozitiv afară), iar `plasa` le face
// triunghiuri o singură dată, la prima folosire. Așa se pot topi una în alta: obrajii în cap, talpa în
// gheată. Brațele, picioarele și degetele sunt tuburi îndoite chiar de placa video.
//
// LUMINA: `stil` 0 e moale, ca o jucărie (astronautul), 1 e în trepte, cu puncte de tipar și contur de
// cerneală (fulgerul). Fața e o poză pictată la fiecare cadru (joc-mascota-fata.js), lipită pe cap.
// Astronautul primește și lumina lumii în care stă: cerul de sus, podeaua de jos, iar sticla căștii
// oglindește cerul, orizontul și soarele. Cutele, cusăturile și luciul părului se socotesc pe loc,
// subțiri cât un punct al ecranului, ca să nu aibă trepte la nicio mărime (`det`).
//
// ADÂNCIMEA FEȚEI: nasul, părul și rama căștii își aruncă umbra pe față (o hartă a umbrelor, desenată
// întâi din locul luminii), iar adânciturile (ochii, nările, colțurile gurii, sub bărbie) sunt mai
// întunecate, socotite o dată, când se face forma (`cuAdancituri`). Ochii au o lumină care stă pe
// bombeul lor, nu pe desen: se mută când se întoarce capul.
//
// OCHII ADEVĂRAȚI (astronautul): globi în orbite, cu irisul pictat pe ei, sub pleoape groase care alunecă
// peste glob (`ro`: rotirea piesei, făcută înaintea scării) și își aruncă umbra pe albul ochiului. Lumina de
// pe cornee stă unde o aruncă lampa, oriîncotro s-ar uita ochiul (`det` 7; 8 e pielea pleoapelor).
// =========================================================

// ---------- vectori și matrice (pe coloane, ca în WebGL) ----------

export const aduna = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const intre = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const ori = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unu = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export const muta = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const scara = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export const rotX = (u) => { const c = Math.cos(u), s = Math.sin(u); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
export const rotY = (u) => { const c = Math.cos(u), s = Math.sin(u); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
export const rotZ = (u) => { const c = Math.cos(u), s = Math.sin(u); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
/** Din trei axe și un loc. */
export const axe = (x, y, z, o) => [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, o[0], o[1], o[2], 1];
export function inmulteste(...m) {
  return m.reduce((a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  });
}
export const punct = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
export const directie = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
/** Inversa unei matrice de rotație, mutare și scară. */
export function inversa(m) {
  const a = [m[0], m[1], m[2]], b = [m[4], m[5], m[6]], c = [m[8], m[9], m[10]], d = ori(a, cruce(b, c)) || 1e-6;
  const r0 = cruce(b, c).map((x) => x / d), r1 = cruce(c, a).map((x) => x / d), r2 = cruce(a, b).map((x) => x / d), o = [m[12], m[13], m[14]];
  return [r0[0], r1[0], r2[0], 0, r0[1], r1[1], r2[1], 0, r0[2], r1[2], r2[2], 0, -ori(r0, o), -ori(r1, o), -ori(r2, o), 1];
}

// ---------- forme, prin distanță ----------

const prins = (x, a, b) => (x < a ? a : x > b ? b : x);
export const F = {
  elipsoid(x, y, z, a, b, c) {
    const k = Math.hypot(x / a, y / b, z / c);
    return k < 1e-5 ? -Math.min(a, b, c) : (k * (k - 1)) / Math.hypot(x / (a * a), y / (b * b), z / (c * c));
  },
  /** Un bob: de la A la B, cu raza crescând de la ra la rb. */
  bob(x, y, z, A, B, ra, rb = ra) {
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
    const t = prins(((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
    return Math.hypot(x - A[0] - dx * t, y - A[1] - dy * t, z - A[2] - dz * t) - ra - (rb - ra) * t;
  },
  cutie(x, y, z, a, b, c, r) {
    const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r, s = Math.abs(z) - c + r;
    return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r;
  },
  inel: (x, y, z, R, r) => Math.hypot(Math.hypot(x, z) - R, y) - r,
  topit(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; },
  scos(a, b, k) { return -F.topit(-a, b, k); }, // a fără b, cu muchia rotunjită
  /** Distanța până la un contur închis, în plan. */
  contur(x, y, p) {
    let d = 1e9, s = 1;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const ex = p[j][0] - p[i][0], ey = p[j][1] - p[i][1], wx = x - p[i][0], wy = y - p[i][1];
      const t = prins((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t;
      d = Math.min(d, bx * bx + by * by);
      const a = y >= p[i][1], b = y < p[j][1], c = ex * wy > ey * wx;
      if ((a && b && c) || (!a && !b && !c)) s = -s;
    }
    return s * Math.sqrt(d);
  },
};

/** Suprafața unei forme, ca triunghiuri: câte un punct în fiecare căsuță pe unde trece, tras apoi exact pe ea. */
export function plasa(f, [ax, ay, az], [bx, by, bz], n) {
  const h = Math.max(bx - ax, by - ay, bz - az) / n, nx = Math.ceil((bx - ax) / h) + 2, ny = Math.ceil((by - ay) / h) + 2, nz = Math.ceil((bz - az) / h) + 2;
  const val = new Float32Array(nx * ny * nz), nr = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], I = [], E = 1e-3;
  const sx = 1, sy = nx, sz = nx * ny, B = 4, raza = B * h * 0.5 * Math.sqrt(3) * 1.35;
  // Pe bucăți: unde mijlocul e departe de suprafață, nu mai are rost să întreb fiecare punct.
  for (let z0 = 0; z0 < nz; z0 += B) for (let y0 = 0; y0 < ny; y0 += B) for (let x0 = 0; x0 < nx; x0 += B) {
    const c = f(ax + (x0 + (B - 1) / 2) * h, ay + (y0 + (B - 1) / 2) * h, az + (z0 + (B - 1) / 2) * h), departe = Math.abs(c) > raza;
    for (let z = z0; z < Math.min(nz, z0 + B); z++) for (let y = y0; y < Math.min(ny, y0 + B); y++) for (let x = x0; x < Math.min(nx, x0 + B); x++) val[x + y * sy + z * sz] = departe ? c : f(ax + x * h, ay + y * h, az + z * h);
  }
  const colt = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  const panta = (x, y, z) => [f(x + E, y, z) - f(x - E, y, z), f(x, y + E, z) - f(x, y - E, z), f(x, y, z + E) - f(x, y, z - E)];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const o = x + y * sy + z * sz;
    let masca = 0;
    for (let c = 0; c < 8; c++) if (val[o + colt[c]] < 0) masca |= 1 << c;
    if (masca === 0 || masca === 255) continue;
    let px = 0, py = 0, pz = 0, cate = 0;
    for (let a = 0; a < 8; a++) for (const d of [1, 2, 4]) {
      if (a & d) continue;
      const va = val[o + colt[a]], vb = val[o + colt[a | d]];
      if (va < 0 === vb < 0) continue;
      const t = va / (va - vb);
      px += (a & 1) + (d === 1 ? t : 0); py += ((a >> 1) & 1) + (d === 2 ? t : 0); pz += ((a >> 2) & 1) + (d === 4 ? t : 0); cate++;
    }
    let q = [ax + (x + px / cate) * h, ay + (y + py / cate) * h, az + (z + pz / cate) * h];
    for (let pas = 0; pas < 3; pas++) { // pe suprafață
      const g = panta(...q), l = Math.hypot(...g) / (2 * E) || 1, v = prins(f(...q) / l, -h, h);
      q = aduna(q, unu(g), -v);
    }
    nr[o] = P.length / 3;
    P.push(...q); N.push(...unu(panta(...q)));
  }
  const fata = (a, b, c, d, invers) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (invers) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const o = x + y * sy + z * sz, v = val[o] < 0;
    if (v !== val[o + sx] < 0) fata(nr[o - sy - sz], nr[o - sz], nr[o], nr[o - sy], !v);
    if (v !== val[o + sy] < 0) fata(nr[o - sz - sx], nr[o - sx], nr[o], nr[o - sz], !v);
    if (v !== val[o + sz] < 0) fata(nr[o - sx - sy], nr[o - sy], nr[o], nr[o - sx], !v);
  }
  return { P: new Float32Array(P), N: new Float32Array(N), I: new Uint16Array(I) };
}

/** Cât de adâncă e fiecare punct al unei forme (0 = ascuns, 1 = la vedere), scris în lungimea normalei. */
export function cuAdancituri(m, f, pas = 0.012, tare = 7) {
  const { P, N } = m;
  for (let i = 0; i < P.length; i += 3) {
    let ocl = 0, w = 1;
    for (let k = 1; k <= 5; k++) { const h = pas * k; ocl += w * (h - f(P[i] + N[i] * h, P[i + 1] + N[i + 1] * h, P[i + 2] + N[i + 2] * h)); w *= 0.55; }
    const a = prins(1 - ocl * tare, 0.3, 1);
    N[i] *= a; N[i + 1] *= a; N[i + 2] *= a;
  }
  return m;
}

/** Un elipsoid întreg, cu mijlocul în `o`. */
export function sfera(a, b, c, n = 32, o = [0, 0, 0]) {
  const P = [], N = [], I = [], m = Math.round(n * 0.62);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const v = (j / m) * Math.PI, u = (i / n) * Math.PI * 2, d = [Math.sin(v) * Math.sin(u), Math.cos(v), Math.sin(v) * Math.cos(u)], k = j * (n + 1) + i;
    P.push(o[0] + d[0] * a, o[1] + d[1] * b, o[2] + d[2] * c); N.push(...unu([d[0] / a, d[1] / b, d[2] / c]));
    if (i && j) I.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
  }
  return { P: new Float32Array(P), N: new Float32Array(N), I: new Uint16Array(I) };
}

/** O pânză întinsă după `f(s, v)`, cu s și v de la 0 la 1; normalele urmează sensul triunghiurilor, ca să fie fața spre afară. */
export function grila(f, nu, nv) {
  const P = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); const k = j * (nu + 1) + i; if (i && j) I.push(k - nu - 2, k - 1, k, k - nu - 2, k, k - nu - 1); }
  const N = new Float32Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]].map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]), n = cruce(aduna(b, a, -1), aduna(c, a, -1));
    for (const k of [I[t], I[t + 1], I[t + 2]]) { N[k * 3] += n[0]; N[k * 3 + 1] += n[1]; N[k * 3 + 2] += n[2]; }
  }
  for (let k = 0; k < N.length; k += 3) { const n = unu([N[k], N[k + 1], N[k + 2]]); N[k] = n[0]; N[k + 1] = n[1]; N[k + 2] = n[2]; }
  return { P: new Float32Array(P), N, I: new Uint16Array(I) };
}

/** Un inel întins pe o curbă închisă: `curba(u)`, cu u de la 0 la 2π; `sus`: axa inelului; `g`, `h`: grosimea și înălțimea. */
export function inelar(curba, sus, g, h = g, n = 72, m = 14) {
  const P = [], N = [], I = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * Math.PI * 2, c = curba(u), d = unu(aduna(curba(u + 1e-3), curba(u - 1e-3), -1)), a = unu(cruce(d, sus)), b = cruce(a, d);
    for (let j = 0; j <= m; j++) {
      const v = (j / m) * Math.PI * 2, x = Math.cos(v), y = Math.sin(v), k = i * (m + 1) + j;
      P.push(...aduna(aduna(c, a, x * g), b, y * h)); N.push(...unu(aduna(aduna([0, 0, 0], a, x / g), b, y / h)));
      if (i && j) I.push(k - m - 2, k, k - m - 1, k - m - 2, k - 1, k);
    }
  }
  return { P: new Float32Array(P), N: new Float32Array(N), I: new Uint16Array(I) };
}

/** Șuvițe de păr, toate într-o singură formă: patru puncte, lățimea la rădăcină și `afara(p)`, încotro e aerul. */
export function suvite(lista, afara, n = 18, m = 12) {
  const P = [], N = [], I = [], T = [];
  for (const [nr, [A, B, C, D, lat, gros = 0.62]] of lista.entries()) {
    const ton = 0.9 + 0.2 * ((nr * 0.618) % 1), start = P.length / 3, la = (t) => { const u = 1 - t; return [0, 1, 2].map((k) => u * u * u * A[k] + 3 * u * u * t * B[k] + 3 * u * t * t * C[k] + t * t * t * D[k]); };
    const raza = (t) => lat * (0.72 + 0.9 * t * (1 - t)) * Math.sqrt(Math.max(0, 1 - t ** 2.4)) + 0.0012;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) ** 0.85, c = la(t), d = unu(aduna(la(Math.min(1, t + 1e-2)), la(Math.max(0, t - 1e-2)), -1)), b = unu(cruce(d, afara(c))), a = cruce(b, d), r = raza(t), pan = (raza(Math.min(1, t + 0.02)) - raza(Math.max(0, t - 0.02))) / 0.04 / 0.3;
      for (let j = 0; j <= m; j++) {
        const v = (j / m) * Math.PI * 2, x = Math.cos(v), y = Math.sin(v), k = start + i * (m + 1) + j;
        const nn = unu(aduna(aduna(aduna([0, 0, 0], b, x * gros), a, y), d, -pan * 0.5)), ao = (0.5 + 0.5 * Math.min(1, t / 0.45) ** 0.7) * (0.9 + 0.1 * y);
        P.push(...aduna(aduna(c, b, x * r), a, y * r * gros)); N.push(...nn.map((q) => q * ao)); T.push(...d.map((q) => q * ton), x); // rădăcina, în umbră
        if (i && j) I.push(k - m - 2, k, k - m - 1, k - m - 2, k - 1, k);
      }
    }
  }
  return { P: new Float32Array(P), N: new Float32Array(N), I: new Uint16Array(I), T: new Float32Array(T) };
}

/** Fire de păr, subțiri, pe deasupra șuvițelor: fiecare urmează șuvița lui, mutat de-a curmezișul ei, cu vârful
 *  mai scurt ori mai lung decât al ei (vârfurile despicate). `cate`: câte fire pe o șuviță; `noroc` face alegerile la fel de fiecare dată. */
export function fire(lista, afara, cate = 5, noroc = 7) {
  let s = noroc; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const P = [], N = [], I = [], T = [], n = 16, m = 5;
  for (const [A, B, C, D, lat, gros = 0.62] of lista) {
    const la = (t) => { const u = 1 - t; return [0, 1, 2].map((k) => u * u * u * A[k] + 3 * u * u * t * B[k] + 3 * u * t * t * C[k] + t * t * t * D[k]); };
    const raza = (t) => lat * (0.72 + 0.9 * t * (1 - t)) * Math.sqrt(Math.max(0, 1 - Math.min(1, t) ** 2.4)) + 0.0012;
    for (let f = 0; f < cate; f++) {
      const ton = 0.8 + 0.42 * r(), zbura = r() < 0.1, cat = 0.8 + 0.27 * r(), x0 = (r() * 2 - 1) * (zbura ? 1.15 : 0.86), und = 0.12 + 0.2 * r(), faza = r() * 6.3, lung = 1.5 + 2 * r(), grosF = 0.0021 + 0.0016 * r(), start = P.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * cat, tt = Math.min(t, 1), c0 = la(tt), d = unu(aduna(la(Math.min(1, tt + 0.01)), la(Math.max(0, tt - 0.01)), -1));
        const c = t > 1 ? aduna(c0, d, (t - 1) * 0.11) : c0; // dincolo de vârful șuviței, firul merge mai departe
        const b = unu(cruce(d, afara(c))), a = cruce(b, d), rz = Math.max(raza(tt), lat * 0.18);
        const x = Math.max(-1.3, Math.min(1.3, x0 + und * Math.sin(t * lung * Math.PI + faza))), sus = Math.sqrt(Math.max(0, 1 - x * x)) * gros * 0.92 + 0.06 + (zbura ? 1.6 * t * t : 0); // câte unul rebel, ridicat din șuviță
        const o = aduna(aduna(c, b, x * rz), a, sus * rz), g = grosF * (1 - 0.82 * (i / n) ** 1.6);
        for (let j = 0; j <= m; j++) {
          const v = (j / m) * Math.PI * 2, k = start + i * (m + 1) + j, nn = unu(aduna(aduna([0, 0, 0], b, Math.cos(v)), a, Math.sin(v)));
          P.push(...aduna(o, nn, g)); N.push(...nn.map((q) => q * (0.6 + 0.4 * Math.min(1, t / 0.4)))); T.push(...d.map((q) => q * ton), 5);
          if (i && j) I.push(k - m - 2, k, k - m - 1, k - m - 2, k - 1, k);
        }
      }
    }
  }
  return { P: new Float32Array(P), N: new Float32Array(N), I: new Uint16Array(I), T: new Float32Array(T) };
}

/** Tubul tuturor brațelor, picioarelor și degetelor: locul pe lungime (−1…0 și 1…2 sunt capetele rotunde) și unghiul. */
function tubGol(lung = 28, rotund = 22, capat = 7) {
  const s = [];
  for (let i = 0; i <= capat; i++) s.push(-1 + i / capat);
  for (let i = 1; i <= lung; i++) s.push(i / lung);
  for (let i = 1; i <= capat; i++) s.push(1 + i / capat);
  const P = [], I = [];
  s.forEach((t, i) => { for (let j = 0; j <= rotund; j++) { P.push(t, (j / rotund) * Math.PI * 2, 0); if (i && j) { const a = i * (rotund + 1) + j; I.push(a - rotund - 2, a - rotund - 1, a, a - rotund - 2, a, a - 1); } } });
  return { P: new Float32Array(P), N: new Float32Array(P.length), I: new Uint16Array(I) };
}

// ---------- programele plăcii video ----------

const VARF = `
attribute vec3 aP, aN;
uniform mat4 uVP, uM, uM1;
uniform mat3 uRo;
uniform vec3 uS, uB0, uB1, uB2, uB3, uNp;
uniform vec4 uR, uFt, uOb, uSpr;
uniform vec2 uW;
uniform float uC, uTub;
attribute vec4 aT; // la păr: încotro merge șuvița (lungimea e nuanța ei) și locul de-a curmezișul ei
varying vec3 vN, vP, vO;
varying vec4 vT;
varying float vAo;
void main() {
  vec3 p, n, o = aP;
  vAo = 1.; vT = vec4(0.);
  if (uSpr.w > 0.) { // o strălucire: un pătrat întors mereu spre cameră, puțin în fața luminii
    p = uSpr.xyz + vec3(aP.xy * uSpr.w, uSpr.w * .8); n = vec3(0., 0., 1.);
  } else if (uTub > .5) {
    float t = clamp(aP.x, 0., 1.), u = 1. - t, e = aP.x < 0. ? aP.x : aP.x > 1. ? aP.x - 1. : 0.;
    vec3 c = u*u*u*uB0 + 3.*u*u*t*uB1 + 3.*u*t*t*uB2 + t*t*t*uB3;
    vec3 d = 3.*u*u*(uB1 - uB0) + 6.*u*t*(uB2 - uB1) + 3.*t*t*(uB3 - uB2);
    float l = max(length(d), 1e-4); d /= l;
    vec3 b = normalize(uNp), a = normalize(cross(b, d));
    float val = sin(t * uR.w), r = mix(uR.x, uR.y, t) * (1. + uR.z * val);
    float panta = e == 0. ? (uR.y - uR.x + r * uR.z * uR.w * cos(t * uR.w)) / l : 0.;
    vec3 radial = cos(aP.y) * a + sin(aP.y) * b;
    float sn = sin(e * 1.5708), cs = cos(e * 1.5708);
    p = c + d * r * sn + radial * r * cs;
    n = normalize(radial * cs + d * (sn - panta));
    o = vec3(t, aP.y, 0.);
  } else {
    p = (uRo * aP) * uS; n = (uRo * aN) / uS; vAo = min(length(aN), 1.);
    float tl = length(aT.xyz);
    if (tl > 1e-4) vT = vec4(normalize((uM * vec4((uRo * aT.xyz) * uS, 0.)).xyz) * tl, aT.w);
    if (uOb.w > 0.) { // fața: obrajii umflați de zâmbet, falca lăsată
      vec3 a = p - vec3(-uOb.x, uOb.yz), b = p - uOb.xyz;
      p += n * (uFt.x * exp(-uOb.w * dot(a, a)) + uFt.y * exp(-uOb.w * dot(b, b)));
      p.y -= uFt.z * smoothstep(uOb.y + .02, uOb.y - .2, aP.y) * step(0., aP.z + .1);
    }
    vec4 w0 = uM * vec4(p, 1.), n0 = uM * vec4(n, 0.);
    if (uW.y > uW.x) { float k = smoothstep(uW.x, uW.y, p.y); w0 = mix(w0, uM1 * vec4(p, 1.), k); n0 = mix(n0, uM1 * vec4(n, 0.), k); }
    p = w0.xyz; n = normalize(n0.xyz);
  }
  p += n * uC;
  vN = n; vP = p; vO = o;
  gl_Position = uVP * vec4(p, 1.);
  if (uC > 0.) gl_Position.z += .0009 * gl_Position.w; // linia de cerneală, puțin mai în spate: nu se bate cu piesa de sub ea
}`;

const PUNCT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN, vP, vO;
varying vec4 vT;
varying float vAo;
uniform vec3 uC1, uC2, uC3, uR1, uR2, uOchi, uAo, uCs, uCo, uCj; // cerul: sus, la orizont, podeaua
uniform vec3 uHx, uHy; // încotro sunt dreapta și susul capului
uniform vec4 uG, uL, uTz, uTai, uGa, uDet, uOd, uUm; // uOd: cât de deschis e fiecare ochi și unde sunt; uUm: umbrele (da, un punct al hărții, cât de tari)
uniform mat4 uLP;
uniform sampler2D uUmb;
uniform vec2 uGl;      // sticla (1) ori strălucirea (2); lumina proprie
uniform float uC, uStil, uGri, uPunct, uOp, uDoua, uAoT;
uniform sampler2D uT;
/* Cât de lat e un punct al ecranului, măsurat în x. */
float lat1(float x) {
#ifdef DERIV
  return max(fwidth(x), 1e-5);
#else
  return .004;
#endif
}
/* O linie de grosime 2w, la distanța d de ea; mai subțire decât un punct, se face mai ștearsă, nu mai groasă. */
float linie(float d, float w) { float a = lat1(d); return min(1., w / a) * (1. - smoothstep(max(w - a, 0.), w + a, abs(d))); }
/* 1 sub prag, 0 deasupra, cu trecerea cât un punct. */
float sub(float x, float prag) { float a = lat1(x); return 1. - smoothstep(prag - a, prag + a, x); }
/* Cât din lumină ajunge aici (1) ori e oprită de altă piesă (0): douăsprezece priviri pe harta umbrelor, ca marginea să fie moale. */
float lumina(vec3 n) {
  vec4 q = uLP * vec4(vP + n * .004, 1.);
  vec3 s = q.xyz / q.w * .5 + .5;
  if (s.x <= 0. || s.x >= 1. || s.y <= 0. || s.y >= 1. || s.z >= 1.) return 1.;
  float z = s.z - .0015, l = 0.;
  vec2 d[12];
  d[0] = vec2(-.326, -.406); d[1] = vec2(-.840, -.074); d[2] = vec2(-.696, .457); d[3] = vec2(-.203, .621); d[4] = vec2(.962, -.195); d[5] = vec2(.473, -.480);
  d[6] = vec2(.519, .767); d[7] = vec2(.185, -.893); d[8] = vec2(.507, .064); d[9] = vec2(.896, .412); d[10] = vec2(-.322, -.933); d[11] = vec2(-.792, -.598);
  for (int i = 0; i < 12; i++) {
    vec4 e = texture2D(uUmb, s.xy + d[i] * uUm.y * 6.);
    l += step(z, dot(e, vec4(1., 1. / 255., 1. / 65025., 1. / 16581375.)));
  }
  return l / 12.;
}
void main() {
  if (uTai.y > .5 && gl_FragCoord.y < uTai.x) discard; // ce e sub marginea foii
  if (uGl.x > 1.5) { float g = pow(max(0., 1. - length(vO.xy)), 2.4) * uGl.y; gl_FragColor = vec4(uC1 * g, g * .5) * uOp; return; } // strălucirea
  if (uGa.x > 0. && vO.z > 0. && pow(abs(vO.x / uGa.x), uGa.w) + pow(abs((vO.y - uGa.z) / uGa.y), uGa.w) < 1.) discard; // deschiderea căștii
  if (uC > 0.) { vec3 c = uC2; gl_FragColor = vec4(mix(c, vec3(dot(c, vec3(.33))), uGri), 1.) * uOp; return; }
  vec3 N = normalize(vN), E = normalize(uOchi - vP), L = normalize(vec3(-.56, .74, .5)), H = normalize(L + E);
  if (uDet.x > 7.5 && uDet.x < 8.5) { // pleoapa se pierde în pielea feței: departe de margine, lumina o vede ca pe obraz
    float sg = vO.y >= 0. ? 1. : -1., b = atan(abs(vO.y), vO.z);
    N = normalize(mix(N, normalize(cross(uHx, uHy) + uHy * (sg > 0. ? .2 : .12)), smoothstep(sg > 0. ? .5 : .2, sg > 0. ? 1.3 : .7, b) * (sg > 0. ? .8 : .97)));
  }
  float nl = dot(N, L), ne = max(dot(N, E), 0.), fr = 1. - ne;
  if (uGl.x > .5) { // sticla: marginea prinde lumină, iar sus-stânga trece o dungă de lumină, ca pe un glob
    float r = length(N.xy), u = atan(N.y, N.x) - 2.42, lat = .062 * sqrt(max(0., 1. - u * u / .4)), ar = lat1(r);
    float dd = length(N.xy - vec2(-.13, .7));
    float fer = (1. - smoothstep(lat * .55, lat + ar, abs(r - .7))) * step(.001, lat) * .5 + sub(dd, .028) * .5;
    float arc = (1. - smoothstep(0., .035 + ar, abs(r - .84))) * smoothstep(.1, .9, dot(normalize(N.xy + 1e-4), normalize(vec2(.8, -.55)))) * .55;
    float m = pow(fr, 3.2) * .55;
    vec3 c = vec3(1.) * (fer + arc) + mix(uR1, uR2, smoothstep(-.08, .08, N.x)) * m;
    float a = clamp(fer + arc * .8 + m * .5, 0., 1.);
    if (uCs.x + uCs.y + uCs.z > 0.) { // ce se oglindește în ea: cerul, orizontul cu soarele, podeaua
      vec3 R = reflect(-E, N);
      float hy = R.y + .72, ah = lat1(hy); // orizontul cade jos, spre marginea sticlei
      vec3 cer = mix(uCo, uCs, smoothstep(0., .9, hy)), jos = mix(uCj, uCo, exp(hy * 7.) * .4);
      vec3 env = mix(jos, cer, smoothstep(-ah, ah, hy)) + mix(uCo, vec3(1.), .5) * linie(hy, .012) * .7 * smoothstep(.25, .7, fr);
      float k = .012 + .65 * pow(fr, 3.); // la mijloc, sticla e aproape curată: fața se vede
      c += env * k * (1. - a); a += k * (1. - a);
    }
    gl_FragColor = vec4(min(c, vec3(1.)) * uOp, a * uOp); return;
  }
  vec3 b = uC1;
  float pg = 0.;
  if (uG.z > 0.) { pg = smoothstep(uG.x, uG.y, uG.w > .5 ? vO.x : vO.y) * uG.z; b = mix(b, uC3, pg); }
  vec3 um = uC2;
  if (uDoua > .5 && !gl_FrontFacing) { N = -N; nl = dot(N, L); ne = max(dot(N, E), 0.); fr = 1. - ne; b = uC3; um = uC3 * .62; }
  float lum, sp = pow(max(dot(N, H), 0.), uL.x) * uL.y, tip = uDet.x, umbr = 1.;
  bool piele = (tip > 5.5 && tip < 6.5) || (tip > 7.5 && tip < 8.5), ochi = tip > 6.5 && tip < 7.5;
  vec3 c;
  if (uStil < .5) {
    lum = (piele ? smoothstep(-.12, .9, nl) : smoothstep(-.42, .74, nl)) * mix(.78, 1., smoothstep(-1., .15, N.y)); // pielea: lumina cade mai repede, ca forma feței să se vadă
    lum *= mix(.3, 1., vAo); // adânciturile
    if (uUm.x > .5) { umbr = mix(1., lumina(N), uUm.w); lum *= umbr; } // umbrele aruncate de nas, păr, ramă, pleoape
    lum *= 1. - uAoT * smoothstep(.86, .55, length(vP - uAo)); // capul face umbră pe trunchi
    lum *= mix(.84, 1., smoothstep(.0, .13, vP.y)); // lângă podea, ceva mai întuneric
    float cuta = 0., luc = 0.;
    if (tip > .5 && tip < 1.5) { // brațe, picioare: cutele de la cot și genunchi, umbra de la rădăcină, o cusătură
      float t = vO.x, w = exp(-pow((t - uDet.y) / .11, 2.)), f = sin(t * 66. + sin(vO.y * 3.) * 1.3);
      cuta = smoothstep(.45, 1., f) * w * .2 + .28 * (1. - smoothstep(0., .1, t));
      luc = smoothstep(-.35, -.95, f) * w * .07;
      if (uDet.z > 0.) cuta += .3 * linie(t - uDet.z, .006);
    } else if (tip > 1.5 && tip < 2.5) { // trunchiul: fermoarul și cusăturile din lateral
      vec3 q = vO; float fata = smoothstep(.02, .07, q.z);
      cuta = .38 * linie(q.x, .0026) * fata * step(.085, q.y) * step(q.y, .3);
      cuta += .26 * linie(abs(q.x) - .13 + .06 * (q.y - .2), .0024) * smoothstep(-.06, -.01, q.z) * step(.05, q.y) * step(q.y, .43);
    } else if (tip < 3.5) { // casca: dunga de pe creștet
      cuta = .26 * linie(vO.x, .0032) * step(.3, vO.y) * step(vO.z, .24);
    } else if (tip < 4.5) { // rucsacul: trei guri de aer
      vec3 q = vO; float v = step(abs(q.x), .085) * smoothstep(-.035, -.05, q.z);
      cuta = .34 * v * max(max(linie(q.y + .05, .0055), linie(q.y + .09, .0055)), linie(q.y + .13, .0055));
    }
    if (ochi) lum = mix(lum, 1., .3) * mix(.48, 1., smoothstep(.97, .4, length(vO.xy))); // ochiul: albul se întunecă spre orbită
    lum *= 1. - cuta;
    c = mix(um, b, lum) + b * luc;
    c += uCs * .07 * smoothstep(.2, 1., N.y) + uCj * .14 * smoothstep(-.05, -.9, N.y); // cerul de sus, podeaua de jos
    c += uR1 * pow(fr, 2.6) * smoothstep(-.15, .8, dot(N, normalize(vec3(-.95, -.05, -.25)))) * uL.z;
    c += uR2 * pow(fr, 2.6) * smoothstep(-.15, .8, dot(N, normalize(vec3(.95, .1, -.25)))) * uL.z;
    c += vec3(1.) * sp * max(0., 1. - cuta * 2.);
    if (tip > 4.5 && tip < 5.5) {
      if (dot(vT.xyz, vT.xyz) > 1e-8) { // părul, fir cu fir: dungi de-a lungul șuviței și două luciuri care curg pe ea (ca la părul adevărat)
        vec3 T = normalize(vT.xyz);
        float fir = 1., ton = length(vT.xyz); // fiecare șuviță și fiecare fir, cu nuanța lui
        if (vT.w < 1.5) { // pe șuviță, fire de grosimi diferite; cele mai subțiri decât un punct se topesc într-o umbră
          float g1 = sin(vT.w * 23. + sin(vO.y * 29. + vO.x * 17.) * .45 + ton * 40.), g2 = sin(vT.w * 61. + ton * 90.), s1 = 1., s2 = 1.;
#ifdef DERIV
          float fw = fwidth(vT.w); s1 = smoothstep(.5, .2, fw * 3.66); s2 = smoothstep(.5, .2, fw * 9.7);
#endif
          fir = .5 + .32 * g1 * s1 + .18 * g2 * s2;
        }
        vec3 T1 = normalize(T - N * .1), T2 = normalize(T + N * .24);
        float d1 = dot(T1, H), d2 = dot(T2, H), vede = smoothstep(-.15, .35, nl) * umbr;
        float s1 = pow(sqrt(max(0., 1. - d1 * d1)), 70.), s2 = pow(sqrt(max(0., 1. - d2 * d2)), 22.);
        c *= mix(.8, 1.04, fir) * ton;
        c += mix(b * 1.8, vec3(1.), .5) * s1 * .2 * vede * (.25 + .75 * fir) + mix(b, vec3(1., .55, .85), .55) * s2 * .2 * vede * fir; // luciul, rupt fir cu fir: de departe nu albește părul
      } else { // un inel de lumină, rupt de șuvițe
        float inel = exp(-pow((N.y - .5) / .13, 2.)) * smoothstep(.25, .75, ne) * (.6 + .4 * sin(vO.x * 150. + vO.z * 60.));
        c += mix(b, vec3(1.), .55) * inel * .45;
      }
    }
    if (piele) { // pielea: lumina trece puțin prin ea, caldă, la marginea umbrei
      c += vec3(.26, .05, .02) * smoothstep(.05, .42, lum) * smoothstep(.85, .42, lum) * pg * .45;
    }
  } else {
    float umbra = smoothstep(.02, -.04, nl - .05), semi = smoothstep(.5, .1, nl);
    vec2 g = mat2(.866, .5, -.5, .866) * gl_FragCoord.xy / uPunct;
    float p = smoothstep(.08, -.08, length(fract(g) - .5) - .52 * semi);
    c = mix(b, mix(b, um, .55), p * (1. - umbra));
    c = mix(c, um, umbra);
    c = mix(c, vec3(1.), smoothstep(.45, .55, sp) * .85);
    c = mix(c, uR1, smoothstep(.62, .7, fr) * smoothstep(.2, .35, dot(N, normalize(vec3(.9, .1, -.1)))) * uL.z);
    lum = 1. - .35 * umbra;
  }
  c = mix(c, uC1, uGl.y);
  if (tip > 5.5 && tip < 6.5 && uStil < .5) c = mix(c, um * .62, smoothstep(.12, .0, vO.z) * smoothstep(-.1, -.2, vO.y) * .8); // umbra fălcii pe gât
  if (uTz.z > 0.) {
    vec2 t = (vO.xy - uTz.xy) / uTz.zw * .5 + .5;
    if (vO.z > 0. && t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) { vec4 d = texture2D(uT, t); c = c * (1. - d.a) + d.rgb * mix(1., lum, ochi ? .9 : .3); }
  }
  if (ochi) { // pe cornee, lumina lămpii stă pe loc oriîncotro s-ar uita ochiul; a doua, mică, vine din dreapta
    vec2 q = (vO.xy - uTz.xy) / max(uTz.zw, vec2(.01)); // corneea se bombează peste iris: lumina ajunge pe el
    vec3 Nc = normalize(N + (uHx * q.x + uHy * q.y) * 1. * smoothstep(1.25, .75, length(q)));
    vec3 h2 = normalize(normalize(vec3(.75, -.12, .65)) + E);
    float a1 = smoothstep(.962, .972, dot(Nc, H)), a2 = smoothstep(.987, .992, dot(Nc, h2));
    c = mix(c, vec3(1.), max(a1 * mix(.55, 1., umbr), a2 * .7));
  }
  if (uOd.x + uOd.y > 0.) { // ochii: o lumină mică, pe bombeul lor, care se mută când se întoarce capul
    for (int i = 0; i < 2; i++) {
      float sg = i == 0 ? -1. : 1., des = i == 0 ? uOd.x : uOd.y;
      vec2 e = (vO.xy - vec2(sg * uOd.z, uOd.w)) / vec2(.064, .05);
      float r2 = dot(e, e);
      vec3 nb = normalize(N + (uHx * e.x + uHy * e.y) * .6);
      float g = pow(max(dot(nb, H), 0.), 140.) * (1. - smoothstep(.55, 1., r2)) * des;
      c += vec3(1.) * min(g * 1.6, 1.);
    }
  }
  c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.72, .7, .8), uGri);
  gl_FragColor = vec4(c, 1.) * uOp;
}`;

/* Harta umbrelor: cât de departe de lumină e fiecare punct, scris în cele patru culori ale unui punct. */
const ADANC = `
precision highp float;
varying vec3 vN, vP, vO;
varying float vAo;
uniform vec4 uGa;
void main() {
  if (uGa.x > 0. && vO.z > 0. && pow(abs(vO.x / uGa.x), uGa.w) + pow(abs((vO.y - uGa.z) / uGa.y), uGa.w) < 1.) discard;
  vec4 e = fract(vec4(1., 255., 65025., 16581375.) * gl_FragCoord.z);
  gl_FragColor = e - e.yzww * vec4(1. / 255., 1. / 255., 1. / 255., 0.);
}`;

const ALB = [1, 1, 1], I3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
/** Matricea de rotire (3 × 3) dintr-una întreagă. */
export const rot3 = (m) => new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]);
export const culoare = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

/** Placa video a unei mascote. `marime(w, h)`: pânza, în puncte; `incepe(...)`, apoi câte un `deseneaza` de piesă. */
export function faMotorul(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const derivate = !!gl.getExtension("OES_standard_derivatives"), PATRAT = { P: new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), N: new Float32Array(12), I: new Uint16Array([0, 1, 2, 0, 2, 3]) };
  const compileaza = (fel, sursa) => { const s = gl.createShader(fel); gl.shaderSource(s, sursa); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = (punct) => {
    const pr = gl.createProgram();
    gl.attachShader(pr, compileaza(gl.VERTEX_SHADER, VARF)); gl.attachShader(pr, compileaza(gl.FRAGMENT_SHADER, punct));
    gl.bindAttribLocation(pr, 0, "aP"); gl.bindAttribLocation(pr, 1, "aN"); gl.bindAttribLocation(pr, 2, "aT");
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(pr, i); u[x.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(pr, x.name); }
    return { pr, u };
  };
  // Harta umbrelor cere numere fine în fiecare punct; fără ele, fața rămâne fără umbre aruncate.
  const fin = (gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision || 0) >= 16;
  let pr, u, tub, poze, tampoane, P1, P2, umb = null;
  const porneste = () => {
    P1 = program((derivate ? "#extension GL_OES_standard_derivatives : enable\n#define DERIV 1\n" : "") + PUNCT);
    P2 = null; umb = null;
    if (fin) try { P2 = program(ADANC); } catch (e) { console.warn("umbre:", e.message); }
    pr = P1.pr; u = P1.u;
    gl.useProgram(pr);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.uniform1i(u.uT, 0); gl.uniform1i(u.uUmb, 1);
    tampoane = new Map(); poze = new Map();
    tub = tubGol.gata ||= tubGol();
  };
  /* Pânza pe care se desenează harta umbrelor, de `L` × `L` puncte. */
  const hartaUmbrelor = (L) => {
    if (umb?.L === L) return umb;
    if (umb) { gl.deleteFramebuffer(umb.fb); gl.deleteTexture(umb.tx); gl.deleteRenderbuffer(umb.rb); }
    const tx = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, L, L, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, L, L);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    const bun = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
    umb = bun ? { L, tx, fb, rb } : null;
    if (!bun) P2 = null;
    return umb;
  };
  porneste();
  let pierdut = false;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); pierdut = true; });
  canvas.addEventListener("webglcontextrestored", () => { porneste(); pierdut = false; });

  const incarca = (m) => {
    let t = tampoane.get(m);
    if (!t) { t = { p: gl.createBuffer(), n: gl.createBuffer(), i: gl.createBuffer(), cate: m.I.length, nou: true }; tampoane.set(m, t); }
    gl.bindBuffer(gl.ARRAY_BUFFER, t.p); if (t.nou || m.viu) gl.bufferData(gl.ARRAY_BUFFER, m.P, m.viu ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, t.n); if (t.nou || m.viu) gl.bufferData(gl.ARRAY_BUFFER, m.N, m.viu ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    if (m.T) { // tangenta, numai la păr
      t.t ||= gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, t.t); if (t.nou) gl.bufferData(gl.ARRAY_BUFFER, m.T, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    } else { gl.disableVertexAttribArray(2); gl.vertexAttrib4f(2, 0, 0, 0, 0); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, t.i); if (t.nou) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.STATIC_DRAW);
    t.nou = false;
    return t.cate;
  };
  const ID = muta(0, 0, 0), Z3 = [0, 0, 0], Z4 = [0, 0, 0, 0];
  let grosime = 0, cerneala = [0, 0, 0], taiat = null, inUmbra = false, LP = null, cuUmbre = false, umbraAcum = false, latPanza = [1, 1];

  return {
    gl,
    get pierdut() { return pierdut; },
    marime(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } latPanza = [w, h]; gl.viewport(0, 0, w, h); },
    /** Poate desena umbre aruncate? */
    get umbre() { return !!P2; },
    /** Harta umbrelor, din locul luminii `L` (încotro e ea), în jurul punctului `o`, pe o rază `r`. Apoi `deseneaza` numai ce aruncă umbră. */
    incepeUmbra({ L, o, r, latime = 1024 }) {
      umbraAcum = false;
      const h = P2 && hartaUmbrelor(latime);
      if (!h) return false;
      const z = unu(L), x = unu(cruce([0, 1, 0], z)), y = cruce(z, x), V = inversa(axe(x, y, z, aduna(o, z, 2))), n = 2 - r * 1.6, f = 2 + r * 1.6;
      LP = inmulteste([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1], V);
      gl.bindFramebuffer(gl.FRAMEBUFFER, h.fb); gl.viewport(0, 0, h.L, h.L);
      gl.clearColor(1, 1, 1, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(P2.pr); u = P2.u; gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.uniformMatrix4fv(u.uVP, false, LP);
      inUmbra = true;
      return true;
    },
    gataUmbra() {
      if (!inUmbra) return;
      inUmbra = false; umbraAcum = true;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, latPanza[0], latPanza[1]);
      gl.useProgram(P1.pr); u = P1.u; gl.enable(gl.BLEND); gl.enable(gl.CULL_FACE);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, umb.tx); gl.activeTexture(gl.TEXTURE0);
      gl.uniformMatrix4fv(u.uLP, false, LP); gl.uniform4f(u.uUm, 0, 1 / umb.L, 0, 0);
    },
    /** Un cadru nou. `vp`: camera; `contur`: grosimea liniei de cerneală, în unitățile corpului; `taie`: de la ce înălțime în jos nu se vede, în punctele pânzei; `cer`: [sus, orizont, podea], lumina lumii din jur. */
    incepe({ vp, ochi, stil, contur, tus, rim1, rim2, gri = 0, punct: pt = 5, ao = [0, -9, 0], taie = null, opac = 1, cer = null }) {
      if (inUmbra) this.gataUmbra();
      cuUmbre = umbraAcum; umbraAcum = false;
      if (!cuUmbre && umb) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); } // fără hartă în cadrul ăsta: nimic nu se leagă de ea
      gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uOchi, ochi); gl.uniform1f(u.uStil, stil);
      gl.uniform3fv(u.uCs, cer ? cer[0] : Z3); gl.uniform3fv(u.uCo, cer ? cer[1] : Z3); gl.uniform3fv(u.uCj, cer ? cer[2] : Z3);
      gl.uniform3fv(u.uR1, rim1); gl.uniform3fv(u.uR2, rim2); gl.uniform1f(u.uGri, gri); gl.uniform1f(u.uPunct, pt); gl.uniform3fv(u.uAo, ao);
      gl.uniform1f(u.uOp, opac);
      grosime = contur; cerneala = tus; taiat = taie;
    },
    /** O piesă: `m` formă ori `t` tub [4 puncte, normala planului, razele]; `M` locul, `s` scara, `c` culorile [plină, umbră, a doua].
     *  `det`: [fel, …] cutele și cusăturile (1 braț/picior, 2 trunchi, 3 cască, 4 rucsac, 5 păr, 6 piele). `spr`: o strălucire, cu mijlocul acolo și raza `raza`.
     *  `arunca`: își aruncă umbra pe față; `primeste`: [cât de tare] umbrele aruncate o ating; `ochii`: {x, y, des} pentru lumina de pe ochi. */
    deseneaza({ m, t, M = ID, M1 = null, W = null, s = ALB, c, grad = null, luciu = [40, 0.25, 0.5], contur = 1, tus = null, poza = null, fata = null, sticla = false, lumina = 0, transp = 1, peste = false, doua = false, umbrit = 0, gaura = null, dosul = false, det = null, spr = null, raza = 0, arunca = false, primeste = 0, ochii = null, ro = null }) {
      if (inUmbra && !arunca) return;
      if (spr) { contur = 0; m = PATRAT; t = null; }
      const cate = incarca(m || tub);
      if (inUmbra) { // în harta umbrelor: numai locul, fără culori
        gl.uniform4f(u.uSpr, 0, 0, 0, 0); gl.uniform1f(u.uTub, t ? 1 : 0); gl.uniform1f(u.uC, 0);
        if (t) { gl.uniform3fv(u.uB0, t[0]); gl.uniform3fv(u.uB1, t[1]); gl.uniform3fv(u.uB2, t[2]); gl.uniform3fv(u.uB3, t[3]); gl.uniform3fv(u.uNp, t[4]); gl.uniform4fv(u.uR, t[5]); }
        else { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uS, s); gl.uniform2fv(u.uW, W || [0, 0]); if (W) gl.uniformMatrix4fv(u.uM1, false, M1); gl.uniform4fv(u.uFt, fata || Z4); gl.uniform4fv(u.uOb, fata ? fata.loc : Z4); }
        gl.uniform4fv(u.uGa, gaura || Z4); gl.uniformMatrix3fv(u.uRo, false, ro || I3);
        gl.drawElements(gl.TRIANGLES, cate, gl.UNSIGNED_SHORT, 0);
        return;
      }
      gl.uniform4f(u.uUm, cuUmbre && primeste ? 1 : 0, umb ? 1 / umb.L : 0, 0, primeste || 0);
      if (ochii) { gl.uniform3fv(u.uHx, ochii.x); gl.uniform3fv(u.uHy, ochii.y); gl.uniform4fv(u.uOd, ochii.des); } else gl.uniform4fv(u.uOd, Z4);
      gl.uniform4f(u.uSpr, spr ? spr[0] : 0, spr ? spr[1] : 0, spr ? spr[2] : 0, spr ? raza : 0); gl.uniform4fv(u.uDet, det || Z4);
      gl.uniform1f(u.uTub, t ? 1 : 0); gl.uniformMatrix3fv(u.uRo, false, ro || I3);
      if (t) { gl.uniform3fv(u.uB0, t[0]); gl.uniform3fv(u.uB1, t[1]); gl.uniform3fv(u.uB2, t[2]); gl.uniform3fv(u.uB3, t[3]); gl.uniform3fv(u.uNp, t[4]); gl.uniform4fv(u.uR, t[5]); }
      else { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3fv(u.uS, s); gl.uniform2fv(u.uW, W || [0, 0]); if (W) gl.uniformMatrix4fv(u.uM1, false, M1); gl.uniform4fv(u.uFt, fata || [0, 0, 0, 0]); gl.uniform4fv(u.uOb, fata ? fata.loc : [0, 0, 0, 0]); }
      gl.uniform4f(u.uTai, taiat ?? 0, taiat == null || peste ? 0 : 1, 0, 0); // mâinile de pe margine nu se taie
      if (contur && grosime && !sticla && !dosul) {
        gl.cullFace(gl.FRONT); gl.uniform1f(u.uC, grosime * contur); gl.uniform3fv(u.uC2, tus || cerneala);
        gl.drawElements(gl.TRIANGLES, cate, gl.UNSIGNED_SHORT, 0);
        gl.cullFace(gl.BACK);
      }
      gl.uniform1f(u.uC, 0); gl.uniform3fv(u.uC1, c[0]); gl.uniform3fv(u.uC2, c[1] || c[0]); gl.uniform3fv(u.uC3, c[2] || c[0]);
      gl.uniform4fv(u.uG, grad || [0, 0, 0, 0]); gl.uniform4f(u.uL, luciu[0], luciu[1], luciu[2] ?? 0.5, 0);
      gl.uniform2f(u.uGl, spr ? 2 : sticla ? 1 : 0, lumina); gl.uniform1f(u.uAoT, umbrit); gl.uniform4fv(u.uGa, gaura || [0, 0, 0, 0]); gl.uniform1f(u.uOp, transp);
      if (poza) {
        let tx = poze.get(poza.canvas);
        gl.activeTexture(gl.TEXTURE0);
        if (!tx) {
          tx = gl.createTexture(); poze.set(poza.canvas, tx); gl.bindTexture(gl.TEXTURE_2D, tx);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          poza.noua = true;
        } else gl.bindTexture(gl.TEXTURE_2D, tx);
        if (poza.noua) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, poza.canvas); gl.generateMipmap(gl.TEXTURE_2D); poza.noua = false; }
        gl.uniform4fv(u.uTz, poza.loc);
      } else gl.uniform4f(u.uTz, 0, 0, 0, 0);
      if (sticla || spr || transp < 1) gl.depthMask(false);
      gl.uniform1f(u.uDoua, doua ? 1 : 0);
      if (doua) gl.disable(gl.CULL_FACE); else if (dosul) gl.cullFace(gl.FRONT);
      gl.drawElements(gl.TRIANGLES, cate, gl.UNSIGNED_SHORT, 0);
      if (doua) gl.enable(gl.CULL_FACE); else if (dosul) gl.cullFace(gl.BACK);
      gl.depthMask(true);
    },
    inchide() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
