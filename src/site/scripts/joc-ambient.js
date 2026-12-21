// =========================================================
// SUNETUL ȚINUTURILOR din VerbGame: foarte încet, sub muzică. Dunele au vânt cu rafale,
// cristalele clopoței de sticlă, ruinele un vânt gol și un clopot departe, oceanul valuri
// care se sparg, insulele un vânt subțire de înălțime și clopoței de lemn.
//
// Totul se face pe loc, din zgomot și oscilatoare (nimic de descărcat). Merge cu muzica (joc-sunet.js):
// cine o oprește rămâne numai cu efectele. Între ținuturi trece lin dintr-unul în altul.
// =========================================================

/* Zgomotul alb, o dată pe context: 3 s, în buclă, pornit de fiecare dată din alt loc. */
const zgomote = new WeakMap();
function zgomot(c) {
  let b = zgomote.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    zgomote.set(c, b);
  }
  const s = c.createBufferSource();
  s.buffer = b; s.loop = true;
  return s;
}
const filtruNou = (c, type, f, q = 0.7) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
const intre = (a, b) => a + Math.random() * (b - a);

/* Vânt: zgomot printr-o bandă, cu rafale care vin și pleacă (tăria și înălțimea se mișcă încet). */
function vant(c, iesire, { f, q, tare, sus = 0.6 }) {
  const s = zgomot(c), b = filtruNou(c, "bandpass", f, q), g = c.createGain();
  g.gain.value = 0;
  s.connect(b).connect(g).connect(iesire);
  s.start(c.currentTime, Math.random() * 2.5);
  let viu = true, t = 0;
  const rafala = () => {
    if (!viu) return;
    const acum = c.currentTime, d = intre(1.8, 4.5);
    g.gain.setTargetAtTime(tare * intre(0.35, 1), acum, d / 3);
    b.frequency.setTargetAtTime(f * intre(1 - sus * 0.5, 1 + sus * 0.6), acum, d / 2);
    t = setTimeout(rafala, d * 1000);
  };
  rafala();
  return () => { viu = false; clearTimeout(t); s.stop(c.currentTime + 2.5); };
}

/* Clopoței: câte o lovitură din când în când, cu parțiale care nu se potrivesc perfect (sticlă,
   metal, lemn), stinse lung. `note`: frecvențele; `rar`: între câte secunde; `doi`: uneori câte două. */
function clopotei(c, iesire, { note, tare, rar, parti, stinge, unda = "sine", doi = 0 }) {
  let viu = true, t = 0;
  const loveste = (cand, f, tarie) => {
    for (const [m, a] of parti) {
      const o = c.createOscillator(), g = c.createGain(), cat = stinge / Math.sqrt(m);
      o.type = unda; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, cand);
      g.gain.exponentialRampToValueAtTime(tarie * a, cand + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, cand + cat);
      o.connect(g).connect(iesire);
      o.start(cand); o.stop(cand + cat + 0.05);
    }
  };
  const bate = () => {
    if (!viu) return;
    const acum = c.currentTime + 0.03, f = note[Math.floor(Math.random() * note.length)], tarie = tare * intre(0.5, 1);
    loveste(acum, f, tarie);
    if (Math.random() < doi) loveste(acum + intre(0.12, 0.3), note[Math.floor(Math.random() * note.length)], tarie * 0.7);
    t = setTimeout(bate, intre(rar[0], rar[1]) * 1000);
  };
  t = setTimeout(bate, intre(300, 1500));
  return () => { viu = false; clearTimeout(t); };
}

/* Valuri: zgomotul crește și scade încet, cu filtrul care se deschide la creastă; spuma (un șuierat
   subțire) vine când valul se sparge. */
