// =========================================================
// CALITATEA DESENULUI în jocuri: cât de fin se desenează mascotele și cerul, după cât duce aparatul.
//
// Mascotele se desenează de două ori mai fin decât punctele ecranului, apoi se micșorează: marginile
// subțiri (rama căștii, șuvițele, dungile de lumină de pe sticlă) ies netede, fără trepte.
//
// Cât timp e cineva care desenează, se măsoară cât durează fiecare cadru. Dacă aparatul pierde cadre
// (mișcarea nu mai e lină), desenul coboară o treaptă; dacă merge ușor multă vreme, urcă la loc, dar
// nu înapoi pe o treaptă de pe care tocmai a căzut. Treapta bună se ține minte pe aparat.
//
// Se uită și la mărirea paginii (Ctrl +, zoom 200%) ori la mutarea pe alt ecran: desenele se fac din
// nou, la noua densitate.
// =========================================================

/* `fin`: de câte ori mai fin decât ecranul, pe fiecare latură; `cer`: cât din densitatea ecranului are cerul. */
const TREPTE = [{ fin: 1, cer: 0.6 }, { fin: 1, cer: 0.8 }, { fin: 1.5, cer: 1 }, { fin: 2, cer: 1 }];
const SUS = TREPTE.length - 1, CHEIE = "joc:treapta";

/* Treapta ținută minte; nimic ținut minte: null (nu 0, cum ar ieși din Number(null)). */
const citeste = () => { try { const v = localStorage.getItem(CHEIE); if (v === null || v === "") return null; const x = Number(v); return Number.isInteger(x) && x >= 0 && x <= SUS ? x : null; } catch { return null; } };
const scrie = () => { try { localStorage.setItem(CHEIE, String(treapta)); } catch { /* fără loc */ } };
/* Pentru probe: o treaptă bătută în cuie (joc:treapta! = 0…3). */
const fixa = (() => { try { const x = localStorage.getItem(`${CHEIE}!`); return x === null ? null : Math.max(0, Math.min(SUS, Number(x) | 0)); } catch { return null; } })();

let treapta = fixa ?? citeste() ?? ((navigator.deviceMemory || 8) <= 2 ? 1 : SUS);
const ascultatori = new Set();
let raf = 0, ultim = 0, lista = [], suma = 0, rele = 0, bune = 0, linistePana = 0, urcatLa = 0;
const cazut = new Map(); // treapta → până când nu mai încearcă să urce pe ea

const anunta = () => ascultatori.forEach((f) => { try { f(); } catch (e) { console.warn("calitate:", e); } });
const schimba = (n) => {
  if (n === treapta) return;
  const acum = performance.now();
  if (n < treapta && acum - urcatLa < 20000) cazut.set(treapta, acum + 180000); // a urcat și n-a dus: o vreme, nu mai încearcă
  if (n > treapta) urcatLa = acum;
  treapta = n; rele = bune = 0; lista = []; suma = 0;
  linistePana = acum + 1500; // după schimbare, primele cadre sunt mai grele: nu se socotesc
  scrie(); anunta();
};

const masoara = (ms) => {
  raf = requestAnimationFrame(masoara);
  const dt = ultim ? ms - ultim : 0;
  ultim = ms;
  if (!dt || dt > 250 || document.hidden || ms < linistePana) return; // fila ascunsă, o pauză, o schimbare
  lista.push(dt); suma += dt;
  if (suma < 1000) return;
  const sortate = [...lista].sort((a, b) => a - b), pas = sortate[Math.floor(sortate.length * 0.1)]; // cât ține un cadru la ecranul ăsta
  const prag = Math.max(pas * 1.6, 1000 / 45), greu = lista.filter((x) => x > prag).length / lista.length;
  lista = []; suma = 0;
  if (fixa !== null) return;
  if (greu > 0.25) { bune = 0; if (++rele >= 2 && treapta > 0) schimba(treapta - 1); }
  else { rele = 0; if (greu < 0.04 && ++bune >= 8 && treapta < SUS && !((cazut.get(treapta + 1) || 0) > performance.now())) schimba(treapta + 1); }
};
const porneste = () => { if (!raf) { ultim = 0; raf = requestAnimationFrame(masoara); } };
const opreste = () => { cancelAnimationFrame(raf); raf = 0; };

/* Densitatea ecranului: se schimbă la mărirea paginii ori pe alt monitor. */
let dpr = window.devicePixelRatio || 1, mq = null;
const laDensitate = () => { dpr = window.devicePixelRatio || 1; urmareste(); anunta(); };
function urmareste() {
  try { mq = matchMedia(`(resolution: ${dpr}dppx)`); mq.addEventListener("change", laDensitate, { once: true }); } catch { /* browser vechi */ }
}
urmareste();

export const calitate = {
  /** De câte ori mai fin decât ecranul se desenează mascotele (1–2). */
  get fin() { return TREPTE[treapta].fin; },
  /** Cât din densitatea ecranului are cerul (0,6–1). */
  get cer() { return TREPTE[treapta].cer; },
  /** Densitatea ecranului (puncte pe pixel CSS), cu mărirea paginii cu tot. */
  get dpr() { return dpr; },
  get treapta() { return treapta; },
  /** `fn` e chemată la orice schimbare (treaptă, densitate). Întoarce funcția care o scoate. */
  asculta(fn) {
    ascultatori.add(fn); porneste();
    return () => { ascultatori.delete(fn); if (!ascultatori.size) opreste(); };
  },
};
