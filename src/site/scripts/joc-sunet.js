// =========================================================
// SUNETUL JOCURILOR: efectele scurte, când se aude muzica (cântecele: joc-muzica.js) și cele
// două butoane.
//
//   „Sunet” oprit = liniște deplină.
//   „Muzică” oprită = rămân numai efectele.
//
// Alegerile se țin minte pe dispozitiv și sunt aceleași la toate jocurile. Totul se face pe
// loc, din oscilatoare: nimic de descărcat. Fără sunet se joacă la fel.
// =========================================================
import { iaLocal, punLocal } from "../../shared/scripts/session.js";
import { curentul, RATA } from "./joc-curent.js";

const CHEIE = "joc:sunet"; // { sunet, muzica }
const S = { sunet: true, muzica: true };

let ctx = null;     // contextul audio: se face abia la prima apăsare, altfel browserul îl ține mut
let dorita = null;  // cântecul care ar trebui să se audă acum
let canta = null;   // cel care se aude: { nume, intra, loc, opreste }

function contextul() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  ctx ||= new C();
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  return ctx;
}

// ---------- efectele ----------
/* [felul undei ori „zgomot”, de la ce frecvență, până la care, când începe (s), cât ține (s), cât de tare] */
const ZZZ = ["curent", 0, 0, 0, 0, 0.42]; // curentul electric al fulgerului: la orice răspuns bun din FlashGame
const EFECTE = {
  // VerbGame
  start: [["triangle", 330, 330, 0, 0.1, 0.17], ["triangle", 440, 440, 0.1, 0.1, 0.17], ["triangle", 660, 660, 0.2, 0.18, 0.17]],
  bun: [["triangle", 587, 587, 0, 0.09, 0.17], ["triangle", 880, 880, 0.08, 0.2, 0.17], ["sine", 1760, 1760, 0.08, 0.14, 0.05]],
  rau: [["sawtooth", 196, 185, 0, 0.16, 0.08], ["sawtooth", 131, 116, 0.13, 0.3, 0.08]],
  aur: [["triangle", 784, 784, 0, 0.09, 0.17], ["triangle", 988, 988, 0.09, 0.09, 0.17], ["triangle", 1175, 1175, 0.18, 0.09, 0.17], ["triangle", 1568, 1568, 0.27, 0.34, 0.17], ["sine", 3136, 3136, 0.27, 0.3, 0.04]],
  treapta: [["triangle", 523, 523, 0, 0.07, 0.16], ["triangle", 659, 659, 0.06, 0.07, 0.16], ["triangle", 784, 784, 0.12, 0.07, 0.16], ["triangle", 1047, 1047, 0.18, 0.24, 0.17], ["zgomot", 900, 5200, 0, 0.3, 0.05]],
  tic: [["triangle", 1250, 1250, 0, 0.045, 0.15]],
  capat: [["triangle", 523, 523, 0, 0.12, 0.17], ["triangle", 659, 659, 0.12, 0.12, 0.17], ["triangle", 784, 784, 0.24, 0.12, 0.17], ["triangle", 1047, 1047, 0.36, 0.42, 0.18], ["triangle", 659, 659, 0.36, 0.42, 0.09]],
  pierdut: [["triangle", 392, 392, 0, 0.18, 0.16], ["triangle", 330, 330, 0.18, 0.18, 0.16], ["triangle", 262, 247, 0.36, 0.4, 0.16]],
  // FlashGame: sunete de bandă desenată
  pornit: [["sawtooth", 220, 1320, 0, 0.26, 0.06], ["zgomot", 400, 4800, 0, 0.28, 0.1], ["square", 1320, 1320, 0.26, 0.12, 0.05]],
  zap: [ZZZ, ["sawtooth", 1900, 240, 0, 0.16, 0.07], ["square", 1047, 1047, 0.72, 0.08, 0.05], ["square", 1568, 1568, 0.8, 0.2, 0.05]],
  bum: [ZZZ, ["zgomot", 1400, 160, 0, 0.3, 0.26], ["sine", 170, 52, 0, 0.3, 0.3], ["square", 784, 784, 0.72, 0.08, 0.05], ["square", 1175, 1175, 0.8, 0.2, 0.05]],
  hat: [ZZZ, ["zgomot", 5200, 5200, 0, 0.03, 0.3], ["zgomot", 3600, 3600, 0.075, 0.04, 0.3], ["triangle", 1400, 280, 0.12, 0.42, 0.1], ["square", 880, 880, 0.72, 0.08, 0.05], ["square", 1319, 1319, 0.8, 0.2, 0.05]],
  of: [["triangle", 260, 92, 0, 0.42, 0.2], ["square", 130, 62, 0.02, 0.3, 0.05]],
  fanfara: [["sawtooth", 523, 523, 0, 0.11, 0.07], ["sawtooth", 523, 523, 0.13, 0.06, 0.07], ["sawtooth", 659, 659, 0.2, 0.11, 0.07], ["sawtooth", 784, 784, 0.34, 0.5, 0.07], ["sawtooth", 523, 523, 0.34, 0.5, 0.05], ["zgomot", 5200, 5200, 0.34, 0.4, 0.07]],
  // Albumul: piesa cade la locul ei, vine una nouă, imaginea e gata
  clic: [["zgomot", 2600, 1800, 0, 0.03, 0.24], ["sine", 420, 300, 0, 0.07, 0.2], ["sine", 1568, 1568, 0.05, 0.3, 0.07], ["sine", 2349, 2349, 0.11, 0.36, 0.05]],
  piesa: [["sine", 784, 784, 0, 0.16, 0.12], ["sine", 988, 988, 0.1, 0.16, 0.12], ["sine", 1319, 1319, 0.2, 0.2, 0.12], ["sine", 1976, 1976, 0.32, 0.6, 0.1], ["zgomot", 2400, 9000, 0, 0.6, 0.05]],
  gata: [["sine", 523, 523, 0, 0.9, 0.1], ["sine", 659, 659, 0.12, 0.9, 0.1], ["sine", 784, 784, 0.24, 0.9, 0.1], ["sine", 1047, 1047, 0.36, 1.1, 0.11], ["sine", 1319, 1319, 0.5, 1.2, 0.09], ["sine", 2093, 2093, 0.66, 1.2, 0.06], ["zgomot", 1800, 9000, 0.3, 1.1, 0.05]],
};

