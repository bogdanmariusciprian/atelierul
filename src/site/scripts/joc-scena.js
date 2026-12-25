// =========================================================
// SCENA din VerbGame, pe placa grafică (WebGL): cerul unei nopți întregi, munți care se apropie
// și drumul cu careuri, care cotește și urcă. Înlocuiește orizontul desenat cu pensula
// (joc-orizont.js); acela rămâne pentru aparatele fără WebGL și pentru cartonașul din „Jocuri”.
//
// O RUNDĂ E O NOAPTE. La primul verb soarele apune; pe la mijloc e noapte adâncă: stele, Calea
// Lactee, nebuloase, luna și o planetă cu inele, cu luna ei, care trece prin fața ei la verbul 10;
// la al douăzecilea, soarele răsare. Cât se răspunde, scena nu arată timpul verbului: culoarea
// lui vine numai după răspuns (lumea timpului) și se retrage la verbul următor.
//
// MUNȚII stau pe cinci straturi. Fiecare se apropie odată cu drumul, iar cel mai apropiat se
// stinge și renaște departe, cu altă formă: silueta nu se repetă. În cotituri, straturile alunecă
// fiecare cu viteza lui (cele apropiate mai mult), iar camera se înclină puțin.
//
// CUM SE DESENEAZĂ. Întâi „cerul moale”, la jumătate din rezoluție: nebuloasele, Calea Lactee,
// aurora, razele soarelui și norii. Apoi restul, punct cu punct, la rezoluția întreagă: degradeul
// cerului, stelele, soarele cu dungi, luna, planeta, munții și podeaua cu grila. Liniile grilei se
// filtrează după cât de dese ajung (fără pâlpâire la depărtare), iar culoarea primește o granulație
// fină, ca degradeurile să nu facă trepte. Cât de fin, după treapta aparatului (joc-calitate.js).
// =========================================================

import { timp as ceas } from "./joc-comun.js";
import { calitate } from "./joc-calitate.js";
import { ambient } from "./joc-sunet.js";
import { faOrizontul, TEME, luminaLumii, lumeaTimpului } from "./joc-orizont.js";
import { VARF, COMUN, MUNTI, MUNTI2, MOALE, NORI, MARE, CER, PODEA, MUNTI_DESEN, APROAPE, SIMPLU, OBIECT_V, OBIECT_F } from "./joc-scena-gl.js";
import { FELURI, SACI, CW, CH, faAtlas } from "./joc-scena-obiecte.js";
import { TINUTURI, ORDINE, LUMI, LOC_MOMENTE } from "./joc-scena-tinuturi.js";

// ---------- culorile ----------

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const dinLista = (s) => s.split(",").map((x) => Number(x) / 255);
const amesteca = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const lumina = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const neted = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const prins = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* Noaptea rundei, fără nicio lume: cerul (de sus până la orizont), munții (aproape, departe), podeaua (orizont, aproape),
   liniile grilei și soarele (sus, jos). Între chei, culorile trec lin. */
const NOAPTEA = [
  { t: 0, cer: ["#1c0a4f", "#4c1791", "#a1209a", "#f0508a", "#ffb062"], munti: ["#5a1a8c", "#33106b"], jos: ["#3a0f73", "#14042f"], linii: "92, 242, 255", soare: ["#ffe98a", "#ff4d8d"] },
  { t: 0.12, cer: ["#150839", "#36107b", "#6e1a87", "#c63e7d", "#ff7c5e"], munti: ["#3e1372", "#250a54"], jos: ["#2b0b5e", "#0f0327"], linii: "105, 220, 255", soare: ["#ffd27a", "#ff4d7a"] },
  { t: 0.26, cer: ["#0a0527", "#180a4b", "#2b1061", "#4c1b73", "#8c3b79"], munti: ["#200d4a", "#130736"], jos: ["#170744", "#08021b"], linii: "125, 175, 255", soare: ["#ffc27a", "#ff4d7a"] },
  { t: 0.42, cer: ["#03020f", "#07062a", "#0d0c3e", "#17134e", "#2c1c60"], munti: ["#100b30", "#09061f"], jos: ["#0b0629", "#030111"], linii: "150, 135, 255", soare: ["#ffc27a", "#ff4d7a"] },
  { t: 0.62, cer: ["#02010c", "#050524", "#0a0a36", "#121248", "#221a58"], munti: ["#0d0a2a", "#07051b"], jos: ["#090624", "#02010d"], linii: "160, 125, 255", soare: ["#ffc27a", "#ff4d7a"] },
  { t: 0.8, cer: ["#040a28", "#0c1748", "#1e2264", "#48287a", "#8e3e7a"], munti: ["#1b1548", "#100c31"], jos: ["#140e44", "#06041a"], linii: "205, 140, 255", soare: ["#ffd6a0", "#ff6a8a"] },
  { t: 0.92, cer: ["#101c56", "#263a88", "#5a4aa0", "#d0689a", "#ffa878"], munti: ["#3b2b7c", "#251b59"], jos: ["#24205e", "#0c0a2a"], linii: "255, 160, 210", soare: ["#fff0b8", "#ff7a7a"] },
  { t: 1, cer: ["#173688", "#3466be", "#8288d0", "#ffaca0", "#ffe0a0"], munti: ["#4b3b93", "#2f2569"], jos: ["#2c2c70", "#10123a"], linii: "255, 200, 190", soare: ["#fff6c8", "#ff8a6a"] },
].map((k) => ({ t: k.t, cer: k.cer.map(rgb), munti: k.munti.map(rgb), jos: k.jos.map(rgb), linii: dinLista(k.linii), soare: k.soare.map(rgb) }));
/* Cât de tare se colorează scena în lumea unui timp (0 = deloc). */
const CAT_LUME = { apus: 0, aur: 0.5 };

/** Culorile nopții la ora `T` (0 apus … 1 răsărit), lin între chei (Catmull-Rom). */
function noaptea(T) {
  const k = NOAPTEA, n = k.length;
  let i = 0;
  while (i < n - 2 && T > k[i + 1].t) i++;
  const t = prins((T - k[i].t) / (k[i + 1].t - k[i].t));
  const a = k[Math.max(0, i - 1)], b = k[i], c = k[i + 1], d = k[Math.min(n - 1, i + 2)];
  const cr = (p0, p1, p2, p3) => p1.map((_, j) => {
    const x0 = p0[j], x1 = p1[j], x2 = p2[j], x3 = p3[j];
    return prins(0.5 * (2 * x1 + (-x0 + x2) * t + (2 * x0 - 5 * x1 + 4 * x2 - x3) * t * t + (-x0 + 3 * x1 - 3 * x2 + x3) * t * t * t));
  });
  const lista = (cheie) => b[cheie].map((_, j) => cr(a[cheie][j], b[cheie][j], c[cheie][j], d[cheie][j]));
  return { cer: lista("cer"), munti: lista("munti"), jos: lista("jos"), linii: cr(a.linii, b.linii, c.linii, d.linii), soare: lista("soare") };
}

/* O culoare a unei lumi, adusă la luminozitatea nopții: lumea dă nuanța, noaptea rămâne noapte. */
function nuanta(n, c) {
  const k = prins(((lumina(n) + 0.03) / (lumina(c) + 0.03)) ** 0.75, 0.3, 1.5);
  return c.map((x) => prins(x * k));
}
/** Culorile scenei: noaptea de la ora `T`, colorată după lumea `cheie`. */
function paleta(cheie, T) {
  const p = noaptea(T), t = TEME[cheie], w = cheie in CAT_LUME ? CAT_LUME[cheie] : 0.6;
  if (!t || !w) return p;
  const pe = (n, c) => amesteca(n, nuanta(n, c), w);
  return {
    cer: p.cer.map((x, i) => pe(x, rgb(t.cer[i]))),
    munti: p.munti.map((x, i) => pe(x, rgb(t.munti[i]))),
    jos: p.jos.map((x, i) => pe(x, rgb(t.jos[i]))),
    linii: amesteca(p.linii, dinLista(t.linii), Math.min(1, w * 1.3)),
    soare: p.soare.map((x, i) => amesteca(x, rgb(t.soare[i]), w)),
  };
}
const amestecaPaleta = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, Array.isArray(a[k][0]) ? a[k].map((x, i) => amesteca(x, b[k][i], t)) : amesteca(a[k], b[k], t)]));

/* Întâmplarea rundei: aceeași sămânță dă aceeași scenă (munții, stelele, norii). */
const noroc = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const amesteca32 = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/* Lista, amestecată cu întâmplarea dată. */
const amestecat = (a, r) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/* Un fel dintr-o listă [[fel, cât de des], …], după un număr între 0 și 1. */
const alege = (lista, r) => { let t = 0; for (const [fel, p] of lista) { t += p; if (r < t) return fel; } return lista[lista.length - 1][0]; };

/* Frontul unui ținut nou: vine dinspre orizont spre noi, în TFRONT secunde (departe, repede; aproape, încet). */
const TFRONT = 2.6;
const dFront = (t) => 700 * (0.4 / 700) ** Math.min(1, t / TFRONT);
const FELURI_MOMENT = { pod: 1, canion: 2, tunel: 3 };
/* Jumătatea drumului, în carouri: în afara lui se vede ținutul. */
const DRUM = 1.25;

// ---------- motorul ----------

