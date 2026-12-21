// =========================================================
// FANFARELE: sunetele strigătelor din FlashGame. Fiecare strigăt are rețeta lui, scrisă lângă scena
// lui (joc-strigate-lista.js), din uneltele de aici.
//
// ACELAȘI CEAS ca scena, în milisecunde: `F.talger(520, 0.3)` se aude când pe ecran trece a 520-a
// milisecundă. Ultimul număr e mereu cât de tare. Notele sunt scrise ca în engleză, cu octava la coadă
// („C5” = do din octava a cincea), iar un acord, cu plus între ele („C4+E4+G4”).
//
// CU TREAPTA cresc tăria și sala: la început sună ca lângă tine, la sfârșit ca într-o arenă.
//
// Totul se face pe loc: nimic de descărcat. Cine le cere și butoanele de sunet: joc-sunet.js.
// =========================================================
const RATA = 44100, zar = Math.random;
const SEMITON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => (typeof n === "number" ? n : 440 * 2 ** ((SEMITON[n[0]] + (n[1] === "#" ? 1 : n[1] === "b" ? -1 : 0) + 12 * (Number(n.at(-1)) + 1) - 69) / 12));
const coef = (f, rata) => 2 * Math.sin(Math.PI * Math.min(f, rata / 6.5) / rata);

// ---------- sunetele socotite o dată: zgomotul, tunetul, aplauzele, mulțimea, sala ----------

function potrivit(d, varf = 0.95) {
  let m = 0;
  for (const x of d) m = Math.max(m, Math.abs(x));
  return m ? d.map((x) => (x / m) * varf) : d;
}
const COACE = {
  zgomot: [RATA, () => [Float32Array.from({ length: RATA * 1.5 }, () => zar() * 2 - 1)]],
  tunet: [22050, () => { // lovitura, apoi rostogolirea, tot mai departe
    const n = 22050 * 2.6, d = new Float32Array(n), lovituri = Array.from({ length: 9 }, (_, i) => [i * 0.17 + zar() * 0.14, 1 - i * 0.08, 0.1 + zar() * 0.22]);
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const t = i / 22050, f = coef(90 + 2600 * Math.exp(-t * 7), 22050), x = zar() * 2 - 1;
      let e = 0;
      for (const [cand, tare, cat] of lovituri) if (t > cand) e += tare * Math.min(1, (t - cand) / 0.004) * Math.exp(-(t - cand) / cat);
      a += f * b; b += f * (x * e - a - 1.1 * b);
      d[i] = Math.tanh((a + b * 0.5) * 2.2) * Math.min(1, (2.6 - t) / 0.5);
    }
    return [potrivit(d)];
  }],
  aplauze: [RATA, () => [0, 1].map(() => {
    const n = RATA * 2.6, d = new Float32Array(n);
    for (let p = 0; p < 360; p++) {
      const de = Math.floor(zar() * (n - 1000)), f = coef(700 + zar() * 1500, RATA), stinge = 1 - 1 / (RATA * (0.003 + zar() * 0.006));
      let a = 0, b = 0, e = 0.2 + zar() ** 2 * 0.8;
      for (let i = de; i < de + 1000; i++) { a += f * b; b += f * ((zar() * 2 - 1) * e - a - 0.55 * b); d[i] += b; e *= stinge; }
    }
    return potrivit(d);
  })],
  multime: [22050, () => { // „uaaa!”, din șaptesprezece glasuri
    const n = 22050 * 2.4, d = new Float32Array(n);
    for (let o = 0; o < 17; o++) {
      const f0 = 150 + zar() * 270, intarzie = zar() * 0.2, sare = 0.25 + zar() * 0.25, guri = [[620, 1], [1120, 0.7], [2550, 0.3]].map(([f, v]) => ({ f: coef(f * (0.88 + zar() * 0.3), 22050), v, a: 0, b: 0 }));
      let faza = zar();
      for (let i = Math.floor(intarzie * 22050); i < n; i++) {
        const t = i / 22050 - intarzie;
        faza += (f0 * (1 + sare * Math.min(1, t / 0.3) - 0.3 * Math.max(0, (t - 0.8) / 1.5)) * (1 + 0.018 * Math.sin(t * 33 + o))) / 22050;
        if (faza > 1) faza -= 1;
        const x = 1 - 2 * faza + (zar() * 2 - 1) * 0.35;
        let y = 0;
        for (const g of guri) { g.a += g.f * g.b; g.b += g.f * (x - g.a - 0.16 * g.b); y += g.b * g.v; }
        d[i] += y * Math.min(1, t / 0.09) * Math.max(0, 1 - t / 2.25) ** 0.8;
      }
    }
    return [potrivit(d)];
  }],
  sala: [0, (rata) => [0, 1].map(() => { // ecoul trebuie să aibă rata contextului, altfel nu se primește
    const n = Math.round(rata * 1.5), d = new Float32Array(n);
    let jos = 0;
    for (let i = 0; i < n; i++) { const k = i / n; jos += ((zar() * 2 - 1) - jos) * (0.75 - 0.6 * k); d[i] = jos * (1 - k) ** 2.6 * (i < 500 ? i / 500 : 1); }
    let e = 0;
    for (const x of d) e += x * x;
    return d.map((x) => x / Math.sqrt(e));
  })],
};
const coapte = {}, tampoane = new WeakMap();
const copt = (ce, rata = COACE[ce][0]) => (coapte[ce + rata] ||= COACE[ce][1](rata));
function tampon(c, ce) {
  const m = tampoane.get(c) || tampoane.set(c, {}).get(c);
  if (!m[ce]) {
    const rata = COACE[ce][0] || c.sampleRate, d = copt(ce, rata);
    m[ce] = c.createBuffer(d.length, d[0].length, rata);
    d.forEach((x, i) => m[ce].copyToChannel(x, i));
  }
  return m[ce];
}
/** Le socotește din timp, pe rând, cât stă jucătorul pe ecranul de pornire. */
export function coaceFanfarele() {
  const de = Object.keys(COACE).filter((ce) => COACE[ce][0]);
  const pas = () => { const ce = de.shift(); if (!ce) return; copt(ce); setTimeout(pas, 120); };
  setTimeout(pas, 300);
}

