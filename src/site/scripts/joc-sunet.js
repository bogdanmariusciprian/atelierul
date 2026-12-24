// =========================================================
// SUNETUL JOCURILOR: efectele scurte, când se aude muzica (cântecele: joc-muzica.js) și cele
// două butoane.
//
//   „Sunet” oprit = liniște deplină.
//   „Muzică” oprită = rămân numai efectele.
//
// Alegerile se țin minte pe dispozitiv și sunt aceleași la toate jocurile. Totul se face pe
// loc, din oscilatoare: nimic de descărcat (afară de vocea strigătelor din FlashGame, joc-voce.js).
// Fără sunet se joacă la fel.
// =========================================================
import { iaLocal, punLocal } from "../../shared/scripts/session.js";
import { curentul, RATA } from "./joc-curent.js";

const CHEIE = "joc:sunet"; // { sunet, muzica }
const S = { sunet: true, muzica: true };

let ctx = null;     // contextul audio: se face abia la prima apăsare, altfel browserul îl ține mut
let dorita = null;  // cântecul care ar trebui să se audă acum
let canta = null;   // cel care se aude: { nume, intra, loc, apa, opreste, intensitate }
let treapta = 1;    // câte instrumente: crește cu șirul de răspunsuri bune
let fir = null;     // pe aici trece strigătul (fanfara și „zzz”-ul): coboară cât vorbește vocea
let voce = null;    // vocea strigătelor (joc-voce.js), numai unde se leagă: la FlashGame
let tinePana = 0, tineJos = 1; // cât vorbește vocea, muzica stă jos (la tineJos) până la tinePana (ceasul contextului)

function contextul() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  ctx ||= new C();
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  return ctx;
}

/** Contextul audio, dacă e deja; nu-l face (fără o apăsare, browserul l-ar ține mut). */
export const contextulAudio = () => ctx;