/** Scena, în canvasul dat; aceleași comenzi ca orizontul vechi, plus `verb`, `raspuns`, `lumina`. Fără WebGL, orizontul vechi. */
export function faScena(canvas, opt = {}) {
  const { liniste = false, orizont = (h) => h * 0.74, soare: marimeSoare = 0.4, tema = "apus" } = opt;
  let gl = null;
  try { gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false }); } catch { gl = null; }
  const deRezerva = () => {
    const nou = canvas.cloneNode(false); canvas.replaceWith(nou);
    const o = faOrizontul(nou, opt);
    return Object.assign(o, {
      verb: ({ aur }) => { o.tema(aur ? "aur" : "apus"); o.ritm(0.45); o.mergi(3.6, 300); },
      raspuns: ({ g, x = 1 }) => { o.ritm(1 + 0.7 * (x - 1)); o.tema(lumeaTimpului(g)); o.mergi(g >= 2 && g <= 5 ? -2.2 : g === 6 || g === 7 ? 2.8 : 0.7, 1500); },
      lumina: (cheie) => luminaLumii(cheie || "apus"),
      final: () => Promise.resolve(),
    });
  };
  if (!gl) return deRezerva();
  const deriv = !!gl.getExtension("OES_standard_derivatives"), par = gl.getExtension("KHR_parallel_shader_compile");
  const ANTET = deriv ? "#extension GL_OES_standard_derivatives : enable\n#define DERIV 1\n" : "";
  let prog = null, varf = null;
  /* Un program: se pregătește în fundal (pe placa grafică, în paralel, unde se poate); `gata` spune când se poate folosi. */
  const program = (corp, def = "") => {
    if (!varf) { varf = gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(varf, VARF); gl.compileShader(varf); }
    const p = gl.createProgram(), fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, ANTET + def + COMUN + corp); gl.compileShader(fs);
    gl.attachShader(p, varf); gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, "aP"); gl.linkProgram(p);
    return { p, fs, u: null, stare: 0 };
  };
  /* 1: gata de folosit; 0: încă se pregătește; −1: nu merge pe placa asta. Fără pregătirea în paralel (ori cu `acum`), întrebarea așteaptă. */
  const gata = (x, acum = false) => {
    if (!x) return -1;
    if (x.stare) return x.stare;
    if (par && !acum && !gl.getProgramParameter(x.p, par.COMPLETION_STATUS_KHR)) return 0;
    if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) { console.warn("scena:", gl.getShaderInfoLog(x.fs) || gl.getProgramInfoLog(x.p)); x.stare = -1; return -1; }
    x.u = {};
    for (let i = 0, n = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(x.p, i); x.u[a.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(x.p, a.name); }
    x.stare = 1; return 1;
  };
  const toateGata = (l) => l.reduce((s, x) => Math.min(s, gata(x)), 1);
  /* Programul obiectelor de pe margine: alt vârf (patru colțuri pe obiect), patru intrări. */
  const programObiect = () => {
    const p = gl.createProgram(), vs = gl.createShader(gl.VERTEX_SHADER), fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(vs, OBIECT_V); gl.compileShader(vs); gl.shaderSource(fs, OBIECT_F); gl.compileShader(fs);
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    ["aP", "aUV", "aK", "aC"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
    return { p, fs, u: null, stare: 0 };
  };
  let tampon = null, tinte = null, gataLa = 0, atlas = null, atlasPanza = null, atlasCerut = false, tampObiecte = null;
  /* Desenul cel mare, după treapta aparatului: pe cele slabe (treapta 0), fără mărunțișuri (LITE). Podeaua și munții au câte
     două feluri; cerul și ce e aproape, unul. Dacă un fel nu merge pe placa asta, rămâne celălalt; până sunt gata, SIMPLU. */
  const LITE = "#define LITE 1\n";
  const varianta = (lite) => ({ podea: program(MARE + PODEA, lite ? LITE : ""), munti: program(MARE + MUNTI_DESEN, lite ? LITE : ""), lite });
  const setul = () => {
    if (toateGata(prog.baza) !== 1) return null;
    const slab = calitate.treapta === 0, vrea = slab ? "lite" : "plin", alt = slab ? "plin" : "lite";
    if (!prog[vrea]) prog[vrea] = varianta(slab);
    const s = toateGata([prog[vrea].podea, prog[vrea].munti]);
    if (s === 1) return prog[vrea];
    if (s === -1 && !prog[alt]) prog[alt] = varianta(!slab);
    return prog[alt] && toateGata([prog[alt].podea, prog[alt].munti]) === 1 ? prog[alt] : null;
  };
  const pregateste = () => {
    varf = null; gataLa = 0;
    // întâi cel simplu, așteptat pe loc (e mic); apoi toate celelalte, în fundal
    prog = { simplu: program(MARE + SIMPLU) };
    if (gata(prog.simplu, true) !== 1) throw new Error("desenul nu se pregătește");
    Object.assign(prog, { munti: program(MUNTI), munti2: program(MUNTI2), moale: program(MOALE), nori: program(NORI), cer: program(MARE + CER), aproape: program(MARE + APROAPE), obiect: programObiect() });
    prog.baza = [prog.munti, prog.munti2, prog.moale, prog.nori, prog.cer];
    const slab = calitate.treapta === 0; prog[slab ? "lite" : "plin"] = varianta(slab);
    tampon = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tinte = null; atlas = null; atlasCerut = false; tampObiecte = gl.createBuffer();
  };
  /* Când nu merge încontinuu (liniștea), scena se redesenează singură cât e gata desenul cel mare. */
  let pandesc = 0;
  const asteapta = () => {
    if (pandesc) return;
    pandesc = setTimeout(() => { pandesc = 0; if (pierdut || !prog) return; if (setul() || toateGata(prog.baza) === -1) { if (!raf) deseneaza(0); } else asteapta(); }, 40);
  };
  try { pregateste(); } catch (e) { console.warn("scena:", e.message); gl.getExtension("WEBGL_lose_context")?.loseContext(); return deRezerva(); }

  /* Țintele: cerul moale (nebuloase și raze; nori), la jumătate de rezoluție; liniile de înălțimi ale munților. */
  const tinta = (w, h, filtru = gl.LINEAR) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtru], [gl.TEXTURE_MAG_FILTER, filtru], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, f, w, h };
  };

  // ---------- starea ----------
  const LENT = 0.16, CITIT = 0.45;
  let sem = (Math.random() * 1e9) | 0;
  const S = {
    Z: 0, v: LENT, tinta: LENT, pana: 0, repaus: LENT,
    P: 0, Pt: 0, n: 20, T: 0, Tt: 0,
    A: 0, At: 0, B: 0, Bt: 0, cotPana: 0, yaw: 0, roll: 0, x: 1, sir: 0,
    lume: { de: tema, la: tema, t: 1 }, aurora: 0, auroraT: 0, raze: 0,
    stele: [], urmStea: 4, timp: 0, sem: 0, dLuna: 0, dPlan: 0,
    // ținutul (cel vechi, cel nou, de când vine frontul), runda a început, lumea timpului, momentul de drum, poarta, farul
    tinut: { de: "start", la: "start", t: 99 }, joc: false,
    lumeT: { fel: 0, c: [0, 0, 0], e: [0, 0, 0], r: 0, rt: 0, sem: 0, astept: 0 },
    mom: { fel: 0, de: 0, la: 0, v: 0, vt: 0 }, arc: { w: 0, v: 0 },
    far: 0, farT: 0, farV: 0, farParte: 1, ordine: ORDINE, momente: {},
    // reperele: statuia (la verbul al zecelea, lângă drum), stația spațială (de la al cincisprezecelea, pe cer)
    statuie: null, statie: null, statieP: null, statieC: null, nObiecte: 0,
    // ce ține minte runda: o stea pe cer la fiecare răspuns (aprinsă la cel bun, stinsă la cel greșit); privirea de sus, la final
    amintiri: [], aurAcum: false, zbor: null,
    // întâmplările rare de pe cer (alese pe rundă) și cele de acum (cu cometele de la verbul de aur și de la record)
    planEv: {}, ev: [],
  };
  const lume = (k) => { if (!TEME[k] || k === S.lume.la) return; S.lume = { de: S.lume.la, la: k, t: liniste ? 1 : 0 }; };
  const tinut = (k) => { if (!TINUTURI[k] || k === S.tinut.la) return; S.tinut = { de: S.tinut.la, la: k, t: liniste ? 99 : 0 }; };
  const ULTIMA = "joc:scena:ultima";
  const citesteUltima = () => { try { return JSON.parse(localStorage.getItem(ULTIMA)) || {}; } catch { return {}; } };
  const tineMinteRunda = () => { try { localStorage.setItem(ULTIMA, JSON.stringify({ tinut: S.ordine[0], ev: Object.values(S.planEv) })); } catch {} };
  /* Sămânța rundei: munții, stelele, ordinea ținuturilor, unde cad momentele de drum, de ce parte e farul. */
  const resemanare = (x) => {
    sem = x | 0; const r = noroc(sem); S.sem = r() * 100; S.Z = r() * 40;
    S.ordine = amestecat(ORDINE, r);
    const ales = [];
    for (const k of amestecat(LOC_MOMENTE, r)) if (ales.length < 3 && ales.every((a) => Math.abs(a - k) >= 3)) ales.push(k);
    const feluri = amestecat([1, 2, 3], r);
    S.momente = Object.fromEntries(ales.map((k, i) => [k, feluri[i]]));
    S.farParte = r() < 0.5 ? -1 : 1;
    // întâmplările rare: una ori două pe rundă, la verbe fără repere și fără momente de drum
    const cand = amestecat([2, 3, 6, 7, 8, 11, 12, 16, 17], r).filter((k) => !S.momente[k]), cate = r() < 0.45 ? 1 : 2;
    const feluri_ = amestecat(["satelit", "racheta", "balena", "meteorit"], r);
    // jocul ține minte ce a arătat data trecută: alt ținut la început, întâi întâmplările nevăzute atunci
    const ultima = citesteUltima();
    if (ultima.tinut && S.ordine[0] === ultima.tinut) S.ordine.push(S.ordine.shift());
    feluri_.sort((a, b) => (ultima.ev || []).includes(a) - (ultima.ev || []).includes(b));
    S.planEv = Object.fromEntries(cand.slice(0, cate).map((k, i) => [k, feluri_[i]]));
  };
  resemanare(sem);

  // ---------- mărimea ----------
  let W = 0, H = 0, cssW = 0, cssH = 0, px = 1, moale = null, nori = null, m1 = null, m2 = null, raf = 0, ultim = 0, pierdut = false;
  const masoara = () => {
    cssW = canvas.clientWidth; cssH = canvas.clientHeight;
    if (!cssW || !cssH) return;
    px = Math.min(2, calitate.dpr) * calitate.cer;
    const arie = cssW * cssH * px * px, max = 2.6e6;
    if (arie > max) px *= Math.sqrt(max / arie);
    W = Math.max(1, Math.round(cssW * px)); H = Math.max(1, Math.round(cssH * px));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const k = calitate.treapta === 0 ? 0.36 : 0.5, mw = Math.max(1, Math.round(W * k)), mh = Math.max(1, Math.round(H * k));
    if (!moale || moale.w !== mw || moale.h !== mh) {
      for (const x of [moale, nori]) if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
      moale = tinta(mw, mh); nori = tinta(mw, mh);
    }
    // liniile de înălțimi: ceva mai late decât ecranul (cât se înclină camera în viraje)
    const lw = Math.ceil(W * 1.12 + 64);
    if (!m1 || m1.w !== lw) {
      for (const x of [m1, m2]) if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
      m1 = tinta(lw, 35, gl.NEAREST); m2 = tinta(lw, 10);
    }
    deseneaza(0);
  };

  /** Ce e pe cer, din pagină (în puncte, față de punctul de fugă, cu y în sus): verbul (în spatele lui, cerul e mai liniștit),
      marginea de jos a barei de sus (luna și planeta nu urcă sub ea) și ce trebuie ocolit (mascota, eticheta, verbul). */
  let linisteaza = [0, 0, 1, 1], zona = { sus: 1e9, ocol: [] }, masurat = -9;
  const masoaraCerul = (vp) => {
    masurat = S.timp;
    const c = canvas.getBoundingClientRect(), par = canvas.parentElement;
    if (!c.width || !par) return;
    const dr = (r, m = 0) => [(r.left - c.left) * px - vp[0] - m, (c.bottom - r.bottom) * px - vp[1] - m, (r.right - c.left) * px - vp[0] + m, (c.bottom - r.top) * px - vp[1] + m];
    const v = par.querySelector(opt.verb || ".vrb-verb, .vrb-descriere, .vrb-titlu, h1");
    if (v) { const r = v.getBoundingClientRect(); linisteaza = [(r.left + r.width / 2 - c.left) * px - vp[0], (c.bottom - r.top - r.height / 2) * px - vp[1], Math.max(20, r.width * 0.62 * px), Math.max(14, r.height * 0.8 * px)]; }
    else linisteaza = [0, H * 0.3, W * 0.25, H * 0.12];
    const sus = opt.sus && par.querySelector(opt.sus);
    const msc = par.querySelector(".msc")?.getBoundingClientRect();
    zona = { sus: sus ? dr(sus.getBoundingClientRect())[1] : 1e9, ocol: [], msc: msc && msc.width ? dr(msc) : null };
    for (const e of par.querySelectorAll(opt.ocoleste || ".msc, .vrb-cerinta, .vrb-verb, .vrb-descriere, .vrb-titlu, .vrb-sub")) {
      const r = e.getBoundingClientRect();
      if (r.width && r.height) zona.ocol.push(dr(r, 10 * px));
    }
  };
  /** Cât trebuie mutat în lături un astru (centrul x, y; jumătățile hx, hy), ca să nu stea în spatele mascotei ori al scrisului. */
  const loc = (x, y, hx, hy, alte = []) => {
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8]) {
      const xx = x + k * 0.04 * W;
      if (xx - hx < -W / 2 + 4 * px || xx + hx > W / 2 - 4 * px) continue;
      if (![...zona.ocol, ...alte].some((o) => xx + hx > o[0] && xx - hx < o[2] && y + hy > o[1] && y - hy < o[3])) return k * 0.04 * W;
    }
    return null;
  };
  const ocoleste = (x, y, hx, hy, alte) => loc(x, y, hx, hy, alte) ?? 0;

  // ---------- obiectele de pe margine și reperele ----------
  /* Atlasul se desenează când e liniște (o dată, cam 15–25 ms), apoi urcă pe placă; până atunci, drumul e fără obiecte. */
  const atlasul = () => {
    if (atlas) return atlas;
    if (atlasPanza) {
      atlas = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasPanza);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.activeTexture(gl.TEXTURE0); atlasPanza = null;
      return atlas;
    }
    if (!atlasCerut) {
      atlasCerut = true;
      const f = () => { try { atlasPanza = faAtlas(calitate.treapta >= 2 ? 1 : 0.5); } catch (e) { console.warn("scena:", e.message); return; } if (!raf) deseneaza(0); };
      if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 700 }); else setTimeout(f, 40);
    }
    return null;
  };
  const PAS = 3.3, VLEN = 11, MAXV = 2400;          // carouri între două obiecte de pe aceeași parte; numere pe colț; colțuri
  const varfuri = new Float32Array(MAXV * VLEN), culori = new Map();
  const culoarea = (h) => { let c = culori.get(h); if (!c) { c = rgb(h); culori.set(h, c); } return c; };
  let nv = 0;
  /* Un dreptunghi (două triunghiuri): colțurile jos-stânga, jos-dreapta, sus-stânga, sus-dreapta, cu locurile lor din atlas. */
  const patru = (P, T, k0, k1, k2, k3, c) => {
    if (nv + 6 > MAXV) return;
    for (const j of [0, 1, 2, 2, 1, 3]) {
      const o = nv++ * VLEN;
      varfuri[o] = P[j][0]; varfuri[o + 1] = P[j][1]; varfuri[o + 2] = T[j][0]; varfuri[o + 3] = T[j][1];
      varfuri[o + 4] = k0; varfuri[o + 5] = k1; varfuri[o + 6] = k2; varfuri[o + 7] = k3; varfuri[o + 8] = c[0]; varfuri[o + 9] = c[1]; varfuri[o + 10] = c[2];
    }
  };
  const UNU = [1, 1, 1], PATRAT = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  /* Cât arde o lumină acum: 0 stă, 1 respiră, 2 clipește, 3 pâlpâie ca flacăra, 4 clipește rar. */
  const arde = (fel, faza) => {
    const t = S.timp + faza * 7.3, f = (x) => x - Math.floor(x);
    if (fel === 1) return 0.84 + 0.16 * Math.sin(t * 1.7);
    if (fel === 2) { const q = f(t * 0.75); return 0.12 + 0.88 * neted(0.36, 0.42, q) * (1 - neted(0.72, 0.78, q)); }
    if (fel === 3) return 0.8 + 0.12 * Math.sin(t * 9.1) + 0.08 * Math.sin(t * 23.7 + 1.3);
    if (fel === 4) return 0.08 + 0.92 * (1 - neted(0.03, 0.1, f(t * 0.42)));
    return 1;
  };
  /* Un obiect: corpul din atlas, în dreptunghiul lui (x la mijloc, y jos, lățimea, înălțimea, în puncte; întors ori nu,
     înclinat cu `ung`), apoi luminile lui. k: ceața, cât se vede, cât de luminat; c: nuanța; tarie: cât ard luminile. */
  const obiect = (fel, x, y, l, h, intors, ung, ceata, vede, lum, c, tarie, faza, tip = 0) => {
    const F_ = FELURI[fel], [col, rnd, n = 1] = F_.c, A = 2048;
    const u0 = (col * CW + 0.5) / A, u1 = ((col + n) * CW - 0.5) / A, v0 = (rnd * CH + 0.5) / A, v1 = ((rnd + 1) * CH - 0.5) / A;
    const cs = Math.cos(ung), sn = Math.sin(ung), cy = y + h / 2;
    const P = [[-l / 2, -h / 2], [l / 2, -h / 2], [-l / 2, h / 2], [l / 2, h / 2]].map(([a, b]) => [x + a * cs - b * sn, cy + a * sn + b * cs]);
    const T = intors ? [[u1, v1], [u0, v1], [u1, v0], [u0, v0]] : [[u0, v1], [u1, v1], [u0, v0], [u1, v0]];
    patru(P, T, ceata, tip, vede, lum, c);
    F_.lum.forEach(([lx, ly, lr, hex, mod], i) => {
      const a = (intors ? 0.5 - lx : lx - 0.5) * l, b = (0.5 - ly) * h, R = lr * h * 3;
      const px_ = x + a * cs - b * sn, py_ = cy + a * sn + b * cs;
      patru(PATRAT.map(([p, q]) => [px_ + p * R, py_ + q * R]), PATRAT, ceata, 1, vede, tarie * arde(mod, faza + i * 0.37), culoarea(hex));
    });
  };
  /* Obiectele de pe margine, de departe spre aproape: din sloturi la PAS carouri, pe fiecare parte, fiecare cu felul din
     sacul amestecat al ținutului în care stă (în fața frontului, ținutul vechi). Întoarce [{Zr, ...}], cel mai departe întâi. */
  const saci = new Map();
  const ordinea = (tin, nr, s0, L) => {
    const k = `${tin}|${nr}|${s0}`;
    let o = saci.get(k);
    if (!o) { if (saci.size > 96) saci.clear(); o = amestecat([...Array(L).keys()], noroc((nr * 7919) ^ s0 ^ (tin.length * 131))); saci.set(k, o); }
    return o;
  };
  const obiectele = (o) => {
    const lista = [], mom = S.mom;
    const inS = (w, m) => neted(mom.de, mom.de + m, w) * (1 - neted(mom.la - m, mom.la, w)) * mom.v;
    for (const parte of [-1, 1]) {
      const off = parte < 0 ? 0 : PAS / 2, s0 = (sem ^ (parte < 0 ? 0x2f1 : 0x9c7)) | 0;
      for (let n = Math.ceil((S.Z - 2 - off) / PAS); n * PAS + off < S.Z + 28; n++) {
        const r = (k) => amesteca32(n * 13 + k, s0);
        if (r(1) < 0.18) continue;
        const w = n * PAS + off + (r(2) - 0.5) * PAS * 0.45, Zr = w - S.Z;
        if (Zr < 0.3 || Zr > 26) continue;
        if (S.arc.w && Math.abs(w - S.arc.w) < 1.8) continue;                               // nu lângă stâlpii porții
        if (S.statuie && parte === S.statuie.parte && Math.abs(w - S.statuie.w) < 3.2) continue; // nici lângă statuie
        const tin = o.inFront && Zr < o.Df ? S.tinut.de : S.tinut.la, sac = SACI[tin] || SACI.start;
        // sacul: fiecare fel de două ori, amestecate; un sac nou, altă ordine
        const L = sac.length * 2, poz = ((n % L) + L) % L, ord = ordinea(tin, Math.floor(n / L), s0, L);
        const fel = sac[ord[poz] % sac.length], F_ = FELURI[fel];
        const h = F_.h * (0.85 + 0.3 * r(3)), dist = F_.u[0] + r(5) * (F_.u[1] - F_.u[0]);
        let vede = neted(26, 20, Zr) * neted(0.3, 0.9, Zr);
        if (mom.fel === 1) vede *= 1 - inS(w, 0.3);                                          // pe pod, sub noi e prăpastia
        if (mom.fel === 2 && dist > 1.3) vede *= 1 - inS(w, 1.2);                            // în canion, numai ce e între pereți
        if (vede < 0.004) continue;
        const sus = F_.pluteste ? F_.pluteste + 0.06 * Math.sin(S.timp * 0.9 + r(6) * 6) : F_.apa ? 0.035 * Math.sin(S.timp * 1.4 + r(6) * 6) - 0.04 : 0;
        lista.push({ Zr, u: parte * (DRUM + dist), sus, fel, h, intors: r(4) < 0.5, vede, faza: r(7) * 6, lum: 1, c: UNU });
      }
    }
    // statuia: mare, lângă drum, luminată de jos noaptea
    if (S.statuie) {
      const Zr = S.statuie.w - S.Z, h = FELURI.statuia.h;
      if (Zr > 0.4 && Zr < 26) lista.push({ Zr, u: S.statuie.parte * (DRUM + 0.8 + h * 0.21), sus: 0, fel: "statuia", h, intors: S.statuie.parte > 0, vede: S.statuie.v * neted(26, 20, Zr) * neted(0.4, 1.4, Zr), faza: 0, lum: 1.05 + 0.3 * o.noapte, c: [1.08, 1, 0.9] });
    }
    return lista.sort((a, b) => b.Zr - a.Zr);
  };

  // ---------- un cadru ----------
  const SUS = (x) => x * x * (3 - 2 * x);
  const SUS_INV = (y) => 0.5 - Math.sin(Math.asin(1 - 2 * prins(y)) / 3);
  function avanseaza(dt) {
    S.timp += dt;
    const acum = performance.now();
    if (acum > S.pana) S.tinta = S.repaus;
    S.v += (S.tinta - S.v) * Math.min(1, dt * 5);
    S.Z += S.v * dt;
    // verbul și ora nopții
    S.P += (S.Pt - S.P) * Math.min(1, dt * 2.4);
    S.T += (S.Tt - S.T) * Math.min(1, dt * 0.9);
    // cotitura și dealul: vin la salt, pleacă după el (cât răspunde, drumul e drept)
    if (acum > S.cotPana) { S.At = 0; S.Bt = 0; }
    S.A += (S.At - S.A) * Math.min(1, dt * 1.6);
    S.B += (S.Bt - S.B) * Math.min(1, dt * 1.4);
    S.yaw += (S.A * 0.1 - S.yaw) * Math.min(1, dt * 1.2);                        // camera se întoarce după drum, cu întârziere
    S.roll += (-S.A * 0.028 * prins(Math.abs(S.v) / 1.2) - S.roll) * Math.min(1, dt * 3); // în viraje, camera se înclină puțin
    // lumea timpului vine și pleacă lin
    S.lume.t = Math.min(1, S.lume.t + dt * 1.6);
    // frontul ținutului nou
    S.tinut.t += dt;
    if (S.tinut.t >= TFRONT) S.tinut.de = S.tinut.la;
    // arătarea timpului: răsare după răspuns (după o clipă), coboară la verbul următor
    const L = S.lumeT;
    if (L.astept > 0) L.astept -= dt; else L.r += (L.rt - L.r) * Math.min(1, dt * (L.rt > L.r ? 2.4 : 3.4));
    if (!L.rt && L.r < 0.002) { L.fel = 0; L.r = 0; }
    // momentul de drum se ridică și coboară lin; poarta iese din ceața frontului și rămâne în urmă după ce trecem
    S.mom.v += (S.mom.vt - S.mom.v) * Math.min(1, dt * 2.6);
    if (!S.mom.vt && S.mom.v < 0.003) S.mom.fel = 0;
    if (S.arc.w) {
      const Zr = S.arc.w - S.Z;
      S.arc.v += ((S.tinut.de === S.tinut.la || dFront(S.tinut.t) < Zr ? 1 : 0) - S.arc.v) * Math.min(1, dt * 3);
      if (Zr < -0.5) S.arc = { w: 0, v: 0 };
    }
    // farul: se apropie verb cu verb; se arată când începe runda
    S.far += (S.farT - S.far) * Math.min(1, dt * 0.8);
    S.farV += ((S.joc ? 1 : 0) - S.farV) * Math.min(1, dt * 1.2);
    S.aurora += (S.auroraT - S.aurora) * Math.min(1, dt * 0.8);
    if (S.statuie) { S.statuie.v += (1 - S.statuie.v) * Math.min(1, dt * 1.2); if (S.statuie.w - S.Z < -2) S.statuie = null; }
    if (S.statie && S.timp >= (S.statie.de || 0)) S.statie.v += ((S.statie.vt ?? 1) - S.statie.v) * Math.min(1, dt * 0.7);
    // stelele căzătoare: mai dese cu cât sunt mai multe răspunsuri bune la rând
    S.urmStea -= dt * (S.x >= 3 ? 2.6 : 1) * (S.T > 0.2 && S.T < 0.9 ? 1 : 0.15);
    if (S.urmStea <= 0) {
      S.urmStea = 6 + Math.random() * 9;
      const u = Math.random() * 6.283, l = 0.25 + Math.random() * 0.2;
      S.stele.push({ x: (Math.random() - 0.5) * 1.6, y: 0.45 + Math.random() * 0.5, dx: Math.cos(u) * l * (Math.random() < 0.5 ? 1 : -1), dy: -0.12 - Math.random() * 0.25, v: 0.9 + Math.random() * 0.8, t: 0 });
    }
    S.stele = S.stele.filter((s) => (s.t += dt * s.v) < 1).slice(-3);
  }

  /* Locul stației pe cer în cadrul ăsta: [x, y, latura], ori null; se socotește înaintea lunii și a planetei, care o ocolesc. */
  const aseazaStatia = (dt, skyH, panCer, luna, plan) => {
    if (!S.statie) return null;
    // stația: mare și departe, pe cer, luminată de soare și noaptea (e sus, unde soarele încă bate); se mută lin din calea
    // mascotei și a scrisului; de partea în care e mascota nu stă: se stinge și se arată de partea cealaltă
    const mx = zona.msc ? (zona.msc[0] + zona.msc[2]) / 2 : 0, st_ = S.statie;
    if (mx && Math.sign(mx) === st_.parte) {
      if (!dt || st_.v < 0.02) { st_.parte = -st_.parte; st_.vt = 1; S.statieP = S.statieC = null; if (!dt) st_.v = 1; } else st_.vt = 0;
    } else st_.vt = 1;
    // locul: cât de mare se poate; dacă nu încape între mascotă și scris, mai mică; dacă nu încape nicăieri, se stinge
    const L0 = Math.min(0.62 * skyH, 0.42 * W), x0 = st_.parte * 0.3 * W + panCer * 0.5 + Math.sin(S.timp * 0.05) * 0.015 * W;
    // (căutarea se reface când se schimbă așezarea paginii ori partea, și o dată pe secundă, pentru cerul care se rotește)
    const C = S.statieC;
    if (!C || C.m !== masurat || C.p !== st_.parte || Math.abs(S.timp - C.t) > 1) {
      let t_ = null;
      // (nici peste lună și planetă, acolo unde stau acum; ele o ocolesc apoi pe ea și rămân pe loc)
      const astri = [];
      for (const [a, d, kx, ky] of [[luna, S.dLuna, 1.2, 1.2], [plan, S.dPlan, 2.35, 1.1]]) {
        const x = a[0] + panCer + d;
        if (a[3] > 0.05) astri.push([x - kx * a[2] - 6 * px, a[1] - ky * a[2] - 6 * px, x + kx * a[2] + 6 * px, a[1] + ky * a[2] + 6 * px]);
      }
      // (întâi deasupra munților și a insulelor, apoi mai sus; jos, pe lângă orizont, numai dacă altundeva nu e loc)
      const FY = [...Array(17).keys()].map((i) => 0.42 + i * 0.03).concat([...Array(8).keys()].map((i) => 0.39 - i * 0.03));
      cauta: for (const m of [1, 0.8, 0.64, 0.52, 0.42]) for (const fy of FY) {
        const L = L0 * m, y = fy * skyH;
        if (y + L * 0.22 > zona.sus) continue;
        const dx = loc(x0, y, L * 0.49, L * 0.15, astri);
        if (dx != null) { t_ = [dx, y, L]; break cauta; }
      }
      S.statieC = { m: masurat, p: st_.parte, t: S.timp, tinta: t_ };
    }
    const tinta = S.statieC.tinta;
    if (!tinta) st_.vt = 0;
    const P = (S.statieP ||= tinta || [0, 0.3 * skyH, L0]);
    if (tinta) { const r = !dt || st_.v < 0.02 ? 1 : Math.min(1, dt * 1.2); for (let i = 0; i < 3; i++) P[i] += (tinta[i] - P[i]) * r; }
    const [dxS, y0, L] = P;
    S.statieRect = [x0 + dxS - L * 0.49, y0 - L * 0.15, x0 + dxS + L * 0.49, y0 + L * 0.2];
    return [x0 + dxS, y0, L];
  };

  /* Întâmplările de pe cer: satelitul care trece încet (și intră în umbră), racheta de marfă care pleacă de după munți,
     balena de lumină care înoată prin nebuloasă, meteoritul care cade după munți și îi luminează din spate; cometa (la
     verbul de aur și la record). Fiecare: cât ține, de ce parte, o sămânță. */
  const DUR_EV = { satelit: 15, racheta: 8.5, balena: 21, meteorit: 2.8, cometa: 8 };
  const intamplare = (fel, dupa = 0) => ({ fel, de: S.timp + dupa, dur: DUR_EV[fel], parte: Math.random() < 0.5 ? -1 : 1, s: Math.random() * 6 });
  const patrat = (x, y, R) => PATRAT.map(([a, b]) => [x + a * R, y + b * R]);
  const A_COADA = [(6 * CW + 2) / 2048, (8 * CW - 2) / 2048, (3 * CH + 176) / 2048, (3 * CH + 336) / 2048];
  /* Coada (a cometei ori a meteoritului): din cap, în direcția `d` (unitar), lungă `L`, lată `l`. */
  const coada_ = (x, y, d, L, l, tarie, c) => {
    const n = [-d[1] * l / 2, d[0] * l / 2], T = [x + d[0] * L, y + d[1] * L], [u0, u1, v0, v1] = A_COADA;
    patru([[x + n[0], y + n[1]], [x - n[0], y - n[1]], [T[0] + n[0], T[1] + n[1]], [T[0] - n[0], T[1] - n[1]]], [[u1, v0], [u1, v1], [u0, v0], [u0, v1]], 0, 2, 1, tarie, c);
  };
  const intamplari = (skyH_, panCer, noapte) => {
    S.ev = S.ev.filter((e) => S.timp < e.de + e.dur);
    const skyH = Math.max(40 * px, Math.min(skyH_, zona.sus - 12 * px)); // (cerul care se vede, sub bara de sus)
    for (const e of S.ev) {
      const t = (S.timp - e.de) / e.dur, p = e.parte;
      if (t < 0) continue;
      const intra = neted(0, 0.07, t) * (1 - neted(0.9, 1, t));
      if (e.fel === "satelit") {
        // un punct care trece drept și încet, sus; clipește roșu; spre capăt intră în umbra Pământului
        const x = p * (-0.56 + 1.12 * t) * W + panCer * 0.6, y = (0.66 + 0.12 * Math.sin(t * Math.PI)) * skyH, umbra = 1 - neted(0.72, 0.84, t);
        patru(patrat(x, y, 15 * px), PATRAT, 0, 1, intra * umbra, 1.7 + 0.2 * Math.sin(S.timp * 2.7 + e.s), [0.92, 0.95, 1]);
        patru(patrat(x + 4 * px, y, 9 * px), PATRAT, 0, 1, intra * umbra, 1.4 * arde(2, e.s), [1, 0.35, 0.3]);
      } else if (e.fel === "racheta") {
        // pleacă de după munți, tot mai iute, și se apleacă spre orizont; în urmă, flacăra și o dâră de fum luminat
        const loc_ = (q) => [p * (0.3 + 0.16 * q * q) * W + panCer * 0.5, (-0.08 + 1.35 * Math.pow(q, 1.7)) * skyH];
        // (loc_ dă mijlocul rachetei; ajutajul e la jumătate de lungime în urmă, pe direcția zborului)
        const [x, y] = loc_(t), [x2, y2] = loc_(t + 0.01), ung = Math.atan2(-(x2 - x), y2 - y), L = 0.2 * skyH, sus_ = [-Math.sin(ung), Math.cos(ung)];
        const sc = 0.6 + 0.4 * skyH / 300;
        for (let j = 30; j >= 1; j--) {
          const q = t - j * 0.007;
          if (q < 0) continue;
          const [xa, ya] = loc_(q), k = j / 30, R = (9 + 46 * k) * px * sc;
          patru(patrat(xa - sus_[0] * L * 0.5, ya - sus_[1] * L * 0.5, R), PATRAT, 0.1, 1, intra * Math.pow(1 - k, 1.3), 1.1 * (1 - k * 0.5), amesteca([1, 0.74, 0.44], [0.6, 0.6, 0.72], Math.sqrt(k)));
        }
        // flacăra, la ajutaj: un miez alb și o aură portocalie, care pâlpâie
        const fx = x - sus_[0] * L * 0.52, fy = y - sus_[1] * L * 0.52, fl = arde(3, e.s);
        patru(patrat(fx, fy, L * 0.55), PATRAT, 0, 1, intra, 1.6 * fl, [1, 0.66, 0.34]);
        patru(patrat(fx, fy, L * 0.22), PATRAT, 0, 1, intra, 1.8 * fl, [1, 0.95, 0.85]);
        obiect("racheta", x, y - L / 2, L / 2, L, false, ung, 0.2, intra, 1.7, UNU, 1.4, e.s);
      } else if (e.fel === "balena") {
        // înoată de-a curmezișul, încet, cu trupul care urcă și coboară; din lumină, ca o nălucă prin nebuloasă
        const L = Math.min(0.75 * skyH, 0.42 * W), x = p * (-0.5 - L / W + (1 + 2 * L / W) * t) * W + panCer * 0.4;
        const val = Math.sin(t * Math.PI * 2 * 1.6 + e.s), y = (0.58 + 0.045 * val) * skyH;
        obiect("balena", x, y - L / 2, L, L, p < 0, 0.07 * Math.cos(t * Math.PI * 2 * 1.6 + e.s) * p, 0, intra * 0.62, 0.62 + 0.38 * noapte, [0.8, 0.95, 1], 0.9, e.s, 2);
      } else if (e.fel === "meteorit") {
        // o dâră care cade repede după munți; acolo, o lumină care se aprinde și se stinge, cu munții în fața ei
        const x0 = p * 0.14 * W + panCer * 0.5, y0 = 0.92 * skyH, x1 = p * 0.38 * W + panCer * 0.5, y1 = 0.01 * skyH, cade = 0.26;
        if (t < cade) {
          const q = t / cade, x = x0 + (x1 - x0) * q * q, y = y0 + (y1 - y0) * q * q, d = [x0 - x1, y0 - y1], dl = Math.hypot(...d);
          coada_(x, y, [d[0] / dl, d[1] / dl], 0.16 * W * (0.4 + 0.6 * q), 0.022 * W, 1.6, [1, 0.88, 0.7]);
          patru(patrat(x, y, 16 * px), PATRAT, 0, 1, 1, 1.8, [1, 0.9, 0.75]);
        } else {
          const q = (t - cade) * e.dur, lum = Math.exp(-q * 1.7) * (1 - Math.exp(-q * 30));
          patru(patrat(x1, y1 - 0.02 * skyH, 0.8 * skyH), PATRAT, 0, 1, 1, 3 * lum, [1, 0.74, 0.46]);
          patru(patrat(x1, y1, 0.16 * skyH), PATRAT, 0, 1, 1, 3 * lum, [1, 0.92, 0.8]);
        }
      } else if (e.fel === "cometa") {
        // trece încet, sus, de la o margine la alta; coada (de gaz și de praf) stă mereu în spatele ei, ridicată puțin
        const x = p * (-0.56 + 1.12 * t) * W + panCer * 0.6, y = (0.78 - 0.2 * t) * skyH, d = [-p * Math.cos(0.26), Math.sin(0.26)];
        const dl = Math.hypot(...d);
        coada_(x, y, [d[0] / dl, d[1] / dl], 0.26 * W, 0.06 * W, 2.2 * intra, [0.85, 0.94, 1]);
        patru(patrat(x, y, 26 * px), PATRAT, 0, 1, intra, 1.4, [0.86, 0.95, 1]);
        patru(patrat(x, y, 9 * px), PATRAT, 0, 1, intra, 1.7, [1, 1, 1]);
      }
    }
  };
  /* Stelele rundei (ce ține minte runda): câte una la fiecare răspuns, pe un drum de stele peste cer, de la stânga la
     dreapta; cea bună se aprinde (aurie la verbul de aur), cea greșită rămâne un loc stins. Între două bune, o linie
     subțire, ca la constelații; la final, liniile se trag pe rând și stelele ard mai tare. */
  const STEA = [1, 0.96, 0.86], STEA_AUR = [1, 0.83, 0.42], STINSA = [0.42, 0.45, 0.58], LINIE = [0.72, 0.78, 1];
  // (un arc peste cer, ca drumul lunii: urcă din stânga, trece pe sus, coboară în dreapta; cu mici abateri, ca la stele)
  const loculStelei = (i, n, skyH, panCer) => {
    const r = (k) => amesteca32(i * 31 + k, sem ^ 0x5a1), f = n > 1 ? i / (n - 1) : 0.5;
    const sus = Math.min(0.9 * skyH, zona.sus - 14 * px), jos = 0.2 * skyH;
    const x = (-0.45 + 0.9 * f + (r(1) - 0.5) * 0.02) * W + panCer * 0.3;
    const y = jos + (sus - jos) * Math.sin(Math.PI * (0.06 + 0.88 * f)) + (r(2) - 0.5) * 0.06 * skyH;
    return [x, Math.min(y, zona.sus - 10 * px)];
  };
  const steleleRundei = (skyH, panCer, zb, noapte) => {
    const A = S.amintiri, n = Math.max(S.n || 20, A.length);
    if (!A.length) return;
    const loc_ = A.map((a) => loculStelei(a.k, n, skyH, panCer));
    // liniile: între două răspunsuri bune la rând; la final se trag pe rând, de la prima la ultima
    for (let i = 1; i < A.length; i++) {
      if (!A[i].bun || !A[i - 1].bun || A[i].k !== A[i - 1].k + 1) continue;
      const tras = zb ? prins(zb * (A.length + 3) - i) : 1, [a, b] = [loc_[i - 1], loc_[i]];
      if (tras <= 0) continue;
      const e = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...e) || 1, nn = [(-e[1] / l) * 2.4 * px, (e[0] / l) * 2.4 * px];
      const c = [a[0] + e[0] * tras, a[1] + e[1] * tras];
      patru([[a[0] - nn[0], a[1] - nn[1]], [c[0] - nn[0], c[1] - nn[1]], [a[0] + nn[0], a[1] + nn[1]], [c[0] + nn[0], c[1] + nn[1]]], [[0, -1], [0, -1], [0, 1], [0, 1]], 0, 1, 1, (0.16 + 0.3 * zb) * (1 + 0.9 * (1 - noapte)), LINIE);
    }
    A.forEach((a, i) => {
      const [x, y] = loc_[i], v = liniste ? 9 : S.timp - a.t, nastere = Math.exp(-v * 3.2);
      const scl = a.bun ? (1 + 1.4 * Math.exp(-v * 4)) * (a.aur ? 1.45 : 1) : 0.6, R = 15 * px * scl;
      const lic = 0.86 + 0.14 * Math.sin(S.timp * 2.1 + i * 1.7);
      // (în amurg și în zori cerul e luminos: stelele ard mai tare, ca să se vadă)
      const tarie = (a.bun ? (1.25 + 2.2 * nastere) * lic * (1 + 0.7 * zb) : 0.3 + 1.2 * nastere) * (1 + 0.9 * (1 - noapte));
      patru(PATRAT.map(([p, q]) => [x + p * R, y + q * R]), PATRAT, 0, 1, 1, tarie, a.bun ? (a.aur ? STEA_AUR : STEA) : STINSA);
    });
  };

  function deseneaza(dt) {
    if (!W || !H || pierdut) return;
    if (dt) avanseaza(dt);
    // la final, privirea de sus: camera urcă, iar orizontul se ridică puțin pe ecran (privim în jos); depărtările rămân
    const zb = S.zbor ? SUS(prins((S.timp - S.zbor.de) / 2.4)) : 0;
    const yH0 = Math.round(orizont(cssH) * px), yH = Math.round(yH0 * (1 - 0.14 * zb)), skyH = yH; // de sus până la orizont
    const vp = [W / 2, H - yH], F = (H - yH0) / 0.445;
    S.skyH = skyH; S.FW = F / W;
    const latCarou = prins(0.3 * W, 70 * px, 330 * px), Hc = (H - yH0) / latCarou * (1 - 0.16 * prins((S.x - 2) / 2)) * (1 + 3.2 * zb); // la ×4, camera coboară spre drum
    const Zfar = 90, T = S.T, Ash = S.A * 0.006, Bsh = S.B * 0.00035; // cotitura și dealul, în unitățile drumului
    // paleta: noaptea de acum, colorată după lume
    const pal = amestecaPaleta(paleta(S.lume.de, T), paleta(S.lume.la, T), SUS(S.lume.t));
    const noapte = neted(0.08, 0.3, T) * (1 - neted(0.86, 0.98, T));
    // soarele: apune la primele verbe, răsare la ultimul
    const r = Math.min(skyH, 0.6 * W) * marimeSoare;
    const hs = 0.42 - 1.62 * neted(0, 0.11, T) + 1.36 * neted(0.9, 1, T);
    const panCer = -S.yaw * F; // cât se întoarce camera spre dreapta, atât alunecă cerul și munții spre stânga
    const soare = [panCer, hs * r, r, 1 - neted(0.1, 0.16, T) * (1 - neted(0.86, 0.93, T))];
    // luna (în stânga) și planeta cu inele (în dreapta), care răsar și apun peste noapte
    const mic = prins(cssW / 860, 0.6, 1), rL = 0.06 * skyH * mic, rP = 0.085 * skyH * mic;
    const susL = Math.min(0.62 * skyH, zona.sus - 1.3 * rL - 4 * px), susP = Math.min(0.58 * skyH, zona.sus - 1.15 * rP - 4 * px);
    const lunaU = prins((T - 0.16) / 0.72), planU = prins((T - 0.28) / 0.6);
    const luna = [-0.31 * W + lunaU * 0.12 * W, -0.05 * skyH + Math.sin(Math.PI * Math.min(1, lunaU * 1.35)) * (susL + 0.05 * skyH), rL, neted(0.16, 0.24, T) * (1 - 0.6 * neted(0.9, 1, T))];
    const plan = [0.29 * W - planU * 0.06 * W, -0.06 * skyH + Math.sin(Math.PI * Math.min(1, planU * 1.25)) * (susP + 0.06 * skyH), rP, neted(0.28, 0.36, T) * (1 - 0.7 * neted(0.88, 1, T))];
    // se mută lin în lături dacă ar sta în spatele mascotei ori al scrisului
    // (și din fața stației spațiale, când e pe cer)
    const statiaLa = aseazaStatia(dt, skyH, panCer, luna, plan);
    const alte = statiaLa ? [S.statieRect] : [];
    const dl = ocoleste(luna[0] + panCer, luna[1], rL * 1.2, rL * 1.2, alte), dp = ocoleste(plan[0] + panCer, plan[1], rP * 2.35, rP * 1.1, alte);
    const lin = dt ? Math.min(1, dt * 1.4) : 1;
    S.dLuna += (dl - S.dLuna) * lin; S.dPlan += (dp - S.dPlan) * lin;
    luna[0] += panCer + S.dLuna; plan[0] += panCer + S.dPlan;
    S.lunaPoz = [luna, plan].map((x) => x.map(Math.round));
    const ung = -Math.PI / 2 + (T - 0.4375) * 9; // luna planetei: la verbul 10 trece prin fața ei
    const tilt = 0.32, ox = Math.cos(ung) * 2.6 * plan[2], oy = Math.sin(ung) * 0.27 * 2.6 * plan[2];
    const planLuna = [plan[0] + Math.cos(tilt) * ox - Math.sin(tilt) * oy, plan[1] + Math.sin(tilt) * ox + Math.cos(tilt) * oy, 0.17 * plan[2]];
    // eclipsa: la verbul al zecelea, umbra Pământului trece peste lună (o ține roșie cât se răspunde)
    const ec = (T - 0.4375) / 0.03, eclipsa = [prins(ec, -1.45, 1.45) * 1.85, neted(1.6, 1.2, Math.abs(ec))];
    const rosu = eclipsa[1] * neted(1.6, 0.5, Math.abs(eclipsa[0]));
    const aurS = (S.lume.de === "aur" ? 1 - SUS(S.lume.t) : 0) + (S.lume.la === "aur" ? SUS(S.lume.t) : 0);
    // munții: cinci straturi care se apropie odată cu drumul și renasc departe
    const drum = S.Z * 0.026 + S.sem * 0.37, muntiH = Math.min(skyH, 0.5 * W); // pe ecranele înguste și înalte, munții nu se fac ace
    // fiecare strat e din ținutul în care stă: dincolo de front, cel nou; când frontul trece prin el, ceața îl ascunde cât se schimbă
    const inFront = S.tinut.de !== S.tinut.la, Df = inFront ? dFront(S.tinut.t) : 0, fp = inFront ? neted(0, 0.15, S.tinut.t) : 0;
    const straturi = [0, 1, 2, 3, 4].map((i) => {
      const q = (i + 0.5) / 5 - drum, k = Math.floor(q), d = q - k, D = 28 * (700 / 28) ** d;
      const t = TINUTURI[!inFront || D > Df ? S.tinut.la : S.tinut.de];
      const ceata = inFront ? Math.exp(-(((Math.log(D) - Math.log(Df)) / 0.5) ** 2)) * fp : 0;
      return { d, D, s: amesteca32(k * 5 + i, sem) * 900, a: neted(1, 0.86, d) * neted(0.025, 0.12, d) * (1 - 0.85 * ceata), fel: alege(t.munti, amesteca32(k * 5 + i, sem ^ 0x5bd1)), t, ceata };
    }).sort((a, b) => a.d - b.d);
    const ml = [], ms = [], mt = [];
    for (const x of straturi) {
      const d = x.d, D = x.D, sol = Bsh * Math.min(D, Zfar) ** 2;
      ml.push(d, x.s, x.a, x.fel);
      ms.push(W * (0.1 + 0.42 * (1 - d) ** 2), muntiH * (0.09 + 0.36 * (1 - d) ** 1.8) * x.t.inalt, -F * (Hc - sol) / D, panCer * (0.8 + 0.55 * (1 - d)));
      mt.push(...x.t.nuanta, x.ceata);
    }
    // podeaua (materialul vechi, cel nou, frontul), becurile de pe margini
    const tV = TINUTURI[S.tinut.de], tN = TINUTURI[S.tinut.la];
    const becuri = amesteca(rgb(tV.becuri), rgb(tN.becuri), inFront ? neted(0.4, TFRONT, S.tinut.t) : 1);
    // lumea timpului: o arătare la orizont, între munți (la 150 de unități), mai joasă în vale
    const DL = 150, yL = -F * (Hc - Bsh * Math.min(DL, Zfar) ** 2) / DL, dL = Math.log(DL / 28) / Math.log(25);
    const lumeS = [0.36 * muntiH, yL, panCer * (0.8 + 0.55 * (1 - dL)), DL];
    // farul: ținta rundei, la capătul drumului; se apropie verb cu verb și ajunge mare la ultimul verb
    const liber = Math.max(0.35 * skyH, Math.min(skyH, zona.sus)), h1 = 0.6 * liber, h0 = 0.045 * liber, hF = h0 * (h1 / h0) ** S.far;
    const DF = (F * 11.1) / hF, XL = (S.farParte * 11.1 * 0.3 * W) / h1;
    const far = [(F * XL) / DF - F * S.yaw + (F * Ash * DF) / (1 + DF / 22), (F * (-Hc + Bsh * Math.min(DF, Zfar) ** 2)) / DF, hF / 11.1, S.farV];
    const phi = S.timp * 0.55, farB = [phi, 0.15 + 0.85 * noapte, Math.abs(Math.cos(phi)) ** 24 * (0.3 + 0.7 * noapte), 0.4 + 0.6 * noapte];
    // poarta: iese din ceața frontului
    const Zarc = S.arc.w - S.Z, arcCeata = S.arc.w && inFront ? Math.exp(-(((Math.log(Math.max(Zarc, 0.1)) - Math.log(Df)) / 0.5) ** 2)) * fp : 0;
    // lumina de jur împrejur (pentru far, poartă și pereți): orizontul, luminat
    const amb = amesteca(pal.cer[4], [0.8, 0.82, 0.95], 0.35).map((x) => x * (0.75 + 0.35 * (1 - noapte)));
    // marginea podelei, unde se aprinde linia orizontului
    const hp = Hc - Bsh * Zfar * Zfar, marg = hp > 0 ? 0 : -F * hp / Zfar; // unde se termină podeaua: orizontul ori, la urcuș, muchia dealului
    if (!dt || S.timp - masurat > 1 || S.timp - (S.verbLa || 0) < 0.05) masoaraCerul(vp);

    gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const pune = (u, nume, ...v) => { const l = u[nume]; if (l == null) return; if (v.length === 1 && typeof v[0] === "number") gl.uniform1f(l, v[0]); else if (v.length === 2) gl.uniform2f(l, ...v); else if (v.length === 3) gl.uniform3f(l, ...v); else if (v.length === 4) gl.uniform4f(l, ...v); };
    const comune = (u, mx, my) => {
      pune(u, "uVp", vp[0], vp[1]); pune(u, "uF", F); pune(u, "uRoll", S.roll); pune(u, "uSkyH", skyH);
      pune(u, "uPxFw", 1); pune(u, "uVale", W * 0.21); pune(u, "uPanCer", panCer); pune(u, "uTimp", S.timp); pune(u, "uSem", S.sem);
      if (u.uMl) { gl.uniform4fv(u.uMl, ml); gl.uniform4fv(u.uMs, ms); }
      pune(u, "uMare", mx, my); // cât de mare e un punct al țintei, față de ecran (cerul moale e la jumătate)
      if (u.uMuntiT) { gl.uniform1i(u.uMuntiT, 3); pune(u, "uMuntiX", -m1.w / 2, 1 / m1.w); }
    };
    const set = S.doarSimplu ? null : setul(); // (probele pot cere numai desenul simplu)
    if (!set && !S.doarSimplu) asteapta();
    let u;
    if (set) {
      // 0. munții, ca linii de înălțimi: întâi fiecare strat în șapte rânduri, apoi strânse în creste și pante
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null);
      u = prog.munti.u; gl.useProgram(prog.munti.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, m1.f); gl.viewport(0, 0, m1.w, 35);
      comune(u, 1, 1); pune(u, "uX0", -m1.w / 2); pune(u, "uPx", px);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      u = prog.munti2.u; gl.useProgram(prog.munti2.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, m2.f); gl.viewport(0, 0, m2.w, 10);
      comune(u, 1, 1); pune(u, "uM1d", 1 / m1.w, 1 / 35); pune(u, "uPx", px);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, m1.t); gl.uniform1i(u.uM1, 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, m2.t);
      // 1. cerul moale
      u = prog.moale.u; gl.useProgram(prog.moale.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, moale.f); gl.viewport(0, 0, moale.w, moale.h);
      comune(u, W / moale.w, H / moale.h);
      pune(u, "uNoapte", noapte); pune(u, "uAur", S.aurora * noapte); pune(u, "uRaze", calitate.treapta >= 1 ? soare[3] * (1 - neted(0.05, 0.13, T) * (1 - neted(0.9, 0.97, T))) : 0);
      pune(u, "uRotCer", (T - 0.5) * 0.35);
      const neb = NEBULOASE[S.lume.la] || NEBULOASE.apus;
      pune(u, "uNeb0", ...neb[0]); pune(u, "uNeb1", ...neb[1]); pune(u, "uNeb2", ...neb[2]); pune(u, "uAerLum", 0.35, 1, 0.55);
      pune(u, "uSoare", ...soare); pune(u, "uLinis", ...linisteaza);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // 2. norii
      u = prog.nori.u; gl.useProgram(prog.nori.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, nori.f); gl.viewport(0, 0, nori.w, nori.h);
      comune(u, W / moale.w, H / moale.h);
      pune(u, "uZ", S.Z);
      const zi = 1 - noapte;
      pune(u, "uNori", 0.36 + 0.06 * zi, 0.9, 0.004, 0.65 + 0.35 * zi);
      pune(u, "uNorJos", ...amesteca(pal.cer[4], pal.munti[1], 0.55).map((x) => x * 0.8));
      pune(u, "uNorSus", ...amesteca(pal.cer[2], pal.munti[1], 0.6).map((x) => x * 0.75));
      pune(u, "uNorLum", ...amesteca(pal.soare[1], [0.75, 0.8, 1], noapte * 0.7).map((x) => x * (0.55 + 0.45 * zi)));
      pune(u, "uSoare", ...soare);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // 3. totul, la rezoluția întreagă: cerul și podeaua (fiecare punct e una ori alta), peste ele munții, apoi ce e aproape;
    //    cât nu e gata, desenul simplu, care la urmă se stinge peste scena întreagă
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    const st = [], sv = [], cer = pal.cer.flat(), lunaH = amesteca([0.94, 0.92, 1], [0.9, 0.28, 0.16], rosu);
    for (let i = 0; i < 3; i++) {
      const s = S.stele[i];
      if (!s) { st.push(0, 0, 0, 0); sv.push(0, 0); continue; }
      const cap = [s.x * W * 0.5 + s.dx * W * 0.5 * s.t, s.y * skyH + s.dy * skyH * s.t];
      st.push(cap[0], cap[1], -s.dx * W * 0.5 * 0.35, -s.dy * skyH * 0.35);
      sv.push(Math.sin(Math.PI * s.t) * 0.9 * noapte, 1);
    }
    const mari = (u) => {
      comune(u, 1, 1);
      pune(u, "uRes", W, H); pune(u, "uHc", Hc); pune(u, "uA", Ash); pune(u, "uB", Bsh); pune(u, "uYaw", S.yaw); pune(u, "uZ", S.Z);
      pune(u, "uZfar", Zfar); pune(u, "uZceata", 26); pune(u, "uPodH", H - yH); pune(u, "uMarg", marg); pune(u, "uPx", px);
      if (u.uCer) gl.uniform3fv(u.uCer, cer);
      pune(u, "uMunti0", ...pal.munti[0]); pune(u, "uMunti1", ...pal.munti[1]); pune(u, "uJos0", ...pal.jos[0]); pune(u, "uJos1", ...pal.jos[1]);
      pune(u, "uLinii", ...pal.linii); pune(u, "uSoare0", ...pal.soare[0]); pune(u, "uSoare1", ...pal.soare[1]);
      pune(u, "uLunaC", 0.94, 0.92, 1);
      pune(u, "uSoare", ...soare); pune(u, "uLuna", ...luna); pune(u, "uPlan", ...plan); pune(u, "uPlanLuna", ...planLuna); pune(u, "uPlanLunaF", Math.sin(ung) < 0 ? 1 : 0);
      pune(u, "uEclipsa", ...eclipsa); pune(u, "uLunaH", ...lunaH); pune(u, "uAurS", aurS);
      pune(u, "uPlanC0", 1, 0.78, 0.62); pune(u, "uPlanC1", 0.95, 0.82, 0.78);
      pune(u, "uLinis", ...linisteaza);
      pune(u, "uNoapte", noapte); pune(u, "uRotCer", (T - 0.5) * 0.35); pune(u, "uReflex", 0.3 * soare[3]); pune(u, "uUmbraNori", 0.18 * (1 - noapte));
      if (u.uStea) { gl.uniform4fv(u.uStea, st); gl.uniform2fv(u.uSteaV, sv); }
      pune(u, "uGrila", 1.25 * px, 0.32, 1, 2.6 * px);
      pune(u, "uCeataM", ...pal.cer[4], 28);
      if (u.uMt) gl.uniform4fv(u.uMt, mt);
      pune(u, "uPod", tV.pod, tN.pod, inFront ? Df : 0.001, fp);
      pune(u, "uPista", DRUM, S.joc ? 1 : 0.7, 1, 1); pune(u, "uPistaC", ...becuri);
      pune(u, "uMom", S.mom.fel, S.mom.de, S.mom.la, S.mom.v);
      pune(u, "uLumeT", S.lumeT.fel, S.lumeT.r, S.lumeT.sem, 1); pune(u, "uLumeS", ...lumeS); pune(u, "uLumeC", ...S.lumeT.c); pune(u, "uLumeE", ...S.lumeT.e);
      pune(u, "uFar", ...far); pune(u, "uFarB", ...farB); pune(u, "uFarD", DF);
      pune(u, "uArc", S.arc.w, S.arc.v, arcCeata, 0); pune(u, "uAmb", ...amb);
      if (u.uMoale) gl.uniform1i(u.uMoale, 0);
      if (u.uNoriT) gl.uniform1i(u.uNoriT, 1);
    };
    const deseneazaCu = (x, ...alte) => { gl.useProgram(x.p); mari(x.u); for (let i = 0; i < alte.length; i += 2) pune(x.u, alte[i], alte[i + 1]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    // obiectele: întâi stația (pe cer), apoi cele de pe margine, de departe spre aproape; cele dincolo de poartă, înaintea ei
    nv = 0;
    let nStatie = 0, nDeparte = 0, nTot = 0;
    const aproape = (S.arc.w && S.arc.v > 0.002) || (S.mom.fel >= 2 && S.mom.v > 0.002);
    if (set && gata(prog.obiect) === 1 && atlasul()) {
      const orz = [0, 1, 2].map((i) => (pal.cer[4][i] + 0.115 * pal.cer[3][i]) / 1.115);
      const ambO = [0, 1, 2].map((i) => (pal.cer[4][i] * 0.62 + pal.cer[3][i] * 0.38) * 0.95 + pal.soare[1][i] * soare[3] * 0.3 + [0.94, 0.92, 1][i] * luna[3] * 0.2 + 0.06);
      S.ambO = ambO; S.orzO = orz;
      const tarie = 0.45 + 0.55 * noapte;
      if (statiaLa) {
        const [xS, y0, L] = statiaLa;
        obiect("statia", xS, y0 - L / 2, L, L, false, Math.sin(S.timp * 0.07) * 0.04, 0.3, S.statie.v, 1.3, [1, 0.98, 0.95], 0.6 + 0.4 * noapte, 0);
      }
      intamplari(skyH, panCer, noapte);
      steleleRundei(skyH, panCer, zb, noapte);
      nStatie = nv;
      const lista = obiectele({ inFront, Df, Hc, noapte });
      const zTaiat = S.arc.w && S.arc.v > 0.002 ? S.arc.w - S.Z : S.mom.fel === 2 && S.mom.v > 0.002 ? 1e9 : -1;
      nDeparte = -1;
      for (const b of lista) {
        if (nDeparte < 0 && b.Zr < zTaiat) nDeparte = nv;
        const Zr = b.Zr, s_ = F / Zr, x = F * (b.u / Zr - S.yaw + (Ash * Zr) / (1 + Zr / 22)), y = (F * (-Hc + Bsh * Math.min(Zr, Zfar) ** 2 + b.sus)) / Zr;
        // ce ajunge până la bara de sus se stinge: nimic nu trece prin spatele punctelor și al vieților
        const vede = b.vede * neted(zona.sus + 20 * px, zona.sus - 10 * px, y + b.h * s_);
        if (vede < 0.004) continue;
        const banda = inFront ? Math.exp(-(((Zr - Df) / (Df * 0.14 + 0.4)) ** 2)) * fp : 0;
        const [col, , n = 1] = FELURI[b.fel].c;
        obiect(b.fel, x, y, (b.h * CW * n * s_) / CH, b.h * s_, b.intors, 0, Math.max((1 - Math.exp(-Zr / 26)) * 0.94, banda), vede, b.lum, b.c, tarie, b.faza + col);
      }
      if (nDeparte < 0) nDeparte = nv;
      nTot = nv; S.nObiecte = lista.length;
      gl.bindBuffer(gl.ARRAY_BUFFER, tampObiecte); gl.bufferData(gl.ARRAY_BUFFER, varfuri.subarray(0, nv * VLEN), gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
    }
    const deseneazaObiecte = (de, la) => {
      if (la <= de) return;
      const x = prog.obiect, u = x.u;
      gl.useProgram(x.p);
      gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uVp, vp[0], vp[1]); gl.uniform1f(u.uRoll, S.roll);
      gl.uniform3f(u.uAmb, ...S.ambO); gl.uniform3f(u.uCeata, ...S.orzO); gl.uniform1i(u.uAtlas, 4); gl.uniform4f(u.uLinis, ...linisteaza);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.activeTexture(gl.TEXTURE0);
      gl.bindBuffer(gl.ARRAY_BUFFER, tampObiecte);
      const st = VLEN * 4;
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, st, 0);
      for (const [i, n, o] of [[1, 2, 8], [2, 4, 16], [3, 3, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, o); }
      gl.drawArrays(gl.TRIANGLES, de, la - de);
      for (const i of [1, 2, 3]) gl.disableVertexAttribArray(i);
      gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    };
    if (set) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, moale.t);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, nori.t);
      deseneazaCu(prog.cer);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      deseneazaObiecte(0, nStatie);
      gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, moale.t);
      deseneazaCu(set.podea);
      gl.enable(gl.BLEND);
      deseneazaCu(set.munti);
      deseneazaObiecte(nStatie, nDeparte);
      if (aproape && gata(prog.aproape) === 1) deseneazaCu(prog.aproape);
      deseneazaObiecte(nDeparte, nTot);
      if (!gataLa) gataLa = performance.now();
    }
    // desenul simplu: singur, cât se pregătește cel mare; după aceea, încă o clipă, peste el, stingându-se (numai când scena merge)
    const f = !set ? 1 : dt ? 1 - (performance.now() - gataLa) / 650 : 0;
    if (f > 0) { if (set) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } deseneazaCu(prog.simplu, "uAlfa", f * f * (3 - 2 * f)); }
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);
    S.Hc = Hc; S.pal = pal; S.soareV = soare[3]; S.noapte = noapte; S.farPoz = far.map(Math.round); S.Df = Df;
  }

  const pas = (t) => {
    raf = requestAnimationFrame(pas);
    const dt = Math.min(0.05, (t - (ultim || t)) / 1000) * ceas.k;
    ultim = t;
    deseneaza(dt || 1e-4);
  };
  const ro = new ResizeObserver(masoara);
  ro.observe(canvas);
  const nuMaiAsculta = calitate.asculta(masoara);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); pierdut = true; });
  canvas.addEventListener("webglcontextrestored", () => { pierdut = false; moale = nori = m1 = m2 = null; atlasPanza = null; try { pregateste(); masoara(); } catch (e) { console.warn("scena:", e.message); } });
  masoara();
  if (!liniste) raf = requestAnimationFrame(pas);
  const oData = () => { if (!raf) deseneaza(0); };

  const api = {
    /** O vreme, cu altă viteză: 3 = saltul dintre verbe, negativ = înapoi în timp. */
    mergi(v, ms) { if (raf) { S.tinta = v; S.pana = performance.now() + ms; } },
    /** Mersul obișnuit: crește cu șirul de răspunsuri bune. */
    ritm(x) { S.repaus = LENT * x; },
    /** Altă lume: „apus”, „aur”, „trecut”, „acum”, „viitor”, „poate”, „ordin”, „fara”. */
    tema(cheie) { lume(cheie); oData(); },
    /** Un verb nou: al `k`-lea din `n`; saltul, cu o cotitură ori un deal; noaptea înaintează. */
    verb({ k = 0, n = 20, aur = false, x = 1 } = {}) {
      if (k === 0 && S.Pt > 0) { resemanare(Math.random() * 1e9); S.T = S.Tt = 0; S.P = 0; S.far = S.farT = 0; S.arc = { w: 0, v: 0 }; S.statuie = S.statie = S.statieP = S.statieC = null; }
      if (k === 0) { S.amintiri = []; S.zbor = null; S.ev = []; if (!liniste) tineMinteRunda(); }
      if (raf && S.planEv[k]) S.ev.push(intamplare(S.planEv[k], 1.4));
      // cometa: la verbul de aur, dacă e ajuns cu un șir (×2 ori mai mult), cel mult una pe minut
      if (raf && aur && x >= 2 && S.timp - (S.cometaT ?? -99) > 60) { S.ev.push(intamplare("cometa", 0.9)); S.cometaT = S.timp; }
      S.n = n; S.Pt = k; S.Tt = (k / n) * 0.95 + 0.01; S.x = x; S.verbLa = S.timp; S.joc = true; S.aurAcum = aur;
      lume(aur ? "aur" : "apus");
      S.repaus = LENT * CITIT; // cât se citește verbul, decorul abia se mișcă; ritmul șirului vine după răspuns
      // ținutul: câte o cincime din rundă fiecare (patru verbe, la 20), în ordinea rundei; farul se apropie
      tinut(S.ordine[Math.min(4, Math.floor((k * 5) / n))]);
      ambient(S.tinut.la); // sunetul ținutului, foarte încet, sub muzică
      S.farT = n > 1 ? k / (n - 1) : 1;
      // arătarea timpului de la răspunsul trecut coboară; momentul de drum trecut, la fel
      S.lumeT.rt = 0; S.lumeT.astept = 0;
      S.mom.vt = 0;
      if (raf && k > 0) {
        // saltul; dacă poarta e înainte, unul mai lung, ca să trecem pe sub ea (pe drum drept)
        const pana = S.arc.w ? S.arc.w - S.Z + 1.2 : 0;
        S.tinta = pana > 0 ? Math.max(3.6, pana / 0.9) : 3.6; S.pana = performance.now() + (pana > 0 ? 900 : 300);
        const r = Math.random(), sens = Math.random() < 0.5 ? -1 : 1;
        S.At = r < 0.75 && pana <= 0 ? sens * (0.55 + 0.45 * Math.random()) : 0;
        S.Bt = r > 0.35 && pana <= 0 ? (Math.random() < 0.5 ? -1 : 1) * (0.5 + 0.5 * Math.random()) : 0;
        S.cotPana = performance.now() + 1100;
      }
      // (podul, canionul și tunelul se termină înaintea statuii)
      if (raf && !aur && S.momente[k]) S.mom = { fel: S.momente[k], de: S.Z + 1.5, la: S.statuie && S.statuie.w > S.Z + 4 ? S.statuie.w - 2.5 : S.Z + 1e4, v: 0, vt: 1 };
      if (raf && k === 4) S.arc = { w: S.Z + 9.5, v: 0 };
      // reperele: statuia la al zecelea verb (în partea fără far), stația la al cincisprezecelea
      // (pe ecranele înguste se vede numai de departe: acolo apare mai departe, ca să rămână în cadru cam cât pe cele late)
      const uS = DRUM + 0.8 + FELURI.statuia.h * 0.21;
      // (statuia, de partea fără mascotă, cât se poate; stația se arată după ce s-a așezat pagina, ca să nu fugă din calea scrisului)
      const mx = zona.msc ? Math.sign(zona.msc[0] + zona.msc[2]) : 0, fara = mx ? -mx : -S.farParte;
      if (k === 9 && n >= 12) S.statuie = { w: S.Z + prins((uS * (S.FW || 0)) / 0.25, 10.5, 19), parte: fara, v: liniste ? 1 : 0 };
      if (k === 14 && n >= 16 && !S.statie) S.statie = { parte: fara, v: liniste ? 1 : 0, de: liniste ? 0 : S.timp + 1.1 };
      if (liniste) { S.P = S.Pt; S.T = S.Tt; S.far = S.farT; S.farV = 1; }
      oData();
    },
    /** După răspuns: lumea timpului `g`, drumul înainte (viitor) ori înapoi (trecut); aurora de la 10 la rând. */
    raspuns({ g, x = 1, sir = 0, bun } = {}) {
      const cheie = lumeaTimpului(g), L = LUMI[cheie];
      if (bun != null && !S.amintiri.some((a) => a.k === S.Pt)) S.amintiri.push({ k: S.Pt, bun: !!bun, aur: S.aurAcum, t: S.timp });
      lume(cheie);
      if (L) S.lumeT = { fel: L.fel, c: rgb(L.c), e: rgb(L.e), r: liniste ? 1 : 0, rt: 1, sem: Math.random() * 100, astept: liniste ? 0 : 0.25 };
      S.x = x; S.sir = sir; S.auroraT = sir >= 10 ? 1 : 0;
      S.repaus = LENT * (1 + 0.7 * (x - 1)); // cu cât mai multe la rând, cu atât mai repede
      if (raf) { S.tinta = g >= 2 && g <= 5 ? -2.2 : g === 6 || g === 7 ? 2.8 : 0.7; S.pana = performance.now() + 1500; }
      oData();
    },
    /** Lumina pentru astronaut, în lumea `cheie` (ori în cea de acum), la ora la care ajunge noaptea:
        cerul de sus, orizontul, podeaua și cele două lumini de contur (soarele ori, noaptea, luna; liniile). */
    lumina(cheie = S.lume.la) {
      const T = S.Tt, p = paleta(cheie, T), hex = (c) => `#${c.map((x) => Math.round(prins(x) * 255).toString(16).padStart(2, "0")).join("")}`;
      const soare = 1 - neted(0.1, 0.16, T) * (1 - neted(0.86, 0.93, T));
      return { sus: hex(p.cer[1]), orizont: hex(p.cer[4]), jos: hex(p.jos[0]), rim1: hex(amesteca([0.75, 0.8, 1], p.soare[1], soare)), rim2: hex(p.linii) };
    },
    /** La sfârșitul rundei: privirea de sus (camera urcă, stelele rundei se leagă), cam 4 s; o atingere ori o tastă o
        scurtează. În liniște ori când scena nu merge, nimic. Întoarce o promisiune, gata când s-a terminat. */
    final({ record = false } = {}) {
      if (liniste || !raf || S.zbor || pierdut) return Promise.resolve();
      S.zbor = { de: S.timp };
      if (record) S.ev.push(intamplare("cometa", 0.5));
      S.tinta = 0.45; S.pana = performance.now() + 6000;
      S.At = 0; S.Bt = 0;
      return new Promise((rez) => {
        let gata = false;
        const de = performance.now();
        const sari = (e) => {
          if (performance.now() - de < 450) return; // (nu din aceeași atingere care a pornit-o, nici dintr-o apăsare dublă)
          if (e.type === "keydown" && ["Tab", "Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
          if (e.type === "pointerdown" && e.target.closest?.("button, a, input, select, textarea, [role=button]")) return;
          sfarsit();
        };
        const sfarsit = () => {
          if (gata) return;
          gata = true; clearTimeout(t);
          removeEventListener("pointerdown", sari, true); removeEventListener("keydown", sari, true);
          rez();
        };
        const t = setTimeout(sfarsit, 4300);
        addEventListener("pointerdown", sari, true); addEventListener("keydown", sari, true);
      });
    },
    /** Se oprește cât nu se vede și pornește la loc. */
    doarme(da) {
      if (liniste || da === !raf) return;
      if (da) { cancelAnimationFrame(raf); raf = 0; } else { ultim = 0; raf = requestAnimationFrame(pas); }
    },
    opreste() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); nuMaiAsculta(); if (S.joc) ambient(null); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
    /** Pentru probe: o stare bătută în cuie și cadre deterministe. */
    proba: {
      stare(o) {
        cancelAnimationFrame(raf); raf = 0;
        const { lume: lu, sem: se, Z, tinut: ti, front, lumeT: lt, mom, far, arc, statuie, statie, amintiri, zbor, ev, ...rest } = o;
        Object.assign(S, rest);
        if (lu) S.lume = { de: lu, la: lu, t: 1 };
        if (se != null) resemanare(se);
        if (Z != null) S.Z = Z;
        if (ti) S.tinut = { de: ti, la: ti, t: 99 };
        if (front) { const [de, la, t] = front.split("~"); S.tinut = { de, la, t: Number(t) }; }
        if (lt) { const L = LUMI[lt]; S.lumeT = L ? { fel: L.fel, c: rgb(L.c), e: rgb(L.e), r: 1, rt: 1, sem: 3.3, astept: 0 } : { ...S.lumeT, fel: 0, r: 0, rt: 0 }; }
        if (mom) S.mom = { fel: FELURI_MOMENT[mom], de: S.Z - 3, la: S.Z + 1e4, v: 1, vt: 1 };
        if (far != null) { S.far = S.farT = far; S.joc = true; S.farV = 1; }
        if (arc != null) S.arc = { w: S.Z + arc, v: 1 };
        if (statuie != null) S.statuie = statuie ? { w: S.Z + statuie, parte: -S.farParte, v: 1 } : null;
        if (statie != null) { S.statie = statie ? { parte: -S.farParte, v: 1 } : null; S.statieP = S.statieC = null; }
        // amintiri: un șir, câte o literă pe verb: b bun, g greșit, a bun la verbul de aur
        if (amintiri != null) S.amintiri = [...String(amintiri)].map((c, k) => ({ k, bun: c !== "g", aur: c === "a", t: -99 }));
        if (zbor != null) S.zbor = zbor ? { de: S.timp - SUS_INV(zbor) * 2.4 } : null;
        // ev: „fel~cât~parte”, ex. „balena~0.4~1”; mai multe, despărțite prin „+”; 0: niciuna
        if (ev != null) S.ev = !ev ? [] : String(ev).split("+").map((x) => { const [fel, t, p] = x.split("~"); const e = intamplare(fel); e.de = S.timp - Number(t) * e.dur; e.parte = Number(p) || 1; e.s = 1.3; return e; });
        deseneaza(0);
      },
      pas(ms) { const n = Math.max(1, Math.round(ms / 16.7)); for (let i = 0; i < n; i++) deseneaza(1 / 60); },
      bench(n = 30) {
        const r = gl.getExtension("WEBGL_debug_renderer_info"), px4 = new Uint8Array(4);
        deseneaza(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4);
        const t0 = performance.now();
        for (let i = 0; i < n; i++) { deseneaza(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4); }
        return { ms: (performance.now() - t0) / n, placa: r ? gl.getParameter(r.UNMASKED_RENDERER_WEBGL) : "?" };
      },
      /** Când e gata desenul cel mare (ori s-a văzut că nu merge). */
      gata: () => new Promise((rez) => {
        const t = () => { if (toateGata(prog.baza) === -1) return rez(false); if (setul() && gata(prog.obiect) !== 0 && (gata(prog.obiect) === -1 || atlasul())) { deseneaza(0); return rez(true); } deseneaza(0); setTimeout(t, 30); };
        t();
      }),
      info: () => ({ W, H, px, treapta: calitate.treapta, deriv, par: !!par, gata: !!setul(), lite: !!setul()?.lite, T: S.T, P: S.P, Z: S.Z, A: S.A, B: S.B, yaw: S.yaw, zona, luna: S.lunaPoz,
        tinut: { ...S.tinut }, ordine: S.ordine, momente: S.momente, lumeT: S.lumeT.r, mom: { ...S.mom }, arc: { ...S.arc }, far: S.farPoz, Df: S.Df, Hc: S.Hc, obiecte: S.nObiecte, atlas: !!atlas, statie: S.statieC && S.statieC.tinta, skyH: S.skyH,
        merge: !!raf, liniste, pierdut, zbor: !!S.zbor, amintiri: S.amintiri.length, ev: S.ev.map((e) => e.fel), planEv: S.planEv }),
    },
  };
  if (window.PROBA) window.PROBA.scena = api; // (numai pe bancul de probă)
  return api;
}

/* Culorile nebuloaselor, după lume. */
const NEBULOASE = Object.fromEntries(Object.entries({
  apus: ["#7a3cff", "#ff4fa8", "#5ff2ff"], aur: ["#ffb02e", "#ff6a3d", "#fff1a8"], trecut: ["#ff8a4a", "#c2406a", "#ffd9a0"],
  acum: ["#3a7bff", "#3fd4ff", "#c8f2ff"], viitor: ["#20d0a0", "#3a8cff", "#b8ffe8"], poate: ["#b07aff", "#ff8ad8", "#f0d8ff"],
  ordin: ["#ff3a4a", "#ff8a3a", "#ffd0a0"], fara: ["#3a4aff", "#7a5cff", "#bcd0ff"],
}).map(([k, v]) => [k, v.map(rgb)]));