// ---------- cărămizile ----------

const JOS = 0.0001;
/* Cât de tare, în timp: urcă în `atac`, coboară până la `cat`. `tinut`: rămâne sus aproape până la sfârșit. */
function plic(c, la, t, cat, v, { atac = 0.004, tinut = false } = {}) {
  const g = c.createGain(), q = g.gain;
  q.setValueAtTime(JOS, t);
  q.exponentialRampToValueAtTime(v, t + atac);
  if (tinut) {
    const sfarsit = Math.max(t + atac + 0.01, t + cat);
    q.linearRampToValueAtTime(v * 0.72, sfarsit);
    q.exponentialRampToValueAtTime(JOS, sfarsit + 0.09);
  } else q.exponentialRampToValueAtTime(JOS, t + cat);
  g.connect(la);
  return g;
}
function filtru(c, la, tip, f, q = 0.8) {
  const x = c.createBiquadFilter();
  x.type = tip; x.frequency.value = f; x.Q.value = q;
  x.connect(la);
  return x;
}
function unda(c, la, tip, t, f, cat, { spre, peste = cat, dezacord = 0, vibrato = 0 } = {}) {
  const o = c.createOscillator();
  o.type = tip;
  o.frequency.setValueAtTime(f, t);
  if (spre) o.frequency.exponentialRampToValueAtTime(spre, t + peste);
  o.detune.value = dezacord;
  o.connect(la);
  o.start(t); o.stop(t + cat + 0.12);
  if (vibrato) {
    const l = c.createOscillator(), g = c.createGain();
    l.frequency.value = 5.6;
    g.gain.setValueAtTime(0, t + 0.1);
    g.gain.linearRampToValueAtTime(vibrato, t + 0.35);
    l.connect(g).connect(o.detune);
    l.start(t); l.stop(t + cat + 0.12);
  }
  return o;
}
function bucata(c, la, ce, t, cat, { de = 0, ritm = 1, spre } = {}) {
  const s = c.createBufferSource();
  s.buffer = tampon(c, ce);
  s.loop = ce === "zgomot";
  s.playbackRate.setValueAtTime(ritm, t);
  if (spre) s.playbackRate.exponentialRampToValueAtTime(spre, t + cat);
  s.connect(la);
  s.start(t, de); s.stop(t + cat + 0.12);
  return s;
}
let curba = null; // chitara electrică: undele se turtesc
const turtit = (c) => { const x = c.createWaveShaper(); x.curve = curba ||= Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 7)); return x; };

// ---------- instrumentele: (c, la, t, f, cat, v), în secunde și herți ----------

