// =========================================================
// „Știai că…”: un bilețel lipit în colțul bannerului de pe Acasă.
// Trei fapte pe zi, schimbate la 6:00, 14:00 și 19:00 (ora României);
// între miezul nopții și 6:00 rămâne cel de la 19:00 din ziua dinainte.
// Faptele și citatele (unul la 4 ore) vin din bază, la fel pentru toți
// (migrările 0128 și 0129); sub fiecare, butoanele din bilete-vot.js.
// Fără bază (rețea căzută), rămân faptele și citatele scrise în site.
// Din 15 dec. 2026 (0134) sunt și 1000 de fapte din cărțile profesorului, cu
// autorul, cartea și pagina; jos pe bilet: „sursa: Gh. Crăciun, p. 473”.
// Din 15 dec. 2026 (0137), încă 1000 despre operele de bac: jos pe bilet și opera,
// „„Moara cu noroc”, Ioan Slavici”, dacă textul n-o numește deja. Unele surse
// (Mariana Badea, Emil Alexandrescu, „Eseul”…) nu se arată deloc: le oprește baza (0136).
// =========================================================
import { STIAI_CA } from "../../shared/scripts/stiai-ca-data.js";
import { QUOTES } from "../../shared/scripts/news-data.js";
import { localDayNumber } from "../../shared/scripts/format.js";
import { dinCache, biletAcum, urmaresteSchimbarea, creeazaBara } from "./bilete-vot.js";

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

/* de la atâtea caractere, scrisul de pe bilet se face puțin mai mic, ca să nu iasă prea lung;
   de la FOARTE_LUNG (sunt fapte de bac de până la ~190), încă puțin */
const LUNG = 120;
const FOARTE_LUNG = 160;

/* la faptele despre operele de bac: opera și autorul, jos, pe un rând al lor.
   Nu și când textul o numește deja („în „Testament”, Arghezi…”): ar fi de două ori. */
function operaBilet(f) {
  if (!f.opera || f.text.includes(`„${f.opera}”`)) return "";
  const cine = f.opera_autor ? `, ${f.opera_autor}` : "";
  return `<span class="stiai__opera">${esc(`„${f.opera}”${cine}`)}</span>`;
}

/* jos pe bilet, de unde e faptul: „sursa: DEX ↗” (cu legătură) ori „sursa: Gh. Crăciun, p. 473”.
   La cele din cărți, titlul cărții apare cu mausul deasupra (și îl citește cititorul de ecran);
   la interpretări scrie „după …”: e lectura unui critic, nu un fapt. */
