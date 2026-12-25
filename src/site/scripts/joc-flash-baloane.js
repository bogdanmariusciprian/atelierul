// =========================================================
// BALOANELE DE LA „INTRUSUL” (FlashGame): cele patru variante sunt baloane de bandă desenată, care plutesc și se
// ciocnesc ușor. După verdictul serverului, balonul intrusului se sparge: se umflă o clipă, apoi pocnește (o stea de
// tuș, linii de mișcare, câteva bucăți de cauciuc și stropi de cerneală, toate în foaie), iar în locul lui rămâne
// varianta, turtită, de citit, verde și netăiată. Dacă s-a ales unul care se potrivea, acela se dezumflă puțin,
// trist, cu „✗ răspunsul tău” pe el; celelalte se așază la locul lor.
//
// NIMIC NU TRĂDEAZĂ RĂSPUNSUL. Pagina nici nu-l știe până la verdict (îl spune serverul). Toate patru arată la fel și
// se mișcă după aceleași legi, cu aceleași frecvențe și aceeași amplitudine; numai fazele diferă, trase pe locuri,
// nu pe variante, dintr-un șir de numere făcut din întrebare (aceeași întrebare plutește mereu la fel).
//
// CUM SE MIȘCĂ. Fiecare balon are locul lui din grilă și un arc care-l trage acolo, slab amortizat (ζ = 0,42), iar o
// adiere lentă (trei sinusuri între 0,08 și 0,3 Hz) îl abate cât îi dă voie mărimea: câțiva pixeli pe telefon,
// până la vreo 14 pe tablă. Se înclină cel mult un grad și ceva (cât să nu-i fugă colțurile). Când se ating, se
// despart încet, sar puțin (restituire 0,4) și se turtesc o clipă (120 ms); la fel de marginile cutiei, din care
// nu ies niciodată. Socoteala merge în pași ficși de 1/120 s, oricât de des ori de rar vin cadrele.
//
// SĂ SE APESE UȘOR. Balonul de sub mouse ori cu focus se liniștește în vreo 150 ms (adierea se stinge, arcul se
// întărește); unul apăsat (deget, mouse) stă pe loc. Tastele 1–4 merg ca înainte (joc-flash.js). Cine a cerut mai
// puțină mișcare vede baloanele nemișcate, iar la verdict numai starea cea nouă.
//
// Socoteala (faBaloanele, pas, avanseaza, cumArata) nu atinge pagina: se poate proba în Node. Stilurile:
// joc-flash-baloane.css. Le pornește joc-flash.js: plutesc() la o întrebare nouă, pocneste() la verdict.
// =========================================================
import { calm, puneStilul } from "./joc-comun.js";

if (typeof document !== "undefined") puneStilul("joc-flash-baloane.css")?.catch(() => {});

const TAU = Math.PI * 2, GRAD = Math.PI / 180;

/** Pasul socotelii, în secunde: fix, oricât de des vin cadrele. */
export const PAS = 1 / 120;

/** Legile. Frecvențele unghiulare, în radiani pe secundă. */
export const LEGE = {
  arc: TAU * 0.62, zeta: 0.42,          // arcul spre casă, cât plutește: slab amortizat, sare puțin înapoi
  arcLinistit: 32, zetaLinistit: 1,     // sub mouse ori cu focus: tare și fără să sară, se așază în vreo 150 ms
  arcU: TAU * 0.75, zetaU: 0.45,        // înclinarea
  adiere: 0.85,                         // cât din amplitudine ajunge adierea
  intrare: [0.35, 1.6],                 // adierea crește lin între atâtea secunde: întâi intră baloanele
  restituire: 0.4, restituirePerete: 0.35,
  desparte: 0.6,                        // cât dintr-o suprapunere se desface la fiecare pas (moale, dar repede)
  turtire: 0.12,                        // cât ține o turtire, în secunde
  // cât se turtește (px): 0,2 px la fiecare px/s al loviturii, între 0,3 px și 0,35·A; sub 2,5 px/s, deloc
  turtirePrag: 2.5, turtireDin: 0.2, turtireMin: 0.3, turtireMax: 0.35, turtirePauza: 0.2,
  linisteVine: 0.03, linistePleaca: 0.45, // cât de repede se liniștește și cât de încet își revine
  greuLinistit: 40,                     // balonul liniștit e de atâtea ori mai greu: abia se clintește când e lovit
  plafon: 1.4,                          // plasa: nicio abatere peste atâtea amplitudini
  cadruMax: 0.1,                        // cel mai lung cadru socotit (după o filă ascunsă, socoteala nu sare)
};
/* Adierea: trei frecvențe (Hz) pe fiecare axă, alese din aceste intervale la fiecare întrebare, cu ponderile lor. */
const FRECVENTE = { x: [[0.08, 0.115], [0.13, 0.19], [0.21, 0.3]], y: [[0.08, 0.115], [0.13, 0.19], [0.21, 0.3]], u: [[0.09, 0.14], [0.16, 0.24], [0.25, 0.3]] };
const PONDERI = [0.5, 0.32, 0.18];

