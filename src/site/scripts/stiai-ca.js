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

   Hârtia nu se frânge într-o muchie: se rulează pe un cilindru (raza r) până
   la unghiul θ, apoi merge mai departe aproape dreaptă, cu o ușoară îndoire.
   Fiecare punct al colțului se mută doar perpendicular pe linia pliului, după
   acest profil; din el ies conturul clapei, umbrirea dosului (mai închis pe
   rulou, unde hârtia stă pe muchie, mai luminos pe partea întinsă) și umbra
   pe care o aruncă pe foaia de dedesubt. Mișcarea are două arcuri: unul pentru
   cât s-a dezlipit, altul, mai moale, pentru vârf, care rămâne puțin în urmă
   și se leagănă, cum face hârtia subțire.
   ========================================================= */
const COLT = {
  repaus: { a: 150, b: 240, r: 18, t: 2.05 },
  ridicat: { a: 132, b: 600, r: 22, t: 1.9 },
  W: 640, H: 300,
};
const lerp = (x, y, k) => x + (y - x) * k;

function renderColtulCuCitat(hero) {
  if (!QUOTES || !QUOTES.length || hero.querySelector(".colt")) return;
  const q = QUOTES[localDayNumber() % QUOTES.length];
  const { W, H } = COLT;
  const R = COLT.ridicat;

  const colt = document.createElement("div");
  colt.className = "colt";
  colt.setAttribute("role", "img");
  colt.setAttribute("aria-label", `Citatul zilei: „${q.text}”, ${q.author}`);
  colt.style.cssText = `--cw:${W}px;--ch:${H}px`;
  colt.innerHTML = `
    <svg class="colt__svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <defs>
        <clipPath id="colt-banner"><path d="M0 0H${W + 40}V${H}H10A10 10 0 0 1 0 ${H - 10}Z"/></clipPath>
        <clipPath id="colt-foaie"><path class="colt__foaie-clip"/></clipPath>
        <linearGradient id="colt-foaie-g" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#e9dfc4"/><stop offset=".22" stop-color="#f6efdb"/><stop offset="1" stop-color="#fdf9ef"/>
        </linearGradient>
        <linearGradient id="colt-dos-g" gradientUnits="userSpaceOnUse"></linearGradient>
        <filter id="colt-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
        <filter id="colt-blur2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
      </defs>
      <g clip-path="url(#colt-banner)">
        <g class="colt__hit">
          <path class="colt__foaie" fill="url(#colt-foaie-g)"/>
          <g clip-path="url(#colt-foaie)">
            <text class="colt__citat"></text>
            <text class="colt__autor"></text>
            <path class="colt__dunga" fill="none" stroke="rgb(70 50 20 / .30)" stroke-width="7" filter="url(#colt-blur2)"/>
          </g>
          <path class="colt__umbra" fill="rgb(45 30 70 / .2)" filter="url(#colt-blur)"/>
          <path class="colt__clapa" fill="url(#colt-dos-g)" stroke="rgb(110 90 160 / .22)" stroke-width=".7" stroke-linejoin="round"/>
        </g>
      </g>
    </svg>`;
  hero.classList.add("page-hero--cu-bilet");
  hero.append(colt);

  const $ = (sel) => colt.querySelector(sel);
  const foaie = $(".colt__foaie"), foaieClip = $(".colt__foaie-clip"), clapa = $(".colt__clapa");
  const umbra = $(".colt__umbra"), dunga = $(".colt__dunga");
  const gFoaie = $("#colt-foaie-g"), gDos = $("#colt-dos-g");
  const tCitat = $(".colt__citat"), tAutor = $(".colt__autor");
  const sx = (x) => x.toFixed(1), sy = (y) => (H - y).toFixed(1); // din coordonate cu y în sus, în SVG

  /* ---- citatul: pe foaie, paralel cu pliul ridicat, chiar sub ruloul lui ---- */
  const LR = Math.hypot(R.a, R.b), hR = R.a * R.b / LR;
  const tx = R.b / LR, ty = -R.a / LR;          // în lungul pliului (spre dreapta-jos)
  const nx = -R.a / LR, ny = -R.b / LR;         // spre colț
  const unghi = Math.atan2(R.a, R.b) * 180 / Math.PI;
  // Rândul citatului: cât mai departe de colț, dar așa încât, în repaus,
  // primele vreo 70 px din el să iasă de sub rulou (se vede doar începutul).
  const INSET = 24, P0 = COLT.repaus, LP = Math.hypot(P0.a, P0.b);
  const subRulou = (x, y) => (P0.a * P0.b - (P0.a * x + P0.b * y)) / LP; // depărtarea de pliul din repaus
  let e1 = hR - R.r - 16;
  while (e1 > 60) {
    const de = INSET + 70, x = de * tx, y = ((e1 + 12) * LR) / R.b + de * ty;
    if (subRulou(x, y) >= P0.r + 4) break;
    e1 -= 1;
  }
  const e2 = e1 - 16;
  tCitat.textContent = `„${q.text}”`;
  tAutor.textContent = `— ${q.author}`;
  const aseazaTextul = () => {
    const loc = (e1 / hR) * LR - INSET * 2;
    let f = 14.5;
    tCitat.setAttribute("font-size", f);
    let w = tCitat.getComputedTextLength();
    if (!w) return;
    while (w > loc && f > 10) { f -= 0.5; tCitat.setAttribute("font-size", f); w = tCitat.getComputedTextLength(); }
    const x0 = INSET * tx, y0 = (e1 * LR) / R.b + INSET * ty;   // începutul citatului
    tCitat.setAttribute("transform", `translate(${sx(x0)} ${sy(y0)}) rotate(${unghi.toFixed(2)})`);
    const xa = (INSET + 34) * tx, ya = (e2 * LR) / R.b + (INSET + 34) * ty;  // autorul, dedesubt, puțin retras
    tAutor.setAttribute("transform", `translate(${sx(xa)} ${sy(ya)}) rotate(${unghi.toFixed(2)})`);
  };

  /* ---- un cadru: geometria pentru cât s-a ridicat (s) și unghiul vârfului (th) ---- */
  const cadru = (s, th, kapa) => {
    const P = COLT.repaus;
    const a = lerp(P.a, R.a, s), b = lerp(P.b, R.b, s), r = lerp(P.r, R.r, s);
    const L = Math.hypot(a, b), D = a * b / L;
    const ux = b / L, uy = -a / L, mx = -a / L, my = -b / L;   // în lungul pliului; spre colț
    // profilul hârtiei: U = cât înaintează spre colț, Z = cât s-a ridicat, F = unghiul
    const N = Math.ceil(D) + 2, U = new Float32Array(N), Z = new Float32Array(N), F = new Float32Array(N);
    let u = 0, z = 0, phi = 0;
    for (let d = 0; d < N; d++) {
      U[d] = u; Z[d] = z; F[d] = phi;
      phi = d + 1 < r * th ? (d + 1) / r : th + (d + 1 - r * th) * kapa;
      phi = Math.min(phi, Math.PI - 0.03);
      u += Math.cos(phi); z += Math.sin(phi);
    }
    const la = (A, d) => { const i = Math.min(N - 2, Math.max(0, Math.floor(d))), f = Math.min(1, d - i); return A[i] + (A[i + 1] - A[i]) * f; };
    const d90 = r * Math.PI / 2;
    const pt = (p, uu, zz = 0) => {
      const x = p * ux + uu * mx + zz * 0.1, y = a + p * uy + uu * my - zz * 0.16;
      return `${sx(x)} ${sy(y)}`;
    };
    // foaia descoperită (colțul de sub pliu); citatul e tăiat după ea
    const tri = `M0 ${sy(a)}L${sx(b)} ${sy(0)}L0 ${sy(0)}Z`;
    foaie.setAttribute("d", tri);
    foaieClip.setAttribute("d", tri);
    const pc = L * a * a / (a * a + b * b);   // piciorul perpendicularei din colț pe pliu
    gFoaie.setAttribute("x1", sx(pc * ux)); gFoaie.setAttribute("y1", sy(a + pc * uy));
    gFoaie.setAttribute("x2", "0"); gFoaie.setAttribute("y2", sy(0));
    // clapa: pentru fiecare punct al pliului, de la u-ul cel mai mic la cel mai mare
    const M = 56, sus = [], jos = [], umbraSus = [], umbraJos = [], muchie = [];
    for (let k = 0; k <= M; k++) {
      const p = (k / M) * L;
      const dm = Math.max(0, Math.min(p * b / a, (L - p) * a / b));
      const dv = Math.min(dm, d90);
      const hi = la(U, dv), lo = Math.min(0, la(U, dm));
      sus.push(pt(p, hi)); jos.push(pt(p, lo));
      umbraSus.push(pt(p, hi, la(Z, dv)));
      umbraJos.push(dm > d90 ? pt(p, la(U, dm), la(Z, dm)) : pt(p, hi, la(Z, dv)));
      muchie.push(pt(p, hi + 2.5));
    }
    clapa.setAttribute("d", `M${sus.join("L")}L${jos.reverse().join("L")}Z`);
    umbra.setAttribute("d", `M${pt(0, 0)}L${umbraSus.join("L")}L${pt(L, 0)}L${umbraJos.reverse().join("L")}Z`);
    dunga.setAttribute("d", `M${muchie.join("L")}`);
    // dosul hârtiei: lumina vine de sus-stânga și din față
    const lx = -0.42, ly = 0.55, lz = 0.72;
    const nL = mx * lx + my * ly;
    const uMin = la(U, D), span = Math.max(1, r - uMin);
    const opriri = [];
    for (let j = 0; j <= 10; j++) {
      const d = d90 + (D - d90) * (j / 10);
      const f = la(F, d), uu = la(U, d);
      const dif = Math.sin(f) * nL - Math.cos(f) * lz;     // N·L pentru dos
      const I = Math.max(0.8, Math.min(1.03, 0.9 + 0.17 * dif));
      const c = (v) => Math.round(Math.min(255, v * I));
      opriri.push([(uu - uMin) / span, `rgb(${c(250)} ${c(248)} ${c(255)})`]);
    }
    opriri.sort((x, y) => x[0] - y[0]);
    gDos.innerHTML = opriri.map(([o, c]) => `<stop offset="${Math.max(0, Math.min(1, o)).toFixed(3)}" stop-color="${c}"/>`).join("");
    gDos.setAttribute("x1", sx(pc * ux + uMin * mx)); gDos.setAttribute("y1", sy(a + pc * uy + uMin * my));
    gDos.setAttribute("x2", sx(pc * ux + r * mx)); gDos.setAttribute("y2", sy(a + pc * uy + r * my));
  };

  /* ---- mișcarea: două arcuri, al vârfului mai moale ---- */
  const linistit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let s = 0, vs = 0, th = COLT.repaus.t, vth = 0, tinta = 0, ruleaza = false, ultim = 0;
  const pas = (acum) => {
    const dt = Math.min(0.033, (acum - ultim) / 1000 || 0.016); ultim = acum;
    vs += (90 * (tinta - s) - 12 * vs) * dt; s += vs * dt;
    const thT = lerp(COLT.repaus.t, COLT.ridicat.t, Math.max(0, Math.min(1.2, s)));
    vth += (48 * (thT - th) - 5.5 * vth) * dt; th += vth * dt;
    const kapa = 1 / 320 + Math.max(-0.004, Math.min(0.008, -vth * 0.006));
    cadru(Math.max(-0.05, s), th, kapa);
    if (Math.abs(tinta - s) + Math.abs(vs) + Math.abs(thT - th) + Math.abs(vth) > 0.0015) requestAnimationFrame(pas);
    else ruleaza = false;
  };
  const porneste = () => {
    if (linistit) { s = tinta; th = lerp(COLT.repaus.t, COLT.ridicat.t, s); cadru(s, th, 1 / 320); return; }
    if (!ruleaza) { ruleaza = true; ultim = performance.now(); requestAnimationFrame(pas); }
  };
  const hit = $(".colt__hit");
  hit.addEventListener("pointerenter", () => { tinta = 1; porneste(); });
  hit.addEventListener("pointermove", (e) => {
    // cu cât te apropii de colț, cu atât se mai ridică puțin
    const bx = colt.getBoundingClientRect();
    const dist = Math.hypot(e.clientX - bx.left, bx.bottom - e.clientY);
    const t = 1 + 0.12 * Math.max(0, 1 - dist / 260);
    if (Math.abs(t - tinta) > 0.01) { tinta = t; porneste(); }
  });
  hit.addEventListener("pointerleave", () => { tinta = 0; porneste(); });

  cadru(0, th, 1 / 320);
  aseazaTextul();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(aseazaTextul);
  window.matchMedia("(min-width: 1100px)").addEventListener("change", aseazaTextul);
}