function sursaBilet(f) {
  if (!f.sursa) return "";
  const pag = f.pagina ? `, p.\u00a0${f.pagina}` : "";   // „p.” și numărul, pe același rând
  const cuvant = f.fel === "interpretare" ? "după" : "sursa:";
  const scurt = `${cuvant} ${f.sursa}${pag}`;
  if (f.link) return `<a class="stiai__sursa" href="${esc(f.link)}" target="_blank" rel="noopener">${esc(scurt)} ↗</a>`;
  if (!f.carte || f.carte === f.sursa) return `<span class="stiai__sursa">${esc(scurt)}</span>`;
  const carte = `${f.sursa}, „${f.carte}”${pag}`;
  return `<span class="stiai__sursa" title="${esc(carte)}"><span aria-hidden="true">${esc(scurt)}</span><span class="stiai__ascuns">${esc(`${cuvant} ${carte}`)}</span></span>`;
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

  // faptul de acum, din bază (ori ținut minte de data trecută); până vine, cel scris în site
  let fapt = dinCache("stiai");
  const bara = creeazaBara("stiai", (d) => { fapt = d; arata(); });
  const arata = () => {
    const f = fapt || STIAI_CA[faptulAcum()];
    const sursa = sursaBilet(f);
    const opera = operaBilet(f);
    bilet.classList.toggle("stiai--lung", f.text.length > LUNG);
    bilet.classList.toggle("stiai--foarte-lung", f.text.length > FOARTE_LUNG);
    bilet.innerHTML = `
      <p class="stiai__cap">Știai că…</p>
      <p class="stiai__text">${esc(f.text)}</p>
      ${opera || sursa || fapt ? `<div class="stiai__jos">${opera}${sursa}</div>` : ""}`;
    if (fapt) {
      // aparițiile (doar la profesor), apoi butoanele. `aparitii` poate lipsi câteva minute
      // după o urcare, cât browserul mai ține bilete-vot.js de dinainte: atunci, doar butoanele
      bilet.querySelector(".stiai__jos").append(...[bara.aparitii, bara.el].filter(Boolean));
      bara.pune(fapt);
    }
  };
  arata();
  const vine = (d) => { fapt = d; arata(); };
  biletAcum("stiai").then(vine).catch(() => {});
  urmaresteSchimbarea("stiai", () => fapt, vine);

  // fără bază: dacă pagina stă deschisă peste ora de schimbare, bilețelul se schimbă singur
  const programeaza = () => setTimeout(() => { if (!fapt) arata(); programeaza(); }, panaLaUrmatoarea());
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
  // l: lungimea pe care se face îndoirea; t: unghiul la care ajunge (2,6 rad ≈ 150°)
  repaus: { a: 136, b: 216, l: 112, t: 2.55 },
  ridicat: { a: 132, b: 600, l: 124, t: 2.7 },
  W: 640, H: 300,
  M: 48, K: 32,              // fâșii de-a lungul pliului × puncte pe fâșie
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

/* Gramajul (g/m²) e singurul parametru al hârtiei; restul se trage din el.
   Rigiditatea la îndoire crește cu grosimea la puterea a treia, lungimea
   elasto-gravitațională (cât de larg se rulează, cât se lasă) cu g^(2/3), iar
   aerul pe care îl împinge foaia când se mișcă pe normală cântărește cam cât
   60% din ea (la 80 g/m²); în planul ei aproape nu antrenează aer. */
const GRAMAJ = 80;
const HARTIE = (() => {
  const g = GRAMAJ / 80;
  return {
    rig: g * g * g,
    lg: Math.pow(g, 2 / 3),
    mN: (g + 0.6) / 1.6,           // masa pe normală: foaia + aerul antrenat (1 la 80 g/m²)
    mP: (g + 0.1) / 1.1,           // masa în planul foii
    gros: g,                       // grosimea muchiei
    prin: 1 / g,                   // cât trece lumina prin ea
    rMin: 3.2 * g,                 // raza cea mai mică la care se îndoaie fără să se frângă
  };
})();

/* Profilul unei fâșii lungi de dm: unghiul crește lin, φ(d) = θ(1 − e^(−d/λ)) + κd,
   deci curbura e cea mai mare la pliu și se stinge spre vârf. Întoarce U (cât
   înaintează spre colț) și Z (cât se ridică) în K+1 puncte egal depărtate. */
/* Clapa se îndoaie ca o foaie care doar stă pe masă: toată la fel, pe o lungime mare (l).
   Unghiul urcă după o curbă lină, φ(d) = θ·S(d/l), cu S(t) = t²(3 − 2t): curbura e zero la
   pliu (foaia nu e lipită, nicio muchie acolo), cea mai mare la mijloc și iar zero la capăt
   (capătul e liber, nimic nu-l mai îndoaie). Toate fâșiile au aceeași curbă, fiecare tăiată
   la lungimea ei: suprafața iese ca la o pagină care se întoarce, fără să se poată întinde
   ori unduia ca o pânză. */
function fasie(dm, l, th, kapa, K, U, Z, off) {
  // îndoirea are o limită: curbura cea mai mare, 1,5θ/l, nu trece de 1/rMin
  l = Math.max(l, 1.5 * th * HARTIE.rMin);
  const SUB = 3, h = dm / (K * SUB);
  let u = 0, z = 0, d = 0;
  U[off] = 0; Z[off] = 0;
  for (let j = 1; j <= K; j++) {
    for (let q = 0; q < SUB; q++) {
      const d2 = d + h / 2, t = Math.min(1, d2 / l);
      const phi = Math.min(Math.PI - 0.04, th * t * t * (3 - 2 * t) + (kapa * d2 * d2) / (d2 + l));
      u += Math.cos(phi) * h; z += Math.sin(phi) * h; d += h;
    }
    U[off + j] = u; Z[off + j] = z;
  }
}
/* Fibrele și răsucirea schimbă lungimea îndoirii și unghiul doar liniar în lungul pliului
   (o abatere mică spre con): foaia rămâne o suprafață care se rulează fără să se întindă. */
const lungFasiei = (l, p, L) => l * (1 + 0.06 * (2 * p / L - 1));
const unghiulFasiei = (th, p, L, tw = 0) => th * (1 + (0.02 + tw) * (2 * p / L - 1));

/* ---- hârtia ridicată pe placa video (WebGL) ----
   Lumina se calculează pe fiecare pixel, din normala netezită a hârtiei: umbrirea
   iese perfect lină, fără fațete ori fire. Adâncimea (z) hotărăște singură ce strat al
   ruloului e deasupra.

   UMBRELE sunt adevărate, nu desenate: întâi se desenează hârtia văzută dinspre lumină,
   ținând minte, pentru fiecare punct al acestei „hărți a umbrelor”, cât de aproape de
   lumină e hârtia acolo. Apoi fiecare punct, de pe foaia de dedesubt, de pe banner ori
   de pe hârtia însăși, întreabă harta dacă e ceva între el și lumină. Lumina e întinsă
   (nu un punct), deci umbra e clară unde hârtia e aproape și tot mai moale cu cât e mai
   departe (cât de moale, se măsoară: întâi se caută cât de departe sunt bucățile care
   umbresc, apoi se face media pe o arie pe măsură). */
const GL_LUMINA = `
uniform sampler2D uSM; uniform vec3 uE1; uniform vec3 uE2; uniform vec3 uLs;
uniform vec4 uB; uniform vec2 uDz; uniform float uPen; uniform float uCaut; uniform float uTx; uniform float uBias;
float adanc(vec2 uv) { return dot(texture2D(uSM, uv), vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0)); }
// cât din lumină trece pe la o probă: cele patru pătrățele vecine ale hărții, cântărite după
// cât de aproape sunt (altfel fiecare probă e „da sau nu” și umbra iese în grăunțe)
float trece(vec2 uv, float d) {
  vec2 t = uv / uTx - 0.5, f = fract(t), b = (floor(t) + 0.5) * uTx;
  float a00 = step(adanc(b), d), a10 = step(adanc(b + vec2(uTx, 0.0)), d);
  float a01 = step(adanc(b + vec2(0.0, uTx)), d), a11 = step(adanc(b + vec2(uTx)), d);
  return mix(mix(a00, a10, f.x), mix(a01, a11, f.x), f.y);
}
float lumina(vec3 P) {
  vec2 uv = (vec2(dot(P, uE1), dot(P, uE2)) - uB.xy) * uB.zw;
  float d = (dot(P, uLs) - uDz.x) * uDz.y;
  vec2 g = vec2(0.0);
  float bias = uBias * uDz.y;
#ifdef GL_OES_standard_derivatives
  // panta suprafeței pe hartă: fiecare probă se compară cu suprafața ei, nu cu un plan drept,
  // ca hârtia să nu-și facă singură umbră acolo unde e doar înclinată
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  float ddx = dFdx(d), ddy = dFdy(d), det = dx.x * dy.y - dx.y * dy.x;
  if (abs(det) > 1e-14) g = clamp(vec2(ddx * dy.y - ddy * dx.y, ddy * dx.x - ddx * dy.x) / det, vec2(-30.0), vec2(30.0));
#else
  bias = (uBias + 2.0) * uDz.y;
#endif
  float rot = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float s = 0.0, n = 0.0;
  // căutarea a ce umbrește: aceeași pentru toți pixelii (rotită la fiecare pixel, unii nu
  // găseau nimic și ieșeau luminați de tot, ca niște puncte albe în marginea umbrei)
  for (int i = 0; i < 24; i++) {
    float fi = float(i), r = sqrt((fi + 0.5) / 24.0) * uCaut, a = fi * 2.39996;
    vec2 o = r * vec2(cos(a), sin(a));
    float db = adanc(uv + o), dr = d + dot(g, o);
    if (db > dr + bias) { s += db - dr; n += 1.0; }
  }
  if (n < 0.5) {
    // nimic în cercul mare; dar o margine de hârtie foarte subțire (lângă pliu) poate scăpa
    // printre probele lui: se mai caută des, chiar lângă punct
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398 + 0.3927;
      vec2 o = 3.0 * uTx * vec2(cos(a), sin(a));
      float db = adanc(uv + o), dr = d + dot(g, o);
      if (db > dr + bias) { s += db - dr; n += 1.0; }
    }
    if (n < 0.5) return 1.0;
  }
  // cea mai mică estompare: cât 3 pătrățele ale hărții (mai puțin ar ieși în trepte)
  float pen = max(3.0 * uTx, (s / n) / uDz.y * uPen);
  float lit = 0.0;
  for (int i = 0; i < 48; i++) {
    float fi = float(i), r = sqrt((fi + 0.5) / 48.0) * pen, a = fi * 2.39996 + rot;
    vec2 o = r * vec2(cos(a), sin(a));
    lit += trece(uv + o, d + dot(g, o) + bias);
  }
  return lit / 48.0;
}`;
// cât trece pânza hârtiei ridicate dincolo de colțul bannerului (pentru umbră)
const MARGINE = 48;
// cât de închisă e umbra din plin: hârtia lasă lumina să treacă, iar camera e luminată și din jur
const TARIE_UMBRA = 0.16;
const GL_ANTET = `#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;
// harta umbrelor: hârtia văzută dinspre lumină; în culoare se ține cât de aproape de lumină e
const GL_HARTA_V = `
attribute float aZ; attribute vec2 aW;
uniform vec3 uE1; uniform vec3 uE2; uniform vec3 uLs; uniform vec4 uB; uniform vec2 uDz;
varying float vd;
void main() {
  vec3 P = vec3(aW, aZ);
  vec2 uv = (vec2(dot(P, uE1), dot(P, uE2)) - uB.xy) * uB.zw;
  vd = (dot(P, uLs) - uDz.x) * uDz.y;
  gl_Position = vec4(uv * 2.0 - 1.0, 1.0 - 2.0 * vd, 1.0);
}`;
const GL_HARTA_F = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying float vd;
void main() {
  vec4 e = fract(vd * vec4(1.0, 255.0, 65025.0, 16581375.0));
  e -= e.yzww * vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);
  gl_FragColor = e;
}`;
// foaia de dedesubt și bannerul (planul z = 0): doar umbra care cade pe ele
const GL_JOS_V = `
attribute vec2 aP;
uniform vec2 uR; uniform float uMg;
varying vec2 vW;
void main() {
  vW = vec2(aP.x, uR.y - aP.y);
  gl_Position = vec4((aP.x + uMg) / (uR.x + 2.0 * uMg) * 2.0 - 1.0, 1.0 - (aP.y + uMg) / (uR.y + 2.0 * uMg) * 2.0, 0.99, 1.0);
}`;
const GL_JOS_F = GL_ANTET + GL_LUMINA + `
varying vec2 vW;
uniform float uTarie;
void main() {
  float a = (1.0 - lumina(vec3(vW, 0.0))) * uTarie;
  a = clamp(a + (h(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0);
  // hârtia lasă lumina să treacă: umbra ei nu e neagră, e caldă și deschisă
  gl_FragColor = vec4(vec3(96.0, 74.0, 82.0) / 255.0 * a, a);
}`;
const GL_HARTIE_V = `
attribute vec2 aP; attribute float aZ; attribute vec3 aN; attribute float aD; attribute float aQ; attribute vec2 aW;
uniform vec2 uR; uniform float uMg;
varying vec3 vN; varying float vZ; varying float vD; varying float vQ; varying vec2 vW;
void main() {
  vN = aN; vZ = aZ; vD = aD; vQ = aQ; vW = aW;
  gl_Position = vec4((aP.x + uMg) / (uR.x + 2.0 * uMg) * 2.0 - 1.0, 1.0 - (aP.y + uMg) / (uR.y + 2.0 * uMg) * 2.0, clamp(0.9 - aZ / 400.0, 0.0, 1.0), 1.0);
}`;
const GL_HARTIE_F = GL_ANTET + GL_LUMINA + `
varying vec3 vN; varying float vZ; varying float vD; varying float vQ; varying vec2 vW;
uniform vec3 uL; uniform vec2 uM; uniform vec3 uA; uniform float uG;
uniform vec2 uF; uniform vec2 uU; uniform vec2 uHero; uniform vec3 uGd;
uniform vec3 uBg; uniform vec3 uC0; uniform vec3 uC1; uniform vec2 uAlf; uniform float uTarie;
uniform vec4 uLinSt; uniform vec4 uLinJos;
// cât din pixel acoperă linia de 1 px de pe marginea hârtiei (v: depărtarea de margine)
float peMargine(float v) {
#ifdef GL_OES_standard_derivatives
  float w = max(fwidth(v), 0.05);
  return clamp((1.0 - v) / w + 0.5, 0.0, 1.0);
#else
  return 1.0 - step(1.0, v);
#endif
}
float zg(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec3 nf = normalize(vN);
  // punctul întreabă harta umbrelor de pe partea hârtiei dinspre lumină, cu grosimea ei mai
  // încolo: hârtia nu se mai umbrește singură (în fire și grăunțe) unde lumina o atinge razant
  float lit = lumina(vec3(vW, vZ) + (dot(nf, uLs) > 0.0 ? nf : -nf) * 1.5);
  bool dos = nf.z < 0.0;                       // vedem dosul hârtiei
  vec3 N = dos ? -nf : nf;
  // hârtia e mată: lumina „se înfășoară” peste rotunjime, fără treceri bruște ori luciu
  float w = max(0.0, (dot(N, uL) + 0.4) / 1.4);
  float w0 = (uL.z + 0.4) / 1.4;
  float I = (0.7 + 0.3 * w) / (0.7 + 0.3 * w0);
  // fața are exact culoarea bannerului din locul de unde s-a ridicat (același degrade):
  // e aceeași foaie, nu o formă pusă peste ea
  vec2 mat = uF + vQ * uU + vD * uM;
  vec2 hp = vec2(mat.x, uHero.y - mat.y);
  float t = clamp(0.5 + dot(hp - 0.5 * uHero, uGd.xy) / uGd.z, 0.0, 1.0);
  vec3 fata = mix(uBg, mix(uC0, uC1, t), mix(uAlf.x, uAlf.y, t));
  // liniile subțiri de pe marginile bannerului (albă pe stânga, mov-pal jos) sunt pe hârtie:
  // se ridică odată cu ea, nu se opresc la pliu
  fata = mix(fata, uLinJos.rgb, uLinJos.a * peMargine(mat.y));
  fata = mix(fata, uLinSt.rgb, uLinSt.a * peMargine(mat.x));
  vec3 c;
  if (dos) {
    c = vec3(248.0, 247.0, 250.0) / 255.0 * I;
    float prin = max(0.0, dot(nf, uL)) * uG;
    // translucență: puțină lumină trece prin hârtie dinspre fața ascunsă
    c = mix(c, vec3(226.0, 220.0, 245.0) / 255.0, 0.22 * prin);
    // se străvede fața, abia: hârtia e opacă în proporție de vreo 92%
    c = mix(c, fata * vec3(0.96, 0.94, 1.0), 0.06 * uG * (0.4 + 0.6 * max(0.0, dot(nf, uL))));
    // fibrele hârtiei, pe dos: abia vizibile, legate de hârtie (se mișcă odată cu ea)
    vec2 q = vec2(vQ, vD);
    c *= 0.988 + 0.024 * (0.6 * zg(q * vec2(0.22, 0.8)) + 0.4 * zg(q * vec2(0.7, 2.1)));
  } else {
    I = 1.0 - 0.14 * (1.0 - I);   // fața bannerului rămâne aproape de culoarea lui
    c = fata * I;
  }
  // lumina caldă reflectată de foaia crem de dedesubt
  c = mix(c, vec3(255.0, 238.0, 205.0) / 255.0, 0.3 * max(0.0, dot(N.xy, uM)) * max(0.0, 1.0 - vZ / 45.0));
  // lumina din jur vine și de la pagina de lângă banner (stânga și jos)
  c = mix(c, uA, 0.07 * max(0.0, dot(N.xy, vec2(-0.6, -0.8))));
  // umbra adevărată (din harta umbrelor), exact ca pe banner: e aceeași foaie, deci umbra
  // trece de pe banner pe clapă fără nicio margine
  c = mix(c, vec3(96.0, 74.0, 82.0) / 255.0, (1.0 - lit) * uTarie);
  // un zgomot de o jumătate de treaptă de culoare: degradeurile foarte line nu se mai văd în trepte
  c += (h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 17.31) - 1.0) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;
const GL_MUCHIE_V = `
attribute vec2 aP; attribute float aZ; attribute vec4 aC;
uniform vec2 uR; uniform float uMg;
varying vec4 vC;
void main() {
  vC = aC;
  gl_Position = vec4((aP.x + uMg) / (uR.x + 2.0 * uMg) * 2.0 - 1.0, 1.0 - (aP.y + uMg) / (uR.y + 2.0 * uMg) * 2.0, clamp(0.9 - aZ / 400.0 - 0.003, 0.0, 1.0), 1.0);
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
  const loc = {};
  return { pr, u: (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(pr, n))) };
}

