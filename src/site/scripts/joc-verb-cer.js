// =========================================================
// ÎNTÂMPLĂRILE DIN CER (VerbGame): ce se petrece pe cerul lumii cât astronautul spune vorba lui, după un
// răspuns. O stea căzătoare, o rachetă care pleacă de la orizont, o auroră, o supernovă; după o greșeală, un
// satelit care o ia razna ori un nor de praf; la cele ironice, un extraterestru care ia notițe. Toate stau în
// spatele verbului, al variantelor și al bordului, deci nu acoperă nimic de citit, și sunt desenate cu lumină de
// neon pe cerul întunecat, nu cu contur de tuș, ca la FlashGame. Fiecare are sunetul ei (joc-fanfare.js).
//
// Vorbele, pe trepte: joc-verb-cer-lista.js. Întâmplările: joc-verb-cer-bucurie.js, -bucurie2.js, -suparare.js,
// -ironie.js. Fiecare întâmplare: { scena(V, p), sunet(F, p), cat, tarie, forma, alege, timp, luni }, unde `p`
// = { fel, k, rau, v (varianta), zar }; `forma`: forma balonului în care o spune astronautul.
// =========================================================
import { calm, amesteca, puneStilul } from "./joc-comun.js";
import { calitate } from "./joc-calitate.js";
import { ecran } from "./joc-ecran.js";
import { BUCURIE, SUPARARE, SUPARARE_TIMP, IRONIE, IRONIE_TIMP } from "./joc-verb-cer-lista.js";
import { BUCURIE_C } from "./joc-verb-cer-bucurie.js";
import { BUCURIE2_C } from "./joc-verb-cer-bucurie2.js";
import { SUPARARE_C } from "./joc-verb-cer-suparare.js";
import { IRONIE_C } from "./joc-verb-cer-ironie.js";
import { sclipire, CONSTELATII } from "./joc-verb-cer-desene.js";

puneStilul("joc-verb-cer.css")?.catch(() => {});

export const SUBIECTE = { ...BUCURIE_C, ...BUCURIE2_C, ...SUPARARE_C, ...IRONIE_C };
{ // un nume folosit de două ori ar înlocui pe tăcute o întâmplare cu alta
  const vazute = new Set();
  for (const o of [BUCURIE_C, BUCURIE2_C, SUPARARE_C, IRONIE_C]) for (const n of Object.keys(o)) { if (vazute.has(n)) console.warn("întâmplare de două ori:", n); vazute.add(n); }
}

const TAU = Math.PI * 2;
const la = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- alegerea ----------

