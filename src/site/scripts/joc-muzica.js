// =========================================================
// MUZICA JOCURILOR: câte un instrumental pentru fiecare, compus aici, din note. Nu se
// descarcă niciun fișier de sunet.
//
// CUM MERGE. Fiecare instrument își cântă o singură dată toate notele de care are nevoie,
// într-un OfflineAudioContext (coace). Din ele se așază apoi cântecul, pas cu pas, câte 16
// pași de măsură, puși cu puțin înainte de a se auzi (porneste). Costă aproape nimic, iar
// cântecul poate fi oricât de lung fără să se repete supărător.
//
// CREȘTE ODATĂ CU ȘIRUL de răspunsuri bune: `trepte` spune de la ce treaptă (2, 3, 4) se aude un
// instrument; celelalte cântă mereu. Toate sunt în cântec de la început, numai că cele de mai sus
// tac până le vine rândul, deci intră exact pe măsură.
//
// UN CÂNTEC NOU = un rând în CANTECE. Notele sunt scrise ca în engleză, cu octava la coadă:
// „A4” = la din octava a patra (440 Hz). „.” = pauză, „-” = nota dinainte se mai ține.
//
// Cine o cere, cât de tare se aude și butoanele: joc-sunet.js.
// =========================================================
const RATA = 44100;

const SEMITON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const numarul = (n) => SEMITON[n[0]] + (n[1] === "#" ? 1 : n[1] === "b" ? -1 : 0) + 12 * (Number(n.at(-1)) + 1);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// ---------- instrumentele ----------
// `loc`: cât ține o notă coaptă (s). `fa(c, la, t, note)`: o cântă la momentul t.

/* Un oscilator cu volumul lui. `plic`: [[peste cât, cât de tare], …], din aproape în aproape. */
function glas(c, la, t, tip, f, plic, cat, dezacord = 0) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = tip;
  o.frequency.value = f;
  o.detune.value = dezacord;
  g.gain.setValueAtTime(0.0001, t);
  for (const [dupa, tare] of plic) g.gain.exponentialRampToValueAtTime(Math.max(tare, 0.0001), t + dupa);
  o.connect(g).connect(la);
  o.start(t);
  o.stop(t + cat);
  return o;
}
function filtru(c, la, tip, f, q = 0.7) {
  const x = c.createBiquadFilter();
  x.type = tip; x.frequency.value = f; x.Q.value = q;
  x.connect(la);
  return x;
}
/* Un fâșâit scurt: tobele mici, talgerele. */
const zgomote = new WeakMap();
function fasait(c, la, t, tare, cat) {
  if (!zgomote.has(c)) {
    const b = c.createBuffer(1, c.sampleRate / 2, c.sampleRate), d = b.getChannelData(0);
    let s = 7;
    for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
    zgomote.set(c, b);
  }
  const n = c.createBufferSource(), g = c.createGain();
  n.buffer = zgomote.get(c);
  g.gain.setValueAtTime(tare, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + cat);
  n.connect(g).connect(la);
  n.start(t, 0.01);
  n.stop(t + cat);
}

