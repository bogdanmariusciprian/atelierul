// =========================================================
// PORȚILE VII (VerbGame): vârtejul de energie din fiecare poartă (alegerea 44) și poarta care se întoarce spre
// cursor ori spre deget, cu un luciu care îl urmează (alegerea 45).
//
// Aceleași reguli la toate porțile, oricare ar fi cea bună: înainte de răspuns, nimic nu le deosebește (același
// vârtej, aceeași viteză, aceeași înclinare). Sub cursor ori cu focalizarea de la tastatură, vârtejul se învârte
// mai repede; apăsată, poarta se apleacă puțin mai mult. Unde nu e cursor (telefon, tabletă, tablă), toate acestea
// se petrec cât e apăsată. Abia după verdict, vârtejul porții bune se învârte de-a binelea, iar al celorlalte se
// oprește.
//
// CUM. Vârtejul e o imagine făcută o singură dată, cât se încarcă jocul (joc-verb-vartej.js, pe alt fir): trei
// brațe de spirală logaritmică (ca la o galaxie) și câteva fire subțiri între ele, stinse spre mijloc, unde e
// scrisul, și spre margini. Ea e o mască peste o lumină în culoarea porții (--p, din joc-verb.css), iar o animație
// CSS pe `rotate` o învârte în placa video: nimic nu se redesenează cât se învârte. Scriptul îi schimbă numai
// viteza, lin, din `playbackRate`.
// Rotită spre stânga, spirala pare că trage lumina spre mijloc, ca un portal.
// Înclinarea e proprietatea `rotate` a porții (o axă din planul ecranului și un unghi mic), care se adaugă peste
// `transform` (evantaiul porților și ridicarea de la trecerea cursorului, din joc-verb.css) și peste strivirea de la
// apăsare (joc-simt.js); luciul se mută cu `translate`. Nimic nu se așază din nou în pagină. Locul cursorului se
// socotește în cutia porții de dinainte de orice transformare, ca înclinarea să nu se hrănească din ea însăși.
// La încetinitor (joc-simt.js), vârtejurile merg și ele mai încet, apoi își iau înapoi viteza lor.
// Cine a cerut mai puțină mișcare are vârtejul nemișcat, porțile drepte și un luciu care stă pe loc (joc-verb.css).
// =========================================================
import { calm, timp } from "./joc-comun.js";
import { randuri, zarul } from "./joc-verb-vartej.js";

const POARTA = ".vrb-opt";
const LINISTE = ".is-verific, .is-gata"; // după alegere ori după verdict, porțile nu se mai înclină

// ---------- imaginea vârtejului ----------

const LAT = 640; // pixeli pe latură: brațele sunt moi, deci imaginea se poate mări fără să se vadă

/* Se face pe alt fir (joc-verb-vartej.js), într-o clipă; dacă nu se poate, aici, pe bucăți mici, cât pagina n-are
   altceva de făcut. Gata, adresa ei intră în --vrb-vartej, iar --vrb-vartej-gata îl aprinde lin (joc-verb.css).
   Până atunci, porțile n-au vârtej (masca e golă), deci nu se vede nimic pe jumătate. */
let imaginea = null;
function faImaginea() {
  if (imaginea) return imaginea;
  imaginea = new Promise((gata) => {
    const c = document.createElement("canvas");
    c.width = c.height = LAT;
    const g = c.getContext("2d");
    if (!g) return void gata(null);
    const pune = (d) => {
      g.putImageData(new ImageData(d, LAT, LAT), 0, 0);
      c.toBlob((b) => gata(b ? URL.createObjectURL(b) : c.toDataURL()), "image/png");
    };
    const aici = () => {
      const d = new Uint8ClampedArray(LAT * LAT * 4), zar = zarul();
      let y = 0;
      const bucata = (t) => {
        const pana = performance.now() + (t && !t.didTimeout ? Math.min(8, Math.max(2, t.timeRemaining())) : 5);
        while (y < LAT && performance.now() < pana) { const z = Math.min(LAT, y + 8); randuri(d, LAT, y, z, zar); y = z; }
        if (y < LAT) amana(bucata); else pune(d);
      };
      amana(bucata);
    };
    try {
      const w = new Worker(new URL("./joc-verb-vartej.js", import.meta.url), { type: "module" });
      w.onmessage = ({ data }) => { w.terminate(); pune(data); };
      w.onerror = () => { w.terminate(); aici(); };
      w.postMessage(LAT);
    } catch { aici(); }
  }).then((url) => {
    if (!url) return url;
    const h = document.documentElement.style;
    h.setProperty("--vrb-vartej", `url("${url}")`);
    requestAnimationFrame(() => requestAnimationFrame(() => h.setProperty("--vrb-vartej-gata", "1"))); // după ce s-a pus masca
    return url;
  });
  return imaginea;
}
const amana = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 150 }) : setTimeout(f, 16));

// ---------- înclinarea, luciul, viteza vârtejului ----------

