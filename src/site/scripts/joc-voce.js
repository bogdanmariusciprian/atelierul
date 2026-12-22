// =========================================================
// VOCEA STRIGĂTELOR din FlashGame: unele strigăte se aud și rostite, de o voce înregistrată dinainte
// (modele deschise: Chatterbox, licență MIT, și ZONOS3, Apache 2.0), odată cu fanfara lor. Niciodată
// vocile browserului ori ale sistemului: numai fișierele din joc-voce-lista.js, cântate pe
// contextul audio al jocului (joc-sunet.js).
//
// CÂND. Vorba începe după ce cuvântul din balon se poate citi, nu înainte. Balonul intră în
// 330–620 ms, iar cuvântul se citește de pe la 110–170 ms (joc-strigate.js, INTRA: „pocneste” și
// „stampila” pe la 110–125, „umfla” pe la 150, „poticneste” pe la 165). La o greșeală ori la un
// anunț, vorba vine la 180 ms. La un răspuns bun, întâi trece „zzz”-ul fulgerului, care lovește la
// 0 și la 230 ms: vorba vine la 250, imediat după a doua lovitură. La „Nailed it!” și „Amazing!”,
// ale căror litere cad pe rând, vocea citește odată cu ele: fiecare literă se vede puțin înainte să
// se audă. Un balon care vine mai târziu își are ora lui în listă („dupa”, ca „Mind-blowing!”: 780).
// Vorba începe chiar atunci: liniștea de la începutul fișierului (cam 66 ms, lăsată de codarea
// MP3, alta în fiecare browser) se sare.
//
// CUM SE AUDE, ca la radio, când crainicul vorbește peste muzică: cât vorbește vocea, fanfara și
// „zzz”-ul se dau la o parte. Firul lor (joc-sunet.js) coboară lin cu 10 dB, începând cu 60 ms
// înaintea vorbei, și urcă la loc, tot lin, după ea; muzica stă jos până tace vocea. Măsurat în
// memorie, pe toate cele 13 fișiere, cu fanfara lor adevărată (și cu „zzz”-ul, la cele bune): vocea
// iese cu 8–24 dB peste fanfară, iar cât vorbește, suma nu trece de 0,76 (la 1 s-ar tăia; fără
// coborâre ajungea la 0,99). Vocea ascultă de „Sunet” (oprit = tace pe loc), nu și
// de „Muzică”: ține de strigăt, nu de muzică. Nici mișcarea mai puțină nu o oprește: e sunet, nu
// mișcare. Se poate opri din „Setări” („Vocea strigătelor”, ținută minte pe aparat: joc-ecran.js).
//
// CÂND SE ADUC. Nu odată cu jocul: după ce a început runda și este contextul audio, câte două
// deodată, când browserul n-are altceva de făcut. Cu economia de date pornită ori pe 2G, numai când
// e nevoie de ele. Un fișier care nu e gata când îi vine strigătul tace de data asta (nu se aude mai
// târziu), dar se aduce. Unul care lipsește ori nu se poate decoda: strigătul merge ca înainte, fără
// voce, cu un singur avertisment în consolă.
// =========================================================
import { VOCI } from "./joc-voce-lista.js";
import { legaVocea, contextulAudio } from "./joc-sunet.js";
import { vocePornita } from "./joc-ecran.js";

const AICI = "/assets/voce/strigate/";
export const DUPA = { bun: 250, altfel: 180 }; // ms de la pornirea fanfarei până la vorbă
const CASTIG = 0.8;                     // vocea; fișierele au toate −16 LUFS, cu vârful sub 0,89
const JOS = 10 ** (-10 / 20);           // firul fanfarei, cât vorbește vocea: −10 dB
const INAINTE = 0.06;                   // s: firul începe să coboare cu atât înaintea vorbei
const COBOARA = 0.02, URCA = 0.12;      // s: cât de repede coboară și urcă la loc (constante de timp)

/* Strigătul → vocile lui: [{ nume, dupa, db }]. */
const STRIGATE = new Map();
for (const [cuvant, nume, o = {}] of VOCI) {
  if (!STRIGATE.has(cuvant)) STRIGATE.set(cuvant, []);
  STRIGATE.get(cuvant).push({ nume, ...o });
}