function pregatesteGL(gl, M, K) {
  gl.getExtension("OES_standard_derivatives");
  const hartie = programGL(gl, GL_HARTIE_V, GL_HARTIE_F, ["aP", "aZ", "aN", "aD", "aQ", "aW"]);
  const harta = programGL(gl, GL_HARTA_V, GL_HARTA_F, ["_p", "aZ", "_n", "_d", "_q", "aW"]);
  const jos = programGL(gl, GL_JOS_V, GL_JOS_F, ["aP"]);
  const muchie = programGL(gl, GL_MUCHIE_V, GL_MUCHIE_F, ["aP", "aZ", "aC"]);
  if (!hartie || !harta || !jos || !muchie) return null;
  // harta umbrelor: o textură în care se scrie, cu adâncimea ei
  const SM = 1024;
  const tx = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SM, SM, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const rb = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SM, SM);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  const bun = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!bun) return null;
  const idx = [];
  for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) {
    const k00 = i * (K + 1) + j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
    idx.push(k00, k10, k11, k00, k11, k01);
  }
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  return {
    hartie, harta, jos, muchie, ib, nIdx: idx.length, SM, tx, fb,
    vb: gl.createBuffer(), eb: gl.createBuffer(), jb: gl.createBuffer(),
    date: new Float32Array((M + 1) * (K + 1) * 10),
    muchii: new Float32Array(M * 6 * 7),
  };
}