/* Un număr la întâmplare, mereu același pentru aceeași vorbă: varianta ei. */
function zarul(text) {
  let s = 2166136261;
  for (let i = 0; i < text.length; i++) s = Math.imul(s ^ text.charCodeAt(i), 16777619);
  s += Math.floor(Math.random() * 1e6); // de fiecare dată altfel, dar de la un început al ei
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const luna = () => new Date().getMonth();
const merge = ([, cheie]) => { const s = SUBIECTE[cheie.split(".")[0]]; return s && (!s.luni || s.luni.includes(luna())); };

/* Din fiecare listă, toate pe rând, amestecate; niciodată aceeași întâmplare de două ori la rând. */
const pungi = {}, ultima = { s: "" };
function dinPunga(cheie, lista) {
  let p = (pungi[cheie] || []).filter(merge);
  if (!p.length) p = amesteca(lista.filter(merge));
  if (!p.length) return null;
  let i = p.length - 1;
  while (i > 0 && p[i][1].split(".")[0] === ultima.s) i--;
  const [x] = p.splice(i, 1);
  pungi[cheie] = p;
  ultima.s = x[1].split(".")[0];
  return x;
}

/* Treapta balonului (1–4) și cât de tare sună (k), pe fiecare din cele șapte trepte. */
const BALON = [1, 1, 2, 2, 3, 4, 4], TARE = [1, 2, 3, 5, 7, 9, 10], TARE_RAU = [1, 1, 2, 2, 3, 3, 4];

/** O vorbă cu întâmplarea ei, ori nimic (atunci vine o vorbă de dinainte, din joc-verb-vorbe.js). `fel`: „bun”,
 *  „gresit”, „expirat”; `treapta`: 1–7 (a bucuriei ori a supărării); `greseli`: câte greșeli sunt la rând, cu aceasta. */
export function alegeCer(fel, treapta = 1, greseli = 1) {
  const t = Math.min(7, Math.max(1, treapta | 0));
  if (fel === "bun") {
    if (Math.random() < 0.15) return null;
    const x = dinPunga(`b${t}`, BUCURIE[t - 1]);
    return x && reteta(x, { k: TARE[t - 1], treapta: BALON[t - 1], rau: false, nivel: t });
  }
  if (Math.random() < 0.1) return null;
  // ironia vine tot mai des cu greșelile la rând, iar treapta ei urmează supărarea
  const ironic = Math.random() < [0.14, 0.14, 0.32, 0.5][Math.min(3, Math.max(0, greseli - 1))], ti = t <= 3 ? 0 : t <= 5 ? 1 : 2;
  const x = fel === "expirat" ? (ironic ? dinPunga("it", IRONIE_TIMP) : dinPunga("rt", SUPARARE_TIMP))
    : ironic ? dinPunga(`i${ti}`, IRONIE[ti]) : dinPunga(`r${t}`, SUPARARE[t - 1]);
  return x && reteta(x, { k: TARE_RAU[t - 1], treapta: 1, rau: true, ironic, nivel: t });
}

export function reteta([text, cheie, replica], o) {
  const [nume, varianta] = cheie.split("."), sub = SUBIECTE[nume], zar = zarul(text);
  const p = { fel: varianta || "", k: o.k, rau: o.rau, zar, nivel: o.nivel || 1 };
  p.v = sub.alege ? sub.alege(zar, p) : varianta || "";
  const pentru = (x) => (typeof x === "function" ? x(p) : typeof x === "object" && x ? x[p.fel] ?? x[""] : x);
  return {
    text, replica, subiect: nume, p, k: o.k, rau: o.rau, ironic: !!o.ironic, treapta: o.treapta,
    cat: Math.max(o.rau ? 3400 : 3000, pentru(sub.cat) || 0), // cât stă și vorba (joc-verb-baloane.js), ca să se citească pe îndelete
    forma: pentru(sub.forma) || null, paleta: pentru(sub.paleta) || null,
    tarie: pentru(sub.tarie) ?? 1,
    scena: (V) => sub.scena(V, p),
    sunet: (F) => sub.sunet(F, p),
  };
}

// ---------- scena ----------

let acum = null;

/** Întâmplarea începe, în `lume` (.vrb-lume). `m`: ce a întors alegeCer. */
export function intampla(m, lume) {
  stingeCerul(true);
  if (!m || !lume?.isConnected || calm()) return;
  const W = lume.clientWidth, H = lume.clientHeight;
  if (!W || !H) return;
  const spate = Object.assign(document.createElement("div"), { className: "vrc" }), fata = Object.assign(document.createElement("div"), { className: "vrc vrc--fata" });
  spate.setAttribute("aria-hidden", "true"); fata.setAttribute("aria-hidden", "true");
  const cer = lume.querySelector(".vrb-cer");
  if (cer) cer.after(spate); else lume.prepend(spate);
  lume.append(fata);
  const S = { W, H, spate, fata, ceasuri: [], cat: m.cat, k: m.k, rau: m.rau, zar: m.p.zar, lume, slab: calitate.treapta < 1 || (navigator.hardwareConcurrency || 8) <= 4 };
  const V = unelte(S);
  S.V = V;
  try { m.scena(V); } catch (e) { console.warn("întâmplarea:", m.subiect, e.message); }
  // dacă întâmplarea n-a spus singură unde să se uite astronautul: la cel mai mare desen al ei
  if (!S.privit) { const d = [...spate.querySelectorAll(".vrc-desen"), ...fata.querySelectorAll(".vrc-desen")].sort((a, b) => b.offsetWidth - a.offsetWidth)[0]; if (d) V.priveste(d); }
  const gata = setTimeout(() => stinge(), m.cat + 80);
  S.ceasuri.push(gata);
  const stinge = (repede) => {
    S.ceasuri.forEach(clearTimeout);
    if (repede) { spate.remove(); fata.remove(); return; }
    for (const x of [spate, fata]) x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }).finished.then(() => x.remove(), () => x.remove());
  };
  acum = { stinge, m };
  return S;
}