const INSTRUMENTE = {
  toba: { loc: 0.42, fa(c, la, t) {
    const o = glas(c, la, t, "sine", 185, [[0.003, 1], [0.1, 0.62], [0.32, 0]], 0.34);
    o.frequency.setValueAtTime(760, t);
    o.frequency.exponentialRampToValueAtTime(190, t + 0.014);
    o.frequency.exponentialRampToValueAtTime(56, t + 0.1);
    // Bocănitul: pe un telefon, din tobă numai el se aude.
    fasait(c, filtru(c, la, "bandpass", 2400, 0.5), t, 1.3, 0.03);
    glas(c, la, t, "triangle", 420, [[0.002, 0.5], [0.045, 0]], 0.05);
  } },
  palma: { loc: 0.3, fa(c, la, t) {
    const f = filtru(c, la, "bandpass", 1500, 0.9);
    for (const d of [0, 0.011, 0.022]) fasait(c, f, t + d, 0.9, 0.014);
    fasait(c, f, t + 0.033, 0.9, 0.2);
    fasait(c, filtru(c, la, "highpass", 4200), t, 0.16, 0.1);
  } },
  ropot: { loc: 0.26, fa(c, la, t) { // toba mică
    fasait(c, filtru(c, la, "highpass", 1700), t, 0.5, 0.17);
    glas(c, la, t, "triangle", 196, [[0.002, 0.55], [0.1, 0]], 0.12);
  } },
  talger: { loc: 0.1, fa(c, la, t) { fasait(c, filtru(c, la, "highpass", 7800), t, 0.5, 0.055); } },
  talgerDeschis: { loc: 0.32, fa(c, la, t) { fasait(c, filtru(c, la, "highpass", 7000), t, 0.42, 0.26); } },
  bas: { loc: 0.5, fa(c, la, t, m) {
    const f = filtru(c, la, "lowpass", 2600, 4), plic = [[0.005, 0.5], [0.12, 0.34], [0.47, 0.2]];
    f.frequency.setValueAtTime(2600, t);
    f.frequency.exponentialRampToValueAtTime(760, t + 0.2);
    glas(c, f, t, "sawtooth", hz(m), plic, 0.49, -5);
    glas(c, f, t, "sawtooth", hz(m), plic, 0.49, 6);
    glas(c, la, t, "sine", hz(m), [[0.006, 0.26], [0.2, 0.2], [0.47, 0.12]], 0.49);
  } },
  ciupit: { loc: 0.36, fa(c, la, t, m) {
    const f = filtru(c, la, "lowpass", 5600, 2.5), plic = [[0.004, 0.4], [0.1, 0.16], [0.34, 0]];
    f.frequency.setValueAtTime(5600, t);
    f.frequency.exponentialRampToValueAtTime(900, t + 0.16);
    glas(c, f, t, "sawtooth", hz(m), plic, 0.35, -7);
    glas(c, f, t, "square", hz(m), plic.map(([d, v]) => [d, v * 0.5]), 0.35, 7);
  } },
  perna: { loc: 2.4, fa(c, la, t, acord) {
    const f = filtru(c, la, "lowpass", 700, 0.8), plic = [[0.28, 0.16], [1.95, 0.13], [2.35, 0]];
    f.frequency.setValueAtTime(700, t);
    f.frequency.linearRampToValueAtTime(1700, t + 1);
    f.frequency.linearRampToValueAtTime(800, t + 2.3);
    for (const m of acord) for (const d of [-9, 8]) glas(c, f, t, "sawtooth", hz(m), plic, 2.38, d);
  } },
  lovitura: { loc: 0.36, fa(c, la, t, acord) { // alămurile, scurt
    const f = filtru(c, la, "lowpass", 700, 1.5), plic = [[0.012, 0.2], [0.14, 0.13], [0.3, 0]];
    f.frequency.setValueAtTime(700, t);
    f.frequency.exponentialRampToValueAtTime(3800, t + 0.035);
    f.frequency.exponentialRampToValueAtTime(900, t + 0.25);
    for (const m of acord) for (const d of [-6, 7]) glas(c, f, t, "sawtooth", hz(m), plic, 0.32, d);
  } },
  solo: { loc: 1.15, fa(c, la, t, m) {
    const f = filtru(c, la, "lowpass", 3000, 1), plic = [[0.014, 0.4], [0.12, 0.26], [0.9, 0.2], [1.12, 0]];
    f.frequency.setValueAtTime(3800, t);
    f.frequency.exponentialRampToValueAtTime(1900, t + 0.5);
    const glasuri = [glas(c, f, t, "square", hz(m), plic.map(([d, v]) => [d, v * 0.55]), 1.14, 4), glas(c, f, t, "sawtooth", hz(m), plic, 1.14, -4)];
    const tremur = c.createOscillator(), cat = c.createGain(); // vibrato, după ce se așază nota
    tremur.frequency.value = 5.4;
    cat.gain.setValueAtTime(0, t + 0.16);
    cat.gain.linearRampToValueAtTime(9, t + 0.42);
    tremur.connect(cat);
    glasuri.forEach((o) => cat.connect(o.detune));
    tremur.start(t); tremur.stop(t + 1.14);
  } },
  xilofon: { loc: 0.5, fa(c, la, t, m) {
    glas(c, la, t, "sine", hz(m), [[0.002, 0.8], [0.1, 0.4], [0.46, 0]], 0.48);
    glas(c, la, t, "sine", hz(m) * 3.98, [[0.002, 0.3], [0.08, 0]], 0.09);
    glas(c, la, t, "triangle", hz(m) * 9.9, [[0.001, 0.07], [0.025, 0]], 0.03);
  } },
  sclipire: { loc: 0.5, fa(c, la, t, m) { // steluțele de la ×4
    glas(c, la, t, "triangle", hz(m), [[0.003, 0.5], [0.09, 0.2], [0.46, 0]], 0.48);
    glas(c, la, t, "sine", hz(m) * 2, [[0.002, 0.34], [0.2, 0]], 0.22);
    glas(c, la, t, "sine", hz(m) * 3.01, [[0.001, 0.12], [0.05, 0]], 0.06);
  } },
  clavinet: { loc: 0.16, fa(c, la, t, acord) { // acordul ciupit scurt, de funk
    const f = filtru(c, la, "bandpass", 1900, 1.1), plic = [[0.002, 0.34], [0.05, 0.12], [0.13, 0]];
    f.frequency.setValueAtTime(3400, t);
    f.frequency.exponentialRampToValueAtTime(1100, t + 0.09);
    for (const m of acord) glas(c, f, t, "square", hz(m), plic, 0.14, 4);
    fasait(c, filtru(c, la, "highpass", 3000), t, 0.05, 0.012);
  } },
  fluier: { loc: 1.9, fa(c, la, t, m) { // fluieratul, cu puțin aer în el
    const plic = [[0.05, 0.5], [0.3, 0.42], [1.6, 0.34], [1.86, 0]];
    const o = glas(c, la, t, "sine", hz(m), plic, 1.88);
    o.frequency.setValueAtTime(hz(m) * 0.94, t);
    o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.07);
    const tremur = c.createOscillator(), cat = c.createGain();
    tremur.frequency.value = 5.8;
    cat.gain.setValueAtTime(0, t + 0.2);
    cat.gain.linearRampToValueAtTime(16, t + 0.5);
    tremur.connect(cat).connect(o.detune);
    tremur.start(t); tremur.stop(t + 1.88);
    glas(c, la, t, "sine", hz(m) * 2, plic.map(([d, v]) => [d, v * 0.12]), 1.88);
    fasait(c, filtru(c, la, "bandpass", hz(m) * 2, 3), t, 0.12, 0.3);
  } },
  clopotel: { loc: 1.7, fa(c, la, t, m) {
    glas(c, la, t, "sine", hz(m), [[0.003, 0.6], [0.3, 0.28], [1.6, 0]], 1.65);
    glas(c, la, t, "sine", hz(m) * 2.76, [[0.002, 0.17], [0.5, 0]], 0.55);
    glas(c, la, t, "sine", hz(m) * 5.4, [[0.002, 0.06], [0.16, 0]], 0.2);
  } },
};