function renderColtulCuCitat(hero) {
  if (hero.querySelector(".colt")) return;
  // citatul de acum, din bază (ori ținut minte de data trecută); până vine, foaia e goală
  const dinBaza = (d) => ({ id: d.id, text: d.text, author: d.autor || "" });
  const dinCacheCitat = dinCache("citat");
  let q = dinCacheCitat ? dinBaza(dinCacheCitat) : null;
  const { W, H, M, K } = COLT;
  const R = COLT.ridicat, P0 = COLT.repaus;

  const colt = document.createElement("div");
  colt.className = "colt";
  colt.setAttribute("role", "img");
  const eticheta = () => colt.setAttribute("aria-label", q ? `Citat: „${q.text}”${q.author ? `, ${q.author}` : ""}` : "Citat");
  eticheta();
  colt.style.cssText = `--cw:${W}px;--ch:${H}px`;
  const cv = document.createElement("canvas");
  cv.className = "colt__canvas";
  colt.append(cv);
  hero.classList.add("page-hero--cu-bilet");
  hero.append(colt);
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const umbre = [0, 1, 2, 3].map(() => document.createElement("canvas"));
  const filtru = "filter" in CanvasRenderingContext2D.prototype;   // estomparea gaussiană a pânzei
  // culoarea paginii din jur (lumina ambientală reflectată de ea)
  const fundal = (() => {
    const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);
    return m && m.length >= 3 && m[3] !== "0" ? m.slice(0, 3).map((v) => +v / 255) : [0.957, 0.984, 0.973];
  })();
  /* culoarea bannerului: degradeul lui peste ce e în spatele lui, citit din stil (ca fața
     ridicată să fie exact ca restul bannerului) */
  const banner = (() => {
    const rgba = (t) => { const m = (t || "").match(/[\d.]+/g); return m ? m.map(Number) : null; };
    const opac = (c) => c && c.length >= 3 && (c.length < 4 || c[3] > 0);
    let fond = rgba(getComputedStyle(hero).backgroundColor);
    for (let el = hero.parentElement; !opac(fond) && el; el = el.parentElement) fond = rgba(getComputedStyle(el).backgroundColor);
    const bg = opac(fond) ? fond.slice(0, 3).map((v) => v / 255) : [1, 1, 1];
    // liniile de pe margini: umbrele „inset” de 1 px din stil (spre dreapta = stânga, în sus = jos)
    const linie = (dx, dy) => {
      for (const m of getComputedStyle(hero).boxShadow.matchAll(/(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px[^,]*?inset/g)) {
        if (+m[2] === dx && +m[3] === dy) { const c = rgba(m[1]); return [c[0] / 255, c[1] / 255, c[2] / 255, c.length > 3 ? c[3] : 1]; }
      }
      return [0, 0, 0, 0];
    };
    const linSt = linie(1, 0), linJos = linie(0, -1);
    const g = getComputedStyle(hero).backgroundImage.match(/linear-gradient\(\s*([\d.]+)deg\s*,\s*(rgba?\([^)]*\))[^,]*,\s*(rgba?\([^)]*\))/);
    if (!g) return { bg, linSt, linJos, c0: FATA.map((v) => v / 255), c1: FATA.map((v) => v / 255), a0: 1, a1: 1, ung: Math.PI * 0.75 };
    const c0 = rgba(g[2]), c1 = rgba(g[3]);
    return { bg, linSt, linJos, c0: c0.slice(0, 3).map((v) => v / 255), c1: c1.slice(0, 3).map((v) => v / 255), a0: c0.length > 3 ? c0[3] : 1, a1: c1.length > 3 ? c1[3] : 1, ung: (+g[1] * Math.PI) / 180 };
  })();
  /* lumina pentru umbre: o bază legată de direcția ei și cât cuprinde harta umbrelor */
  const LZ = (() => {
    const L = LUM_U, e1 = unitar([-L[2], 0, L[0]]);
    const e2 = [L[1] * e1[2] - L[2] * e1[1], L[2] * e1[0] - L[0] * e1[2], L[0] * e1[1] - L[1] * e1[0]];
    const pr = (v, P) => v[0] * P[0] + v[1] * P[1] + v[2] * P[2];
    let a1 = 1e9, b1 = -1e9, a2 = 1e9, b2 = -1e9, ad = 1e9, bd = -1e9;
    for (const x of [-80, W + 80]) for (const y of [-80, H + 80]) for (const z of [0, 260]) {
      const P = [x, y, z], s1 = pr(e1, P), s2 = pr(e2, P), d = pr(L, P);
      a1 = Math.min(a1, s1); b1 = Math.max(b1, s1); a2 = Math.min(a2, s2); b2 = Math.max(b2, s2); ad = Math.min(ad, d); bd = Math.max(bd, d);
    }
    const lat = Math.max(b1 - a1, b2 - a2), mare = 0.08;   // mare: cât de întinsă e lumina
    return { L, e1, e2, B: [a1, a2, 1 / lat, 1 / lat], Dz: [ad - 1, 1 / (bd - ad + 2)], pen: mare / lat, caut: (mare * 220) / lat };
  })();
  const pune = (P) => {
    gl.uniform3f(P.u("uE1"), ...LZ.e1); gl.uniform3f(P.u("uE2"), ...LZ.e2); gl.uniform3f(P.u("uLs"), ...LZ.L);
    gl.uniform4f(P.u("uB"), ...LZ.B); gl.uniform2f(P.u("uDz"), ...LZ.Dz);
  };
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
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    // hârtia ridicată și umbra ei nu sunt prinse în chenarul bannerului: pânza de sus are o
    // margine de jur împrejur, ca nimic să nu fie tăiat drept, ca într-o cutie
    const G = MARGINE;
    cvGL.width = Math.round((W + 2 * G) * dpr); cvGL.height = Math.round((H + 2 * G) * dpr);
    cvGL.style.width = W + 2 * G + "px"; cvGL.style.height = H + 2 * G + "px";
    cvGL.style.left = -G + "px"; cvGL.style.top = -G + "px";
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
    fasie(dm, lungFasiei(P0.l, pp, LP), unghiulFasiei(P0.t, pp, LP), 1 / 900, K, U1, Z1, 0);
    let hi = 0; for (let j = 0; j <= K; j++) hi = Math.max(hi, U1[j]);
    return delta > hi + 4;
  };
  let e1 = hR - 36;
  while (e1 > 60) {
    const de = INSET + 70, x = de * tx, y = ((e1 + 12) * LR) / R.b + de * ty;
    if (vizibilInRepaus(x, y)) break;
    e1 -= 1;
  }
  const e2 = e1 - 16;
  const FONT_CITAT = (f) => `italic ${f}px Georgia, "Times New Roman", serif`;
  const FONT_AUTOR = (f) => `600 ${f}px Georgia, "Times New Roman", serif`;
  // rândurile sunt paralele cu pliul, deci coboară spre dreapta: unul la depărtarea e de colț
  // se termină unde ar ajunge prea aproape de marginea de jos a bannerului
  const capat = (e) => (e * LR) / hR - 23;
  const lat = (t, font) => { ctx.font = font; return ctx.measureText(t).width; };
  /* Cum se așază citatul: pe un rând, cât mai mare (până la 11 px), cu autorul dedesubt;
     dacă nu încape, pe două rânduri, cu autorul după al doilea. Autorul lung pornește
     de la începutul rândului și, la nevoie, se scrie mai mic. */
  let asezare = null;
  const potrivesteCitatul = () => {
    asezare = null;
    if (!q) return;
    const loc1 = capat(e1) - INSET, loc2 = capat(e2) - INSET;
    const autor = q.author ? `— ${q.author}` : "";
    const citat = `„${q.text}”`;
    for (let f = 14.5; f >= 11 && !asezare; f -= 0.5) {
      if (lat(citat, FONT_CITAT(f)) <= loc1) asezare = { f, linii: [citat] };
    }
    if (!asezare) {
      // pe două rânduri: dintre rupturile care încap, cea în care rândurile sunt cât mai
      // egal de pline (nu un cuvânt singur pe al doilea); la versuri, întâi ruptura versului
      const cuv = citat.split(" ");
      const vers = citat.indexOf(" / ");
      const rupturi = cuv.slice(1).map((_, i) => [cuv.slice(0, i + 1).join(" "), cuv.slice(i + 1).join(" ")]);
      for (let f = 13; f >= 10 && !asezare; f -= 0.5) {
        let bun = null;
        const incearca = ([r1, r2], vers) => {
          const w1 = lat(r1, FONT_CITAT(f));
          if (w1 > loc1) return;
          const w2 = lat(r2, FONT_CITAT(f));
          for (let fa = Math.min(11, f); fa >= 9.5; fa -= 0.5) {
            const wa = autor ? 8 + lat(autor, FONT_AUTOR(fa)) : 0;
            if (w2 + wa > loc2) continue;
            const plin = Math.max(w1 / loc1, (w2 + wa) / loc2) - (vers ? 1 : 0);
            if (!bun || plin < bun.plin) bun = { plin, f, linii: [r1, r2], autor: autor && { s: INSET + w2 + 8, f: fa } };
            return;
          }
        };
        if (vers > 0) incearca([citat.slice(0, vers), citat.slice(vers + 3)], true);
        rupturi.forEach((r) => incearca(r, false));
        if (bun) { delete bun.plin; asezare = bun; }
      }
    }
    // tot nu încape: pe un rând, cu literă mai mică
    for (let f = 10.5; f >= 9.5 && !asezare; f -= 0.5) {
      if (lat(citat, FONT_CITAT(f)) <= loc1) asezare = { f, linii: [citat] };
    }
    if (!asezare) asezare = { f: 9.5, linii: [citat] };     // (nu se întâmplă la citatele de acum)
    if (asezare.linii.length === 1 && autor) {
      let s = INSET + 34, fa = 11;
      if (s + lat(autor, FONT_AUTOR(fa)) > capat(e2)) s = INSET;
      while (s + lat(autor, FONT_AUTOR(fa)) > capat(e2) && fa > 9.5) fa -= 0.5;
      asezare.autor = { s, f: fa };
    }
  };
  potrivesteCitatul();

  /* Butoanele de sub citat: pe foaia descoperită, chiar în colț, sub autor (aplecate ca
     scrisul n-ar încăpea: rândurile coboară spre marginea bannerului). Se văd doar cât
     colțul e ridicat; din tastatură, colțul se ridică singur când ajungi la ele. */
  const voturi = creeazaBara("citat", (d) => schimbaCitatul(d));
  const vot = voturi.el;
  vot.classList.add("colt-vot");
  hero.append(vot);
  let vazut = -1;
  const arataBara = () => {
    const v = Math.round(strans((st.s - 0.72) / 0.2, 0, 1) * 20) / 20;
    if (v === vazut) return;
    vazut = v;
    vot.style.opacity = String(v);
    vot.classList.toggle("is-vazut", v > 0.6);
  };

  /* Citatul se scrie o singură dată, pe o pânză a lui: cerneala intră puțin în fibre
     (un halou abia vizibil în jurul literelor) și se prinde neuniform (margini ușor
     zdrențuite, mai palidă pe alocuri, după fibre culcate în lungul foii). */
  let strat = null;
  const fibra = (i, j) => {
    let x = (i * 374761393 + j * 668265263) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };
  const zgFibre = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(fibra(i, j), fibra(i + 1, j), sx), lerp(fibra(i, j + 1), fibra(i + 1, j + 1), sx), sy);
  };
  const facStratul = () => {
    const c = document.createElement("canvas");
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const x = c.getContext("2d");
    if (!x) return c;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scrie = (text, px, py, font, cul) => {
      x.save();
      x.translate(px, H - py); x.rotate(unghi);
      x.font = font;
      x.fillStyle = `rgb(${cul})`;
      x.shadowColor = `rgb(${cul} / 0.32)`; x.shadowBlur = 0.9 * dpr;
      x.fillText(text, 0, 0);
      x.restore();
    };
    if (!q || !asezare) return c;
    const { f, linii, autor } = asezare;
    linii.forEach((t, n) => {
      const e = n ? e2 : e1;
      scrie(t, INSET * tx, (e * LR) / R.b + INSET * ty, FONT_CITAT(f), "74 63 46");
    });
    if (autor) scrie(`— ${q.author}`, autor.s * tx, (e2 * LR) / R.b + autor.s * ty, FONT_AUTOR(autor.f), "138 117 86");
    try {
      const im = x.getImageData(0, 0, c.width, c.height), d = im.data, w = c.width, sc = 1 / dpr;
      for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < w; xx++) {
        const o = (yy * w + xx) * 4 + 3;
        if (!d[o]) continue;
        const fib = zgFibre(xx * sc / 2.6, yy * sc / 0.9), por = zgFibre(xx * sc / 0.8 + 50, yy * sc / 0.8);
        let a = d[o] * (0.8 + 0.2 * fib);
        if (d[o] < 230) a *= 0.72 + 0.28 * por;      // marginile literelor, neuniforme
        d[o] = a;
      }
      x.putImageData(im, 0, 0);
    } catch { /* fără acces la pixeli: rămâne scrisul curat */ }
    return c;
  };

  /* ---- starea mișcării ---- */
  const linistit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const st = {
    s: 0, vs: 0,               // cât s-a dezlipit (0 = repaus, 1 = ridicat)
    th: P0.t, vth: 0,          // unghiul până la care se rulează
    gy: 0, vgy: 0,             // lăsarea vârfului în planul ecranului (gravitație + inerție)
    set: 0, set0: 0, tLasat: 0, // forma „prinsă”: după ce a stat ridicată, rămâne puțin ridicată
    hy: 0,                     // histereza: încotro s-a mișcat de curând (+1 sus, −1 jos)
    tw: 0, vtw: 0,             // răsucirea (vântul din lateral)
    fazaV: 0, fazaR: 0,        // fluturul la scroll iute; rafala de rezonanță
    trage: false, s0: 0, x0: 0, y0: 0, tintaTras: 0, thTras: 0, twTras: 0, // degetul (mausul apăsat)
    tinta: 0, peste: false, focus: false,
    vScroll: 0, aScroll: 0, ultimScroll: window.scrollY, tScroll: performance.now(), scrollPana: 0,
    timp: 0,
  };

  /* ---- plasa (refolosită de la un cadru la altul) ---- */
  const NP = (M + 1) * (K + 1);
  const U = new Float32Array(NP), Z = new Float32Array(NP), DMV = new Float32Array(M + 1), PV = new Float32Array(M + 1);
  const X3 = new Float32Array(NP), Y3 = new Float32Array(NP), Z3 = new Float32Array(NP);
  const SX = new Float32Array(NP), SY = new Float32Array(NP);     // pe ecran
  const UX = new Float32Array(NP), UY = new Float32Array(NP);     // umbra pe foaie
  const ordine = [];
  for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) ordine.push({ i, j, z: 0, dosul: false, c0: "", c1: "" });
  let geo = null;

  const cadru = () => {
    const s = st.s;
    const a = lerp(P0.a, R.a, s), b = lerp(P0.b, R.b, s);
    // lungimea îndoirii: din gramaj; puțin mai lungă cât se ridică (histereza), mai scurtă
    // (îndoire mai strânsă) după ce s-a „prins”
    const l = lerp(P0.l, R.l, strans(s, 0, 1.3)) * HARTIE.lg * (1 + 0.06 * st.hy) * (1 - 0.15 * st.set);
    const r = l * 0.2;
    const L = Math.hypot(a, b), D = a * b / L;
    const ux = b / L, uy = -a / L, mx = -a / L, my = -b / L;
    // gravitația și inerția îndoaie toată clapa la fel (fâșiile nu se întind, doar se curbează)
    const kapa = 1 / 900 + strans(-st.vth * 0.004, -0.003, 0.005) + 0.002 * st.set + (0.0006 * st.gy) / HARTIE.lg;
    const pc = (L * a * a) / (a * a + b * b);
    // o fâșie cade fix pe colț (altfel vârful s-ar teși între două fâșii); celelalte se
    // împart după lungimea celor două margini, ca vârfurile lor să fie la fel de dese pe
    // marginea din stânga ca pe cea de jos (altfel marginea din stânga iese în frânturi)
    const ic = strans(Math.round((M * a) / (a + b)), 6, M - 6);
    for (let i = 0; i <= M; i++) {
      const p = i <= ic ? (pc * i) / ic : pc + ((L - pc) * (i - ic)) / (M - ic);
      PV[i] = p;
      const dm = Math.max(0.6, Math.min(p * b / a, (L - p) * a / b));
      const off = i * (K + 1);
      DMV[i] = dm;
      fasie(dm, lungFasiei(l, p, L), unghiulFasiei(st.th, p, L, st.tw), kapa, K, U, Z, off);
      for (let j = 0; j <= K; j++) {
        const k = off + j;
        // hârtia nu intră în masă: nimic nu coboară sub foaia de dedesubt
        const x = p * ux + U[k] * mx, y = a + p * uy + U[k] * my, z = Math.max(0, Z[k]);
        X3[k] = x; Y3[k] = y; Z3[k] = z;
        // privită drept de sus: hârtia ridicată nu trece de marginea de unde s-a desprins
        // (o perspectivă o împingea în afară, ca și cum s-ar bucla spre exterior)
        SX[k] = x; SY[k] = H - y;
        // umbra: punctul dus pe foaie, după lumină
        UX[k] = x - z * (LUM_U[0] / LUM_U[2]);
        UY[k] = H - (y - z * (LUM_U[1] / LUM_U[2]));
      }
    }
    geo = { a, b, r, L, D, mx, my, ux, uy };
    deseneaza();
    arataBara();
  };

  /* Umbrirea e netedă: fiecare punct al plasei are normala lui (din vecini),
     iar fiecare bucată se colorează cu un degrade între culorile capetelor ei,
     în lungul fâșiei, acolo unde lumina se schimbă. Așa nu se văd fațete. */
  const NX = new Float32Array(NP), NY = new Float32Array(NP), NZ = new Float32Array(NP);
  /* Normala: direcția în lungul fâșiei, din fâșia însăși; direcția de-a curmezișul, din
     fâșiile vecine, luate la ACEEAȘI depărtare de pliu (nu la același număr de punct: fâșiile
     au lungimi diferite, iar spre capete punctul cu același număr e în alt loc al ruloului,
     de ieșea lumina în fâșii). Unde vecina e prea scurtă, direcția pliului. */
  const peFasie = (i, d, o) => {
    const t = (d / DMV[i]) * K, j0 = Math.max(0, Math.min(K - 1, Math.floor(t))), f = t - j0, k = i * (K + 1) + j0;
    o[0] = X3[k] + f * (X3[k + 1] - X3[k]); o[1] = Y3[k] + f * (Y3[k + 1] - Y3[k]); o[2] = Z3[k] + f * (Z3[k + 1] - Z3[k]);
    return o;
  };
  const PA = [0, 0, 0], PB = [0, 0, 0];
  const normale = () => {
    for (let i = 0; i <= M; i++) for (let j = 0; j <= K; j++) {
      const k = i * (K + 1) + j, d = (DMV[i] * j) / K;
      const ia = Math.max(0, i - 1), ib = Math.min(M, i + 1), ja = Math.max(0, j - 1), jb = Math.min(K, j + 1);
      const kc = i * (K + 1) + ja, kd = i * (K + 1) + jb;
      const okA = ia !== i && DMV[ia] >= d - 1e-3, okB = ib !== i && DMV[ib] >= d - 1e-3;
      let v1;
      if (okA || okB) {
        const A = okA ? peFasie(ia, d, PA) : [X3[k], Y3[k], Z3[k]];
        const B = okB ? peFasie(ib, d, PB) : [X3[k], Y3[k], Z3[k]];
        v1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      } else v1 = [geo.ux, geo.uy, 0];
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
    // muchia se vede doar cât hârtia e ridicată: la capătul pliului, unde abia s-a dezlipit de
    // foaie, nu e nicio muchie luminată (ieșeau puncte albe sub marginea bannerului)
    const sus = Math.min(1, Math.min(Z3[kA], Z3[kB]) / 3);
    if (sus < 0.02) return null;
    const lam = Math.max(0, e[0] * LUM[0] + e[1] * LUM[1] + e[2] * LUM[2]);
    const I = (AMB + DIF * lam) / PLAT;
    // unde lumina cade pe fața pe care n-o vedem, muchia subțire se luminează pe dinăuntru
    const sv = NZ[kA] >= 0 ? 1 : -1;
    const prin = Math.max(0, -sv * (NX[kA] * LUM[0] + NY[kA] * LUM[1] + NZ[kA] * LUM[2])) * HARTIE.prin;
    const c = DOS.map((v, n) => lerp(strans(v * (0.72 + 0.34 * I), 0, 255), [255, 251, 242][n], Math.min(1, 0.55 * prin)));
    return { kA, kB, c, alfa: sus * Math.min(1, 0.35 + 0.6 * e[2] + 0.15 * prin), lat: (0.4 + 1.1 * e[2]) * HARTIE.gros };
  };

  const desenGL = () => {
    normale();
    const A = glP.date;
    for (let i = 0; i <= M; i++) for (let j = 0; j <= K; j++) {
      const k = i * (K + 1) + j, o = k * 10;
      A[o] = SX[k]; A[o + 1] = SY[k]; A[o + 2] = Z3[k];
      A[o + 3] = NX[k]; A[o + 4] = NY[k]; A[o + 5] = NZ[k];
      A[o + 6] = (DMV[i] * j) / K;
      A[o + 7] = PV[i];
      A[o + 8] = X3[k]; A[o + 9] = Y3[k];
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, glP.vb);
    gl.bufferData(gl.ARRAY_BUFFER, A, gl.DYNAMIC_DRAW);
    const atribute = () => {
      for (let n = 0; n < 6; n++) gl.enableVertexAttribArray(n);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 40, 0);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 40, 8);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 40, 12);
      gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 40, 24);
      gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 40, 28);
      gl.vertexAttribPointer(5, 2, gl.FLOAT, false, 40, 32);
    };

    // 1. harta umbrelor: hârtia văzută dinspre lumină
    gl.bindFramebuffer(gl.FRAMEBUFFER, glP.fb);
    gl.viewport(0, 0, glP.SM, glP.SM);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.useProgram(glP.harta.pr);
    atribute();
    pune(glP.harta);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, glP.ib);
    gl.drawElements(gl.TRIANGLES, glP.nIdx, gl.UNSIGNED_SHORT, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    gl.viewport(0, 0, cvGL.width, cvGL.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glP.tx);
    const lumina = (P) => {
      pune(P);
      gl.uniform1i(P.u("uSM"), 0);
      gl.uniform1f(P.u("uPen"), LZ.pen); gl.uniform1f(P.u("uCaut"), LZ.caut); gl.uniform1f(P.u("uTx"), 1 / glP.SM);
      // pe foaie și pe banner: hârtia ridicată sub 2 px nu face umbră (o ascunde chiar ea), iar
      // harta n-o poate deosebi de foaie: ar ieși o linie punctată
      gl.uniform1f(P.u("uBias"), P === glP.jos ? 2.0 : 1.0);
    };

    // 2. umbra care cade pe foaia de dedesubt și pe banner
    for (let n = 1; n < 6; n++) gl.disableVertexAttribArray(n);
    const J = glP.jos;
    gl.useProgram(J.pr);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, glP.jb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-MARGINE, -MARGINE, W + MARGINE, -MARGINE, W + MARGINE, H + MARGINE, -MARGINE, -MARGINE, W + MARGINE, H + MARGINE, -MARGINE, H + MARGINE]), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.uniform2f(J.u("uR"), W, H); gl.uniform1f(J.u("uMg"), MARGINE);
    gl.uniform1f(J.u("uTarie"), TARIE_UMBRA);
    lumina(J);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // 3. hârtia
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.disable(gl.BLEND);
    const h = glP.hartie, u = h.u;
    gl.useProgram(h.pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, glP.vb);
    atribute();
    gl.uniform2f(u("uR"), W, H); gl.uniform1f(u("uMg"), MARGINE);
    gl.uniform3f(u("uA"), banner.bg[0], banner.bg[1], banner.bg[2]);
    gl.uniform1f(u("uG"), HARTIE.prin);
    gl.uniform3f(u("uL"), LUM[0], LUM[1], LUM[2]);
    gl.uniform2f(u("uM"), geo.mx, geo.my);
    gl.uniform2f(u("uF"), 0, geo.a);
    gl.uniform2f(u("uU"), geo.ux, geo.uy);
    const hw = hero.clientWidth || W, hh = hero.clientHeight || H;
    gl.uniform2f(u("uHero"), hw, hh);
    const gx = Math.sin(banner.ung), gy = -Math.cos(banner.ung);
    gl.uniform3f(u("uGd"), gx, gy, Math.abs(hw * gx) + Math.abs(hh * gy) || 1);
    gl.uniform3f(u("uBg"), ...banner.bg); gl.uniform3f(u("uC0"), ...banner.c0); gl.uniform3f(u("uC1"), ...banner.c1);
    gl.uniform2f(u("uAlf"), banner.a0, banner.a1);
    gl.uniform1f(u("uTarie"), TARIE_UMBRA);
    gl.uniform4f(u("uLinSt"), ...banner.linSt); gl.uniform4f(u("uLinJos"), ...banner.linJos);
    lumina(h);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, glP.ib);
    gl.drawElements(gl.TRIANGLES, glP.nIdx, gl.UNSIGNED_SHORT, 0);
    for (let n = 3; n < 6; n++) gl.disableVertexAttribArray(n);

    // 4. muchia: fâșii subțiri, cu lățimea și lumina după cât de întoarsă e spre noi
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
      const mu = glP.muchie;
      gl.useProgram(mu.pr);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.bindBuffer(gl.ARRAY_BUFFER, glP.eb);
      gl.bufferData(gl.ARRAY_BUFFER, E.subarray(0, n), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 28, 8);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 12);
      gl.uniform2f(mu.u("uR"), W, H); gl.uniform1f(mu.u("uMg"), MARGINE);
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
    if (!strat) strat = facStratul();
    ctx.drawImage(strat, 0, 0, W, H);
    // ocluzia de sub rulou: foaia se întunecă lângă pliu
    const g0x = fx, g0y = fy, g1x = fx + mx * r * 1.4, g1y = fy - my * r * 1.4;
    const go = ctx.createLinearGradient(g0x, g0y, g1x, g1y);
    go.addColorStop(0, "rgb(70 50 20 / 0.30)"); go.addColorStop(1, "rgb(70 50 20 / 0)");
    if (!glP) { ctx.fillStyle = go; ctx.fillRect(0, 0, W, H); }
    ctx.restore();

    // 2. umbra, în patru trepte după înălțime. Lumina vine dintr-o sursă întinsă: umbra e
    //    clară și închisă unde hârtia e aproape de foaie și tot mai difuză cu înălțimea.
    //    Hârtia e translucidă, deci umbra ei nu e neagră: e mai deschisă și bate în mov.
    //    Unde hârtia încă atinge masa (sub 2 px) nu e nicio umbră.
    //    Fiecare treaptă se estompează cu o estompare gaussiană adevărată, pe o pânză doar cât
    //    umbra ei, cu atâția pixeli cât îi trebuie (cea de lângă hârtie, la rezoluție întreagă):
    //    marginile ies netede, fără trepte. Fără filtru (browsere vechi), rămâne întinderea.
    const BENZI = [[2, 6, 1.1, 0.11], [6, 14, 3.2, 0.1], [14, 30, 6.7, 0.08], [30, 1e9, 13, 0.05]];
    const FARA = [0.5, 0.3, 0.17, 0.09];
    if (!glP) BENZI.forEach(([z0, z1, sigma, alfa], n) => {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, ceva = false;
      for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) {
        const k00 = i * (K + 1) + j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
        const zm = (Z3[k00] + Z3[k10] + Z3[k01] + Z3[k11]) / 4;
        if (zm < z0 || zm >= z1) continue;
        ceva = true;
        for (const k of [k00, k10, k01, k11]) {
          if (UX[k] < x0) x0 = UX[k]; if (UX[k] > x1) x1 = UX[k];
          if (UY[k] < y0) y0 = UY[k]; if (UY[k] > y1) y1 = UY[k];
        }
      }
      if (!ceva) return;
      const oc = umbre[n], ox = oc.getContext("2d");
      // pixeli ai pânzei mici pe un pixel de pagină
      const k = filtru ? Math.min(dpr, 2.2 / sigma) : FARA[n] * dpr;
      const bl = filtru ? sigma * k : 0, pad = Math.ceil(bl * 3) + 2;
      const bx = Math.floor(Math.max(-40, x0) * k) - pad, by = Math.floor(Math.max(-40, y0) * k) - pad;
      const w = Math.ceil(Math.min(W + 40, x1) * k) + pad - bx, h = Math.ceil(Math.min(H + 40, y1) * k) + pad - by;
      if (w <= 0 || h <= 0) return;
      if (oc.width < w || oc.height < h) { oc.width = Math.max(oc.width, w); oc.height = Math.max(oc.height, h); }
      ox.setTransform(1, 0, 0, 1, 0, 0);
      ox.filter = "none";
      ox.clearRect(0, 0, oc.width, oc.height);
      ox.setTransform(k, 0, 0, k, -bx, -by);
      ox.beginPath();
      for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) {
        const k00 = i * (K + 1) + j, k10 = k00 + K + 1, k01 = k00 + 1, k11 = k10 + 1;
        const zm = (Z3[k00] + Z3[k10] + Z3[k01] + Z3[k11]) / 4;
        if (zm < z0 || zm >= z1) continue;
        ox.moveTo(UX[k00], UY[k00]); ox.lineTo(UX[k10], UY[k10]); ox.lineTo(UX[k11], UY[k11]); ox.lineTo(UX[k01], UY[k01]); ox.closePath();
      }
      if (filtru) ox.filter = `blur(${bl.toFixed(2)}px)`;
      ox.fillStyle = `rgb(96 74 82 / ${alfa})`;
      ox.fill("nonzero");
      ox.filter = "none";
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(oc, 0, 0, w, h, bx / k, by / k, w / k, h / k);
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
  const pas = (acum) => {
    const dt = Math.min(0.033, (acum - ultim) / 1000 || 0.016); ultim = acum; st.timp += dt;
    if (!colt.offsetWidth) { ruleaza = false; return; }
    const D = geo ? geo.D : 120, mar = strans(130 / D, 0.6, 1.6);
    // scrollul: viteza se stinge dacă nu mai vin evenimente
    if (acum - st.tScroll > 90) { st.aScroll = (0 - st.vScroll) / 0.12; st.vScroll *= Math.exp(-dt / 0.06); }
    const aPag = strans(st.aScroll, -60000, 60000);   // pagina urcă pe ecran când derulezi în jos
    const vant = Math.abs(st.vScroll);
    // vântul: rafale lente, cu o direcție care se rotește încet
    const raf = 0.55 + 0.45 * Math.sin(st.timp * 0.31 + 2.4) * Math.sin(st.timp * 0.113 + 1.7);
    const psi = 0.6 * Math.sin(st.timp * 0.05) + 0.3 * Math.sin(st.timp * 0.13 + 1);
    const inLung = Math.cos(psi), lateral = Math.sin(psi);
    // forma „prinsă”: ținută ridicată, hârtia se obișnuiește cu forma; lăsată, își revine
    // logaritmic: repede la început, apoi tot mai încet, minute întregi
    if (st.s > 0.55) { st.set += (0.22 - st.set) * Math.min(1, dt / 1.5); st.set0 = st.set; st.tLasat = acum; }
    else if (st.set0 > 0) st.set = st.set0 * Math.max(0, 1 - 0.19 * Math.log(1 + (acum - st.tLasat) / 800));
    const T = st.trage ? st.tintaTras : st.peste ? st.tinta : st.focus ? 1 : st.set;
    // histereza: urcând, ruloul rămâne mai deschis; coborând, rămâne mai strâns
    if (Math.abs(st.vs) > 0.05) st.hy += (Math.sign(st.vs) - st.hy) * Math.min(1, dt / 0.35);
    else st.hy *= Math.exp(-dt / 2.5);

    // ridicarea: foaia doar stă pe masă (fără lipici); masa ei include aerul împins
    const ks = 70 * mar * mar * HARTIE.rig, cs = 1.1 * Math.sqrt(ks * HARTIE.mN);
    let Fs = (T > st.s ? 1 : 0.5) * ks * (T - st.s) - cs * st.vs - 1.5 * st.vs * Math.abs(st.vs) - aPag * 0.00003;
    // perna de aer: când se așază, aerul de sub foaie iese greu și o frânează
    const ap = st.s - st.set;
    if (st.vs < 0 && ap < 0.1) Fs -= 2.2 * cs * st.vs * (1 - Math.max(0, ap) / 0.1);
    // vântul, pe direcția lui, și portanța: aerul care trece peste rulou îl trage puțin în sus,
    // mai mult când ruloul se rotește (circulația din jurul lui)
    Fs += ks * 0.006 * adiere(st.timp, 2.4) * (0.6 + 0.4 * inLung);
    Fs += ks * (0.0025 * raf + 0.002 * strans(vant / 1000, 0, 2)) * (1 + 0.6 * Math.abs(st.vth));
    st.vs += (Fs / HARTIE.mN) * dt; st.s += st.vs * dt; st.s = strans(st.s, -0.2, 1.4);

    // unghiul ruloului: arc moale, frecvența după mărime, aer, flutur la scroll iute
    const thT = lerp(P0.t, R.t, strans(st.s, 0, 1.2)) - 0.08 * st.hy * strans(st.s, 0, 1) + st.thTras;
    const kt = 48 * mar * mar * HARTIE.rig, ct = 5.5 * mar * Math.sqrt(HARTIE.mN);
    // inerția de rotație: cu cât e mai multă hârtie rulată, cu atât pornește și se oprește mai greu
    const mT = HARTIE.mN * (1 + 0.5 * strans(st.s, 0, 1.3) * (D / 130));
    let Ft = kt * (thT - st.th) - ct * st.vth - 0.9 * st.vth * Math.abs(st.vth);
    // limita de îndoire: spre capete, arcul se întărește repede (o oprire fermă, dar nu de zid)
    const peste = st.th - 2.9, sub = 2.0 - st.th;
    if (peste > 0) Ft -= kt * (4 * peste + 120 * peste * peste * peste);
    if (sub > 0) Ft += kt * (4 * sub + 120 * sub * sub * sub);
    // turbionii care se desprind de pe muchie la scroll iute: flutur pe frecvența Strouhal, f ≈ 0,1·V/A
    const fV = Math.min(6, (0.1 * vant) / Math.max(8, 0.12 * D));
    st.fazaV += 2 * Math.PI * fV * dt;
    Ft += aPag * 0.00012 + strans(vant * vant * 2.5e-7, 0, 6) * (Math.sin(st.fazaV) + 0.35 * Math.sin(2.1 * st.fazaV + 1));
    // rafalele: o parte din ele bate aproape de frecvența proprie a ruloului; cât ține rafala,
    // mișcarea se adună (rezonanță), apoi se stinge
    st.fazaR += Math.sqrt(kt / mT) * 0.97 * dt;
    const tine = Math.pow(Math.max(0, Math.sin(st.timp * 0.07 + 0.5)), 4);
    Ft += kt * (0.02 * adiere(st.timp, 0) * (0.6 + 0.4 * inLung) + 0.012 * tine * Math.sin(st.fazaR));
    st.vth += (Ft / mT) * dt; st.th += st.vth * dt; st.th = strans(st.th, 1.8, 3.05);

    // răsucirea: vântul din lateral ridică un capăt al pliului mai mult decât pe celălalt
    const kw = 40 * mar * mar * HARTIE.rig;
    const Fw = kw * (st.twTras - st.tw) - 4.5 * mar * st.vtw + kw * 0.035 * lateral * (0.5 + 0.5 * adiere(st.timp, 3.3));
    st.vtw += (Fw / mT) * dt; st.tw += st.vtw * dt; st.tw = strans(st.tw, -0.08, 0.08);

    // vârful lăsat de gravitație, împins de inerție și de vânt (în planul foii: aproape fără aer antrenat)
    const Fg = -60 * st.gy - 7 * st.vgy - aPag * 0.0009 + 60 * 0.15 * adiere(st.timp, 1.1) * (0.7 + 0.3 * lateral);
    st.vgy += (Fg / HARTIE.mP) * dt; st.gy += st.vgy * dt; st.gy = strans(st.gy, -1.5, 1.5);


    const energie = Math.abs(T - st.s) + Math.abs(st.vs) + Math.abs(thT - st.th) + Math.abs(st.vth) + Math.abs(st.vgy) / 4 + Math.abs(st.vtw) + vant / 500 + (st.set > 0.002 ? 0.003 : 0);
    const vantul = batesteVantul();
    // când doar adie vântul, ajung 30 de cadre pe secundă
    if (energie > 0.02 || acum - st.tScroll < 200 || acum - ultimDesen > 30) { cadru(); ultimDesen = acum; }
    if (energie > 0.002 || acum - st.tScroll < 200 || vantul) requestAnimationFrame(pas);
    else ruleaza = false;
  };
  const porneste = () => {
    if (linistit) { st.s = st.trage ? st.tintaTras : st.peste ? st.tinta : st.focus ? 1 : 0; st.th = lerp(P0.t, R.t, strans(st.s, 0, 1)); cadru(); return; }
    if (!ruleaza) { ruleaza = true; ultim = performance.now(); requestAnimationFrame(pas); }
  };

  // cu mausul apăsat pe colț, hârtia se ia ca între degete: urmează mâna, cu arcul ei
  const trage = (px, py) => {
    const dx = px - st.x0, dy = st.y0 - py;                 // y în sus
    const g = geo || { a: R.a, b: R.b, L: Math.hypot(R.a, R.b) };
    st.tintaTras = strans(st.s0 + (dx + 0.5 * dy) / 230, 0, 1.08);   // mai mult n-ar încăpea pe pânză
    st.thTras = strans(dy / 260, -0.25, 0.45);
    st.twTras = strans((dx * g.b - dy * g.a) / g.L / 1200, -0.1, 0.1);
    porneste();
  };
  hero.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.pointerType === "touch") return;
    const bx = cv.getBoundingClientRect();
    const px = e.clientX - bx.left, py = e.clientY - bx.top;
    if (!peColt(px, py)) return;
    e.preventDefault();
    try { hero.setPointerCapture(e.pointerId); } catch { /* nimic */ }
    st.trage = true; st.s0 = Math.max(st.s, st.tinta); st.x0 = px; st.y0 = py;
    hero.style.cursor = "grabbing";
    trage(px, py);
  });
  const lasa = () => {
    if (!st.trage) return;
    st.trage = false; st.thTras = 0; st.twTras = 0;
    hero.style.cursor = st.peste ? "grab" : "";
    porneste();
  };
  hero.addEventListener("pointerup", lasa);
  hero.addEventListener("pointercancel", lasa);
  hero.addEventListener("lostpointercapture", lasa);
  hero.addEventListener("pointermove", (e) => {
    const bx = cv.getBoundingClientRect();
    const px = e.clientX - bx.left, py = e.clientY - bx.top;
    if (st.trage) { trage(px, py); return; }
    const pe = peColt(px, py);
    hero.style.cursor = pe ? "grab" : "";
    // cu cât te apropii de colț, cu atât se mai ridică puțin
    const t = pe ? 1 + 0.12 * Math.max(0, 1 - Math.hypot(px, H - py) / 260) : 0;
    if (pe !== st.peste || Math.abs(t - st.tinta) > 0.01) { st.peste = pe; st.tinta = t; porneste(); }
  });
  hero.addEventListener("pointerleave", () => { if (!st.trage) hero.style.cursor = ""; if (st.peste && !st.trage) { st.peste = false; st.tinta = 0; porneste(); } });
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
  const refa = () => { potrivesteCitatul(); strat = null; cadru(); };

  // din tastatură: la butoane, colțul se ridică (ca la maus); plecând de la ele, se lasă
  vot.addEventListener("focusin", () => {
    if (!vot.querySelector(":focus-visible")) return;
    st.focus = true; porneste();
  });
  vot.addEventListener("focusout", (e) => {
    if (vot.contains(e.relatedTarget)) return;
    st.focus = false; porneste();
  });

  // alt citat (din bază, după „scot” ori „următorul”, ori la ora de schimbare)
  function schimbaCitatul(d) {
    const nou = dinBaza(d);
    const altul = !q || q.id !== nou.id || q.text !== nou.text;
    q = nou;
    voturi.pune(d);
    if (altul) { eticheta(); refa(); }
  }
  if (dinCacheCitat) voturi.pune(dinCacheCitat);
  // fără bază, după 2,5 s: citatul zilei dintre cele scrise în site
  const rezerva = () => {
    if (q || !QUOTES || !QUOTES.length) return;
    q = QUOTES[localDayNumber() % QUOTES.length];
    eticheta(); refa();
  };
  biletAcum("citat").then(schimbaCitatul, rezerva);
  setTimeout(rezerva, 2500);
  urmaresteSchimbarea("citat", () => voturi.date(), schimbaCitatul);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refa);
  window.matchMedia("(min-width: 1100px)").addEventListener("change", () => { marime(); refa(); });
  window.addEventListener("resize", () => { if (Math.min(2, window.devicePixelRatio || 1) !== dpr) { marime(); refa(); } });
}
