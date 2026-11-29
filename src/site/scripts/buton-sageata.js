/* „Vezi lecțiile” (bannerul de pe Acasă): când treci cu mouse-ul, butonul se preface într-o
   panglică-săgeată cu „Către lecții” scris pe ea. Când pleci cu mouse-ul, totul se întoarce,
   prin aceleași stări, înapoi.

   Cum se face:
   1. Prefacerea (magia): conturul butonului curge în conturul unei benzi drepte, din aceleași
      12 bucăți curbe; culorile trec în mentă și lavandă. Literele „Vezi lecțiile” se strâng
      într-un punct luminos care explodează, iar din el zboară „Către lecții”.
   2. De aici, panglica e o foaie adevărată și se mișcă după legile ei:
      - nu se întinde: orice formă e aceeași foaie, îndoită ori pliată, cu aceeași lungime;
      - se îndoaie doar în jurul unor linii drepte puse de-a curmezișul (generatoarele), deci
        lumina e aceeași pe fiecare astfel de linie și se schimbă doar în lungul benzii;
      - vârful stă pliat în spatele benzii și se rotește în afară în jurul liniei de pliu,
        apoi se desfac și aripile lui; capătul din stânga se rulează pe sub bandă: linia de
        pliu înaintează pe bandă, iar ce trece de ea iese dedesubt, oglindit, ca o coadă;
      - lumina vine de sus din stânga: fiecare fâșie e luminată după cât e de întoarsă spre
        ea, are un luciu de satin, iar dosul e mai mat și mai închis; banda își lasă umbra pe
        coadă;
      - mișcările pornesc încet, trec puțin de capăt și revin ca un resort amortizat; părțile
        mari se mișcă mai lent, cele mici mai repede; o undă trece prin bandă și se stinge.

   Fără JavaScript ori pentru cine a cerut mișcare redusă, butonul rămâne cum e. */