// ---------- efectele ----------
/* Cele scurte, din câteva note. [felul undei ori „zgomot”, de la ce frecvență, până la care, când începe (s), cât ține (s), cât de tare] */
const EFECTE = {
  // VerbGame
  start: [["triangle", 330, 330, 0, 0.1, 0.17], ["triangle", 440, 440, 0.1, 0.1, 0.17], ["triangle", 660, 660, 0.2, 0.18, 0.17]],
  bun: [["triangle", 587, 587, 0, 0.09, 0.17], ["triangle", 880, 880, 0.08, 0.2, 0.17], ["sine", 1760, 1760, 0.08, 0.14, 0.05]],
  rau: [["sawtooth", 196, 185, 0, 0.16, 0.08], ["sawtooth", 131, 116, 0.13, 0.3, 0.08]],
  cadere: [["sawtooth", 196, 185, 0, 0.16, 0.08], ["triangle", 392, 49, 0.12, 0.95, 0.15], ["zgomot", 900, 120, 0.1, 0.9, 0.06]],
  aur: [["triangle", 784, 784, 0, 0.09, 0.17], ["triangle", 988, 988, 0.09, 0.09, 0.17], ["triangle", 1175, 1175, 0.18, 0.09, 0.17], ["triangle", 1568, 1568, 0.27, 0.34, 0.17], ["sine", 3136, 3136, 0.27, 0.3, 0.04]],
  treapta: [["triangle", 523, 523, 0, 0.07, 0.16], ["triangle", 659, 659, 0.06, 0.07, 0.16], ["triangle", 784, 784, 0.12, 0.07, 0.16], ["triangle", 1047, 1047, 0.18, 0.24, 0.17], ["zgomot", 900, 5200, 0, 0.3, 0.05]],
  tic: [["triangle", 1250, 1250, 0, 0.045, 0.15]],
  coleg: [["sine", 784, 784, 0, 0.07, 0.09], ["sine", 1175, 1175, 0.06, 0.13, 0.09]], // „Cu colegii”: un coleg a răspuns
  capat: [["triangle", 523, 523, 0, 0.12, 0.17], ["triangle", 659, 659, 0.12, 0.12, 0.17], ["triangle", 784, 784, 0.24, 0.12, 0.17], ["triangle", 1047, 1047, 0.36, 0.42, 0.18], ["triangle", 659, 659, 0.36, 0.42, 0.09]],
  pierdut: [["triangle", 392, 392, 0, 0.18, 0.16], ["triangle", 330, 330, 0.18, 0.18, 0.16], ["triangle", 262, 247, 0.36, 0.4, 0.16]],
  // FlashGame; răspunsurile lui sună din joc-fanfare.js
  pornit: [["sawtooth", 220, 1320, 0, 0.26, 0.06], ["zgomot", 400, 4800, 0, 0.28, 0.1], ["square", 1320, 1320, 0.26, 0.12, 0.05]],
  fanfara: [["sawtooth", 523, 523, 0, 0.11, 0.07], ["sawtooth", 523, 523, 0.13, 0.06, 0.07], ["sawtooth", 659, 659, 0.2, 0.11, 0.07], ["sawtooth", 784, 784, 0.34, 0.5, 0.07], ["sawtooth", 523, 523, 0.34, 0.5, 0.05], ["zgomot", 5200, 5200, 0.34, 0.4, 0.07]],
  // Timpul rămas se face puncte, intră în rezervor, iar rezervorul se umple
  timp: [["sine", 1319, 1319, 0, 0.07, 0.06], ["sine", 1760, 1760, 0.05, 0.07, 0.06], ["sine", 2349, 2349, 0.1, 0.07, 0.06], ["sine", 3136, 3136, 0.15, 0.16, 0.05], ["zgomot", 3000, 9000, 0, 0.24, 0.02]],
  umple: [["sine", 330, 990, 0, 0.7, 0.07], ["zgomot", 700, 3600, 0, 0.75, 0.04]],
  plin: [["triangle", 784, 784, 0, 0.1, 0.15], ["triangle", 1047, 1047, 0.08, 0.1, 0.15], ["triangle", 1319, 1319, 0.16, 0.1, 0.15], ["triangle", 2093, 2093, 0.24, 0.5, 0.14], ["sine", 3136, 3136, 0.3, 0.6, 0.05], ["zgomot", 2000, 9000, 0.2, 0.5, 0.05]],
  // puterile (0155): una nouă, 50:50, timpul care îngheață și se topește, scutul care apără
  putere: [["triangle", 659, 659, 0, 0.08, 0.14], ["triangle", 988, 988, 0.07, 0.08, 0.14], ["triangle", 1319, 1319, 0.14, 0.08, 0.14], ["sine", 1976, 2637, 0.2, 0.36, 0.08], ["zgomot", 4000, 9000, 0.18, 0.4, 0.04]],
  jumatate: [["sawtooth", 1400, 260, 0, 0.17, 0.05], ["zgomot", 6000, 700, 0, 0.2, 0.06], ["sawtooth", 1250, 230, 0.17, 0.17, 0.05], ["zgomot", 6000, 700, 0.17, 0.2, 0.06]],
  ingheata: [["sine", 2637, 2637, 0, 0.5, 0.06], ["sine", 3520, 3520, 0.06, 0.45, 0.05], ["sine", 1760, 1760, 0.12, 0.7, 0.06], ["zgomot", 7000, 2600, 0, 0.55, 0.05], ["triangle", 880, 440, 0.05, 0.4, 0.05]],
  dezgheata: [["sine", 1200, 1800, 0, 0.08, 0.06], ["sine", 900, 1400, 0.14, 0.08, 0.05], ["sine", 700, 1100, 0.28, 0.1, 0.05], ["zgomot", 1500, 600, 0, 0.35, 0.03]],
  scut: [["square", 660, 640, 0, 0.12, 0.05], ["triangle", 1320, 1300, 0, 0.55, 0.08], ["sine", 2640, 2600, 0.02, 0.65, 0.04], ["zgomot", 5000, 2000, 0, 0.25, 0.06]],
  // Albumul: piesa cade la locul ei, vine una nouă, imaginea e gata
  clic: [["zgomot", 2600, 1800, 0, 0.03, 0.24], ["sine", 420, 300, 0, 0.07, 0.2], ["sine", 1568, 1568, 0.05, 0.3, 0.07], ["sine", 2349, 2349, 0.11, 0.36, 0.05]],
  piesa: [["sine", 784, 784, 0, 0.16, 0.12], ["sine", 988, 988, 0.1, 0.16, 0.12], ["sine", 1319, 1319, 0.2, 0.2, 0.12], ["sine", 1976, 1976, 0.32, 0.6, 0.1], ["zgomot", 2400, 9000, 0, 0.6, 0.05]],
  gata: [["sine", 523, 523, 0, 0.9, 0.1], ["sine", 659, 659, 0.12, 0.9, 0.1], ["sine", 784, 784, 0.24, 0.9, 0.1], ["sine", 1047, 1047, 0.36, 1.1, 0.11], ["sine", 1319, 1319, 0.5, 1.2, 0.09], ["sine", 2093, 2093, 0.66, 1.2, 0.06], ["zgomot", 1800, 9000, 0.3, 1.1, 0.05]],
};