/* Fișierele, după nume: { tampon, inceput, sfarsit } când e gata; { vine } cât se aduce; { lipsa,
   pana } dacă n-a mers (cel lipsă ori stricat nu se mai cere; după o cădere a netului, peste un minut). */
const fisiere = new Map();
const avertizate = new Set();
const ultima = new Map(); // strigătul → vocea de data trecută
let acum = null;          // vocea care se aude: { sursa, g, fir, pana }
let cerute = false;       // a început o rundă: vocile se pot aduce, până la ieșirea din joc
let aduse = 0, rand = 0;  // aducerea „din timp” care merge acum (0: niciuna); câte au fost

const gata = (nume) => !!fisiere.get(nume)?.tampon;

/* decodeAudioData cu funcții, nu cu promisiune: așa merge și pe Safari vechi. */
const decodeaza = (c, b) => new Promise((da, nu) => {
  const p = c.decodeAudioData(b, da, (e) => nu(e || new Error("nu se poate decoda")));
  p?.catch?.(() => {}); // același necaz vine și prin `nu`
});

/** Unde începe și unde se termină vorba într-un fișier decodat, în secunde: la început e liniștea lăsată
 *  de codarea MP3 (cam 66 ms), alta în fiecare browser. */
export function margini(t) {
  const d = t.getChannelData(0);
  let varf = 0;
  for (let i = 0; i < d.length; i++) varf = Math.max(varf, Math.abs(d[i]));
  const liniste = varf / 1000, vorba = varf / 180; // −60 dB și −45 dB față de vârf
  let i = 0, j = d.length - 1;
  while (i < j && Math.abs(d[i]) <= liniste) i++;
  while (j > i && Math.abs(d[j]) <= vorba) j--;
  return { inceput: Math.max(0, i / t.sampleRate - 0.003), sfarsit: (j + 1) / t.sampleRate };
}

/* Aduce și decodează un fișier. Promisiunea nu cade niciodată. */
function adu(c, nume) {
  const f = fisiere.get(nume);
  if (f?.tampon || f?.vine) return f.vine || Promise.resolve();
  if (f?.lipsa && performance.now() < f.pana) return Promise.resolve();
  const x = { incercari: f?.incercari || 0 };
  fisiere.set(nume, x);
  x.vine = fetch(`${AICI}${nume}.mp3`, { priority: "low" })
    .then((r) => {
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { definitiv: r.status === 404 || r.status === 410 });
      return r.arrayBuffer();
    })
    .then((b) => decodeaza(c, b)) // stricat ori pagina „/” dată de sw.js când pică netul: se mai încearcă
    .then((t) => { Object.assign(x, margini(t), { tampon: t }); })
    .catch((e) => {
      x.lipsa = true;
      x.incercari += 1;
      x.pana = e.definitiv || x.incercari >= 3 ? Infinity : performance.now() + 60000;
      if (!avertizate.has(nume)) { avertizate.add(nume); console.warn(`vocea: ${nume}.mp3 nu se poate folosi (${e.message || e.name || e}), strigătul rămâne fără voce`); }
    })
    .finally(() => { x.vine = null; });
  return x.vine;
}

const liber = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 150));

/* Le aduce pe toate, din timp, câte două deodată, când browserul are răgaz. */
function aduToate(c = contextulAudio()) {
  if (!cerute || aduse || !c || !vocePornita()) return;
  const con = navigator.connection;
  if (con?.saveData || /2g$/.test(con?.effectiveType || "")) return; // economie de date: numai la nevoie
  const eu = aduse = ++rand, coada = [...new Set(VOCI.map(([, nume]) => nume))];
  const urmatorul = () => {
    if (aduse !== eu) return;
    if (!cerute || !vocePornita()) { aduse = 0; return; } // oprită din „Setări”: restul nu se mai aduce
    const nume = coada.shift();
    if (nume) adu(c, nume).then(() => liber(urmatorul));
  };
  liber(urmatorul);
  liber(urmatorul);
}

/** La pornirea rundei (joc-flash.js), după ce s-a văzut prima întrebare: vocile încep să se aducă. */
export function pregatesteVocile() {
  cerute = true;
  aduToate();
}