const NS = "http://www.w3.org/2000/svg";
const lerp = (a, b, t) => a + (b - a) * t;
const strans = (v) => Math.max(0, Math.min(1, v));
const fereastra = (p, a, b) => strans((p - a) / (b - a));
const lin = (t) => t * t * (3 - 2 * t);
// ajunge puțin mai departe și revine, ca un lucru viu, nu ca un mecanism
const cuElan = (t) => { const c = 1.35, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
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
// conturul benzii drepte în care se preface butonul (capătul din stânga tăiat în V)
function conturBanda(G) {
  const P = (u, v) => [G.x0 + u, G.yc + v];
  const a = G.uE, b = G.Lb, s = -G.H / 2, j = G.H / 2, d = Math.min(6, (b - a) * 0.05), m = (a + b) / 2;
  const V = P(a + G.nd, 0);
  return [
    drept(V, P(a, s)), drept(P(a, s), P(a + d, s)), drept(P(a + d, s), P(m, s)), drept(P(m, s), P(b - d, s)),
    drept(P(b - d, s), P(b, s)), drept(P(b, s), P(b, 0)), drept(P(b, 0), P(b, j)), drept(P(b, j), P(b - d, j)),
    drept(P(b - d, j), P(m, j)), drept(P(m, j), P(a + d, j)), drept(P(a + d, j), P(a, j)), drept(P(a, j), V),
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
const SEMI = norm([LUM[0], LUM[1], LUM[2] + 1]);   // la jumătate între lumină și privire (luciul)
const RECE = [62, 140, 118];   // spre ce se trage dosul (mentă umbrită)

// culoarea materialului e lipită de foaie: depinde doar de locul de pe ea (t: 0 coada, 1 vârful)
const material = (t) => {
  let i = 1;
  while (i < PANGLICA.length - 1 && t > PANGLICA[i][0]) i++;
  const [o0, a] = PANGLICA[i - 1], [o1, b] = PANGLICA[i], o = lin(strans((t - o0) / (o1 - o0)));
  return [0, 1, 2].map((k) => lerp(a[k], b[k], o));
};
// cât de luminată e o fâșie: n e normala feței de deasupra; dacă e întoarsă, se vede dosul
const lumineaza = (c, n) => {
  if (n[2] >= 0) {
    const dif = Math.max(0, dot3(n, LUM)), luciu = Math.pow(Math.max(0, dot3(n, SEMI)), 22) * 0.2;
    const k = 0.8 + 0.2 * dif;
    return c.map((x) => Math.min(255, x * k + 255 * luciu));
  }
  // dosul: același material, mat (fără luciu), mai închis și puțin mai rece
  const dif = Math.max(0, -dot3(n, LUM)), k = 0.86 * (0.8 + 0.2 * dif);
  return c.map((x, i) => Math.min(255, lerp(x, RECE[i], 0.22) * k));
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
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

  // deasupra ei: punctul cosmic, literele noi și scânteile
  const svg = el("svg", { class: "magie__fundal", "aria-hidden": "true", focusable: "false" });
  const defs = el("defs", {}, svg);
  const raza = el("radialGradient", { id: `${id}a` }, defs);
  [["0", "#fff", "1"], ["0.35", "#e6fbf2", "0.85"], ["1", "#8fdcbf", "0"]].forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, raza));
  const aura = el("circle", { fill: `url(#${id}a)`, r: "0" }, svg);
  const unda = el("circle", { fill: "none", stroke: "#fff", r: "0" }, svg);
  const miez = el("circle", { fill: "#fff", r: "0" }, svg);
  // „Către lecții”: fiecare literă a ei, groasă, albă, cu o grosime în relief dedesubt;
  // textul întreg (ascuns) e doar ca să se măsoare unde stă fiecare literă
  const scris = el("g", {}, svg);
  const masura = el("text", { "text-anchor": "middle", "dominant-baseline": "central", visibility: "hidden" }, scris);
  masura.textContent = SCRIS.text;
  let noi = [];      // { g, relief: [text...], x, rot, intarz }
  const scantei = [0, 1, 2, 3, 4, 5].map(() => el("path", { fill: "#fff" }, svg));
  btn.prepend(svg);
  btn.prepend(panza);
  btn.classList.add("btn--magie-gata");

  let w = 0, h = 0, A = null, B = null, G = null, mx = 0, my = 0, varfFinal = [0, 0];
  let GX = 0, GY = 0, dpr = 1, raza0 = 10;

  /* Panglica, în coordonatele ei: u în lungul benzii (0 = mijlocul pliului din stânga), v de-a
     curmezișul (în jos). Totul se măsoară din mărimea butonului. */
  const geometrie = () => {
    const H = 0.62 * h, l = norm([-1.42, 0.91]);     // l: direcția pliului din stânga
    const g = {
      H, yc: 0.42 * h, x0: 0.05 * w, Lb: 0.63 * w, Lh: 0.42 * w, Hh: 1.24 * h, nd: 0.34 * H, uE: -0.9 * h,
      l, nf: [l[1], -l[0]],                            // nf: perpendiculara pe pliu, spre bandă
      alfaF: -Math.atan2(0.1 * h, 0.68 * w),           // cât se înclină, în sus spre vârf
    };
    g.oT = (-l[0] * H) / (2 * l[1]);                   // cât e de pieziș pliul, pe jumătate de lățime
    g.uStart = g.uE - g.oT - 0.5;                      // pliul, înainte să apuce ceva din bandă
    g.uB0 = g.oT + 0.15 * H;                           // de aici încolo banda se poate arcui
    g.sT = g.Lh * (1 - H / g.Hh);                      // unde ies aripile vârfului din lățimea benzii
    g.piv = [g.x0 + (g.uB0 + g.Lb) / 2, g.yc];
    g.uTxt = g.Lb / 2 + 0.02 * w;
    return g;
  };

  // p: cât de departe e transformarea (0 buton, 1 săgeată); din el, starea fiecărei părți
  const stare = (p) => ({
    m: lin(fereastra(p, 0.03, 0.27)),                                    // prefacerea
    alfa: G.alfaF * resort(fereastra(p, 0.27, 0.97), 5, 9),             // înclinarea (toată panglica: lent)
    theta: Math.PI * (1 - resort(fereastra(p, 0.28, 0.64), 6.5, 10)),   // vârful iese din spate
    phiS: Math.PI * (1 - resort(fereastra(p, 0.48, 0.78), 7, 13)),      // aripa de sus (mică: repede)
    phiJ: Math.PI * (1 - resort(fereastra(p, 0.52, 0.82), 7, 13)),      // aripa de jos, puțin după
    uc: lerp(G.uStart, 0, resort(fereastra(p, 0.3, 0.85), 7, 5)),       // pliul se rulează pe sub bandă
    beta: 0.32 * resort(fereastra(p, 0.32, 0.95), 5, 8),                // arcuirea benzii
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
      PS.push(st.beta * Math.sin(2 * Math.PI * xi) + 0.28 * inv * Math.sin(2 * Math.PI * (1.3 * xi + 2.4 * tau)) * Math.sin(Math.PI * xi));
    }
    for (let i = 0; i < NB; i++) { const ps = (PS[i] + PS[i + 1]) / 2; X.push(X[i] + du * Math.cos(ps)); Z.push(Z[i] + du * Math.sin(ps)); }
    const ia = (u) => { const f = strans((u - G.uB0) / (G.Lb - G.uB0)) * NB, i = Math.min(NB - 1, Math.floor(f)); return [i, f - i]; };
    const bandaP = (u, v) => {
      if (u <= G.uB0) return [G.x0 + u, G.yc + v, 0];
      const [i, t] = ia(u);
      return [G.x0 + lerp(X[i], X[i + 1], t), G.yc + v, lerp(Z[i], Z[i + 1], t)];
    };
    const bandaN = (u) => {
      if (u <= G.uB0) return [0, 0, 1];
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

    // înclinarea întregii panglici (în planul ecranului) și ce se vede pe ecran
    const ca = Math.cos(st.alfa), sa = Math.sin(st.alfa), [px, py] = G.piv;
    const E = (P) => [px + (P[0] - px) * ca - (P[1] - py) * sa, py + (P[0] - px) * sa + (P[1] - py) * ca];
    const Rn = (n) => [n[0] * ca - n[1] * sa, n[0] * sa + n[1] * ca, n[2]];
    const tMat = (u) => strans((u - G.uE) / (G.Lb + G.Lh - G.uE));

    // banda, cu capătul în V, în două jumătăți convexe (sus și jos)
    const jumatati = [
      [[G.uE, -G.H / 2], [G.Lb, -G.H / 2], [G.Lb, 0], [G.uE + G.nd, 0]],
      [[G.uE + G.nd, 0], [G.Lb, 0], [G.Lb, G.H / 2], [G.uE, G.H / 2]],
    ];
    const c = [st.uc, 0], fPliu = (p) => (p[0] - c[0]) * G.nf[0] + (p[1] - c[1]) * G.nf[1];
    const nF = Math.max(8, Math.ceil((G.Lb - G.uE) / 4));
    const oglinda = (p) => { const d = 2 * fPliu(p); return [G.x0 + p[0] - d * G.nf[0], G.yc + p[1] - d * G.nf[1], -1]; };
    const banda = { poli: [] }, coada = { poli: [] }, cuta = [];
    for (const j of jumatati) {
      const sus = taie(j, fPliu), jos = taie(j, (p) => -fPliu(p));
      cuta.push(...sus.taietura);
      // banda: în fâșii (ca să urmeze arcuirea), dar toate într-o singură formă
      if (sus.poli.length) for (const f of felii(sus.poli, G.uE, G.Lb, nF)) banda.poli.push(f.poli.map(([u, v]) => E(bandaP(u, v))));
      // ce a trecut de pliu: oglindit față de el, pe sub bandă; i se vede dosul
      if (jos.poli.length) coada.poli.push(jos.poli.map((q) => E(oglinda(q))));
    }
    // lumina benzii: câte o oprire de culoare pentru fiecare generatoare (se schimbă doar în lungul ei)
    const opriri = [];
    for (let i = 0; i <= 6; i++) { const u = lerp(G.uE, G.uB0, i / 6); opriri.push([u, bandaN(u)]); }
    for (let i = 1; i <= NB; i++) { const u = G.uB0 + i * du; opriri.push([u, bandaN(u)]); }
    banda.grad = degrade(E(bandaP(G.uE, 0)), sub(E(bandaP(G.uB0, 1)), E(bandaP(G.uB0, 0))),
      opriri.map(([u, n]) => [E(bandaP(u, 0)), lumineaza(material(tMat(u)), Rn(n))]));
    const nDos = Rn([0, 0, -1]);
    coada.grad = degrade(E(oglinda([G.uE, 0])), sub(E(oglinda([G.uE, 1])), E(oglinda([G.uE, 0]))),
      [G.uE, lerp(G.uE, G.oT, 0.5), G.oT].map((u) => [E(oglinda([u, 0])), lumineaza(material(tMat(u)), nDos)]));

    // vârful și aripile lui
    const cap = { poli: [] }, aripi = [];
    const ascuns = (a) => a > Math.PI - 0.015;
    if (!ascuns(th)) {
      const miez = [[0, -G.H / 2], [G.sT, -G.H / 2], [G.Lh, 0], [G.sT, G.H / 2], [0, G.H / 2]];
      const cul = (s, n) => lumineaza(material(tMat(G.Lb + s)), Rn(n));
      cap.poli.push(miez.map(([s, v]) => E(capP(s, v))));
      cap.grad = degrade(E(capP(0, 0)), sub(E(capP(0, 1)), E(capP(0, 0))), [0, 0.25, 0.5, 0.75, 1].map((k) => [E(capP(k * G.Lh, 0)), cul(k * G.Lh, nh)]));
      [[true, st.phiS, [[0, -G.Hh / 2], [G.sT, -G.H / 2], [0, -G.H / 2]]], [false, st.phiJ, [[0, G.H / 2], [G.sT, G.H / 2], [0, G.Hh / 2]]]]
        .forEach(([sus, phi, tri]) => {
          if (ascuns(phi)) return;
          const a = aripa(sus, phi), m = sus ? -G.H / 2 : G.H / 2, sg = sus ? -1 : 1;
          aripi.push({
            poli: [tri.map(([s, v]) => E(a.P(s, v)))],
            grad: degrade(E(a.P(0, m)), sub(E(a.P(0, m + sg)), E(a.P(0, m))), [0, 0.5, 1].map((k) => [E(a.P(k * G.sT, m)), cul(k * G.sT, a.n)])),
          });
        });
    }

    // cuta din stânga (capetele ei pe marginile benzii) și marginea de sus a benzii
    let pliu = null;
    if (cuta.length >= 2) {
      cuta.sort((a, b) => a[1] - b[1]);
      pliu = [E(bandaP(...cuta[0])), E(bandaP(...cuta[cuta.length - 1]))];
    }
    const sus0 = Math.max(G.uE, Math.min(G.Lb, st.uc + G.oT)), jos0 = Math.max(G.uE, Math.min(G.Lb, st.uc - G.oT));
    const margine = [], fir = [[], []], dF = Math.max(1.6, 0.09 * G.H);
    for (let i = 0; i <= 24; i++) {
      margine.push(E(bandaP(lerp(sus0, G.Lb, i / 24), -G.H / 2)));
      // firul urmează marginea, de la pliu (unde îl taie cuta) până la vârf
      const kP = G.oT / (G.H / 2), us = lerp(Math.max(G.uE + 0.5, st.uc + G.oT - dF * kP), G.Lb, i / 24), uj = lerp(Math.max(G.uE + G.nd, st.uc - G.oT + dF * kP), G.Lb, i / 24);
      fir[0].push(E(bandaP(us, -G.H / 2 + dF)));
      fir[1].push(E(bandaP(uj, G.H / 2 - dF)));
    }
    const balama = th < Math.PI / 2 ? [E(capP(0, -G.H / 2)), E(capP(0, G.H / 2))] : null;

    return {
      banda, coada, cap, aripi, pliu, margine, balama, fir,
      cuta: strans((st.uc - G.uStart) / (0.4 * G.H)), deschis: 1 - th / (Math.PI / 2),
      text: E(bandaP(G.uTxt, 0)), varf: E(capP(G.Lh, 0)),
    };
  };

  const poligon = (pts, dx = 0) => {
    ctx.moveTo(pts[0][0] + dx, pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + dx, pts[i][1]);
    ctx.closePath();
  };
  // o piesă a foii: plină, cu o margine subțire de aceeași culoare (văzută din profil, foaia
  // are totuși grosime)
  const piesa = (pc) => {
    if (!pc || !pc.poli.length || !pc.grad) return;
    let stil;
    if (pc.grad.plin) stil = rgb(pc.grad.plin);
    else {
      stil = ctx.createLinearGradient(pc.grad.a[0], pc.grad.a[1], pc.grad.b[0], pc.grad.b[1]);
      pc.grad.opriri.forEach(([o, c]) => stil.addColorStop(o, rgb(c)));
    }
    ctx.beginPath(); pc.poli.forEach((q) => poligon(q));
    ctx.fillStyle = stil; ctx.strokeStyle = stil; ctx.lineWidth = 0.7; ctx.lineJoin = "round";
    ctx.fill(); ctx.stroke();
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
    GX = Math.ceil(0.36 * w); GY = Math.ceil(0.75 * h);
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
    // textul: cât încape pe bandă; apoi fiecare literă la locul ei
    const st = getComputedStyle(btn), font = { "font-family": st.fontFamily, "font-weight": "800", "letter-spacing": "0.2" };
    for (const [k, v] of Object.entries(font)) masura.setAttribute(k, v);
    masura.setAttribute("font-size", 20);
    let lat = 0;
    try { lat = masura.getComputedTextLength(); } catch { lat = 0; }
    const mar = Math.min(G.H * 0.6, lat ? (20 * (G.Lb - 0.6 * G.oT) * 0.9) / lat : 18);
    masura.setAttribute("font-size", mar.toFixed(2));
    noi.forEach((l) => l.g.remove());
    noi = [];
    [...SCRIS.text].forEach((ch, i) => {
      if (ch === " ") return;
      let x = 0;
      try { const e = masura.getExtentOfChar(i); x = e.x + e.width / 2; } catch { x = 0; }
      const g = el("g", { opacity: "0" }, scris);
      const atr = { ...font, "font-size": mar.toFixed(2), "text-anchor": "middle", "dominant-baseline": "central" };
      const relief = [3, 2, 1].map(() => el("text", { ...atr, fill: "#ffffff", "fill-opacity": "0.55" }, g));
      const fata = el("text", { ...atr, fill: "#1f6e59" }, g);
      [...relief, fata].forEach((t) => { t.textContent = ch; });
      const n = noi.length;
      noi.push({ g, relief, x, rot: (((n * 47) % 11) / 10 - 0.5) * 140, intarz: ((n * 37) % 7) / 7 });
    });
    varfFinal = scena(stare(1)).varf;
    if (mica) {
      const b = btn.getBoundingClientRect(), s = mica.getBoundingClientRect();
      // în unitățile butonului (pagina poate fi mărită ori micșorată)
      const k = w / (b.width || w);
      mx = (s.left + s.width / 2 - b.left) * k; my = (s.top + s.height / 2 - b.top) * k;
    }
    deseneaza();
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
      }
    } else {
      // 2. foaia: întâi ce e în spate (coada, aripile, vârful), apoi banda
      piesa(sc.coada);
      if (sc.coada.poli.length && sc.banda.poli.length) {
        // umbra benzii pe coadă: aproape de ea, deci scurtă și puțin estompată
        ctx.save();
        ctx.beginPath(); sc.coada.poli.forEach((q) => poligon(q)); ctx.clip();
        const OFF = 4000;
        ctx.shadowColor = "rgba(30, 96, 78, 0.4)"; ctx.shadowBlur = 4 * dpr;
        ctx.shadowOffsetX = (OFF + 0.9) * dpr; ctx.shadowOffsetY = 1.8 * dpr;
        ctx.beginPath(); sc.banda.poli.forEach((q) => poligon(q, -OFF)); ctx.fillStyle = "#000"; ctx.fill();
        ctx.restore();
      }
      sc.aripi.forEach(piesa);
      piesa(sc.cap);
      piesa(sc.banda);
      // muchiile care prind lumina: cuta din stânga, marginea de sus, linia de pliu a vârfului
      if (sc.pliu && sc.cuta > 0) linie(sc.pliu, `rgba(255,255,255,${(0.7 * sc.cuta).toFixed(3)})`, 1.1);
      linie(sc.margine, "rgba(255,255,255,0.55)", 0.8);
      sc.fir.forEach((f) => linie(f, "rgba(255,255,255,0.5)", 0.6));
      if (sc.balama && sc.deschis > 0) linie(sc.balama, `rgba(255,255,255,${(0.2 * sc.deschis).toFixed(3)})`, 0.8);
    }

    /* Literele: „Vezi lecțiile” se strâng, în spirală și tot mai repede, într-un singur punct
       luminos; punctul se umflă cât sosesc literele, apoi explodează (o undă de lumină), iar
       din el zboară „Către lecții”, fiecare literă la locul ei de pe bandă (trece puțin de el
       și se așază). Înapoi, la fel, de-a-ndoaselea. */
    const [Sx, Sy] = sc.text, unghi = (st.alfa * 180) / Math.PI;
    const n = litere.length, ox0 = text.offsetLeft, oy0 = text.offsetTop;
    litere.forEach((s, i) => {
      const t = Math.pow(fereastra(p, 0.02 + (i / n) * 0.1, 0.25 + (i / n) * 0.05), 1.7);
      if (t <= 0) { s.style.cssText = ""; return; }
      const ox = ox0 + s.offsetLeft + s.offsetWidth / 2, oy = oy0 + s.offsetTop + s.offsetHeight / 2;
      const rx = ox - Sx, ry = oy - Sy, k = 1 - t, a = t * 2.2;
      const nx = Sx + (rx * Math.cos(a) - ry * Math.sin(a)) * k, ny = Sy + (rx * Math.sin(a) + ry * Math.cos(a)) * k;
      s.style.cssText = `transform:translate(${(nx - ox).toFixed(1)}px,${(ny - oy).toFixed(1)}px) rotate(${(a * 57).toFixed(0)}deg) scale(${(0.1 + 0.9 * k).toFixed(3)});` +
        `opacity:${(t < 0.8 ? 1 : (1 - t) / 0.2).toFixed(3)};filter:drop-shadow(0 0 ${(t * 5).toFixed(1)}px #fff)`;
    });

    // punctul: se aprinde și se umflă cât sosesc literele, apoi explodează
    const gs = fereastra(p, 0.1, 0.3), ex = fereastra(p, 0.3, 0.48), viu = gs > 0 && ex < 1;
    const r0 = 0.6 + 2.6 * lin(gs);
    for (const c of [miez, aura, unda]) { c.setAttribute("cx", Sx.toFixed(2)); c.setAttribute("cy", Sy.toFixed(2)); }
    miez.setAttribute("r", viu ? (r0 * (1 - lin(ex))).toFixed(2) : 0);
    aura.setAttribute("r", viu ? ((3 + 9 * lin(gs)) * (1 + 2.2 * lin(ex))).toFixed(2) : 0);
    aura.setAttribute("opacity", (0.9 * lin(gs) * (1 - lin(ex))).toFixed(3));
    unda.setAttribute("r", ex > 0 && ex < 1 ? (Math.pow(ex, 0.6) * 0.5 * w).toFixed(2) : 0);
    unda.setAttribute("stroke-width", (0.4 + 2.4 * (1 - ex)).toFixed(2));
    unda.setAttribute("opacity", (ex > 0 ? 0.85 * (1 - ex) : 0).toFixed(3));

    // „Către lecții” zboară din punct, fiecare literă la locul ei; stă pe bandă și se înclină cu ea
    scris.setAttribute("transform", `rotate(${unghi.toFixed(2)} ${Sx.toFixed(2)} ${Sy.toFixed(2)}) translate(${Sx.toFixed(2)} ${Sy.toFixed(2)})`);
    noi.forEach((l) => {
      const t = fereastra(p, 0.34 + 0.05 * l.intarz, 0.86 + 0.05 * l.intarz);
      if (t <= 0) { l.g.setAttribute("opacity", 0); return; }
      const f = cuElan(t), mar = lerp(0.15, 1, Math.min(1.08, f)), adanc = lin(t) * 0.22;
      l.g.setAttribute("opacity", lin(fereastra(t, 0, 0.18)).toFixed(3));
      l.g.setAttribute("transform", `translate(${(l.x * f).toFixed(2)} 0) rotate(${(l.rot * (1 - lin(t))).toFixed(1)}) scale(${mar.toFixed(3)})`);
      l.g.style.filter = t < 1 ? `blur(${((1 - lin(t)) * 2.2).toFixed(2)}px)` : "";
      l.relief.forEach((r, i) => { const k = (3 - i) * adanc; r.setAttribute("x", k.toFixed(2)); r.setAttribute("y", (k * 1.15).toFixed(2)); });
    });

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