/* Ce știm despre fiecare poartă atinsă: u, v = unde e cursorul pe ea (de la -1 la 1, cu 0 la mijloc), cum se vede
   acum, iar tu, tv, încotro merge; lu, lv = unde e luciul; s = cât de aprins e; p = cât de apăsată (1 = deloc);
   k = viteza vârtejului (1 = cea obișnuită); sub = câte cursoare ori degete sunt pe ea; mx, my = cât se poate
   înclina, în grade, pe fiecare axă (o poartă lată se înclină mai puțin în lături, ca marginile ei să nu fugă). */
const porti = new Map();
const sub = new Map(); // cursorul ori degetul (pointerId) → poarta de sub el
let radacina = null, raf = 0, ultim = 0;

const stare = (b) => {
  let s = porti.get(b);
  if (!s) {
    s = { u: 0, v: 0, tu: 0, tv: 0, lu: 0, lv: 0, s: 0, p: 1, k: 1, sub: 0, apasat: false, foc: false, mx: 6, my: 6, a: undefined };
    porti.set(b, s);
  }
  return s;
};

/** Porțile prind viață în `root` (jocul): o singură dată. Și imaginea vârtejului începe să se facă. */
export function leagaPortile(root) {
  faImaginea();
  if (!root || radacina === root) return;
  radacina = root;
  root.addEventListener("pointerover", peMiscare);
  root.addEventListener("pointermove", peMiscare);
  root.addEventListener("pointerdown", peApasare);
  root.addEventListener("pointerup", peRidicare);
  root.addEventListener("pointercancel", peAnulare);
  root.addEventListener("pointerleave", peAnulare);
  root.addEventListener("focusin", peFocus);
  root.addEventListener("focusout", peFocus);
}

/** Porțile din `cutie` și-au schimbat starea (verdictul, 50:50): vârtejurile lor își caută viteza nouă. */
export function potrivestePortile(cutie) {
  cutie?.querySelectorAll(POARTA).forEach((b) => stare(b));
  porneste();
}

/* O poartă care încă se poate alege. */
const activa = (t) => {
  const b = t?.closest?.(POARTA);
  return b && radacina?.contains(b) && !b.disabled && !b.closest(LINISTE) ? b : null;
};

function peMiscare(e) {
  const x = sub.get(e.pointerId);
  if (e.pointerType === "touch") { if (x) tinteste(x, e); return; } // degetul: numai cât apasă
  const b = activa(e.target);
  if (x !== b) {
    if (x) lasa(e.pointerId, x);
    if (b) ia(e.pointerId, b);
  }
  if (b) tinteste(b, e);
}
function peApasare(e) {
  const b = activa(e.target);
  if (!b) return;
  const x = sub.get(e.pointerId);
  if (x !== b) { if (x) lasa(e.pointerId, x); ia(e.pointerId, b); }
  stare(b).apasat = true;
  tinteste(b, e);
}
function peRidicare(e) {
  const x = sub.get(e.pointerId);
  if (!x) return;
  stare(x).apasat = false;
  if (e.pointerType === "touch") lasa(e.pointerId, x); else porneste();
}
function peAnulare(e) {
  const x = sub.get(e.pointerId);
  if (x) lasa(e.pointerId, x);
}
function peFocus(e) {
  const b = e.target?.closest?.(POARTA);
  if (!b || !radacina?.contains(b)) return;
  stare(b).foc = e.type === "focusin" && b.matches(":focus-visible");
  porneste();
}

function ia(id, b) {
  sub.set(id, b);
  const s = stare(b);
  if (++s.sub === 1) masoara(b, s);
  b.classList.add("e-sub");
  porneste();
}
function lasa(id, b) {
  sub.delete(id);
  const s = porti.get(b);
  if (!s) return;
  s.sub = Math.max(0, s.sub - 1);
  if (!s.sub) { s.apasat = false; b.classList.remove("e-sub"); }
  porneste();
}

/* Cât se poate înclina: cât să se ducă marginile cel mult 0,7 rem față de loc (și cel mult 6°). */
function masoara(b, s) {
  const d = 0.7 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  const unghi = (jum) => Math.min(6, (Math.asin(Math.min(1, d / Math.max(d, jum))) * 180) / Math.PI);
  s.my = unghi(b.offsetWidth / 2);
  s.mx = unghi(b.offsetHeight / 2);
}

/* Cutia porții pe ecran, fără transformările ei (evantaiul, ridicarea, înclinarea). */
function cutia(b) {
  const p = b.offsetParent;
  if (!p || !b.offsetWidth) return null;
  if (p === document.body) return { x: b.offsetLeft - scrollX, y: b.offsetTop - scrollY, w: b.offsetWidth, h: b.offsetHeight };
  const r = p.getBoundingClientRect();
  return { x: r.left + p.clientLeft + b.offsetLeft - p.scrollLeft, y: r.top + p.clientTop + b.offsetTop - p.scrollTop, w: b.offsetWidth, h: b.offsetHeight };
}