/* Trei feluri de „zzz”, ca fulgerele să nu sune la fel. */
let arcuri = null;
const faArcuri = () => (arcuri ||= Array.from({ length: 3 }, () => curentul()));
function bazaie(c, tare, scurt = false, la = c.destination) {
  const d = faArcuri()[Math.floor(Math.random() * 3)], b = c.createBuffer(1, d.length, RATA), s = c.createBufferSource(), g = c.createGain();
  b.copyToChannel(d, 0);
  s.buffer = b;
  s.playbackRate.value = 0.95 + Math.random() * 0.12;
  g.gain.value = tare;
  if (scurt) g.gain.setTargetAtTime(tare * 0.3, c.currentTime + 0.3, 0.09); // fanfara vine peste el
  s.connect(g).connect(la);
  s.start();
}

let zgomot = null;
function suna(c, [tip, de, la, cand, cat, tare], urca) {
  const t = c.currentTime + cand, g = c.createGain();
  let sursa;
  if (tip === "zgomot") {
    if (!zgomot) {
      zgomot = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate);
      const d = zgomot.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    sursa = c.createBufferSource();
    sursa.buffer = zgomot;
    const f = c.createBiquadFilter();
    f.type = "bandpass"; f.Q.value = 0.9;
    f.frequency.setValueAtTime(de, t);
    f.frequency.exponentialRampToValueAtTime(la, t + cat);
    sursa.connect(f).connect(g);
  } else {
    sursa = c.createOscillator();
    sursa.type = tip;
    sursa.frequency.setValueAtTime(de * urca, t);
    if (la !== de) sursa.frequency.exponentialRampToValueAtTime(la * urca, t + cat);
    sursa.connect(g);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(tare, t + Math.min(0.012, cat / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + cat);
  g.connect(c.destination);
  sursa.start(t);
  sursa.stop(t + cat + 0.02);
}

/** Un efect scurt. `urca`: cu câte semitonuri mai sus, la șirul de răspunsuri bune. */
export function efect(ce, urca = 0) {
  if (!S.sunet) return;
  try {
    const c = contextul();
    if (!c) return;
    const k = 2 ** (Math.min(urca, 12) / 12);
    EFECTE[ce].forEach((x) => suna(c, x, k));
    faLoc(c, 0.5, 0.35);
  } catch { /* fără sunet se joacă la fel */ }
}

/* Muzica lasă loc o clipă: coboară până la `jos`, iar după `cat` secunde își revine. */
function faLoc(c, jos, cat) {
  if (!canta) return;
  const v = canta.loc.gain, t = c.currentTime, tinut = t < tinePana; // un efect cât vorbește vocea n-o ridică
  v.cancelScheduledValues(t);
  v.setTargetAtTime(tinut ? Math.min(jos, tineJos) : jos, t, 0.015);
  v.setTargetAtTime(1, Math.max(t + cat, tinut ? tinePana : 0), 0.14);
}

/** Sunetul unui strigăt din FlashGame (joc-strigate.js). `curent`: întâi „zzz”-ul fulgerului. Cele cu
 *  voce (joc-voce.js) se și aud rostite: cât vorbește, fanfara se dă la o parte, iar muzica stă jos. */
export function fanfara({ sunet, k, tarie, cuvant }, curent = true) {
  if (!S.sunet) return;
  const c = contextul();
  if (!c) return;
  if (!fir) { fir = c.createGain(); fir.connect(c.destination); }
  const vorbeste = (cuvant && voce?.spune(c, cuvant, fir, curent)) || 0; // secunde, de acum
  if (curent) bazaie(c, 0.42, true, fir);
  tineJos = 0.35 - k * 0.02;
  tinePana = vorbeste ? c.currentTime + vorbeste + 0.05 : 0;
  faLoc(c, tineJos, Math.max(0.6 + k * 0.13, vorbeste + 0.05));
  import("./joc-fanfare.js").then((m) => m.canta(c, fir, sunet, k, tarie)).catch((e) => console.warn("fanfara:", e.message));
}

/** Vocea strigătelor (joc-voce.js) se leagă aici: o pornește fanfara, o oprește „Sunet”. */
export const legaVocea = (v) => { voce = v; };

export const sunetPornit = () => S.sunet;

// ---------- sunetul ținutului (VerbGame): foarte încet, sub muzică (joc-ambient.js) ----------
let ambDorit = null, amb = null; // amb: { nume, opreste }

/** Ținutul în care e drumul acum („dune”, „ocean”...); null = liniște. Merge cu muzica: cine o oprește
 *  rămâne numai cu efectele. */
export function ambient(nume) {
  ambDorit = nume;
  potrivesteAmbient();
}

async function potrivesteAmbient() {
  const vrea = S.sunet && S.muzica ? ambDorit : null;
  if ((amb?.nume ?? null) === vrea) return;
  amb?.opreste(); amb = null;
  const c = vrea && contextul();
  if (!c) return;
  const acesta = amb = { nume: vrea, opreste() {} };
  try {
    const x = (await import("./joc-ambient.js")).porneste(c, vrea, c.destination);
    if (amb !== acesta) return x?.opreste(); // între timp s-a schimbat ținutul ori s-a oprit sunetul
    if (x) acesta.opreste = () => x.opreste();
  } catch { if (amb === acesta) amb = null; }
}

// ---------- muzica ----------

/** Ce cântec să se audă de acum: „verb”, „flash”, „puzzle”; null = niciunul. Se cheamă de pe o
 *  apăsare: de acolo lasă browserul sunetul să pornească. */
export function muzica(nume) {
  dorita = nume;
  potriveste();
}

async function potriveste() {
  const vrea = S.sunet && S.muzica ? dorita : null;
  if ((canta?.nume ?? null) === vrea) return;
  if (canta) taci();
  const c = vrea && contextul();
  if (!c) return;
  const acesta = canta = { nume: vrea, intra: c.createGain(), loc: c.createGain(), apa: c.createBiquadFilter(), opreste() {}, intensitate() {}, ritm: () => null };
  acesta.intra.gain.value = 0;
  acesta.apa.type = "lowpass";
  acesta.apa.frequency.value = SUS;
  acesta.intra.connect(acesta.loc).connect(acesta.apa).connect(c.destination);
  try {
    const cantec = await (await import("./joc-muzica.js")).porneste(c, vrea, acesta.intra, treapta);
    if (canta !== acesta) return cantec.opreste(); // între timp s-a oprit ori s-a cerut altul
    Object.assign(acesta, cantec);
    acesta.intensitate(treapta);
    acesta.intra.gain.setTargetAtTime(1, c.currentTime, 0.2);
  } catch { if (canta === acesta) canta = null; }
}

/** Treapta muzicii, de la 1 la 4: la fiecare intră câte un instrument nou (joc-muzica.js). */
export function intensitate(n) {
  treapta = n;
  canta?.intensitate(n);
}

/** Cât de tare se aude muzica acum (0–1), ca mascota să „cânte” cu ea când dansează. Fără muzică, null. */
export function tarie() {
  if (!canta?.apa || ctx?.state !== "running") return null;
  if (!canta.analiza) { try { canta.analiza = ctx.createAnalyser(); canta.analiza.fftSize = 512; canta.apa.connect(canta.analiza); canta.esant = new Float32Array(512); } catch { return null; } }
  canta.analiza.getFloatTimeDomainData(canta.esant);
  let s = 0;
  for (const x of canta.esant) s += x * x;
  return Math.sqrt(s / canta.esant.length);
}

/** Bătaia muzicii de acum: { bpm, faza 0–1 }, ca mascota să danseze pe ea. Fără muzică, null. */
export const ritm = () => (canta && ctx?.state === "running" ? canta.ritm() : null);

const SUS = 20000; // filtrul deschis: se aude tot
/** Muzica se aude ca de sub apă, `ms` milisecunde: la încetinitor și cât stă timpul. */
export function subApa(ms) {
  if (!canta) return;
  const f = canta.apa.frequency, t = ctx.currentTime;
  f.cancelScheduledValues(t);
  f.setTargetAtTime(420, t, 0.05);
  f.setTargetAtTime(SUS, t + ms / 1000, 0.22);
}

/* Se stinge încet, nu deodată. */
function taci() {
  const { opreste, intra, apa } = canta, t = ctx.currentTime;
  canta = null;
  opreste();
  intra.gain.cancelScheduledValues(t);
  intra.gain.setValueAtTime(intra.gain.value, t);
  intra.gain.setTargetAtTime(0, t, 0.16);
  setTimeout(() => apa.disconnect(), 1300);
}

/* Cu fila în spate tace; când te întorci, merge mai departe de unde a rămas. */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) ctx?.suspend().catch(() => {});
  else if (canta) ctx.resume().catch(() => {});
});
/* Pe iPhone, un apel oprește sunetul până la următoarea atingere. */
document.addEventListener("pointerdown", () => { if (canta && ctx.state !== "running") ctx.resume().catch(() => {}); }, { passive: true });

