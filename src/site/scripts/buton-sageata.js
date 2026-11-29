/* „Vezi lecțiile” (bannerul de pe Acasă): când treci cu mouse-ul, săgeata mică din buton
   crește și se topește în el, iar butonul întreg se preface într-o săgeată mare: o panglică
   lată, cu „Către lecții” scris pe ea, care se termină într-un vârf mare; capătul ei se
   îndoaie pe sub bandă și coada iese dedesubt. Literele sunt trase spre vârf și se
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

// săgeata e o panglică: o bandă lată, puțin înclinată în sus, care se termină într-un vârf
// mare; capătul din stânga se îndoaie pe sub bandă, iar coada iese dedesubt
const VARF = [1.12, 0.27];               // vârful (x din lățime, y din înălțime)
function conturSageata(w, h) {
  const P = (x, y) => [x * w, y * h];
  const L = P(-0.1, 0.38), TL = P(-0.1, 0.06), T2 = P(0.02, 0.05), SE = P(0.7, -0.05), BT = P(0.62, -0.38);
  const TP = P(...VARF), BB = P(0.7, 0.92), SBE = P(0.74, 0.61), B2 = P(0.02, 0.71), BL = P(-0.1, 0.71);
  const [sus1, sus2] = injumatateste([BT, P(0.8, -0.24), P(0.98, 0.06), TP]);
  const [jos1, jos2] = injumatateste([TP, P(1.0, 0.48), P(0.84, 0.76), BB]);
  return [
    drept(L, TL),
    drept(TL, T2),
    [T2, P(0.25, 0.03), P(0.5, -0.015), SE],
    [SE, P(0.68, -0.16), P(0.645, -0.28), BT],
    sus1, sus2, jos1, jos2,
    [BB, P(0.715, 0.82), P(0.73, 0.71), SBE],
    [SBE, P(0.5, 0.655), P(0.25, 0.7), B2],
    drept(B2, BL),
    drept(BL, L),
  ];
}
// îndoitura: dosul panglicii (de la marginea de jos a benzii în jos) și coada, cu capătul
// tăiat în V; fiecare cu linia pe care se desface
const INDOITURA = { ax: [[-0.1, 0.71], [0.14, 0.705]], forma: [[-0.1, 0.71], [0.14, 0.705], [0.26, 0.98], [0.02, 1.0]] };
const COADA = { ax: [[0.02, 1.0], [0.26, 0.98]], forma: [[0.02, 1.0], [0.26, 0.98], [0.08, 1.16], [-0.2, 1.17], [-0.1, 1.085]] };
// textul de pe bandă: mijlocul și înclinarea ei
// culorile degradeului: ale butonului și ale panglicii (mentă, spre lavandă)
const DIN = [[14, 169, 123], [59, 130, 246], [34, 211, 238]];
const SPRE = [[78, 205, 163], [134, 170, 236], [167, 139, 250]];
const SCRIS = { text: "Către lecții", x: 0.3, y: 0.36, lung: 0.74, inalt: 0.64 };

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
  const culori = [["0", "#0ea97b"], ["0.6", "#3b82f6"], ["1", "#22d3ee"]].map(([o, c]) => el("stop", { offset: o, "stop-color": c }, g));
  const vol = el("linearGradient", { id: `${id}v`, x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
  [["0", "#fff", "0.22"], ["0.5", "#fff", "0"], ["1", "#002a40", "0.12"]].forEach(([o, c, a]) => el("stop", { offset: o, "stop-color": c, "stop-opacity": a }, vol));
  const lum = el("linearGradient", { id: `${id}l`, x1: "0", y1: "0", x2: "1", y2: "0.25" }, defs);
  const opriri = [["0", "0"], ["0.42", "0"], ["0.5", "0.55"], ["0.58", "0"], ["1", "0"]].map(([o, a]) => el("stop", { offset: o, "stop-color": "#fff", "stop-opacity": a }, lum));
  const dos = el("linearGradient", { id: `${id}d`, x1: "0", y1: "0", x2: "1", y2: "1" }, defs);
  [["0", "#2f9c7d"], ["1", "#6b52c2"]].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, dos));
  const clip = el("clipPath", { id: `${id}c` }, defs);
  const formaClip = el("path", {}, clip);
  // sub bandă: coada, apoi dosul îndoiturii
  const coada = el("path", { fill: `url(#${id}g)` }, svg);
  const indoit = el("path", { fill: `url(#${id}d)` }, svg);
  const forma = el("path", { fill: `url(#${id}g)` }, svg);
  const volum = el("path", { fill: `url(#${id}v)` }, svg);
  const lumina = el("rect", { fill: `url(#${id}l)`, "clip-path": `url(#${id}c)` }, svg);
  const muchie = el("path", { fill: "none", stroke: "#fff", "stroke-opacity": "0.28", "stroke-width": "1" }, svg);
  // „Către lecții”: litere groase, albe, cu o grosime în relief dedesubt
  const scris = el("g", { opacity: "0" }, svg);
  const relief = [3, 2, 1].map((k) => el("text", { fill: "#5a3ea6", "text-anchor": "middle", "dominant-baseline": "central", "data-k": k }, scris));
  const fata = el("text", { fill: "#fff", "text-anchor": "middle", "dominant-baseline": "central" }, scris);
  [...relief, fata].forEach((t) => { t.textContent = SCRIS.text; });
  const scantei = [0, 1, 2, 3, 4, 5].map(() => el("path", { fill: "#fff" }, svg));
  btn.prepend(svg);
  btn.classList.add("btn--magie-gata");

  let w = 0, h = 0, A = null, B = null, mx = 0, my = 0, unghiScris = 0;
  const masoara = () => {
    w = btn.offsetWidth; h = btn.offsetHeight;
    if (!w || !h) return;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    A = conturButon(w, h, parseFloat(getComputedStyle(btn).borderTopLeftRadius) || 10);
    B = conturSageata(w, h);
    lumina.setAttribute("x", -w * 0.25); lumina.setAttribute("y", -h * 0.5);
    lumina.setAttribute("width", w * 1.5); lumina.setAttribute("height", h * 2);
    // textul: cât încape pe bandă, înclinat ca ea
    const st = getComputedStyle(btn);
    [...relief, fata].forEach((t) => {
      t.setAttribute("font-family", st.fontFamily); t.setAttribute("font-weight", "800");
      t.setAttribute("font-size", 20); t.setAttribute("letter-spacing", "0.2");
    });
    let lat = 0;
    try { lat = fata.getComputedTextLength(); } catch { lat = 0; }
    const marime = Math.min(SCRIS.inalt * h * 0.56, lat ? (20 * SCRIS.lung * w * 0.9) / lat : 18);
    [...relief, fata].forEach((t) => t.setAttribute("font-size", marime.toFixed(2)));
    unghiScris = (Math.atan2(-0.1 * h, 0.68 * w) * 180) / Math.PI;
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

    // culorile curg odată cu forma: din verde-albastrul butonului în mentă și lavandă
    const tc = lin(fereastra(p, 0.12, 0.85));
    culori.forEach((stop, i) => {
      const a = DIN[i], b = SPRE[i];
      stop.setAttribute("stop-color", `rgb(${[0, 1, 2].map((k) => Math.round(lerp(a[k], b[k], tc))).join(",")})`);
    });

    // îndoitura se desface de sub bandă, apoi coada de sub îndoitură
    const desface = (piesa, t) => {
      const [a0, a1] = piesa.ax, ax = a1[0] - a0[0], ay = a1[1] - a0[1], l2 = ax * ax + ay * ay;
      return piesa.forma.map(([x, y]) => {
        // punctul strâns pe linia pe care se desface (proiecția lui pe ea)
        const u = ((x - a0[0]) * ax + (y - a0[1]) * ay) / l2, px = a0[0] + u * ax, py = a0[1] + u * ay;
        return `${(lerp(px, x, t) * w).toFixed(2)} ${(lerp(py, y, t) * h).toFixed(2)}`;
      });
    };
    const ti = cuElan(fereastra(p, 0.5, 0.85)), tq = cuElan(fereastra(p, 0.66, 0.98));
    indoit.setAttribute("d", ti > 0 ? `M${desface(INDOITURA, ti).join("L")}Z` : "");
    coada.setAttribute("d", tq > 0 ? `M${desface(COADA, tq).join("L")}Z` : "");

    // „Către lecții” apare din ceață, iar relieful literelor crește
    const ts = lin(fereastra(p, 0.58, 0.95));
    scris.setAttribute("opacity", ts.toFixed(3));
    scris.style.filter = ts > 0 && ts < 1 ? `blur(${((1 - ts) * 4).toFixed(2)}px)` : "";
    const cx = SCRIS.x * w, cy = SCRIS.y * h;
    scris.setAttribute("transform", `rotate(${unghiScris.toFixed(2)} ${cx} ${cy}) translate(${cx} ${cy}) scale(${(0.85 + 0.15 * ts).toFixed(3)})`);
    relief.forEach((t) => { const k = +t.dataset.k * ts * 0.75; t.setAttribute("x", k.toFixed(2)); t.setAttribute("y", (k * 1.15).toFixed(2)); });
    fata.setAttribute("x", 0); fata.setAttribute("y", 0);

    // literele: trase spre vârf, pe rând, cu tot mai multă ceață
    const n = litere.length, vx = 0.82 * w, vy = VARF[1] * h;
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
        const dx = (0.86 * w - mx) * t, dy = (VARF[1] * h - my) * t;
        mica.style.cssText = `transform:translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${(1 + 2.4 * t).toFixed(3)});opacity:${(1 - t).toFixed(3)};filter:blur(${(t * 1.5).toFixed(2)}px)`;
      }
    }

    // lumina care trece peste săgeată, o dată, de la coadă la vârf
    const l = fereastra(p, 0.45, 1);
    const c = lerp(-0.3, 1.3, l), a = Math.sin(Math.PI * l);
    [[0, 0], [c - 0.12, 0], [c, 0.5 * a], [c + 0.12, 0], [1, 0]].forEach(([o, al], i) => {
      opriri[i].setAttribute("offset", strans(o)); opriri[i].setAttribute("stop-opacity", al);
    });

    // scânteile: țâșnesc din vârf și se sting
    const sc = fereastra(p, 0.72, 1);
    scantei.forEach((e, i) => {
      if (sc <= 0 || sc >= 1) { e.setAttribute("opacity", 0); return; }
      const ung = -1.1 + i * 0.44, dist = (6 + 6 * (i % 3)) * lin(sc), r = (1.3 + 0.8 * ((i * 7) % 3) / 2) * Math.sin(Math.PI * sc);
      const x = VARF[0] * w + Math.cos(ung) * dist, y = VARF[1] * h + Math.sin(ung) * dist * 1.4;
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