// ---------- cântecele ----------
// `volum`: cât de tare se aude tot cântecul, sub efecte. `leagan`: cât întârzie pașii fără soț.
// ACORDURI: basul, apoi acordul ținut, apoi notele arpegiului.
// PĂRȚI: câte un rând pe instrument, iar fiecare text e o măsură; mai puține decât măsurile
// părții se reiau de la capăt. Tobele: X tare, x mai încet, o abia. Basul: câte semitonuri
// peste nota acordului. Arpegiul: a câta notă din cele ale acordului.

const CANTECE = {
  // Apusul din VerbGame: alergat, în la minor.
  verb: {
    bpm: 126, leagan: 0, volum: 0.2,
    acorduri: {
      Am: ["A2", "A3 C4 E4", "A4 C5 E5 A5"], F: ["F2", "A3 C4 F4", "A4 C5 F5 A5"], C: ["C3", "G3 C4 E4", "G4 C5 E5 G5"],
      G: ["G2", "G3 B3 D4", "G4 B4 D5 G5"], Dm: ["D3", "A3 D4 F4", "A4 D5 F5 A5"], E: ["E2", "G#3 B3 E4", "G#4 B4 E5 G#5"],
    },
    mix: { toba: 0.48, palma: 1.6, ropot: 1, talger: 1.2, talgerDeschis: 0.85, bas: 0.26, ciupit: 0.46, perna: 0.42, solo: 0.36, sclipire: 0.42 },
    trepte: { ciupit: 2, solo: 3, sclipire: 4 },
    parti: {
      I: { acorduri: "Am F C E", perna: true, ciupit: ["0123123201231232"], bas: ["0 - - - - - - - 0 - - - 0 - 12 -"], talger: ["................", "................", "o.o.o.o.o.o.o.o."],
        toba: ["................", "................", "X...X...X...X...", "X...X...X.X.X.X."] },
      A: { acorduri: "Am F C G Am F Dm E", perna: true, ciupit: ["0123123201231232"], toba: ["X...X...X...X..."],
        talger: ["o.x.o.x.o.x.o.xo"], bas: ["0 . 0 0 0 . 0 12 0 . 0 0 0 . 12 0"], sclipire: ["0.2.3.2.1.3.2.3."],
        solo: ["A4 - - - - - C5 - B4 - A4 - E4 - - -", "F4 - - - - - A4 - G4 - F4 - C4 - - -", "G4 - - - - - C5 - B4 - C5 - D5 - - -", "B4 - - - - - D5 - C5 - B4 - G4 - - -",
          "A4 - - - - - C5 - B4 - A4 - E5 - - -", "C5 - - - A4 - - - F4 - - - A4 - C5 -", "D5 - - - F5 - - - E5 - D5 - A4 - - -", "B4 - - - G#4 - - - B4 - - - E5 - D5 -"],
        palma: ["................", "................", "................", "................", "....x.......x..."],
        ropot: [..."1234567"].map(() => "................").concat("........x.x.xxxX") },
      B: { acorduri: "Am F C G Am F Dm E", perna: true, toba: ["X...X...X...X..."], palma: ["....X.......X..."], talger: ["ooxoooxoooxoooxo"],
        talgerDeschis: ["..x...x...x...x."], bas: ["0 . 0 0 12 . 0 0 0 . 0 0 12 . 7 0"], ciupit: ["0.1.2.3.2.1.2.3."], sclipire: ["3...2.3...1.3..2"],
        solo: ["E5 - - C5 - - A4 - B4 - C5 - - - D5 -", "C5 - - A4 - - F4 - A4 - C5 - - - - -",
          "E5 - - C5 - - G4 - C5 - D5 - - - E5 -", "D5 - - B4 - - G4 - B4 - D5 - - - - -",
          "E5 - - C5 - - A4 - C5 - E5 - - - G5 -", "F5 - - E5 - - C5 - A4 - C5 - - - - -",
          "D5 - - F5 - - A5 - F5 - E5 - D5 - F5 -", "E5 - - - G#5 - - - B5 - - - G#5 - E5 -"] },
      C: { acorduri: "F G Am Am F G C E", perna: true, toba: ["X...X...X...X..."], palma: ["....X.......X...", "....X.......X..o"], talger: ["o.x.o.x.o.x.o.x."],
        bas: ["0 - 0 - 0 - 0 - 0 - 0 - 7 - 12 -"], ciupit: ["3.2.1.2.3.2.1.0.", "3.1.2.3.2.1.3.2."], sclipire: ["0123.123.123.231"],
        solo: ["C5 - A4 - C5 - F5 - - - E5 - C5 - - -", "D5 - B4 - D5 - G5 - - - F5 - D5 - - -", "E5 - C5 - E5 - A5 - - - G5 - E5 - - -", "E5 - - - - - - - . . . . E5 - G5 -",
          "A5 - F5 - A5 - - - G5 - F5 - C5 - - -", "B5 - G5 - B5 - - - A5 - G5 - D5 - - -", "G5 - E5 - G5 - - - E5 - C5 - G4 - - -", "G#4 - B4 - E5 - G#5 - B5 - - - - - - -"],
        ropot: [..."1234567"].map(() => "................").concat("............xxxX") },
      P: { acorduri: "F G Am E", perna: true, bas: ["0 - - - - - - - 0 - - - - - 7 -"], toba: ["X.......X......."], ciupit: ["0...1...2...3..."], sclipire: ["..3...3...3...3."], talger: ["..o...o...o...o."], ropot: ["................", "................", "................", "x...x...x.x.xxxX"],
        solo: ["A4 - - - - - - - C5 - - - - - - -", "B4 - - - - - - - D5 - - - - - - -", "C5 - - - - - - - E5 - - - - - - -", "E5 - - - G#5 - - - B5 - - - - - - -"] },
    },
    intro: "I", bucla: "A B C P B",
  },

  // Banda desenată din FlashGame: săltat, cu bas de funk și xilofon.
  flash: {
    bpm: 114, leagan: 0.3, volum: 0.22,
    acorduri: { C: ["C3", "E4 G4 Bb4 C5", ""], F: ["F2", "Eb4 F4 A4 C5", ""], G: ["G2", "D4 F4 G4 B4", ""] },
    mix: { toba: 0.5, palma: 1.8, ropot: 1.1, talger: 1.3, talgerDeschis: 0.9, bas: 0.34, lovitura: 0.68, xilofon: 0.36, clavinet: 1.5, fluier: 0.18 },
    trepte: { xilofon: 2, clavinet: 3, fluier: 4 },
    parti: {
      I: { acorduri: "C G", toba: ["X.....x.X.......", "X.....x.X.......",], palma: ["....X.......X...", "....X......xX.xX"], talger: ["x.xox.xox.xox.xo"],
        bas: ["0 . . 0 . . 3 4 . 7 . . 9 . 10 .", "0 . . 0 . . 3 4 . 7 . . 10 . 11 ."] },
      A: { acorduri: "C C F C F C G G", toba: ["X.....x.X.x.....", "X..x..x.X......."], palma: ["....X.......X...", "....X.......X..o"], talger: ["x.xox.xox.xox.xo"],
        bas: ["0 . . 0 . . 3 4 . 7 . . 9 . 10 ."], lovitura: ["..........x.....", "...x......x....."],
        clavinet: ["..x..x.x..x..x.x", "..x..x.x.xx.x.x."],
        xilofon: ["C5 . . G4 . . E4 . G4 . . . . . . .", ". . . . . . . . Bb4 . A4 . G4 . E4 .", "F4 . . A4 . . C5 . A4 . . . . . . .", ". . . . . . . . G4 . E4 . D4 . C4 .",
          "F4 . . A4 . . C5 . D5 . . . C5 . A4 .", "G4 . . . E4 . . . C4 . . . . . . .", "B4 . . G4 . . D4 . G4 . . . B4 . D5 .", "F5 . . D5 . . B4 . G4 . A4 . B4 . . ."],
        fluier: ["G5 - - - - - E5 - G5 - - - - - - -", "Bb5 - - - A5 - - - G5 - - - - - - -", "A5 - - - - - F5 - A5 - - - - - - -", "G5 - - - - - E5 - C5 - - - - - - -",
          "A5 - - - C6 - - - A5 - - - F5 - - -", "G5 - - - E5 - - - C5 - - - - - - -", "D5 - - - F5 - - - G5 - - - B5 - - -", "D6 - - - - - - - B5 - - - G5 - - -"],
        ropot: [..."1234567"].map(() => "................").concat("..........x.xxxX") },
      B: { acorduri: "C C F C F C G G", toba: ["X.....x.X.x.....", "X..x..x.X......."], palma: ["....X.......X...", "....X.......X..o"], talger: ["x.xox.xox.xox.xo"],
        talgerDeschis: ["..............x."], bas: ["0 . . 0 . . 3 4 . 7 . . 9 . 10 ."], lovitura: ["................", "...x............"],
        clavinet: ["..x..x.x..x..x.x", "..x..x.x.xx.x.x."],
        fluier: ["E5 - - - - - - - G5 - - - - - - -", "G5 - - - - - - - E5 - - - - - - -", "A5 - - - - - - - C6 - - - - - - -", "C6 - - - - - - - G5 - - - - - - -",
          "A5 - - - - - - - F5 - - - - - - -", "G5 - - - - - - - E5 - - - - - - -", "F5 - - - - - - - D5 - - - - - - -", "G5 - - - - - - - B5 - - - - - - -"],
        xilofon: ["G4 . A4 . C5 . . A4 . . G4 . E4 . . .", ". . . . E4 . G4 . A4 . G4 . E4 . C4 .", "A4 . C5 . D5 . . C5 . . A4 . F4 . . .", ". . . . E4 . G4 . A4 . C5 . A4 . G4 .",
          "C5 . . C5 . . D5 . C5 . A4 . F4 . A4 .", "G4 . . G4 . . A4 . G4 . E4 . C4 . E4 .", "D5 . . B4 . . G4 . A4 . B4 . D5 . F5 .", "E5 . D5 . B4 . G4 . . . G4 . B4 . D5 ."] },
      C: { acorduri: "C C C C", toba: ["X.......X......."], palma: ["....X..x....X..x", "....X.......X.xx"], talger: ["o.o.o.o.o.o.o.o."],
        bas: ["0 . . . . . . . . . . . 7 . 10 .", "12 . . . . . . . . . . . 7 . 10 ."], clavinet: ["..x...x...x...x."], lovitura: ["x...............", "x.....x........."],
        fluier: [". . . . . . . . G5 - - - E5 - - -", ". . . . . . . . Bb5 - - - G5 - - -", "C6 - - - - - - - - - - - - - - -", "Bb5 - A5 - G5 - E5 - C5 - - - - - - -"],
        xilofon: ["C5 . C5 . . . A4 . C5 . . . . . . .", "Eb5 . Eb5 . . . C5 . Eb5 . E5 . . . . .", "G5 . G5 . . . E5 . G5 . . . . . . .", "A5 . G5 . E5 . C5 . A4 . G4 . E4 . G4 ."] },
    },
    intro: "I", bucla: "A B C B",
  },

  // Cutia muzicală a albumului: liniștită, fără tobe.
  puzzle: {
    bpm: 84, leagan: 0, volum: 0.27,
    acorduri: {
      C: ["C3", "G3 C4 E4", "C5 E5 G5 C6"], Am: ["A2", "A3 C4 E4", "A4 C5 E5 A5"], F: ["F2", "A3 C4 F4", "A4 C5 F5 A5"],
      G: ["G2", "G3 B3 D4", "B4 D5 G5 B5"], Em: ["E2", "G3 B3 E4", "B4 E5 G5 B5"], Dm: ["D3", "A3 D4 F4", "A4 D5 F5 A5"],
    },
    mix: { perna: 0.42, clopotel: 0.34 },
    parti: {
      A: { acorduri: "C Am F G C Em F G", perna: true, arpClopotel: ["0...2...1...3...", "0...2...3...1..."],
        clopotel: ["E6 - - - - - - - G5 - - - - - - -", "C6 - - - - - - - . . . . . . . .", "A5 - - - - - - - C6 - - - - - - -", "B5 - - - - - - - . . . . D6 - - -",
          "E6 - - - - - - - D6 - - - C6 - - -", "B5 - - - - - - - . . . . . . . .", "A5 - - - C6 - - - F6 - - - - - - -", "D6 - - - - - - - . . . . . . . ."] },
      B: { acorduri: "F G Em Am Dm G C C", perna: true, arpClopotel: ["0.1.2.3.2.1.2.1."],
        clopotel: ["C6 - - - - - - - A5 - - - - - - -", "D6 - - - - - - - . . . . . . . .", "E6 - - - - - - - B5 - - - - - - -", "C6 - - - - - - - . . . . . . . .",
          "F6 - - - E6 - - - D6 - - - - - - -", "B5 - - - D6 - - - G6 - - - - - - -", "E6 - - - - - - - . . . . . . . .", "C6 - - - - - - - . . . . . . . ."] },
    },
    intro: "", bucla: "A B",
  },
};