// ---------- butoanele ----------

const SEMNE = {
  sunet: `<path d="M3.5 9.5v5H7l4.5 4v-13L7 9.5z" fill="currentColor"/><path class="joc-sunet__da" d="M15 9.2a4 4 0 0 1 0 5.6M17.7 6.5a7.8 7.8 0 0 1 0 11"/>`,
  muzica: `<path d="M9 17.5V6l10-2.2v11.5"/><circle cx="6.6" cy="17.5" r="2.4" fill="currentColor"/><circle cx="16.6" cy="15.3" r="2.4" fill="currentColor"/>`,
};
const stare = () => ({ sunet: S.sunet, muzica: S.sunet && S.muzica });
const TITLU = { sunet: ["Pornește sunetul", "Oprește tot sunetul"], muzica: ["Pornește muzica", "Oprește numai muzica"] };

/** Butoanele „Sunet” și „Muzică”. Merg oriunde sunt puse; jocul n-are nimic de legat.
 *  `dupa`: încă un buton în același rând (la jocuri, „Setări”, din joc-ecran.js). */
export const butoaneSunet = (dupa = "") => `<span class="joc-sunete" role="group" aria-label="${dupa ? "Sunetul și setările jocului" : "Sunetul jocului"}">${[["sunet", "Sunet"], ["muzica", "Muzică"]].map(([ce, nume]) => {
  const da = stare()[ce];
  return `<button type="button" class="joc-sunet" data-sunet="${ce}" aria-pressed="${da}" title="${TITLU[ce][+da]}"><svg viewBox="0 0 24 24" aria-hidden="true">${SEMNE[ce]}<path class="joc-sunet__nu" d="M4 4l16 16"/></svg><span>${nume}</span></button>`;
}).join("")}${dupa}</span>`;