/** Ieșirea din joc: vocea tace, iar cele rămase nu se mai aduc. */
export function opresteVocile() {
  taci();
  cerute = false;
  aduse = 0;
}

/** Pune vocea pe ceasul contextului: vorba începe la `cand` (s), iar firul fanfarei, `fir`, coboară
 *  cât ține ea. Întoarce { sursa, g, fir, pana }. Merge și într-un OfflineAudioContext (probele). */
export function rosteste(c, { tampon, inceput, sfarsit }, fir, cand, potriveala = 1) {
  const sursa = c.createBufferSource(), g = c.createGain(), pana = cand + sfarsit - inceput;
  sursa.buffer = tampon;
  g.gain.value = CASTIG * potriveala;
  sursa.connect(g).connect(c.destination);
  sursa.start(cand, inceput);
  if (fir) {
    const p = fir.gain, t = c.currentTime, jos = Math.max(t, cand - INAINTE);
    p.cancelScheduledValues(t); // numai curbe line (setTargetAtTime): pleacă de unde a rămas
    if (jos > t) p.setTargetAtTime(1, t, 0.03); // dacă tăcea o voce de dinainte: noua fanfară pornește întreagă
    p.setTargetAtTime(JOS, jos, COBOARA);
    p.setTargetAtTime(1, pana, URCA);
  }
  const x = { sursa, g, fir, pana };
  sursa.onended = () => { if (acum === x) acum = null; };
  return x;
}

/** Vocea strigătului `cuvant`, dacă are una, odată cu fanfara lui (joc-sunet.js). `fir`: firul
 *  fanfarei; `curent`: răspuns bun, cu „zzz”. Cea de dinainte tace. Întoarce câte secunde ține vorba
 *  de acum încolo; 0: nu vorbește. */
export function spune(c, cuvant, fir, curent) {
  try {
    taci();
    const voci = STRIGATE.get(cuvant);
    if (!voci || !cerute || !vocePornita()) return 0; // numai în runda de FlashGame
    aduToate(c);
    for (const v of voci) if (!gata(v.nume)) adu(c, v.nume); // de data asta tace, dar data viitoare e gata
    if (c.state !== "running") return 0; // un context oprit ar spune-o mai târziu, nu acum
    const toate = voci.filter((v) => gata(v.nume)), alese = toate.length > 1 ? toate.filter((v) => v.nume !== ultima.get(cuvant)) : toate;
    if (!alese.length) return 0;
    const v = alese[Math.floor(Math.random() * alese.length)];
    ultima.set(cuvant, v.nume);
    const cand = c.currentTime + 0.015 + (v.dupa ?? (curent ? DUPA.bun : DUPA.altfel)) / 1000; // 15 ms: ca fanfara
    acum = rosteste(c, fisiere.get(v.nume), fir, cand, 10 ** ((v.db || 0) / 20));
    return acum.pana - c.currentTime;
  } catch (e) { // strigătul merge mai departe, fără voce
    if (!avertizate.has("")) { avertizate.add(""); console.warn("vocea:", e.message); }
    return 0;
  }
}

/** Vocea tace pe loc, lin (fără pocnet), iar fanfara își revine: „Sunet” oprit, alt strigăt, ieșirea.
 *  `brusc`: fila s-a ascuns și joc-sunet.js oprește contextul chiar acum, cu tot sunetul; lină, vocea
 *  ar mai scăpa o fărâmă la întoarcere. */
export function taci(brusc = false) {
  const x = acum;
  acum = null;
  if (!x) return;
  try {
    const t = x.g.context.currentTime;
    if (x.fir) { x.fir.gain.cancelScheduledValues(t); x.fir.gain.setTargetAtTime(1, t, 0.05); }
    x.g.gain.cancelScheduledValues(t);
    x.g.gain.setTargetAtTime(0, t, 0.008);
    if (brusc) x.g.disconnect();
    x.sursa.stop(brusc ? t : t + 0.06);
  } catch { /* s-a oprit deja (Safari vechi nu primește a doua oprire) */ }
}

legaVocea({ spune, taci });
document.addEventListener("joc-voce", (e) => { if (e.detail?.pornita) aduToate(); else taci(); }); // din „Setări”
document.addEventListener("visibilitychange", () => { if (document.hidden) taci(true); }); // altfel ar spune-o la întoarcere