const suflator = (de, sus, jos, atac) => (c, la, t, f, cat, v) => {
  const lp = filtru(c, plic(c, la, t, cat, v * 0.55, { atac, tinut: true }), "lowpass", de, 1.1), q = lp.frequency;
  q.setValueAtTime(de, t);
  q.exponentialRampToValueAtTime(Math.min(9000, sus + f * 5), t + atac * 2.4);
  q.exponentialRampToValueAtTime(Math.min(6000, jos + f * 2.6), t + Math.max(atac * 3, cat * 0.7));
  for (const d of [-7, 6]) unda(c, lp, "sawtooth", t, f, cat, { dezacord: d, vibrato: cat > 0.35 ? 11 : 0 });
};
const INSTRUMENTE = {
  alama: suflator(600, 1500, 900, 0.018),   // trompeta
  corn: suflator(260, 500, 300, 0.045),
  coarde(c, la, t, f, cat, v) {
    const lp = filtru(c, plic(c, la, t, cat, v * 0.42, { atac: Math.min(0.09, cat * 0.3), tinut: true }), "lowpass", 1200 + f * 2.4);
    for (const d of [-11, 0, 12]) unda(c, lp, "sawtooth", t, f, cat, { dezacord: d, vibrato: 9 });
  },
  voci(c, la, t, f, cat, v) { // „aaa”
    const g = plic(c, la, t, cat, v * 1.5, { atac: Math.min(0.12, cat * 0.3), tinut: true });
    for (const [f1, tare] of [[700, 1], [1100, 0.55], [2500, 0.22]]) {
      const x = c.createGain(); x.gain.value = tare; x.connect(g);
      const bp = filtru(c, x, "bandpass", f1, 6);
      for (const d of [-10, 9]) unda(c, bp, "sawtooth", t, f, cat, { dezacord: d, vibrato: 16 });
    }
  },
  orga(c, la, t, f, cat, v) { const g = plic(c, la, t, cat, v * 0.5, { atac: 0.02, tinut: true }); for (const [k, tare] of [[0.5, 0.5], [1, 0.7], [2, 0.45], [3, 0.2], [4, 0.22]]) { const x = c.createGain(); x.gain.value = tare; x.connect(g); unda(c, x, "sine", t, f * k, cat); } },
  chitara(c, la, t, f, cat, v) { // acord gol, cu distorsiune
    const x = turtit(c), intra = c.createGain();
    intra.gain.setValueAtTime(0.9, t); intra.gain.exponentialRampToValueAtTime(0.12, t + cat);
    intra.connect(x).connect(filtru(c, plic(c, la, t, cat, v * 0.42, { tinut: true }), "lowpass", 3400, 0.9));
    for (const [k, d] of [[1, -4], [1, 5], [1.5, 0], [2, 3]]) unda(c, intra, "sawtooth", t, f * k, cat, { dezacord: d });
  },
  sint(c, la, t, f, cat, v) {
    const lp = filtru(c, plic(c, la, t, cat, v * 0.3, { atac: 0.012, tinut: true }), "lowpass", 900, 2);
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(7000, t + Math.min(0.22, cat * 0.6));
    for (const d of [-19, -8, 0, 8, 18]) unda(c, lp, "sawtooth", t, f, cat, { dezacord: d });
  },
  bas(c, la, t, f, cat, v) { const lp = filtru(c, plic(c, la, t, cat, v, { tinut: true }), "lowpass", 1500, 3); lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(420, t + 0.2); unda(c, lp, "sawtooth", t, f, cat); unda(c, lp, "sine", t, f, cat); },
  biti(c, la, t, f, cat, v) { unda(c, plic(c, la, t, cat, v * 0.4, { atac: 0.002, tinut: true }), "square", t, f, cat); },
  harpa(c, la, t, f, cat, v) { const l = Math.max(cat, 0.5); unda(c, plic(c, la, t, l, v), "triangle", t, f, l); unda(c, plic(c, la, t, l * 0.4, v * 0.35), "sine", t, f * 2, l * 0.4); },
  clopotel(c, la, t, f, cat, v) { const l = Math.max(cat, 0.7); for (const [k, tare, m] of [[1, 1, 1], [2.76, 0.3, 0.45], [5.4, 0.12, 0.2]]) unda(c, plic(c, la, t, l * m, v * tare, { atac: 0.002 }), "sine", t, f * k, l * m); },
  clopot(c, la, t, f, cat, v) { const l = Math.max(cat, 1.4); for (const [k, tare, m] of [[0.5, 0.5, 1], [1, 0.8, 0.9], [1.19, 0.5, 0.7], [1.5, 0.35, 0.6], [2, 0.6, 0.5], [2.74, 0.3, 0.35], [4.07, 0.2, 0.2]]) unda(c, plic(c, la, t, l * m, v * tare, { atac: 0.003 }), "sine", t, f * k, l * m); },
  xilofon(c, la, t, f, cat, v) { unda(c, plic(c, la, t, 0.42, v, { atac: 0.002 }), "sine", t, f, 0.42); unda(c, plic(c, la, t, 0.08, v * 0.4, { atac: 0.001 }), "sine", t, f * 3.98, 0.08); },
  fluier(c, la, t, f, cat, v) { const g = plic(c, la, t, cat, v, { atac: 0.03, tinut: true }); unda(c, g, "sine", t, f, cat, { vibrato: 18 }); bucata(c, filtru(c, plic(c, la, t, cat, v * 0.16, { atac: 0.02, tinut: true }), "bandpass", f, 5), "zgomot", t, cat); },
  ciupit(c, la, t, f, cat, v) { const lp = filtru(c, plic(c, la, t, Math.max(cat, 0.26), v * 0.8), "lowpass", 5200, 3); lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.16); unda(c, lp, "sawtooth", t, f, 0.3, { dezacord: -6 }); unda(c, lp, "square", t, f, 0.3, { dezacord: 7 }); },
};