/** Întâmplarea se stinge: a venit verbul următor (lin) ori s-a ieșit din joc (`repede`). */
export function stingeCerul(repede = false) {
  acum?.stinge(repede);
  acum = null;
}

/* Cel mai mare dreptunghi din `z` care nu atinge niciun obstacol (pe o grilă de 28 × 12), cu o formă cât de cât
   rotundă: unul foarte lung și subțire se socotește ca unul mai scurt. Balonul se ocolește numai dacă rămâne destul. */
function scenaLibera(z, piedici, balon) {
  const N = 28, M = 12, cw = z.w / N, ch = z.h / M, marg = 6;
  const cauta = (lista) => {
    const plin = Array.from({ length: M }, (_, j) => Array.from({ length: N }, (_, i) => {
      const x0 = z.x0 + i * cw, y0 = z.y0 + j * ch;
      return lista.some((p) => x0 < p.x + p.w + marg && x0 + cw > p.x - marg && y0 < p.y + p.h + marg && y0 + ch > p.y - marg);
    }));
    const inalt = Array(N).fill(0);
    let best = null, bs = -1;
    for (let j = 0; j < M; j++) {
      for (let i = 0; i < N; i++) inalt[i] = plin[j][i] ? 0 : inalt[i] + 1;
      for (let a = 0; a < N; a++) {
        let h = Infinity;
        for (let b = a; b < N; b++) {
          h = Math.min(h, inalt[b]);
          if (!h) break;
          const w = (b - a + 1) * cw, hh = h * ch, s = Math.min(w, hh * 3.2) * Math.min(hh, w * 1.4);
          if (s > bs) { bs = s; best = { x0: z.x0 + a * cw, x1: z.x0 + (b + 1) * cw, y0: z.y0 + (j - h + 1) * ch, y1: z.y0 + (j + 1) * ch }; }
        }
      }
    }
    return best && { ...best, s: bs };
  };
  let r = cauta(piedici);
  if (balon) { const cu = cauta([...piedici, balon]); if (cu && r && cu.s >= r.s * 0.5) r = cu; }
  if (!r) r = { x0: z.x0, x1: z.x1, y0: z.y0, y1: z.y1 };
  return Object.assign(r, { w: r.x1 - r.x0, h: r.y1 - r.y0, cx: (r.x0 + r.x1) / 2, cy: (r.y0 + r.y1) / 2 });
}