function tinteste(b, e) {
  const c = cutia(b), s = stare(b);
  if (!c) return;
  s.tu = Math.max(-1, Math.min(1, ((e.clientX - c.x) / c.w) * 2 - 1));
  s.tv = Math.max(-1, Math.min(1, ((e.clientY - c.y) / c.h) * 2 - 1));
  porneste();
}

/* Viteza vârtejului: înainte de răspuns, aceeași regulă la toate; după verdict, a porții bune crește, a celorlalte
   scade ori se oprește. */
function vitezaDorita(b, s, libera) {
  const c = b.classList;
  if (c.contains("opt-correct")) return 3.2;
  if (c.contains("opt-wrong") || c.contains("is-ascunsa")) return 0;
  if (c.contains("is-stinsa")) return 0.35;
  if (c.contains("opt-picked")) return 2.4;
  if (!libera) return 1;
  return s.apasat ? 3 : s.sub || s.foc ? 2.4 : 1;
}

/* Animația vârtejului unei porți (pe ::before, din joc-verb.css); fără ea (mai puțină mișcare), nimic. */
function vartejul(b, s) {
  if (s.a === undefined || s.a?.playState === "idle") {
    s.a = b.querySelector(":scope > .vrb-opt__vartej")?.getAnimations({ subtree: true }).find((a) => a.animationName === "vrb-vartej") || null;
  }
  return s.a;
}

const porneste = () => { if (!raf) { ultim = 0; raf = requestAnimationFrame(pas); } };

/* Un cadru: fiecare mărime se apropie de ținta ei ca un arc foarte amortizat (exponențial), mai iute când urmează
   cursorul, mai încet când revine. Când nu mai e nimic de mișcat, se oprește. */
function pas(t) {
  raf = 0;
  const dt = ultim ? Math.min(0.05, (t - ultim) / 1000) : 1 / 60, linistit = calm();
  ultim = t;
  let viu = false;
  for (const [b, s] of porti) {
    if (!b.isConnected) { porti.delete(b); continue; }
    const libera = !b.disabled && !b.closest(LINISTE), atinsa = libera && s.sub > 0 && !linistit;
    const tu = atinsa ? s.tu : 0, tv = atinsa ? s.tv : 0, tp = atinsa && s.apasat ? 1.35 : 1, ts = atinsa ? 1 : 0;
    const tk = vitezaDorita(b, s, libera);
    const q = 1 - Math.exp(-dt / (atinsa ? 0.075 : 0.17)), ql = 1 - Math.exp(-dt / 0.12), qk = 1 - Math.exp(-dt / 0.2);
    s.u += (tu - s.u) * q; s.v += (tv - s.v) * q; s.p += (tp - s.p) * q; s.k += (tk - s.k) * qk;
    s.s += (ts - s.s) * ql;
    if (atinsa) { s.lu += (s.tu - s.lu) * q; s.lv += (s.tv - s.lv) * q; } // luciul rămâne unde a fost cursorul cât se stinge
    const odihna = Math.abs(tu - s.u) + Math.abs(tv - s.v) + Math.abs(tp - s.p) < 0.002 && Math.abs(ts - s.s) < 0.004
      && Math.abs(tk - s.k) < 0.01 && (!atinsa || Math.abs(s.tu - s.lu) + Math.abs(s.tv - s.lv) < 0.002);
    if (odihna) { s.u = tu; s.v = tv; s.p = tp; s.s = ts; s.k = tk; } else viu = true;
    aplica(b, s);
  }
  if (viu || timp.k !== 1) raf = requestAnimationFrame(pas); // cât ține încetinitorul (joc-simt.js), vârtejurile merg cu el
}

function aplica(b, s) {
  // rotateX(-v·mx) și rotateY(u·my), într-o singură rotație: fața porții se întoarce spre cursor
  const ax = -s.v * s.mx * s.p, ay = s.u * s.my * s.p, a = Math.hypot(ax, ay);
  b.style.rotate = a < 0.01 ? "" : `${(ax / a).toFixed(4)} ${(ay / a).toFixed(4)} 0 ${a.toFixed(3)}deg`;
  if (s.s < 0.003) {
    b.style.removeProperty("--luciu"); b.style.removeProperty("--lu"); b.style.removeProperty("--lv");
  } else {
    b.style.setProperty("--lu", s.lu.toFixed(4));
    b.style.setProperty("--lv", s.lv.toFixed(4));
    b.style.setProperty("--luciu", (s.s * (0.78 + 0.62 * (s.p - 1))).toFixed(3)); // apăsată, luciul e mai tare
  }
  const v = vartejul(b, s);
  if (!v) return;
  if (s.k < 0.02) { if (v.playState === "running") v.pause(); return; } // oprit de tot: nici încetinitorul nu-l mai pornește
  if (v.playState === "paused") v.play();
  // direct, nu prin updatePlaybackRate: aceea ține timpul pe loc până se pune viteza nouă, iar aici se schimbă la fiecare
  // cadru; cu tot cu încetinitorul, dacă e pornit (timp.k)
  const k = s.k * timp.k;
  if (Math.abs(v.playbackRate - k) > 0.004) v.playbackRate = k;
}