const VITEZA = { X: 1, x: 0.66, o: 0.34 };
const BATAI = ["toba", "palma", "ropot", "talger", "talgerDeschis"];

/* Textele unui cântec, făcute măsuri: la fiecare pas, ce se cântă. O singură dată. */
const desfacute = new Map();
function desface(nume) {
  if (desfacute.has(nume)) return desfacute.get(nume);
  const s = CANTECE[nume], note = {}; // note: instrumentul → toate notele lui, pentru copt
  const cere = (cine, ce) => { (note[cine] ||= new Set()).add(ce); return ce; };
  const acorduri = Object.fromEntries(Object.entries(s.acorduri).map(([n, [bas, tinut, arp]]) =>
    [n, { bas: numarul(bas), tinut: tinut.split(" ").map(numarul).join(), arp: arp ? arp.split(" ").map(numarul) : [] }]));
  const masuri = (parte) => {
    const p = s.parti[parte], ac = p.acorduri.split(" ");
    return ac.map((numeAc, b) => {
      const a = acorduri[numeAc], pasi = Array.from({ length: 16 }, () => []);
      const rand = (r) => r?.[b % r.length];
      for (const cine of BATAI) [...(rand(p[cine]) || "")].forEach((x, k) => { if (VITEZA[x]) pasi[k].push([cine, cere(cine, "0"), 1, VITEZA[x]]); });
      const cuTinute = (textul, cine, inNota) => textul?.split(" ").forEach((x, k, t) => {
        if (x === "." || x === "-") return;
        let cat = 1;
        while (t[k + cat] === "-") cat++;
        pasi[k].push([cine, cere(cine, String(inNota(x))), cat, 1]);
      });
      cuTinute(rand(p.bas), "bas", (x) => a.bas + Number(x));
      for (const cine of ["solo", "xilofon", "clopotel", "fluier"]) cuTinute(rand(p[cine]), cine, numarul);
      [...(rand(p.sclipire) || "")].forEach((x, k) => { if (x !== ".") pasi[k].push(["sclipire", cere("sclipire", String(a.arp[x] + 12)), 3, k % 4 ? 0.8 : 1]); });
      [...(rand(p.ciupit) || "")].forEach((x, k) => { if (x !== ".") pasi[k].push(["ciupit", cere("ciupit", String(a.arp[x])), 2, k % 4 ? 0.75 : 1]); });
      [...(rand(p.arpClopotel) || "")].forEach((x, k) => { if (x !== ".") pasi[k].push(["clopotel", cere("clopotel", String(a.arp[x])), 8, 0.5]); });
      [...(rand(p.lovitura) || "")].forEach((x, k) => { if (x !== ".") pasi[k].push(["lovitura", cere("lovitura", a.tinut), 3, 1]); });
      [...(rand(p.clavinet) || "")].forEach((x, k) => { if (x !== ".") pasi[k].push(["clavinet", cere("clavinet", a.tinut), 1, k % 4 === 2 ? 1 : 0.75]); });
      if (p.perna) pasi[0].push(["perna", cere("perna", a.tinut), 16, 1]);
      return pasi;
    });
  };
  const toate = (lista) => lista.split(" ").filter(Boolean).flatMap(masuri);
  const intro = toate(s.intro), d = { masuri: [...intro, ...toate(s.bucla)], bucla: intro.length, note };
  desfacute.set(nume, d);
  return d;
}