// ---------- uneltele unei rețete ----------

function unelte(c, la, t0) {
  const T = (ms) => t0 + ms / 1000;
  const zgomot = (ms, cat, v, tip, de, spre, q = 1, atac = 0.003) => { const t = T(ms), l = cat / 1000, x = filtru(c, plic(c, la, t, l, v, { atac }), tip, de, q); if (spre) { x.frequency.setValueAtTime(de, t); x.frequency.exponentialRampToValueAtTime(spre, t + l); } bucata(c, x, "zgomot", t, l, { de: zar() }); return x; };
  const ton = (ms, tip, de, spre, cat, v, atac = 0.004, peste) => unda(c, plic(c, la, T(ms), cat / 1000, v, { atac }), tip, T(ms), de, cat / 1000, { spre, peste: peste && peste / 1000 });
  const F = {
    /** Un sunet ori un acord (ori de-a dreptul herții). */
    nota: (t, ce, note, cat = 220, v = 0.2) => (typeof note === "number" ? [note] : note.split("+")).forEach((m) => INSTRUMENTE[ce](c, la, T(t), hz(m), cat / 1000, v)),
    /** Mai multe la rând, din `pas` în `pas`; „.” = tăcere, „-” = cea dinainte se ține. Ultima ține `ultima`. */
    sir: (t, ce, note, pas = 90, ultima = 420, v = 0.2) => {
      const l = note.split(" ");
      l.forEach((m, i) => {
        if (m === "." || m === "-") return;
        let k = 1;
        while (l[i + k] === "-") k++;
        F.nota(t + i * pas, ce, m, i + k >= l.length ? ultima : pas * k * 1.02, v);
      });
    },
    // tobe
    toba: (t, v = 0.6) => { ton(t, "sine", 190, 48, 300, v, 0.002, 110); zgomot(t, 26, v * 0.5, "bandpass", 2400, 0, 0.6); },
    timpan: (t, nota = "C2", v = 0.6) => { const f = hz(nota) * 1; ton(t, "sine", f * 1.35, f, 700, v, 0.003, 60); ton(t, "sine", f * 1.5, 0, 420, v * 0.4); zgomot(t, 50, v * 0.35, "lowpass", 900); },
    ropot: (t, v = 0.3) => { zgomot(t, 170, v, "highpass", 1700); ton(t, "triangle", 210, 170, 110, v * 0.7); },
    rapaiala: (t, cat = 600, v = 0.3) => { const n = Math.round(cat / 42); for (let i = 0; i < n; i++) zgomot(t + i * 42 + zar() * 6, 95, v * (0.25 + (0.75 * i) / n), "highpass", 1500, 0, 0.7); },
    talger: (t, v = 0.25, cat = 1100) => { zgomot(t, cat, v, "highpass", 5200, 3800, 0.6); zgomot(t, cat * 0.5, v * 0.6, "bandpass", 8200, 0, 0.5); },
    palma: (t, v = 0.35) => { for (const d of [0, 11, 23]) zgomot(t + d, 16, v, "bandpass", 1500, 0, 0.9); zgomot(t + 34, 170, v, "bandpass", 1500, 1200, 0.9); },
    lemn: (t, f = 900, v = 0.3) => { ton(t, "sine", f, f * 0.94, 70, v, 0.001); ton(t, "triangle", f * 2.4, 0, 28, v * 0.5, 0.001); },
    clic: (t, v = 0.25, f = 3400) => zgomot(t, 18, v, "bandpass", f, 0, 1.4, 0.001),
    gong: (t, v = 0.4, f = 98) => { for (const [k, tare, cat] of [[1, 1, 2200], [1.48, 0.6, 1800], [2.11, 0.5, 1500], [2.9, 0.35, 1100], [4.3, 0.25, 800], [5.9, 0.16, 500]]) ton(t, "sine", f * k, f * k * 0.985, cat, v * tare * 0.6, 0.012); zgomot(t, 900, v * 0.12, "bandpass", 1800, 3400, 0.8, 0.08); },
    // oameni
    aplauze: (t, cat = 1200, v = 0.4) => bucata(c, plic(c, la, T(t), cat / 1000, v, { atac: 0.1, tinut: true }), "aplauze", T(t), cat / 1000, { de: zar() * Math.max(0, 2.4 - cat / 1000) }),
    multime: (t, cat = 1300, v = 0.4, ritm = 1) => bucata(c, plic(c, la, T(t), cat / 1000, v, { atac: 0.05, tinut: true }), "multime", T(t), cat / 1000, { ritm }),
    fluierat: (t, v = 0.14) => { const o = unda(c, plic(c, la, T(t), 0.42, v, { atac: 0.02, tinut: true }), "sine", T(t), 1500, 0.42), q = o.frequency; q.exponentialRampToValueAtTime(2500, T(t) + 0.13); q.exponentialRampToValueAtTime(1800, T(t) + 0.2); q.exponentialRampToValueAtTime(2900, T(t) + 0.32); q.exponentialRampToValueAtTime(1300, T(t) + 0.45); },
    vocal: (t, f0 = 200, cat = 520, v = 0.4) => { // „uau”
      const s = cat / 1000, g = plic(c, la, T(t), s, v, { atac: 0.05, tinut: true });
      for (const [u, a, tare] of [[320, 760, 1], [700, 1250, 0.6], [2300, 2700, 0.16]]) { const x = c.createGain(), bp = filtru(c, x, "bandpass", u, 7), q = bp.frequency; x.gain.value = tare; x.connect(g); q.setValueAtTime(u, T(t)); q.linearRampToValueAtTime(a, T(t) + s * 0.45); q.linearRampToValueAtTime(u, T(t) + s); for (const d of [-8, 8]) { const o = unda(c, bp, "sawtooth", T(t), f0, s, { dezacord: d }); o.frequency.linearRampToValueAtTime(f0 * 1.6, T(t) + s * 0.4); o.frequency.linearRampToValueAtTime(f0 * 0.9, T(t) + s); } }
    },
    // natura
    tunet: (t, v = 0.7, cat = 2200, ritm = 1) => bucata(c, plic(c, la, T(t), cat / 1000, v, { atac: 0.002, tinut: true }), "tunet", T(t), cat / 1000, { ritm }),
    bubuit: (t, v = 0.7, cat = 900) => { zgomot(t, cat, v * 0.9, "lowpass", 3800, 90, 0.7, 0.002); ton(t, "sine", 130, 32, cat * 0.8, v, 0.002, 400); zgomot(t, 70, v * 0.5, "highpass", 2500); },
    vant: (t, cat = 1000, v = 0.3, de = 350, sus = 1500) => { const x = zgomot(t, cat, v, "bandpass", de, 0, 3.4, cat / 2500), q = x.frequency; q.setValueAtTime(de, T(t)); q.exponentialRampToValueAtTime(sus, T(t + cat * 0.5)); q.exponentialRampToValueAtTime(de, T(t + cat)); },
    val: (t, cat = 1300, v = 0.35) => { const x = zgomot(t, cat, v, "lowpass", 400, 0, 0.6, cat / 2600), q = x.frequency; q.setValueAtTime(300, T(t)); q.exponentialRampToValueAtTime(4200, T(t + cat * 0.42)); q.exponentialRampToValueAtTime(500, T(t + cat)); },
    foc: (t, cat = 1000, v = 0.25) => { zgomot(t, cat, v * 0.7, "lowpass", 500, 1100, 0.7, 0.12); for (let i = 0; i < cat / 26; i++) zgomot(t + zar() * cat, 8 + zar() * 12, v * zar(), "bandpass", 1500 + zar() * 4000, 0, 2, 0.001); },
    stropi: (t, n = 8, v = 0.16) => { for (let i = 0; i < n; i++) { const f = 500 + zar() * 1100; ton(t + i * 38 + zar() * 30, "sine", f, f * 1.9, 60, v, 0.004); } },
    // desene animate
    fasait: (t, de = 600, spre = 5000, cat = 300, v = 0.22, q = 1.2) => zgomot(t, cat, v, "bandpass", de, spre, q, Math.min(0.12, cat / 2800)),
    glis: (t, de = 400, spre = 1600, cat = 350, v = 0.2, tip = "sine") => ton(t, tip, de, spre, cat + 60, v, 0.02, cat),
    laser: (t, v = 0.12, de = 2800, spre = 220, cat = 190) => { ton(t, "sawtooth", de, spre, cat, v); ton(t, "square", de * 0.5, spre * 0.5, cat, v * 0.5); },
    poc: (t, v = 0.4, f = 420) => { ton(t, "sine", f, f * 2.6, 70, v, 0.001); zgomot(t, 22, v * 0.7, "bandpass", 2600, 0, 0.8, 0.001); },
    boing: (t, v = 0.28, f = 150, cat = 520) => { const s = cat / 1000, o = unda(c, plic(c, la, T(t), s, v), "triangle", T(t), f, s, { spre: f * 1.8 }), l = c.createOscillator(), g = c.createGain(); l.frequency.setValueAtTime(26, T(t)); l.frequency.exponentialRampToValueAtTime(11, T(t) + s); g.gain.setValueAtTime(f * 0.85, T(t)); g.gain.exponentialRampToValueAtTime(3, T(t) + s); l.connect(g).connect(o.frequency); l.start(T(t)); l.stop(T(t) + s + 0.1); },
    coarda: (t, f = 110, cat = 600, v = 0.25) => { const x = filtru(c, plic(c, la, T(t), cat / 1000, v), "bandpass", f * 6, 0.8); unda(c, x, "sawtooth", T(t), f, cat / 1000, { dezacord: 8 }); unda(c, x, "square", T(t), f * 1.01, cat / 1000); },
    moneda: (t, v = 0.2) => { ton(t, "square", 988, 0, 70, v * 0.35, 0.002); ton(t + 70, "square", 1319, 0, 320, v * 0.35, 0.002); ton(t + 70, "sine", 2637, 0, 300, v * 0.5, 0.002); },
    monede: (t, n = 16, v = 0.14, cat = 900) => { for (let i = 0; i < n; i++) { const f = 2100 + zar() * 2600, q = t + (i / n) * cat + zar() * 40; ton(q, "sine", f, 0, 130, v, 0.001); ton(q, "sine", f * 1.53, 0, 80, v * 0.6, 0.001); } },
    sclipici: (t, n = 10, v = 0.08, cat = 700) => { const scara = ["C7", "D7", "E7", "G7", "A7", "C6", "E6", "G6"]; for (let i = 0; i < n; i++) INSTRUMENTE.clopotel(c, la, T(t + (i / n) * cat + zar() * 30), hz(scara[Math.floor(zar() * 8)]), 0.4, v); },
    harpa: (t, de = "C4", cate = 14, pas = 34, v = 0.15, trepte = [0, 2, 4, 7, 9]) => { const f = hz(de); for (let i = 0; i < Math.abs(cate); i++) { const j = cate < 0 ? -cate - 1 - i : i; INSTRUMENTE.harpa(c, la, T(t + i * pas), f * 2 ** ((trepte[j % trepte.length] + 12 * Math.floor(j / trepte.length)) / 12), 0.7, v); } },
    urca: (t, cat = 700, v = 0.2) => { zgomot(t, cat, v * 0.8, "bandpass", 300, 7000, 1.5, cat / 1100); ton(t, "sawtooth", 110, 880, cat, v * 0.35, cat / 1100); },
    motor: (t, de = 50, spre = 190, cat = 700, v = 0.3) => { const lp = filtru(c, plic(c, la, T(t), cat / 1000, v, { atac: 0.06, tinut: true }), "lowpass", 1300, 1.5); for (const [k, d] of [[1, 0], [1.01, 9], [0.5, 0]]) unda(c, lp, "sawtooth", T(t), de * k, cat / 1000, { spre: spre * k, dezacord: d }); },
    tic: (t, f = 1900, v = 0.2) => { ton(t, "triangle", f, 0, 36, v, 0.001); zgomot(t, 10, v * 0.6, "highpass", 5000, 0, 0.8, 0.001); },
    alarma: (t, cat = 700, v = 0.2) => { for (let i = 0; i < cat / 46; i++) for (const f of [2093, 2637]) ton(t + i * 46, "sine", f * (i % 2 ? 1.06 : 1), 0, 60, v * 0.5, 0.002); },
    arbitru: (t, cat = 500, v = 0.2) => { const s = cat / 1000, g = plic(c, la, T(t), s, v, { atac: 0.01, tinut: true }), l = c.createOscillator(), a = c.createGain(); l.frequency.value = 38; a.gain.value = 130; l.connect(a); for (const f of [2350, 2480]) { const o = unda(c, g, "sine", T(t), f, s); a.connect(o.frequency); } l.start(T(t)); l.stop(T(t) + s + 0.1); zgomot(t, cat, v * 0.2, "bandpass", 2400, 0, 2, 0.01); },
    // pentru mesajele cu subiect (joc-mesaje-*.js)
    /** Ceva greu care se rostogolește: o bilă de popice, o minge pe parchet. */
    rostogol: (t, cat = 900, v = 0.3) => { const x = zgomot(t, cat, v, "lowpass", 260, 0, 1.2, cat / 3000), q = x.frequency; q.setValueAtTime(180, T(t)); q.linearRampToValueAtTime(420, T(t + cat)); ton(t, "sine", 52, 64, cat, v * 0.5, cat / 3000); },
    /** O ușă ori un capac care scârțâie. */
    scartait: (t, cat = 500, v = 0.14, f = 300) => { for (let i = 0; i < cat / 34; i++) ton(t + i * 34 + zar() * 8, "sawtooth", f * (1 + 0.25 * Math.sin(i * 0.7)), f * 0.92, 40, v * (0.5 + zar() * 0.5), 0.004); },
    /** O plăcuță de tabelă care se întoarce. */
    placuta: (t, v = 0.16) => { zgomot(t, 14, v, "bandpass", 2600 + zar() * 1400, 0, 1.6, 0.001); ton(t, "triangle", 900 + zar() * 300, 0, 22, v * 0.4, 0.001); },
    /** Un bip de aparat; `f` în herți. */
    bip: (t, f = 880, cat = 110, v = 0.12) => ton(t, "square", f, f, cat, v, 0.003),
    /** Bule care urcă: într-o eprubetă, într-un acvariu. */
    bule: (t, n = 10, cat = 700, v = 0.12) => { for (let i = 0; i < n; i++) { const f = 300 + zar() * 700; ton(t + (i / n) * cat + zar() * 50, "sine", f, f * 2.2, 50, v, 0.005); } },
    /** Sticlă care se sparge. */
    sticla: (t, v = 0.3) => { zgomot(t, 260, v, "highpass", 3200, 0, 0.7, 0.001); for (let i = 0; i < 14; i++) { const f = 2600 + zar() * 4200, q = t + 8 + zar() * 320; ton(q, "sine", f, f * 0.98, 70 + zar() * 160, v * 0.35, 0.001); } },
    /** Un bâzâit de concurs: „greșit!”. */
    bazait: (t, cat = 520, v = 0.2) => { const lp = filtru(c, plic(c, la, T(t), cat / 1000, v, { atac: 0.01, tinut: true }), "lowpass", 1800, 1); for (const f of [110, 116.5]) unda(c, lp, "sawtooth", T(t), f, cat / 1000); },
    /** Un disc zgâriat. */
    zgariat: (t, v = 0.25) => { zgomot(t, 240, v, "bandpass", 1400, 300, 1.4, 0.003); ton(t, "sawtooth", 260, 90, 220, v * 0.4, 0.003); zgomot(t + 230, 160, v * 0.8, "bandpass", 500, 2600, 1.4, 0.003); },
    /** Un greiere, în liniște. */
    greier: (t, n = 3, v = 0.07) => { for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) ton(t + i * 380 + j * 26, "sine", 4400, 4300, 16, v, 0.002); },
    /** Inima: două bătăi. */
    inima: (t, v = 0.5) => { ton(t, "sine", 70, 40, 140, v, 0.004); ton(t + 190, "sine", 62, 38, 180, v * 0.75, 0.004); },
    /** Cucul din ceas. */
    cuc: (t, v = 0.2, n = 2) => { for (let i = 0; i < n; i++) { ton(t + i * 520, "sine", 784, 760, 170, v, 0.02); ton(t + i * 520 + 210, "sine", 622, 600, 260, v, 0.02); } },
    /** Hârtie: o foaie care se mototolește, se rupe ori se desface. */
    hartie: (t, cat = 380, v = 0.18) => { for (let i = 0; i < cat / 18; i++) zgomot(t + i * 18 + zar() * 10, 12 + zar() * 22, v * (0.4 + zar() * 0.6), "bandpass", 1800 + zar() * 3500, 0, 1.1, 0.001); },
    // spațiul (întâmplările din cer, VerbGame: joc-verb-cer-*.js)
    /** Un acord lung, care vine încet și se stinge încet: cerul care se deschide. `note`: „C4+E4+G4”. */
    pad: (t, note = "C4+G4", cat = 1400, v = 0.1) => (typeof note === "number" ? [note] : note.split("+")).forEach((n) => {
      const f = hz(n), g = plic(c, la, T(t), cat / 1000, v, { atac: Math.min(0.5, cat / 2800), tinut: true }), lp = filtru(c, g, "lowpass", Math.min(6000, f * 4), 0.7);
      for (const d of [-9, 0, 9]) unda(c, lp, "sawtooth", T(t), f, cat / 1000, { dezacord: d });
    }),
    /** Un sonar: un „ping” curat, cu ecourile lui, tot mai stinse. */
    sonar: (t, f = 1320, v = 0.16, ecouri = 3, pas = 260) => { for (let i = 0; i <= ecouri; i++) ton(t + i * pas, "sine", f, f * 0.995, 520, v * 0.5 ** i, 0.003); },
    /** Un theremin: un ton care alunecă, cu vibrato. */
    theremin: (t, de = 500, spre = 900, cat = 900, v = 0.12) => { unda(c, plic(c, la, T(t), cat / 1000, v, { atac: 0.08, tinut: true }), "sine", T(t), de, cat / 1000, { spre, vibrato: 30 }); },
    /** O stație de radio: pârâit, iar printre el, bipuri scurte. */
    radio: (t, cat = 700, v = 0.12) => { zgomot(t, cat, v * 0.7, "bandpass", 2200, 0, 0.9, 0.01); for (let i = 0; i < cat / 70; i++) if (zar() < 0.5) zgomot(t + i * 70 + zar() * 30, 12 + zar() * 25, v * 1.3, "bandpass", 900 + zar() * 2400, 0, 2, 0.001); },
    /** Saltul în hiperspațiu: un șuierat care urcă și, sub el, un ton care urcă și el. `jos`: invers, ca la o gaură neagră. */
    warp: (t, cat = 900, v = 0.18, jos = false) => { zgomot(t, cat, v, "bandpass", jos ? 6000 : 200, jos ? 200 : 6000, 2.2, cat / 1400); ton(t, "sawtooth", jos ? 900 : 60, jos ? 60 : 900, cat, v * 0.28, cat / 1400); },
    /** Pulsarul: tic-uri la pas egal, cu un ecou de metal. */
    puls: (t, n = 6, pas = 140, v = 0.16) => { for (let i = 0; i < n; i++) { zgomot(t + i * pas, 14, v, "bandpass", 1800, 0, 6, 0.001); ton(t + i * pas, "sine", 2600, 2500, 60, v * 0.35, 0.001); } },
    /** Morse, din bipuri: „.” scurt, „-” lung, „ ” pauză. */
    morse: (t, cod = "... .--.", f = 760, v = 0.11, u = 65) => { let q = t; for (const ch of cod) { if (ch === " ") { q += u * 2; continue; } const d = ch === "-" ? u * 3 : u; ton(q, "sine", f, f, d, v, 0.004); q += d + u; } },
    /** Elicea unui avion mic. */
    elice: (t, cat = 1200, v = 0.18) => { const lp = filtru(c, plic(c, la, T(t), cat / 1000, v, { atac: 0.2, tinut: true }), "lowpass", 700, 1.2); const o = unda(c, lp, "sawtooth", T(t), 72, cat / 1000), l = c.createOscillator(), a = c.createGain(); l.frequency.value = 22; a.gain.value = 30; l.connect(a).connect(o.frequency); l.start(T(t)); l.stop(T(t + cat)); },
  };
  return F;
}