document.addEventListener("click", (e) => {
  const ce = e.target.closest?.("[data-sunet]")?.dataset.sunet;
  if (!ce) return;
  if (ce === "sunet") S.sunet = !S.sunet;
  else if (S.sunet && S.muzica) S.muzica = false;
  else S.sunet = S.muzica = true; // cine cere muzică vrea și sunet
  if (!S.sunet) voce?.taci(); // vocea strigătului tace pe loc; „Muzică” n-o atinge
  punLocal(CHEIE, S);
  const acum = stare();
  document.querySelectorAll("[data-sunet]").forEach((b) => {
    b.setAttribute("aria-pressed", acum[b.dataset.sunet]);
    b.title = TITLU[b.dataset.sunet][+acum[b.dataset.sunet]];
  });
  efect("tic");
  potriveste();
  potrivesteAmbient();
});

function citesteAlegerile() {
  const t = iaLocal(CHEIE) || { sunet: iaLocal("verb:sunet", true) }; // cheia de dinaintea muzicii
  S.sunet = t.sunet !== false;
  S.muzica = t.muzica !== false;
}

/** Pe o apăsare: browserul lasă sunetul să se audă de acum încolo. „Cu colegii”, primul sunet vine abia odată cu
 *  runda, fără nicio apăsare pe aparatul acesta, deci se cere la intrarea în cameră (și la orice atingere din ea). */
export function deblocheazaSunetul() {
  if (ctx?.state === "running") return;
  citesteAlegerile();
  if (S.sunet) contextul();
}

/** La intrarea în joc: citește alegerile și pregătește instrumentele, ca muzica să pornească
 *  odată cu runda. `cuMuzica`: false unde nu cântă (telefonul din clasă: muzica se aude de pe tablă). */
export function pregatesteSunetul(nume, { cuMuzica = true } = {}) {
  citesteAlegerile();
  if (nume === "flash") setTimeout(() => { faArcuri(); import("./joc-fanfare.js").then((m) => m.coaceFanfarele()).catch(() => {}); }, 900);
  if (cuMuzica && S.sunet && S.muzica) setTimeout(() => import("./joc-muzica.js").then((m) => m.coace(nume)).catch(() => {}), 600);
}