/** Coace instrumentele unui cântec. Se poate chema dinainte: nu se aude nimic. */
const coapte = new Map();
export function coace(nume) {
  if (!coapte.has(nume)) {
    const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const toate = Object.entries(desface(nume).note).map(async ([cine, lista]) => {
      const { loc, fa } = INSTRUMENTE[cine], note = [...lista];
      const c = new Ctx(1, Math.ceil(note.length * loc * RATA), RATA);
      note.forEach((n, i) => fa(c, c.destination, i * loc, n.includes(",") ? n.split(",").map(Number) : Number(n)));
      return [cine, { sunet: await c.startRendering(), loc, unde: new Map(note.map((n, i) => [n, i])) }];
    });
    coapte.set(nume, Promise.all(toate).then(Object.fromEntries).catch((e) => { coapte.delete(nume); throw e; }));
  }
  return coapte.get(nume);
}

/* Cântecul, legat de un context: `pas(t)` pune pasul următor la momentul t. */
function asaza(c, nume, instrumente, spre, { doar = null, treapta = 1 } = {}) {
  const s = CANTECE[nume], { masuri, bucla } = desface(nume), durata = 60 / s.bpm / 4;
  const la = c.createGain();
  la.gain.value = s.volum;
  la.connect(spre);
  // La fiecare bătaie de tobă, basul și acordurile se trag puțin înapoi: de aici vine „pompa”.
  const pompa = c.createGain();
  pompa.connect(la);
  const ecou = c.createDelay(1), inapoi = c.createGain(), moale = c.createBiquadFilter();
  ecou.delayTime.value = durata * 3;
  inapoi.gain.value = 0.36;
  moale.type = "lowpass"; moale.frequency.value = 2400;
  ecou.connect(moale).connect(la);
  moale.connect(inapoi).connect(ecou);
  const tariaLui = (cine, tr) => ((s.trepte?.[cine] ?? 1) <= tr ? s.mix[cine] ?? 0.4 : 0); // cât de tare, la treapta aceasta
  const randuri = Object.fromEntries(Object.keys(instrumente).map((cine) => {
    const g = c.createGain();
    g.gain.value = tariaLui(cine, treapta);
    g.connect(["bas", "perna", "ciupit", "lovitura", "clavinet"].includes(cine) ? pompa : la);
    if (["ciupit", "solo", "xilofon", "clopotel", "sclipire", "fluier"].includes(cine)) {
      const trimis = c.createGain();
      trimis.gain.value = cine === "xilofon" ? 0.16 : 0.34;
      g.connect(trimis).connect(ecou);
    }
    return [cine, g];
  }));
  const canta = (cine, nota, t, cat, tare) => {
    if (doar ? !doar.includes(cine) : !tariaLui(cine, treapta)) return; // cele care tac nu costă nimic
    const { sunet, loc, unde } = instrumente[cine], n = c.createBufferSource(), g = c.createGain();
    const tine = BATAI.includes(cine) ? loc : Math.min(cat + 0.05, loc);
    n.buffer = sunet;
    g.gain.setValueAtTime(tare, t);
    g.gain.setValueAtTime(tare, t + tine - 0.045);
    g.gain.linearRampToValueAtTime(0, t + tine - 0.002);
    n.connect(g).connect(randuri[cine]);
    n.start(t, unde.get(nota) * loc, tine);
    n.onended = () => g.disconnect();
  };
  let m = 0, k = 0, batuta = 0;
  return {
    durata,
    /* Unde e în bătaie: cât a trecut din ea, de la 0 la 1. */
    ritm: () => ({ bpm: s.bpm, faza: ((((c.currentTime - batuta) * s.bpm) / 60) % 1 + 1) % 1 }),
    /* Intră câte un instrument, ori tac toate cele de sus, când se rupe șirul. */
    intensitate(n) {
      for (const [cine, g] of Object.entries(randuri)) if (tariaLui(cine, n) !== tariaLui(cine, treapta)) g.gain.setTargetAtTime(tariaLui(cine, n), c.currentTime, n > treapta ? 0.05 : 0.22);
      treapta = n;
    },
    pas(t) {
      const cand = t + (k % 2 ? s.leagan * durata : 0);
      if (k % 4 === 0) batuta = t;
      for (const [cine, nota, cat, tare] of masuri[m][k]) {
        canta(cine, nota, cand, cat * durata, tare * (0.94 + Math.random() * 0.12));
        if (cine === "toba") {
          pompa.gain.setValueAtTime(0.42, cand);
          pompa.gain.linearRampToValueAtTime(1, cand + durata * 2.6);
        }
      }
      k += 1;
      if (k === 16) { k = 0; m += 1; if (m === masuri.length) m = bucla; }
    },
  };
}