// ---------- masa de mixaj ----------

const mese = new WeakMap();
function masa(c, iesire) {
  if (!mese.has(c)) {
    const intra = c.createGain(), lim = c.createDynamicsCompressor(), sala = c.createConvolver(), ecou = c.createGain(), tot = c.createGain();
    for (const [ce, v] of Object.entries({ threshold: -15, knee: 9, ratio: 9, attack: 0.002, release: 0.15 })) lim[ce].value = v;
    sala.normalize = false; // înainte de tampon, altfel nu se mai ia în seamă
    sala.buffer = tampon(c, "sala");
    intra.connect(lim).connect(tot).connect(iesire);
    intra.connect(ecou).connect(sala).connect(lim);
    mese.set(c, { intra, ecou, tot, acum: null });
  }
  return mese.get(c);
}

/** Cântă o rețetă. `k`: treapta strigătului, 1–10; `tarie`: potriveala ei (vezi lista strigătelor). Cea
 *  dinainte, dacă încă se mai aude, se stinge. */
export function canta(c, iesire, reteta, k = 1, tarie = 1) {
  const m = masa(c, iesire), t = c.currentTime + 0.015, g = c.createGain();
  m.acum?.gain.setTargetAtTime(0, t, 0.07);
  m.acum = g;
  m.ecou.gain.value = 0.04 + k * 0.026;
  g.gain.value = 0.46 + k * 0.034;
  m.tot.gain.value = tarie;
  g.connect(m.intra);
  reteta(unelte(c, g, t));
}