/** Un șir de numere întâmplătoare între 0 și 1, mereu același pentru aceeași cheie. */
export function aleator(cheie) {
  let h = 2166136261;
  for (const c of String(cheie)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- socoteala ----------

/** Baloanele unei întrebări. `loc`: { cutii: [{ x, y, w, h }] (locul fiecăruia în cutia lor, în px, de la colțul de
 *  sus al cutiei), W, H (cutia), coada (cât iese coada sub balon), A (cât pot pluti), U (cât se pot înclina, rad) };
 *  `cheie`: din întrebare. Toate pornesc de acasă, nemișcate. */
export function faBaloanele(loc, cheie) {
  const r = aleator(`baloane|${cheie}`), intre = (a, b) => a + r() * (b - a);
  const w = Object.fromEntries(Object.entries(FRECVENTE).map(([k, l]) => [k, l.map(([a, b]) => TAU * intre(a, b))]));
  const st = { t: 0, rest: 0, w, A: 0, U: 0, W: 0, H: 0, coada: 0, b: [] };
  st.b = loc.cutii.map(() => ({
    cx: 0, cy: 0, w: 0, h: 0,                  // acasă: mijlocul și mărimea
    x: 0, y: 0, vx: 0, vy: 0, u: 0, vu: 0,      // abaterea, înclinarea (rad) și vitezele lor
    l: 0, tinta: 0, tinut: false, ascuns: false, // liniștea (0–1) și spre cât merge; ținut cu degetul; stins de 50:50
    tt: -1, tk: 0, ta: 0,                       // turtirea: de când, cât (px), pe ce axă (0: x, 1: y)
    faze: { x: w.x.map(() => intre(0, TAU)), y: w.y.map(() => intre(0, TAU)), u: w.u.map(() => intre(0, TAU)) },
  }));
  reaseaza(st, loc);
  return st;
}

/** Cutia ori locurile s-au schimbat (alt ecran, altă literă): abaterile rămân, cât încap. */
export function reaseaza(st, { cutii, W, H, coada = 0, A, U }) {
  Object.assign(st, { W, H, coada, A: Math.max(0, A), U: Math.max(0, U) });
  cutii.forEach((c, i) => Object.assign(st.b[i], { cx: c.x + c.w / 2, cy: c.y + c.h / 2, w: c.w, h: c.h }));
  margini(st, false);
}

const neted = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const unda = (w, faze, t) => PONDERI[0] * Math.sin(w[0] * t + faze[0]) + PONDERI[1] * Math.sin(w[1] * t + faze[1]) + PONDERI[2] * Math.sin(w[2] * t + faze[2]);
/* Jumătățile cutiei în care încape balonul înclinat. */
const intinderi = (s) => { const c = Math.abs(Math.cos(s.u)), n = Math.abs(Math.sin(s.u)); return [(s.w * c + s.h * n) / 2, (s.w * n + s.h * c) / 2]; };
/* 1/masă: cel ținut nu se mișcă deloc, cel liniștit abia. */
const usor = (s) => (s.tinut ? 0 : 1 / (1 + LEGE.greuLinistit * s.l));

function turteste(st, s, v, peX) {
  const L = LEGE;
  if (v < L.turtirePrag || (s.tt >= 0 && st.t - s.tt < L.turtirePauza)) return;
  s.tt = st.t;
  s.tk = Math.min(L.turtireMax * st.A, Math.max(L.turtireMin, v * L.turtireDin));
  s.ta = peX ? 0 : 1;
}

/** Un pas de `dt` secunde (de obicei PAS). */
export function pas(st, dt = PAS) {
  const L = LEGE, k0 = L.arc * L.arc, ku0 = L.arcU * L.arcU, vine = neted((st.t - L.intrare[0]) / (L.intrare[1] - L.intrare[0]));
  for (const s of st.b) {
    if (s.ascuns) continue;
    s.l += (s.tinta - s.l) * (1 - Math.exp(-dt / (s.tinta > s.l ? L.linisteVine : L.linistePleaca)));
    if (s.tinut) { s.vx = s.vy = s.vu = 0; continue; }
    const om = L.arc + (L.arcLinistit - L.arc) * s.l, ze = L.zeta + (L.zetaLinistit - L.zeta) * s.l;
    const omU = L.arcU + (L.arcLinistit - L.arcU) * s.l, zeU = L.zetaU + (L.zetaLinistit - L.zetaU) * s.l;
    const vant = vine * (1 - s.l) * L.adiere;
    // Adierea trage de capătul arcului: abaterea ei e cel mult A·adiere, iar sub mouse arcul tare o înghite.
    s.vx += (-om * om * s.x - 2 * ze * om * s.vx + k0 * st.A * vant * unda(st.w.x, s.faze.x, st.t)) * dt;
    s.vy += (-om * om * s.y - 2 * ze * om * s.vy + k0 * st.A * vant * unda(st.w.y, s.faze.y, st.t)) * dt;
    s.vu += (-omU * omU * s.u - 2 * zeU * omU * s.vu + ku0 * st.U * vant * unda(st.w.u, s.faze.u, st.t)) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.u += s.vu * dt;
    if (Math.abs(s.u) > st.U) { s.u = Math.sign(s.u) * st.U; s.vu = 0; }
  }
  ciocniri(st);
  margini(st, true);
  st.t += dt;
}

/* Două baloane care se suprapun se despart pe axa pe care se suprapun mai puțin: o parte din suprapunere la fiecare
   pas (moale), iar dacă se apropiau, sar înapoi cu restituirea lor și se turtesc amândouă. Pe verticală se socotește
   și jumătate din coadă: cel de sus și-o poate vârî puțin sub cel de jos, dar nu de tot. */
function ciocniri(st) {
  const b = st.b, L = LEGE, cv = 0.5 * st.coada;
  for (let i = 0; i < b.length; i++) {
    for (let j = i + 1; j < b.length; j++) {
      const p = b[i], q = b[j];
      if (p.ascuns || q.ascuns) continue;
      const [pe, pv] = intinderi(p), [qe, qv] = intinderi(q);
      const dx = q.cx + q.x - p.cx - p.x, dy = q.cy + q.y - p.cy - p.y, ox = pe + qe - Math.abs(dx), oy = pv + qv + cv - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      const mp = usor(p), mq = usor(q);
      if (mp + mq === 0) continue;
      const peX = ox < oy, nx = peX ? (dx < 0 ? -1 : 1) : 0, ny = peX ? 0 : dy < 0 ? -1 : 1;
      const muta = (L.desparte * (peX ? ox : oy)) / (mp + mq);
      p.x -= nx * muta * mp; p.y -= ny * muta * mp;
      q.x += nx * muta * mq; q.y += ny * muta * mq;
      const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
      if (vn >= 0) continue;
      const J = (-(1 + L.restituire) * vn) / (mp + mq);
      p.vx -= J * mp * nx; p.vy -= J * mp * ny;
      q.vx += J * mq * nx; q.vy += J * mq * ny;
      turteste(st, p, -vn, peX); turteste(st, q, -vn, peX);
    }
  }
}

/* Marginile cutiei (coada, jos, cu tot cu ea) și plasa de siguranță. `cuSalt`: din mers (sare și se turtește). */
function margini(st, cuSalt) {
  const L = LEGE, m = L.plafon * st.A;
  for (const s of st.b) {
    if (s.ascuns) continue;
    const [e, v] = intinderi(s);
    const lovit = (dv, peX) => { if (cuSalt) turteste(st, s, Math.abs(dv), peX); return -L.restituirePerete * dv; };
    const stanga = s.cx + s.x - e, dreapta = s.cx + s.x + e - st.W, sus = s.cy + s.y - v, jos = s.cy + s.y + v + st.coada - st.H;
    if (stanga < 0 && dreapta > 0) s.x = st.W / 2 - s.cx; // nu încape deloc: stă la mijloc
    else if (stanga < 0) { s.x -= stanga; if (s.vx < 0) s.vx = lovit(s.vx, true); }
    else if (dreapta > 0) { s.x -= dreapta; if (s.vx > 0) s.vx = lovit(s.vx, true); }
    if (sus < 0 && jos > 0) s.y = (st.H - st.coada) / 2 - s.cy;
    else if (sus < 0) { s.y -= sus; if (s.vy < 0) s.vy = lovit(s.vy, false); }
    else if (jos > 0) { s.y -= jos; if (s.vy > 0) s.vy = lovit(s.vy, false); }
    if (Math.abs(s.x) > m) { s.x = Math.sign(s.x) * m; s.vx = 0; }
    if (Math.abs(s.y) > m) { s.y = Math.sign(s.y) * m; s.vy = 0; }
  }
}

/** Un cadru de `dt` secunde: pași ficși de PAS, iar ce nu ajunge la un pas rămâne pentru cadrul următor. Un gol mare
 *  (fila a stat în spate) se socotește ca un cadru scurt. Întoarce câți pași a făcut. */
export function avanseaza(st, dt) {
  st.rest += Math.min(Math.max(0, Number(dt) || 0), LEGE.cadruMax);
  let n = 0;
  while (st.rest >= PAS - 1e-9) { pas(st, PAS); st.rest -= PAS; n++; }
  return n;
}

/** Cum se vede balonul `i`: abaterea (px), înclinarea (grade) și turtirea (scara pe x și pe y). */
export function cumArata(st, i) {
  const s = st.b[i], c = s.tt >= 0 ? st.t - s.tt : Infinity;
  let sx = 1, sy = 1;
  if (c < LEGE.turtire) {
    // se strânge cu k px pe axa loviturii și se umflă cu 0,6·k px pe cealaltă
    const k = s.tk * Math.sin((Math.PI * c) / LEGE.turtire);
    if (s.ta === 0) { sx = 1 - k / s.w; sy = 1 + (0.6 * k) / s.h; } else { sy = 1 - k / s.h; sx = 1 + (0.6 * k) / s.w; }
  }
  return { x: s.x, y: s.y, u: s.u / GRAD, sx, sy };
}

/** Energia mișcării și a arcurilor (fără înclinare), pentru probe. */
export const energia = (st) => st.b.reduce((e, s) => (s.ascuns ? e : e + 0.5 * (s.vx * s.vx + s.vy * s.vy + LEGE.arc * LEGE.arc * (s.x * s.x + s.y * s.y))), 0);

// ---------- pe pagină ----------

const PROP = ["--bx", "--by", "--br", "--bsx", "--bsy"];
const areHas = () => typeof CSS !== "undefined" && !!CSS.supports?.("selector(:has(a))");
let activ = null;           // întrebarea de pe ecran: { variante, card, butoane, cheie, st, pluteste, raf, ultim, geo, scris, ro }
const tinute = new Map();   // pointerId → balonul apăsat
let legat = false;

/** O întrebare „Intrusul” nouă, încă fără răspuns: variantele ei (`variante`, cutia .fls-variante) încep să plutească.
 *  `cheie`: a întrebării (din ea vine tot ce e întâmplător). La mai puțină mișcare rămân pe loc. */
export function plutesc(variante, cheie) {
  opreste();
  tinute.clear();
  if (!variante?.isConnected) return;
  const butoane = [...variante.children].filter((b) => b.classList.contains("fls-opt"));
  if (butoane.length < 2) return;
  leagaOdata();
  activ = { variante, card: variante.closest(".fls-card"), butoane, cheie: String(cheie ?? ""), st: null, pluteste: false, raf: 0, ultim: null, geo: true, scris: [], ro: null };
  if (!calm() && areHas()) porneste(activ);
}

function porneste(a) {
  a.pluteste = true;
  a.st = null; a.geo = true; a.ultim = null; a.scris = [];
  a.variante.classList.add("is-plutesc");
  if (!a.ro && typeof ResizeObserver !== "undefined") {
    a.ro = new ResizeObserver(() => { a.geo = true; });
    a.ro.observe(a.variante);
    a.butoane.forEach((b) => a.ro.observe(b));
  }
  a.raf ||= requestAnimationFrame(cadru);
}

/* Se oprește de tot (s-a schimbat întrebarea ori a venit verdictul). */
function opreste() {
  const a = activ;
  if (!a) return;
  activ = null;
  tinute.clear();
  cancelAnimationFrame(a.raf);
  a.raf = 0; a.pluteste = false;
  a.ro?.disconnect();
  a.variante.classList.remove("is-plutesc");
}

/* Mai puțină mișcare, cerută din mers: baloanele se întorc acasă și stau; ori invers, pornesc. */
function laLiniste() {
  const a = activ;
  if (!a || !a.variante.isConnected) return;
  if (!calm()) { if (!a.pluteste && areHas()) porneste(a); return; }
  cancelAnimationFrame(a.raf);
  a.raf = 0; a.pluteste = false; a.st = null; a.scris = [];
  a.variante.classList.remove("is-plutesc");
  a.butoane.forEach((b) => PROP.forEach((p) => b.style.removeProperty(p)));
}

/* Unde stau baloanele, față de cutia lor (fără mișcările de acum: offset* nu văd transform-ul). null: cutia nu e
   încă așezată (stilul n-a venit). Lățimile și înălțimile, cu zecimale: clientWidth și clientHeight sunt rotunjite. */
function masoara(a) {
  const v = a.variante, b0 = a.butoane[0], px = (x) => parseFloat(x) || 0;
  if (b0.offsetParent !== v || !v.clientWidth) return null;
  // cutia dinăuntrul chenarului (padding box), din stilul calculat
  const dinauntru = (cs) => {
    const bord = cs.boxSizing === "border-box";
    return [px(cs.width) - (bord ? px(cs.borderLeftWidth) + px(cs.borderRightWidth) : -px(cs.paddingLeft) - px(cs.paddingRight)),
      px(cs.height) - (bord ? px(cs.borderTopWidth) + px(cs.borderBottomWidth) : -px(cs.paddingTop) - px(cs.paddingBottom))];
  };
  const cs = getComputedStyle(v), bs = getComputedStyle(b0), [W, H] = dinauntru(cs);
  const cutii = a.butoane.map((b) => ({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight }));
  // cât iese coada sub balon: cutia ei (față de cutia dinăuntrul chenarului balonului), minus balonul cu chenarul de jos
  const coada = Math.max(0, ...a.butoane.map((b) => {
    const cd = getComputedStyle(b, "::before"), c = getComputedStyle(b);
    return cd.content === "none" ? 0 : px(cd.top) + px(cd.height) - dinauntru(c)[1] - px(c.borderBottomWidth);
  }));
  const minH = px(bs.minHeight) || Math.min(...cutii.map((c) => c.h));
  // cât pot pluti: o optime din înălțimea balonului (4–14 px), dar nu mai mult decât locul din cutie
  const A = Math.min(Math.min(14, Math.max(4, 0.125 * minH)), px(cs.paddingLeft), px(cs.paddingRight), px(cs.paddingTop), px(cs.paddingBottom) - coada);
  // cât se pot înclina: cel mult 2°, dar colțurile balonului cel mai lat nu urcă mai mult de o treime din A
  const U = Math.min(2 * GRAD, Math.asin(Math.min(1, (0.7 * Math.max(0, A)) / Math.max(1, ...cutii.map((c) => c.w)))));
  return { cutii, W, H, coada, A, U };
}

function cadru(acum) {
  const a = activ;
  if (!a) return;
  a.raf = 0;
  if (!a.variante.isConnected) return void opreste();
  if (!a.pluteste || document.hidden) return; // la întoarcerea în filă, „visibilitychange” pornește din nou
  a.raf = requestAnimationFrame(cadru);
  if (a.geo || !a.st) {
    const loc = masoara(a);
    if (!loc) return;
    if (a.st) reaseaza(a.st, loc); else a.st = faBaloanele(loc, a.cheie);
    a.geo = false;
  }
  const dt = a.ultim == null ? 0 : (acum - a.ultim) / 1000;
  a.ultim = acum;
  if (a.card?.classList.contains("is-verific")) return; // s-a răspuns, se așteaptă verdictul: stau pe loc
  citeste(a);
  avanseaza(a.st, dt);
  scrie(a);
}

/* Ce face jucătorul: mouse-ul deasupra, focusul, degetul pe balon; ce a stins 50:50. */
function citeste(a) {
  const tinut = new Set(tinute.values()), f = document.activeElement;
  a.butoane.forEach((b, i) => {
    const s = a.st.b[i];
    s.ascuns = b.classList.contains("is-ascunsa");
    s.tinut = tinut.has(b);
    s.tinta = !b.disabled && (s.tinut || b === f || b.matches(":hover")) ? 1 : 0;
  });
}

function scrie(a) {
  a.butoane.forEach((b, i) => {
    if (a.st.b[i].ascuns) return; // 50:50 l-a stins: stă unde l-a lăsat animația lui
    const { x, y, u, sx, sy } = cumArata(a.st, i), v = [`${x.toFixed(2)}px`, `${y.toFixed(2)}px`, `${u.toFixed(3)}deg`, sx.toFixed(4), sy.toFixed(4)];
    const vechi = a.scris[i] || [];
    PROP.forEach((p, k) => { if (vechi[k] !== v[k]) b.style.setProperty(p, v[k]); });
    a.scris[i] = v;
  });
}

function leagaOdata() {
  if (legat) return;
  legat = true;
  document.addEventListener("pointerdown", (e) => {
    const b = activ && e.target.closest?.(".fls-opt");
    if (b && activ.butoane.includes(b)) tinute.set(e.pointerId, b);
  }, true);
  const lasa = (e) => tinute.delete(e.pointerId);
  document.addEventListener("pointerup", lasa, true);
  document.addEventListener("pointercancel", lasa, true);
  document.addEventListener("visibilitychange", () => {
    const a = activ;
    if (!a || document.hidden || !a.pluteste || a.raf) return;
    a.ultim = null; // golul nu se socotește
    a.raf = requestAnimationFrame(cadru);
  });
  const mm = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (mm?.addEventListener) mm.addEventListener("change", laLiniste); else mm?.addListener?.(laLiniste);
}

// ---------- verdictul ----------

const ZERO = { x: 0, y: 0, u: 0, sx: 1, sy: 1 };
const tr = (p) => `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0px) rotate(${p.u.toFixed(3)}deg) scale(${p.sx.toFixed(4)}, ${p.sy.toFixed(4)})`;
const ACASA = tr(ZERO);

/** A venit verdictul și foaia s-a desenat din nou (`card`, cu variantele în starea de după răspuns: intrusul are
 *  „is-scoasa”). Balonul intrusului se sparge, cel ales greșit se dezumflă, celelalte se așază la locul lor, fiecare
 *  de unde plutea. La mai puțină mișcare rămâne numai starea nouă. Oprește oricum plutirea. Întoarce false dacă
 *  baloanele nu se văd deloc (browser fără :has()): atunci joc-flash.js arată spargerea de dinainte. */
export function pocneste(card) {
  const a = activ, dupa = new Map();
  if (a?.st) a.butoane.forEach((b, i) => dupa.set(b.dataset.i, { ...cumArata(a.st, i), ascuns: a.st.b[i].ascuns }));
  const cheie = a?.cheie ?? "";
  opreste();
  const v = card?.querySelector(".fls-variante");
  if (!v || !areHas()) return false;
  if (calm() || card.querySelector(".flb-poc")) return true;
  const butoane = [...v.children].filter((b) => b.classList.contains("fls-opt"));
  const intrus = butoane.find((b) => b.classList.contains("is-scoasa")) || butoane.find((b) => b.classList.contains("opt-correct"));
  for (const b of butoane) {
    const p = dupa.get(b.dataset.i);
    if (b === intrus || p?.ascuns) continue;
    if (b.classList.contains("opt-wrong")) dezumfla(b, p || ZERO);
    else if (p && Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.u) > 0.05) b.animate([{ transform: tr(p) }, { transform: ACASA }], { duration: 320, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" });
  }
  if (intrus) sparge(card, v, intrus, butoane.indexOf(intrus), dupa.get(intrus.dataset.i) || ZERO, cheie);
  return true;
}

/* Cel ales, care se potrivea: se lasă puțin în jos, ca un balon din care iese aerul, se clatină și își revine. */
function dezumfla(b, p) {
  const o = "50% 88%";
  b.animate([
    { transform: tr(p), transformOrigin: o },
    { transform: "translate3d(0px, 2.5px, 0px) rotate(-1.6deg) scale(1.045, 0.9)", transformOrigin: o, offset: 0.3 },
    { transform: "translate3d(0px, 1px, 0px) rotate(1.1deg) scale(0.985, 1.025)", transformOrigin: o, offset: 0.55 },
    { transform: "translate3d(0px, 0.5px, 0px) rotate(-0.5deg) scale(1.01, 0.99)", transformOrigin: o, offset: 0.78 },
    { transform: ACASA, transformOrigin: o },
  ], { duration: 560, easing: "ease-out" });
}

const f1 = (n) => (Math.round(n * 10) / 10).toString();
/* Două feluri de bucăți de cauciuc (în jurul lui 0, 0): o fâșie arcuită și un petic rupt. */
const CAUCIUC = ["M-7 1.6C-4.2-3.6 3.6-4.4 7.4-.4C3.8-1.5-1.8-1-7 1.6Z", "M-4.6-3.2L3.4-4.2L5.6 .6L1.6 1.6L2.4 4L-3.8 3Z"];

/* Intrusul pocnește: o copie a balonului, cum plutea, se umflă 80 ms; apoi, în locul ei, steaua, liniile de mișcare,
   cauciucul și stropii, care zboară și se sting. Sub ele se vede deja varianta turtită. Totul, sub 600 ms. */
function sparge(card, v, b, k, p, cheie) {
  let x = 0, y = 0, e = b;
  for (; e && e !== card; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
  if (e !== card) return;
  const r = aleator(`pocnet|${cheie}`), intre = (m, n) => m + r() * (n - m), semn = () => (r() < 0.5 ? -1 : 1);
  const w = b.offsetWidth, h = b.offsetHeight, cs = getComputedStyle(v), cc = getComputedStyle(card);
  const strat = document.createElement("div");
  strat.className = "flb-poc";
  strat.setAttribute("aria-hidden", "true");

  // balonul cum era: aceeași formă și culoare (a locului lui), în același loc, cu abaterea de acum
  const copie = b.cloneNode(true);
  copie.className = `tgame-opt fls-opt flb-copie${k % 2 ? " flb-copie--dr" : ""}`;
  copie.querySelector(".fls-opt__spune")?.remove();
  for (const at of ["data-fls", "data-i", "style", "aria-hidden", "tabindex"]) copie.removeAttribute(at);
  copie.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;--o:${cc.getPropertyValue(`--o${(k % 4) + 1}`).trim()}`
    + ["--flb-tus", "--flb-umbra", "--flb-coada", "--flb-coada-l"].map((n) => `;${n}:${cs.getPropertyValue(n).trim()}`).join("")
    + `;--bx:${p.x.toFixed(2)}px;--by:${p.y.toFixed(2)}px;--br:${p.u.toFixed(3)}deg;--bsx:${p.sx.toFixed(4)};--bsy:${p.sy.toFixed(4)}`;
  strat.append(copie);

  // pocnetul, cu mijlocul în mijlocul balonului; steaua e ovală, cât balonul, nu mai lată decât de două ori cât e de înalt
  const cx = x + w / 2 + p.x, cy = y + h / 2 + p.y, rx = Math.min(0.36 * w, 1.9 * h), ry = Math.max(0.62 * h, 0.42 * rx);
  const n = Math.round(Math.min(18, Math.max(12, (rx + ry) / 9))), m = Math.min(1.7, Math.max(0.85, h / 58));
  const stea = Array.from({ length: 2 * n }, (_, j) => {
    const u = ((j + intre(-0.18, 0.18)) / (2 * n)) * TAU, q = j % 2 ? intre(0.56, 0.68) : intre(0.9, 1.08);
    return `${f1(Math.cos(u) * rx * q)} ${f1(Math.sin(u) * ry * q)}`;
  });
  const linii = Array.from({ length: 9 }, (_, j) => {
    const u = ((j + intre(0.2, 0.8)) / 9) * TAU, c = Math.cos(u), s = Math.sin(u);
    return `M${f1(c * rx * 1.12)} ${f1(s * ry * 1.12)}L${f1(c * rx * 1.36)} ${f1(s * ry * 1.36)}`;
  });
  const zbor = (cate, departe) => Array.from({ length: cate }, (_, j) => {
    const u = ((j + intre(0.15, 0.85)) / cate) * TAU, c = Math.cos(u), s = Math.sin(u), d = departe();
    return { x0: c * w * 0.4, y0: s * h * 0.38, dx: c * d, dy: s * d * 0.75 + intre(8, 18) * m, rot: semn() * intre(140, 330), m: m * intre(0.85, 1.2) };
  });
  const cauciuc = zbor(7, () => intre(0.55, 1) * Math.min(rx, 60) + 12), stropi = zbor(5, () => intre(0.8, 1.25) * Math.min(rx, 70) + 14);
  const W = card.clientWidth, H = card.clientHeight, d = Math.min(9, Math.max(3, 0.07 * h));
  const umflat = (k) => `${(1 + (2 * d * k) / w).toFixed(4)} ${(1 + (2 * d * k) / h).toFixed(4)}`;
  strat.insertAdjacentHTML("beforeend", `<svg class="flb-poc__svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <g transform="translate(${f1(cx)} ${f1(cy)})">
      <g class="flb-poc__linii">${linii.map((cale) => `<path d="${cale}"/>`).join("")}</g>
      <path class="flb-poc__stea" d="M${stea.join("L")}Z"/>
      ${cauciuc.map((c, j) => `<g transform="translate(${f1(c.x0)} ${f1(c.y0)}) scale(${f1(c.m)})"><path class="flb-poc__cauciuc" style="fill:var(--o, #ffe873)" d="${CAUCIUC[j % 2]}"/></g>`).join("")}
      ${stropi.map((c) => `<g transform="translate(${f1(c.x0 * 0.6)} ${f1(c.y0 * 0.6)})"><circle class="flb-poc__strop" r="${f1(intre(1.6, 2.7) * c.m)}"/></g>`).join("")}
    </g>
  </svg>`);
  strat.style.setProperty("--o", copie.style.getPropertyValue("--o"));
  card.append(strat);

  const anim = [
    // se umflă cu câțiva pixeli de jur împrejur (nu în procente: unul lat s-ar lăți cu zeci de pixeli)
    copie.animate([{ scale: "1", opacity: 1 }, { scale: umflat(1), opacity: 1, offset: 0.9 }, { scale: umflat(1.3), opacity: 0 }], { duration: 88, easing: "ease-in", fill: "forwards" }),
    strat.querySelector(".flb-poc__stea").animate([{ transform: "scale(0.3)", opacity: 1 }, { transform: "scale(1.04)", opacity: 1, offset: 0.38 }, { transform: "scale(1.18)", opacity: 0 }], { duration: 300, delay: 72, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", fill: "forwards" }),
    strat.querySelector(".flb-poc__linii").animate([{ transform: "scale(0.6)", opacity: 1 }, { transform: "scale(1.3)", opacity: 0 }], { duration: 240, delay: 78, easing: "ease-out", fill: "forwards" }),
    ...[...strat.querySelectorAll(".flb-poc__cauciuc, .flb-poc__strop")].map((el, j) => {
      const c = j < cauciuc.length ? cauciuc[j] : stropi[j - cauciuc.length], plec = el.classList.contains("flb-poc__strop") ? 1.25 : 1;
      return el.animate([
        { transform: "translate(0px, 0px) rotate(0deg) scale(1)", opacity: 1 },
        { transform: `translate(${f1((c.dx * 0.72) / c.m)}px, ${f1((c.dy * 0.72) / c.m)}px) rotate(${f1(c.rot * 0.6)}deg) scale(0.95)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${f1(c.dx / c.m)}px, ${f1(c.dy / c.m)}px) rotate(${f1(c.rot)}deg) scale(${plec > 1 ? 0.5 : 0.7})`, opacity: 0 },
      ], { duration: (plec > 1 ? intre(300, 390) : intre(360, 460)), delay: intre(74, 96), easing: "cubic-bezier(0.15, 0.75, 0.35, 1)", fill: "forwards" });
    }),
  ];
  Promise.allSettled(anim.map((x) => x.finished)).then(() => strat.remove());
  if (window.PROBA) (window.PROBA.baloaneFlash ||= {}).pocnet = { cand: performance.now(), cat: Math.max(...anim.map((x) => { const t = x.effect.getComputedTiming(); return t.endTime; })) };
}

if (typeof window !== "undefined" && window.PROBA) {
  window.PROBA.baloaneFlash = { ...(window.PROBA.baloaneFlash || {}), LEGE, stare: () => activ && activ.st && { A: activ.st.A, U: activ.st.U, W: activ.st.W, H: activ.st.H, coada: activ.st.coada, b: activ.st.b.map((s, i) => ({ ...cumArata(activ.st, i), cx: s.cx, cy: s.cy, w: s.w, h: s.h, l: s.l, tinut: s.tinut, ascuns: s.ascuns })) } };
}