/** Pornește cântecul în contextul `c`, spre nodul `la`. Întoarce { opreste, intensitate(1–4), ritm() }. */
export async function porneste(c, nume, la, treapta = 1) {
  const cantec = asaza(c, nume, await coace(nume), la, { treapta });
  let urmeaza = c.currentTime + 0.1;
  const inainte = () => {
    if (urmeaza < c.currentTime) urmeaza = c.currentTime + 0.05; // pagina a stat pe loc o clipă
    while (urmeaza < c.currentTime + 0.5) { cantec.pas(urmeaza); urmeaza += cantec.durata; }
  };
  inainte();
  const tic = setInterval(inainte, 120);
  return { opreste: () => clearInterval(tic), intensitate: cantec.intensitate, ritm: cantec.ritm };
}

/** Pentru probe: cântecul, randat fără să se audă; `doar` = numai instrumentele acestea. */
export async function randeaza(nume, secunde, doar = null, treapta = 4) {
  const c = new OfflineAudioContext(2, secunde * RATA, RATA), cantec = asaza(c, nume, await coace(nume), c.destination, { doar, treapta });
  let t = 0.05;
  const pana = (s) => { while (t < s) { cantec.pas(t); t += cantec.durata; } };
  pana(2);
  for (let s = 1; s < secunde - 1; s++) c.suspend(s).then(() => { pana(s + 2); c.resume(); }); // din aproape în aproape, ca în joc
  return c.startRendering();
}
export const cateSecunde = (nume) => { const d = desface(nume); return { tot: d.masuri.length * 240 / CANTECE[nume].bpm, bucla: (d.masuri.length - d.bucla) * 240 / CANTECE[nume].bpm }; };