/* Uneltele întâmplărilor. Coordonatele sunt în pixeli, în lumea jocului (.vrb-lume), de la colțul ei de sus. */
function unelte(S) {
  const { W, H, spate, fata, lume } = S;
  const rel = (el) => { if (!el?.isConnected) return null; const a = lume.getBoundingClientRect(), r = el.getBoundingClientRect(); if (!r.width && !r.height) return null; return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height, cx: r.left - a.left + r.width / 2, cy: r.top - a.top + r.height / 2 }; };
  const scena = lume.querySelector(".vrb-scena"), sc = rel(scena) || { x: 0, y: 0, w: W, h: H * 0.67 };
  const drum = rel(lume.querySelector(".vrb-drum")), bord = rel(lume.querySelector(".vrb-bord"));
  const verb = rel(lume.querySelector(".vrb-verb")) || { x: W * 0.35, y: H * 0.3, w: W * 0.3, h: H * 0.15, cx: W / 2, cy: H * 0.37 };
  const astro = rel(lume.querySelector(".vrb-scena .msc")) || { x: 0, y: H * 0.25, w: 170, h: 190, cx: 85, cy: H * 0.45 };
  const variante = rel(lume.querySelector(".vrb-variante"));
  const sus = Math.max((drum ? drum.y + drum.h : bord ? bord.y + bord.h : 0) + 4, 0);
  const orizont = sc.y + sc.h * 0.77, jos = variante ? variante.y : H;
  spate.style.setProperty("--orizont", `${(H - orizont).toFixed(1)}px`);
  const stanga = astro.cx < W / 2; // astronautul e în stânga
  // nimic nu iese din scenă: nici peste bord și drumul de verbe, nici peste variante
  // (pe lățime, cerul pânzei ține toată lumea, deci și întâmplările)
  const sus0 = bord ? bord.y + bord.h : 0, decupaj = `inset(${sus0.toFixed(1)}px 0 ${Math.max(0, H - sc.y - sc.h).toFixed(1)}px 0)`;
  spate.style.clipPath = fata.style.clipPath = decupaj;
  // cerul liber: fără coloana astronautului, de sub drumul de verbe până la orizont
  const zona = { x0: Math.max(sc.x, stanga ? astro.x + astro.w * 0.9 : sc.x) + 8, x1: Math.min(sc.x + sc.w, stanga ? sc.x + sc.w : astro.x + astro.w * 0.1) - 8, y0: sus + 6, y1: orizont - 4 };
  zona.w = zona.x1 - zona.x0; zona.h = zona.y1 - zona.y0;
  // scena întâmplării: cel mai mare dreptunghi de cer în care nu e nimic de citit fără fundal (verbul, descrierea, axa
  // timpului, ceasul, balonul); cerința și sensul au fundalul lor, deci se pot citi și cu o întâmplare în spate
  // Porțile stau de obicei sub cer; la videoproiector (joc-ecran.css) sunt pe cer, în dreapta: și ele sunt piedici.
  const loc = scenaLibera(zona, [astro, ...[".vrb-verb", ".vrb-descriere", ".vrb-axa", ".vrb-ceas", ".vrb-variante"].map((s) => rel(lume.querySelector(s)))].filter(Boolean), rel(document.querySelector(".vbl")));
  const scara = la(Math.min(loc.w / 300, loc.h / 135), 0.5 * ecran.k, 1.6 * ecran.k), m = (x) => x * scara; // pe tablă, mărit cu tot jocul (joc-ecran.js)
  const cate = (n) => Math.max(1, Math.round(n * (S.slab ? 0.5 : W < 600 ? 0.7 : 1)));
  const zar = S.zar || Math.random, intre = (a, b) => a + zar() * (b - a), unul = (l) => l[Math.floor(zar() * l.length)];
  // „cer”: un strat tăiat la orizont, pentru ce răsare ori pleacă de pe pământ (soarele, o rachetă, Saturn)
  let peCer = null;
  const strat = (unde) => (unde === "cer" ? (peCer ||= spate.appendChild(Object.assign(document.createElement("div"), { className: "vrc-pecer" }))) : unde ? fata : spate);
  const pune = (el, x, y, w, inFata) => { Object.assign(el.style, { left: `${x}px`, top: `${y}px` }, w ? { width: `${w}px` } : {}); strat(inFata).append(el); return el; };
  const piere = (el, pana, cat = 240) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: cat, delay: Math.max(0, (pana || S.cat) - cat), fill: "forwards" });

  const V = {
    W, H, m, zar, intre, unul, cate, slab: S.slab,
    /** Unde e fiecare: cerul de sus până la orizont, verbul, astronautul (și de ce parte stă), variantele. */
    sus, orizont, jos, verb, astro, stanga, scena: sc,
    /** Un punct la întâmplare în scena întâmplării (cerul liber de lângă verb), departe de margini. */
    liber: () => [loc.x0 + loc.w * intre(0.3, 0.7), loc.y0 + loc.h * intre(0.35, 0.6)],
    /** Scena întâmplării: x0, y0, x1, y1, w, h, cx, cy. */
    loc,
    /** Ceva care se întâmplă mai târziu, pe ceasul întâmplării; nu mai vine dacă s-a stins între timp. */
    cand: (t, f) => { S.ceasuri.push(setTimeout(f, t)); },
    /** Un desen SVG cu mijlocul în (x, y), lat de `w` pixeli (`jos`: cu marginea de jos în y). `fata`: peste verb
     *  (numai lucruri mici, care trec); `cer`: tăiat la orizont (ce răsare ori pleacă de pe pământ); `stralucire`:
     *  o culoare, pentru o lumină în jurul lui; `pana`: când piere (altfel, la sfârșit). */
    desen(svg, { x, y, w = m(100), cadre, cat = 500, t = 0, pana = 0, fata: inFata = false, cer = false, jos = false, stralucire, usor = "ease-out", cls = "", op = 1 } = {}) {
      const d = document.createElement("div");
      d.className = `vrc-desen ${cls}`; d.innerHTML = svg;
      if (stralucire && !S.slab) d.style.filter = `drop-shadow(0 0 ${m(7).toFixed(1)}px ${stralucire})`;
      if (op !== 1) d.style.opacity = op;
      pune(d, x - w / 2, y, w, cer ? "cer" : inFata);
      d.style.translate = jos ? "0 -100%" : "0 -50%";
      if (cadre) d.animate(cadre, { duration: cat, delay: t, fill: "both", easing: usor });
      piere(d, pana);
      return d;
    },
    /** Mută ceva prin puncte [x, y, rotire°, scară, când (0–1), cum], în pixeli față de locul lui. `add`: peste ce face deja. */
    drum(el, puncte, { cat = 600, t = 0, usor = "linear", add = false, fill = add ? "none" : "both" } = {}) {
      if (!el) return null;
      const a = el.animate(puncte.map(([x = 0, y = 0, r = 0, s = 1, o, e]) => ({ transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`, ...(o == null ? {} : { offset: o }), ...(e ? { easing: e } : {}) })), { duration: cat, delay: t, fill, easing: usor, composite: add ? "add" : "replace" });
      if (add && fill !== "none") a.persist();
      return a;
    },
    /** O aruncare ori o cădere: punctele unei parabole de la (x0, y0) la (x1, y1), cu vârful cu `h` deasupra dreptei. */
    aruncare: (x0, y0, x1, y1, h, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - 4 * h * k * (1 - k)]; }),
    /** O linie de lumină care se desenează singură (drumul unei comete, o orbită, liniile unei constelații).
     *  `d`: drumul SVG, în pixelii lumii; `lung`: cât din ea se vede deodată (0–1; 1 = toată, ca o urmă care rămâne). */
    urma(d, { culoare = "#9ff3ff", gros = m(2.4), t = 0, cat = 700, pana = 0, lung = 1, fata: inFata = false, usor = "ease-out", stralucire = true, op = 1, punctat = false, miez = !punctat } = {}) {
      const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("class", "vrc-urma"); s.setAttribute("width", W); s.setAttribute("height", H); s.setAttribute("viewBox", `0 0 ${W} ${H}`);
      // `miez`: un fir alb pe mijloc, ca la neon: se vede pe orice cer
      s.innerHTML = `<path d="${d}" fill="none" stroke="${culoare}" stroke-width="${gros.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" opacity="${op}"${punctat ? ` stroke-dasharray="0.004 0.018"` : ""}/>`
        + (miez ? `<path d="${d}" fill="none" stroke="#fff" stroke-width="${Math.max(0.8, gros * 0.38).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" opacity="${op}"/>` : "");
      if (stralucire && !S.slab) s.style.filter = `drop-shadow(0 0 ${m(5).toFixed(1)}px ${culoare})`;
      pune(s, 0, 0, W, inFata);
      for (const p of s.children) {
        if (!punctat) {
          p.setAttribute("stroke-dasharray", `${lung} ${2 - lung}`);
          p.animate(lung >= 1 ? [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }] : [{ strokeDashoffset: lung }, { strokeDashoffset: -1 }], { duration: cat, delay: t, fill: "both", easing: usor });
        } else p.animate([{ opacity: 0 }, { opacity: op }], { duration: cat, delay: t, fill: "both" });
      }
      piere(s, pana);
      return s;
    },
    /** Stele care se aprind pe cer și clipesc, în dreptunghiul dat (altfel, tot cerul). */
    stele(n, { x0 = 0, y0 = sus, x1 = W, y1 = orizont, t = 0, cat = 900, culori = ["#ffffff", "#fff3c4", "#c8f4ff"], marime = [2.2, 4.6], pana = 0, fata: inFata = false } = {}) {
      for (let i = 0; i < cate(n); i++) {
        const r = m(intre(...marime)), d = document.createElement("i");
        d.className = "vrc-stea"; d.style.color = unul(culori); d.style.width = d.style.height = `${(r * 2).toFixed(1)}px`;
        pune(d, intre(x0, x1) - r, intre(y0, y1) - r, 0, inFata);
        const t1 = t + intre(0, cat * 0.6);
        d.animate([{ opacity: 0, transform: "scale(.2) rotate(0deg)" }, { opacity: 1, transform: "scale(1.25) rotate(30deg)", offset: 0.35 }, { opacity: 0.75, transform: "scale(.9) rotate(45deg)", offset: 0.7 }, { opacity: 1, transform: "scale(1.05) rotate(60deg)" }], { duration: 700, delay: t1, fill: "both" });
        piere(d, pana || S.cat - intre(0, 300));
      }
    },
    /** Scântei de lumină care zboară din (x, y): `v` cât de departe, `gr` cât le trage în jos (pe cer, puțin). */
    scantei(x, y, { n = 16, culori = ["#ffffff", "#9ff3ff", "#ff9fe0", "#ffe27a"], v = [m(40), m(140)], gr = m(40), viata = [600, 1100], t = 0, unghi = [0, TAU], marime = [2.6, 5.4], fata: inFata = false } = {}) {
      for (let i = 0; i < cate(n); i++) {
        const d = document.createElement("i"), r = m(intre(...marime)), u = intre(...unghi), dist = intre(...v), c = intre(...viata);
        d.className = "vrc-scanteie"; d.style.color = unul(culori); d.style.width = d.style.height = `${(r * 2).toFixed(1)}px`;
        pune(d, x - r, y - r, 0, inFata);
        const dx = Math.cos(u) * dist, dy = Math.sin(u) * dist;
        d.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${(dx * 0.75).toFixed(1)}px,${(dy * 0.75 + gr * 0.3).toFixed(1)}px) scale(.8)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx.toFixed(1)}px,${(dy + gr).toFixed(1)}px) scale(.2)`, opacity: 0 }], { duration: c, delay: t + intre(0, 90), fill: "both", easing: "cubic-bezier(.15,.7,.35,1)" });
      }
    },
    /** O lumină moale, rotundă, care se aprinde pe cer (peste cer, nu peste verb). `tarie` cel mult 0,55. */
    lumina(culoare, { x = W / 2, y = (sus + orizont) / 2, r = m(260), t = 0, cat = 900, tarie = 0.4, sus: urca = 0.3 } = {}) {
      const d = document.createElement("i"), q = Math.min(0.55, tarie);
      d.className = "vrc-lumina"; d.style.background = `radial-gradient(closest-side, ${culoare}, transparent)`;
      Object.assign(d.style, { width: `${2 * r}px`, height: `${2 * r}px` });
      pune(d, x - r, y - r, 0, false);
      d.animate([{ opacity: 0 }, { opacity: q, offset: urca }, { opacity: 0 }], { duration: cat, delay: t, fill: "both", easing: "ease-out" });
      return d;
    },
    /** Inele care se lărgesc din (x, y): unde de radio, unda unei explozii. */
    unde(x, y, { n = 3, culoare = "#9ff3ff", r = m(120), t = 0, pas = 220, cat = 900, gros = m(2.5), turtit = 1, fata: inFata = false } = {}) {
      for (let i = 0; i < n; i++) {
        const d = document.createElement("i");
        d.className = "vrc-unda"; d.style.borderColor = culoare; d.style.borderWidth = `${gros.toFixed(1)}px`; d.style.color = culoare;
        Object.assign(d.style, { width: `${2 * r}px`, height: `${2 * r * turtit}px` });
        pune(d, x - r, y - r * turtit, 0, inFata);
        d.animate([{ transform: "scale(.05)", opacity: 0.95 }, { transform: "scale(1)", opacity: 0 }], { duration: cat, delay: t + i * pas, fill: "both", easing: "cubic-bezier(.2,.6,.4,1)" });
      }
    },
    /** Cerul se întunecă puțin (ca să se vadă mai bine ce urmează), apoi revine. Numai cerul: spre orizont se stinge. */
    noapte(tarie = 0.4, { t = 0, cat = S.cat } = {}) {
      const d = document.createElement("i");
      d.className = "vrc-noapte"; pune(d, 0, 0, 0, false); Object.assign(d.style, { width: `${W}px`, height: `${(orizont + 0.12 * (orizont - sus)).toFixed(1)}px` });
      const q = Math.min(0.72, tarie * 1.35);
      d.animate([{ opacity: 0 }, { opacity: q, offset: 0.15 }, { opacity: q, offset: 0.8 }, { opacity: 0 }], { duration: cat, delay: t, fill: "both" });
    },
    /** O explozie de lumină în (x, y): raze care țâșnesc, scântei, o undă și o lumină. `r`: cât de mare. */
    explozie(x, y, { culoare = "#ffd86b", r = m(70), raze = 12, t = 0, scantei: ns = 22, culori, unda = true, lumina: lum = 0.4 } = {}) {
      for (let i = 0; i < cate(raze); i++) {
        const u = (i / cate(raze)) * TAU + intre(-0.15, 0.15), r0 = r * 0.18, r1 = r * intre(0.75, 1.1);
        V.urma(`M${(x + Math.cos(u) * r0).toFixed(1)} ${(y + Math.sin(u) * r0).toFixed(1)}L${(x + Math.cos(u) * r1).toFixed(1)} ${(y + Math.sin(u) * r1).toFixed(1)}`, { culoare, gros: m(2.6), t, cat: 480, lung: 0.55, usor: "cubic-bezier(.1,.8,.3,1)", pana: t + 600, stralucire: false });
      }
      V.scantei(x, y, { n: ns, v: [r * 0.4, r * 1.25], gr: r * 0.25, t, culori: culori || [culoare, "#ffffff"] });
      if (unda) V.unde(x, y, { n: 1, r: r * 0.9, t, cat: 520, culoare });
      if (lum) V.lumina(culoare, { x, y, r: r * 1.5, t, cat: 650, tarie: lum, sus: 0.15 });
    },
    /** Un text mic, ca pe un ecran de bord (nu vorba astronautului, care stă în balonul lui). */
    scris(txt, { x, y, c = "#9ff3ff", marime = 15, t = 0, cat = 300, pana = 0, cadre, fata: inFata = false } = {}) {
      const d = document.createElement("b");
      d.className = "vrc-scris"; d.textContent = txt; d.style.setProperty("--c", c); d.style.fontSize = `${m(marime).toFixed(1)}px`;
      pune(d, x, y, 0, inFata);
      d.animate(cadre || [{ opacity: 0 }, { opacity: 1 }], { duration: cat, delay: t, fill: "both" });
      piere(d, pana);
      return d;
    },
    /** O stea căzătoare de la (x0, y0) la (x1, y1): un cap care sclipește și o coadă care se stinge în urma lui. */
    meteor(x0, y0, x1, y1, { t = 0, cat = 650, culoare = "#c8f4ff", gros = m(4), cap = m(36), fata: inFata = false } = {}) {
      V.urma(`M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`, { culoare, gros, t, cat, lung: 0.38, usor: "cubic-bezier(.3,.1,.6,1)", fata: inFata, pana: t + cat + 60 });
      const c = V.desen(sclipire(culoare, "met"), { x: x0, y: y0, w: cap, fata: inFata, pana: t + cat + 120, cadre: [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], cat: cat + 100, t });
      V.drum(c, [[0, 0, 0, 0.6], [x1 - x0, y1 - y0, 180, 1]], { t, cat, usor: "cubic-bezier(.3,.1,.6,1)", add: true, fill: "forwards" });
      return c;
    },
    /** O constelație din CONSTELATII: stelele se aprind pe rând, apoi liniile dintre ele. `latime`: în pixeli.
     *  Întoarce punctele stelelor, cu `.stele` (desenele lor) și `.linii`. */
    constelatie(nume, { x, y, latime = m(200), t = 0, pas = 110, culoare = "#bfe6ff", stea = "#ffffff", linii = true, rot = 0 } = {}) {
      const C = CONSTELATII[nume], xs = C.s.map(([a]) => a), ys = C.s.map(([, b]) => b), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
      const k = latime / Math.max(0.6, Math.max(...xs) - Math.min(...xs)), cr = Math.cos((rot * Math.PI) / 180), sr = Math.sin((rot * Math.PI) / 180);
      const P = C.s.map(([a, b]) => { const u = (a - mx) * k, v = (b - my) * k; return [x + u * cr - v * sr, y + u * sr + v * cr]; });
      P.stele = P.map(([px, py], i) => V.desen(sclipire(stea, "cst"), { x: px, y: py, w: m(i % 3 ? 20 : 27), t: t + i * pas, cat: 380, cadre: [{ transform: "scale(0) rotate(-45deg)", opacity: 0 }, { transform: "scale(1.35)", opacity: 1, offset: 0.6 }, { transform: "scale(1)", opacity: 1 }] }));
      P.linii = linii ? C.l.map(([a, b], j) => V.urma(`M${P[a][0].toFixed(1)} ${P[a][1].toFixed(1)}L${P[b][0].toFixed(1)} ${P[b][1].toFixed(1)}`, { culoare, gros: m(1.6), t: t + C.s.length * pas * 0.6 + j * pas * 0.7, cat: 320, op: 0.85 })) : [];
      return P;
    },
    /** Cerul liber (fără coloana astronautului): x0, x1, y0, y1, w, h. Un punct în el, cu `fx`, `fy` între 0 și 1. */
    zona, pe: (fx, fy) => [loc.x0 + loc.w * fx, loc.y0 + loc.h * fy],
    /** Încotro e „înainte” pe cer: dinspre astronaut spre partea liberă (1 = spre dreapta). */
    spre: stanga ? 1 : -1,
    /** Fum ori praf: pufuri moi care cresc, se duc (`spre`, `sus`) și se destramă. */
    fum(x, y, { n = 8, culoare = "rgba(255,236,248,.9)", r = [m(9), m(20)], spre = [-m(30), m(30)], sus = -m(24), t = 0, cat = 1100, pas = 40, fata: inFata = false } = {}) {
      for (let i = 0; i < cate(n); i++) {
        const d = document.createElement("i"), rr = intre(...r), dx = intre(...spre), dy = sus * intre(0.6, 1.3);
        d.className = "vrc-fum"; d.style.background = `radial-gradient(closest-side, ${culoare}, transparent)`;
        Object.assign(d.style, { width: `${(2 * rr).toFixed(1)}px`, height: `${(2 * rr).toFixed(1)}px` });
        pune(d, x - rr, y - rr, 0, inFata);
        d.animate([{ transform: "translate(0,0) scale(.3)", opacity: 0 }, { transform: `translate(${(dx * 0.4).toFixed(1)}px,${(dy * 0.4).toFixed(1)}px) scale(1)`, opacity: 0.9, offset: 0.22 },
          { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(1.9)`, opacity: 0 }], { duration: cat * intre(0.8, 1.2), delay: t + i * pas, fill: "both", easing: "cubic-bezier(.2,.6,.4,1)" });
      }
    },
    /** O rază de lumină în jos (de la un OZN, de la un far): de la (x, y), lungă de `h`, lată de `w` jos. */
    raza(x, y, h, { w0 = m(14), w = m(80), culoare = "#9ffff0", t = 0, cat = 900, op = 0.5, rot = 0 } = {}) {
      const d = document.createElement("i"), k = (50 * w0) / w;
      d.className = "vrc-raza";
      Object.assign(d.style, { width: `${w.toFixed(1)}px`, height: `${h.toFixed(1)}px`, background: `linear-gradient(${culoare}, transparent)`,
        clipPath: `polygon(${(50 - k).toFixed(1)}% 0, ${(50 + k).toFixed(1)}% 0, 100% 100%, 0 100%)`, transformOrigin: "50% 0", rotate: `${rot}deg` });
      pune(d, x - w / 2, y, 0, false);
      d.animate([{ opacity: 0, transform: "scaleY(.15)" }, { opacity: op, transform: "scaleY(1)", offset: 0.3 }, { opacity: op * 0.8, offset: 0.75 }, { opacity: 0 }], { duration: cat, delay: t, fill: "both" });
      return d;
    },
    /** Se rotește întruna (o roată, un inel): `ture` pe durata întâmplării. Peste ce face deja. */
    roteste(el, ture = 1, { t = 0, cat = S.cat } = {}) {
      return el?.animate([{ rotate: "0deg" }, { rotate: `${360 * ture}deg` }], { duration: cat, delay: t, fill: "both", easing: "linear" });
    },
    /** Un element făcut de mână (o perdea de auroră, o bandă de lumină), pus în stratul din spate (ori în față). */
    strat(el, inFata = false) { strat(inFata).append(el); return el; },
    /** Astronautul se uită la ce s-a întâmplat (un element al întâmplării). */
    priveste(el) { S.privit = true; lume.dispatchEvent(new CustomEvent("vrc-priveste", { detail: el })); },
  };
  return V;
}
