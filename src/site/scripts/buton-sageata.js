/* „Vezi lecțiile” (bannerul de pe Acasă): când treci cu mouse-ul, săgeata mică din buton
   crește și se topește în el, iar butonul întreg se preface într-o săgeată mare: coadă
   despicată, cu pene, și vârf cu tăișuri arcuite. Literele sunt trase spre vârf și se
   dizolvă; la sfârșit trece o lumină peste săgeată și sar câteva scântei din vârf. Când pleci
   cu mouse-ul, totul se întoarce, prin aceleași stări, înapoi.

   Cum se face transformarea: conturul butonului și conturul săgeții sunt desenate din
   același număr de bucăți curbe (12), puse în aceeași ordine; fiecare punct al conturului
   alunecă de la locul lui de pe buton la locul lui de pe săgeată. Așa forma curge, nu sare.

   Fără JavaScript ori pentru cine a cerut mișcare redusă, butonul rămâne cum e. */

const NS = "http://www.w3.org/2000/svg";
const lerp = (a, b, t) => a + (b - a) * t;
const strans = (v) => Math.max(0, Math.min(1, v));
const fereastra = (p, a, b) => strans((p - a) / (b - a));
const lin = (t) => t * t * (3 - 2 * t);
// ajunge puțin mai departe și revine, ca un lucru viu, nu ca un mecanism
const cuElan = (t) => { const c = 1.35, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

// o bucată de contur dreaptă, scrisă ca o curbă (ca să se poată transforma în una arcuită)
const drept = (a, b) => [a, [lerp(a[0], b[0], 1 / 3), lerp(a[1], b[1], 1 / 3)], [lerp(a[0], b[0], 2 / 3), lerp(a[1], b[1], 2 / 3)], b];
// o curbă tăiată în două, exact (de Casteljau)
const injumatateste = ([p0, p1, p2, p3]) => {
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const a = m(p0, p1), b = m(p1, p2), c = m(p2, p3), d = m(a, b), e = m(b, c), f = m(d, e);
  return [[p0, a, d, f], [f, e, c, p3]];
};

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

// conturul săgeții, în aceeași ordine (x din lățime, y din înălțime)
function conturSageata(w, h) {
  const P = (x, y) => [x * w, y * h];
  const N = P(0.085, 0.5), TT = P(0, 0.1), ST = P(0.17, 0.4), SE = P(0.655, 0.4), BT = P(0.58, -0.1);
  const TP = P(1.02, 0.5), BB = P(0.58, 1.1), SBE = P(0.655, 0.6), SBS = P(0.17, 0.6), TB = P(0, 0.9);
  const [sus1, sus2] = injumatateste([BT, P(0.74, 0.0), P(0.93, 0.33), TP]);
  const [jos1, jos2] = injumatateste([TP, P(0.93, 0.67), P(0.74, 1.0), BB]);
  return [
    drept(N, TT),
    [TT, P(0.07, 0.2), P(0.13, 0.35), ST],
    drept(ST, SE),
    [SE, P(0.665, 0.25), P(0.615, 0.03), BT],
    sus1, sus2, jos1, jos2,
    [BB, P(0.615, 0.97), P(0.665, 0.75), SBE],
    drept(SBE, SBS),
    [SBS, P(0.13, 0.65), P(0.07, 0.8), TB],
    drept(TB, N),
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

  // literele, fiecare a ei (se dizolvă pe rând)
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

  // fundalul desenat: forma care se transformă, lumina care trece și scânteile
  const svg = el("svg", { class: "magie__fundal", "aria-hidden": "true", focusable: "false" });
  const defs = el("defs", {}, svg);
  const g = el("linearGradient", { id: `${id}g`, x1: "0", y1: "0", x2: "1", y2: "1" }, defs);
  [["0", "#0ea97b"], ["0.6", "#3b82f6"], ["1", "#22d3ee"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, g));
  const vol = el("linearGradient", { id: `${id}v`, x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
  [["0", "#fff", "0.22"], ["0.5", "#fff", "0"], ["1", "#002a40", "0.12"]].forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, vol));
  const lum = el("linearGradient", { id: `${id}l`, x1: "0", y1: "0", x2: "1", y2: "0.25" }, defs);
  const opriri = [["0", "0"], ["0.42", "0"], ["0.5", "0.55"], ["0.58", "0"], ["1", "0"]].map(([o, a]) => el("stop", { offset: o, "stop-color": "#fff", "stop-opacity": a }, lum));
  const clip = el("clipPath", { id: `${id}c` }, defs);
  const formaClip = el("path", {}, clip);
  const forma = el("path", { fill: `url(#${id}g)` }, svg);
  const volum = el("path", { fill: `url(#${id}v)` }, svg);
  const lumina = el("rect", { fill: `url(#${id}l)`, "clip-path": `url(#${id}c)` }, svg);
  const muchie = el("path", { fill: "none", stroke: "#fff", "stroke-opacity": "0.28", "stroke-width": "1" }, svg);
  const pene = el("path", { fill: "none", stroke: "#fff", "stroke-width": "1.3", "stroke-linecap": "round" }, svg);
  const scantei = [0, 1, 2, 3, 4, 5].map(() => el("path", { fill: "#fff" }, svg));
  btn.prepend(svg);
  btn.classList.add("btn--magie-gata");

  let w = 0, h = 0, A = null, B = null, mx = 0, my = 0;
  const masoara = () => {
    w = btn.offsetWidth; h = btn.offsetHeight;
    if (!w || !h) return;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    A = conturButon(w, h, parseFloat(getComputedStyle(btn).borderTopLeftRadius) || 10);
    B = conturSageata(w, h);
    lumina.setAttribute("x", -w * 0.1); lumina.setAttribute("y", -h * 0.3);
    lumina.setAttribute("width", w * 1.3); lumina.setAttribute("height", h * 1.6);
    const P = (x, y) => `${(x * w).toFixed(2)} ${(y * h).toFixed(2)}`;
    pene.setAttribute("d", `M${P(0.035, 0.24)}L${P(0.115, 0.42)}M${P(0.075, 0.2)}L${P(0.14, 0.38)}M${P(0.035, 0.76)}L${P(0.115, 0.58)}M${P(0.075, 0.8)}L${P(0.14, 0.62)}`);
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
    // pornește încet, prinde viteză, trece puțin de săgeată și se așază
    const m = cuElan(Math.pow(fereastra(p, 0.06, 0.95), 1.7));
    const d = cale(A, B, m);
    forma.setAttribute("d", d); volum.setAttribute("d", d); formaClip.setAttribute("d", d); muchie.setAttribute("d", d);
    volum.setAttribute("opacity", lin(fereastra(p, 0.3, 0.9)));

    // literele: trase spre vârf, pe rând, cu tot mai multă ceață
    const n = litere.length, vx = 0.82 * w, vy = h / 2;
    litere.forEach((s, i) => {
      const t = lin(fereastra(p, 0.02 + (i / n) * 0.22, 0.24 + (i / n) * 0.22));
      if (t <= 0) { s.style.cssText = ""; return; }
      const r = s.offsetLeft + s.offsetWidth / 2, ry = s.offsetTop + s.offsetHeight / 2;
      const dx = (vx - r) * 0.55 * t, dy = (vy - ry) * 0.55 * t + Math.sin(i * 2.3) * 3 * t;
      s.style.cssText = `opacity:${(1 - t).toFixed(3)};filter:blur(${(t * 5).toFixed(2)}px);transform:translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${(1 - 0.45 * t).toFixed(3)})`;
    });

    // săgeata mică: crește spre locul vârfului și se topește în forma mare
    if (mica) {
      const t = lin(fereastra(p, 0, 0.42));
      if (t <= 0) mica.style.cssText = "";
      else {
        const dx = (0.8 * w - mx) * t, dy = (h / 2 - my) * t;
        mica.style.cssText = `transform:translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${(1 + 2.4 * t).toFixed(3)});opacity:${(1 - t).toFixed(3)};filter:blur(${(t * 1.5).toFixed(2)}px)`;
      }
    }

    // lumina care trece peste săgeată, o dată, de la coadă la vârf
    const l = fereastra(p, 0.45, 1);
    const c = lerp(-0.3, 1.3, l), a = Math.sin(Math.PI * l);
    [[0, 0], [c - 0.12, 0], [c, 0.5 * a], [c + 0.12, 0], [1, 0]].forEach(([o, al], i) => {
      opriri[i].setAttribute("offset", strans(o)); opriri[i].setAttribute("stop-opacity", al);
    });
    pene.setAttribute("opacity", (0.4 * lin(fereastra(p, 0.7, 1))).toFixed(3));

    // scânteile: țâșnesc din vârf și se sting
    const sc = fereastra(p, 0.72, 1);
    scantei.forEach((e, i) => {
      if (sc <= 0 || sc >= 1) { e.setAttribute("opacity", 0); return; }
      const ung = -1.1 + i * 0.44, dist = (6 + 6 * (i % 3)) * lin(sc), r = (1.3 + 0.8 * ((i * 7) % 3) / 2) * Math.sin(Math.PI * sc);
      const x = 1.02 * w + Math.cos(ung) * dist, y = h / 2 + Math.sin(ung) * dist * 1.4;
      e.setAttribute("d", `M${x} ${y - r * 2}Q${x} ${y} ${x + r * 2} ${y}Q${x} ${y} ${x} ${y + r * 2}Q${x} ${y} ${x - r * 2} ${y}Q${x} ${y} ${x} ${y - r * 2}Z`);
      e.setAttribute("opacity", (0.9 * Math.sin(Math.PI * sc)).toFixed(3));
    });
  };
  const pas = (acum) => {
    const dt = Math.max(0, Math.min(0.05, (acum - ultim) / 1000 || 0.016));
    ultim = acum;
    p = tinta > p ? Math.min(tinta, p + dt / 0.8) : Math.max(tinta, p - dt / 0.55);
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