function valuri(c, iesire, { tare }) {
  const s = zgomot(c), lp = filtruNou(c, "lowpass", 420, 0.4), g = c.createGain();
  const s2 = zgomot(c), hp = filtruNou(c, "highpass", 2600, 0.5), g2 = c.createGain();
  g.gain.value = 0.0001; g2.gain.value = 0.0001;
  s.connect(lp).connect(g).connect(iesire); s2.connect(hp).connect(g2).connect(iesire);
  s.start(c.currentTime, Math.random() * 2.5); s2.start(c.currentTime, Math.random() * 2.5);
  let viu = true, t = 0;
  const val = () => {
    if (!viu) return;
    const acum = c.currentTime, urca = intre(2.2, 3.6), cade = intre(3, 5.2), v = tare * intre(0.55, 1);
    for (const [p, de, la] of [[g.gain, v, tare * 0.12], [lp.frequency, 1350, 380]]) {
      p.cancelScheduledValues(acum); p.setValueAtTime(p.value, acum);
      p.linearRampToValueAtTime(de, acum + urca); p.linearRampToValueAtTime(la, acum + urca + cade);
    }
    g2.gain.cancelScheduledValues(acum); g2.gain.setValueAtTime(0.0001, acum);
    g2.gain.setValueAtTime(0.0001, acum + urca * 0.85); g2.gain.linearRampToValueAtTime(v * 0.22, acum + urca + 0.35);
    g2.gain.linearRampToValueAtTime(0.0001, acum + urca + cade * 0.8);
    t = setTimeout(val, (urca + cade * 0.85) * 1000);
  };
  val();
  return () => { viu = false; clearTimeout(t); s.stop(c.currentTime + 2.5); s2.stop(c.currentTime + 2.5); };
}

/* Ținuturile: din ce se face fiecare și cât de tare (totul, sub muzică). */
const PENTA = (f0) => [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2].map((x) => f0 * x);
const TINUTURI = {
  dune: { tare: 0.9, parti: (c, o) => [vant(c, o, { f: 520, q: 0.9, tare: 0.55, sus: 0.8 }), vant(c, o, { f: 1400, q: 5, tare: 0.09, sus: 0.5 }), vant(c, o, { f: 160, q: 0.6, tare: 0.35, sus: 0.3 })] },
  cristal: { tare: 1.1, parti: (c, o) => [vant(c, o, { f: 3200, q: 0.8, tare: 0.1, sus: 0.4 }), clopotei(c, o, { note: PENTA(1568), tare: 0.09, rar: [0.9, 2.6], parti: [[1, 1], [2.76, 0.32], [5.4, 0.12]], stinge: 3.2, doi: 0.35 })] },
  ruine: { tare: 1.5, parti: (c, o) => [vant(c, o, { f: 300, q: 1.6, tare: 0.5, sus: 0.5 }), vant(c, o, { f: 900, q: 3, tare: 0.08, sus: 0.6 }), clopotei(c, o, { note: [196, 220, 165], tare: 0.07, rar: [9, 16], parti: [[1, 1], [2.4, 0.5], [3.9, 0.25], [5.2, 0.12]], stinge: 6 })] },
  ocean: { tare: 0.9, parti: (c, o) => [valuri(c, o, { tare: 0.55 }), vant(c, o, { f: 700, q: 0.7, tare: 0.08, sus: 0.4 })] },
  insule: { tare: 1.4, parti: (c, o) => [vant(c, o, { f: 2300, q: 0.6, tare: 0.16, sus: 0.6 }), vant(c, o, { f: 600, q: 0.8, tare: 0.1, sus: 0.5 }), clopotei(c, o, { note: PENTA(523), tare: 0.06, rar: [3, 7], parti: [[1, 1], [3.01, 0.18], [5.9, 0.06]], stinge: 1.1, unda: "triangle", doi: 0.6 })] },
};
export const VOL = 0.06; // cât de tare e totul: cam 20 dB sub muzică (măsurat: muzica 0,032 RMS, ținuturile 0,002–0,003)

/** Pornește sunetul ținutului `nume` în `iesire`; intră lin. Întoarce { opreste() }, care îl stinge lin. */
export function porneste(c, nume, iesire) {
  const T = TINUTURI[nume];
  if (!T) return null;
  const g = c.createGain(), t = c.currentTime;
  g.gain.value = 0;
  g.connect(iesire);
  g.gain.setTargetAtTime(VOL * T.tare, t, 0.9);
  const opriri = T.parti(c, g);
  return {
    opreste() {
      const t = c.currentTime;
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.setTargetAtTime(0, t, 0.3);
      opriri.forEach((f) => f());
      setTimeout(() => g.disconnect(), 3200);
    },
  };
}