/* Trei feluri de „zzz”, ca fulgerele să nu sune la fel. */
let arcuri = null;
const faArcuri = () => (arcuri ||= Array.from({ length: 3 }, () => curentul()));
function bazaie(c, tare) {
  const d = faArcuri()[Math.floor(Math.random() * 3)], b = c.createBuffer(1, d.length, RATA), s = c.createBufferSource(), g = c.createGain();
  b.copyToChannel(d, 0);
  s.buffer = b;
  s.playbackRate.value = 0.95 + Math.random() * 0.12;
  g.gain.value = tare;
  s.connect(g).connect(c.destination);
  s.start();
}

let zgomot = null;
function suna(c, [tip, de, la, cand, cat, tare], urca) {
  if (tip === "curent") return bazaie(c, tare);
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
    if (canta) { // muzica îi lasă loc o clipă
      const v = canta.loc.gain, t = c.currentTime, lung = EFECTE[ce].includes(ZZZ);
      v.cancelScheduledValues(t);
      v.setTargetAtTime(lung ? 0.35 : 0.5, t, 0.015);
      v.setTargetAtTime(1, t + (lung ? 0.7 : 0.35), 0.14);
    }
  } catch { /* fără sunet se joacă la fel */ }
}

export const sunetPornit = () => S.sunet;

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
  const acesta = canta = { nume: vrea, intra: c.createGain(), loc: c.createGain(), opreste() {} };
  acesta.intra.gain.value = 0;
  acesta.intra.connect(acesta.loc).connect(c.destination);
  try {
    const opreste = await (await import("./joc-muzica.js")).porneste(c, vrea, acesta.intra);
    if (canta !== acesta) return opreste(); // între timp s-a oprit ori s-a cerut altul
    acesta.opreste = opreste;
    acesta.intra.gain.setTargetAtTime(1, c.currentTime, 0.2);
  } catch { if (canta === acesta) canta = null; }
}

/* Se stinge încet, nu deodată. */
function taci() {
  const { opreste, intra, loc } = canta, t = ctx.currentTime;
  canta = null;
  opreste();
  intra.gain.cancelScheduledValues(t);
  intra.gain.setValueAtTime(intra.gain.value, t);
  intra.gain.setTargetAtTime(0, t, 0.16);
  setTimeout(() => loc.disconnect(), 1300);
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

/** Butoanele „Sunet” și „Muzică”. Merg oriunde sunt puse; jocul n-are nimic de legat. */
export const butoaneSunet = () => `<span class="joc-sunete" role="group" aria-label="Sunetul jocului">${[["sunet", "Sunet"], ["muzica", "Muzică"]].map(([ce, nume]) => {
  const da = stare()[ce];
  return `<button type="button" class="joc-sunet" data-sunet="${ce}" aria-pressed="${da}" title="${TITLU[ce][+da]}"><svg viewBox="0 0 24 24" aria-hidden="true">${SEMNE[ce]}<path class="joc-sunet__nu" d="M4 4l16 16"/></svg><span>${nume}</span></button>`;
}).join("")}</span>`;

document.addEventListener("click", (e) => {
  const ce = e.target.closest?.("[data-sunet]")?.dataset.sunet;
  if (!ce) return;
  if (ce === "sunet") S.sunet = !S.sunet;
  else if (S.sunet && S.muzica) S.muzica = false;
  else S.sunet = S.muzica = true; // cine cere muzică vrea și sunet
  punLocal(CHEIE, S);
  const acum = stare();
  document.querySelectorAll("[data-sunet]").forEach((b) => {
    b.setAttribute("aria-pressed", acum[b.dataset.sunet]);
    b.title = TITLU[b.dataset.sunet][+acum[b.dataset.sunet]];
  });
  efect("tic");
  potriveste();
});

/** La intrarea în joc: citește alegerile și pregătește instrumentele, ca muzica să pornească
 *  odată cu runda. */
export function pregatesteSunetul(nume) {
  const t = iaLocal(CHEIE) || { sunet: iaLocal("verb:sunet", true) }; // cheia de dinaintea muzicii
  S.sunet = t.sunet !== false;
  S.muzica = t.muzica !== false;
  if (nume === "flash") setTimeout(faArcuri, 900);
  if (S.sunet && S.muzica) setTimeout(() => import("./joc-muzica.js").then((m) => m.coace(nume)).catch(() => {}), 600);
}
