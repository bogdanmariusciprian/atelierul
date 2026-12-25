// =========================================================
// TOTUL PE UN ECRAN: cât ține runda, jocul încape pe ecran cu tot cu explicație, fără derulare,
// iar pagina nu se mișcă singură la nicio întrebare nouă.
//
// CUM. Cât ține runda, pagina e numai jocul (joc-incape.css): antetul, drumul paginii și subsolul se retrag, iar
// <main> are exact înălțimea ecranului. Când jocul e mai înalt decât ea, se strânge în trepte, până încape:
//   1. scena (golurile, mascota, verbul, foaia), prin --st, de la 0 la 1;
//   2. literele explicației, prin --ex, apoi (la FlashGame) puțin și ale întrebării, prin --qs;
//   3. pe ecranele foarte mici, litera întregii pagini (micsoreaza, din joc-ecran.js);
//   4. la urmă, iar explicația: oricât de mică e nevoie.
// Se ia cea mai mică strângere care ajunge. Treptele fiecărui joc sunt ale lui, iar ce face fiecare cu --st și cu
// --ex scrie în joc-incape.css.
//
// CA SCENA SĂ NU SALTE de la o întrebare la alta, strângerea scenei cerută de un răspuns bun se ține minte cât ține
// runda: întrebarea următoare pornește cu ea. La VerbGame, unul greșit, cu explicația lui lungă, o strânge mai tare
// numai pe el; la FlashGame și la „Cu colegii” se ține minte orice strângere (`tine`).
// =========================================================
import { ecran, micsoreaza } from "./joc-ecran.js";

/* De la `a` la `b`, în `n` pași (fără `a`). */
const pasi = (a, b, n) => Array.from({ length: n }, (_, i) => Math.round((a + ((b - a) * (i + 1)) / n) * 1000) / 1000);

/** Treptele, de la jocul în mărimea lui la cel mai strâns. `q`: literele întrebării (numai la FlashGame). */
export const treptele = ({ q = [1, 1] } = {}) => {
  const t = [{ st: 0, ex: 1, q: 1, lit: 1 }];
  const pune = (n, f) => { const u = t.at(-1); for (let i = 0; i < n; i++) t.push({ ...u, ...f(i) }); };
  const e1 = pasi(1, 0.88, 3), s1 = pasi(0, 0.3, 3), s2 = pasi(0.3, 1, 7);
  pune(3, (i) => ({ st: s1[i], ex: e1[i] }));
  pune(7, (i) => ({ st: s2[i] }));
  const e2 = pasi(0.88, 0.66, 8), q2 = pasi(1, q[0], 4);
  pune(8, (i) => ({ ex: e2[i] }));
  if (q[0] < 1) pune(4, (i) => ({ q: q2[i] }));
  const l3 = pasi(1, 0.62, 13), q3 = pasi(q[0], q[1], 13);
  pune(13, (i) => ({ lit: l3[i], q: q3[i] }));
  const e4 = pasi(0.66, 0.4, 9);
  pune(9, (i) => ({ ex: e4[i] }));
  return t;
};
/** Până aici se strânge numai scena: cât se ține minte de la un răspuns bun la întrebarea următoare. */
const SCENA = 10;

let acum = null;             // { joc, trepte, iese, mereu, i }: ce e pe ecran și pe ce treaptă
let tinut = { cat: "", i: 0 }; // strângerea ținută minte, pentru mărimea asta de ecran

const ecranul = () => `${innerWidth}x${innerHeight} ${document.documentElement.dataset.ecran || ""}`;

function pune({ joc, mereu }, t) {
  const strans = t.st > 0 && (mereu || (!ecran.lat && ecran.cheie !== "tableta")); // acelea își strâng scena singure (joc-ecran.css)
  joc.classList.toggle("is-strans", strans);
  joc.classList.toggle("is-plin", strans && t.st >= 1);     // scena nu mai are ce strânge: ce se spune de două ori rămâne o dată
  joc.classList.toggle("is-ingesuit", strans && t.lit < 0.7); // foarte puțin loc
  joc.classList.toggle("is-mic", t.st > 0);
  for (const [ce, val] of [["--st", t.st], ["--ex", t.ex], ["--qs", t.q], ["--lit", t.lit]]) {
    if (t.st > 0) joc.style.setProperty(ce, String(val)); else joc.style.removeProperty(ce);
  }
  micsoreaza(t.lit);
}

/* Încape: <main> nu trece de înălțimea ecranului (min-height, din joc-incape.css), iar la dispunerile din „Setări”,
   unde jocul are el însuși înălțimea ecranului, nimic nu iese din cutia lui (`iese`, a jocului). */
function incapeAcum({ joc, iese }) {
  const main = joc.closest("main");
  if (!main) return true;
  const loc = parseFloat(getComputedStyle(main).minHeight) || innerHeight;
  if (main.getBoundingClientRect().height > loc + 0.4) return false;
  return !iese?.(joc);
}

function potriveste(macar) {
  const { trepte } = acum, incape = (i) => { pune(acum, trepte[i]); return incapeAcum(acum); };
  let jos = macar, sus = trepte.length - 1;
  if (!incape(jos)) {
    // cea mai mică treaptă la care încape: se înjumătățește, nu se ia pe rând (cinci-șase măsurători, nu patruzeci)
    while (sus - jos > 1) { const m = (jos + sus) >> 1; if (incape(m)) sus = m; else jos = m; }
    jos = sus;
    incape(jos);
    // o treaptă poate strânge deodată mai mult decât trebuia (un rând de text dispare): ce loc a rămas îl iau întâi
    // literele întrebării și ale variantelor, apoi ale explicației
    if (jos >= SCENA && incapeAcum(acum)) {
      let t = { ...trepte[jos] };
      for (const [ce, pas] of [["q", 0.04], ["ex", 0.03]]) {
        let da = 0, nu = Math.floor((1 - t[ce]) / pas + 1e-6) + 1; // câți pași în sus încap: tot înjumătățind
        while (nu - da > 1) { const m = (da + nu) >> 1; pune(acum, { ...t, [ce]: t[ce] + m * pas }); if (incapeAcum(acum)) da = m; else nu = m; }
        t = { ...t, [ce]: t[ce] + da * pas };
      }
      pune(acum, t);
    }
  }
  acum.i = jos;
  document.body.classList.toggle("joc-incape", incapeAcum(acum));
}

/** Potrivește jocul pe ecran, după fiecare desen al rundei. Se cheamă imediat ce s-a schimbat ce scrie, înaintea
 *  efectelor care măsoară locuri de pe ecran.
 *  `fel`: „intrebare”, „bun” ori „gresit”; `trepte`: ale jocului (treptele); `iese(joc)`: iese ceva din cutia lui?;
 *  `tine`: felurile după care strângerea scenei se ține minte; `mereu`: scena se strânge la orice dispunere din „Setări”. */
export function incape(joc, { fel, trepte, iese = null, tine = ["bun"], mereu = false }) {
  if (!joc || !document.body.classList.contains("joc-pe-ecran")) return;
  const cat = ecranul();
  if (tinut.cat !== cat) tinut = { cat, i: 0 };
  const deAcum = acum?.joc === joc && fel !== "intrebare" ? acum.i : 0; // la verdict, scena nu crește la loc
  acum = { joc, trepte, iese, mereu, i: 0 };
  potriveste(Math.max(tinut.i, deAcum));
  if (tine.includes(fel)) tinut.i = Math.max(tinut.i, Math.min(SCENA, acum.i));
}

/** S-a schimbat ceva mic pe ecran (un buton a apărut ori a plecat): dacă nu mai încape, se strânge încă puțin. */
export const incapeIar = () => { if (acum?.joc.isConnected && !incapeAcum(acum)) potriveste(acum.i); };

/** Pe ecran nu mai e o întrebare: jocul își ia mărimea la loc. */
export function elibereaza() {
  if (acum?.joc.isConnected) pune(acum, acum.trepte[0]);
  document.body.classList.remove("joc-incape");
  acum = null;
  tinut = { cat: "", i: 0 };
  micsoreaza(1);
}

/* Ecranul s-a schimbat (telefonul întors, bara de adrese, altă dispunere din „Setări”) ori a venit litera jocului. */
let cerut = 0, lat = 0, sarit = false;
const dinNou = (ev) => {
  if (!acum || cerut) return;
  // tastatura telefonului (la completare) ia din înălțime numai cât scrii: jocul nu se micșorează sub deget
  if (ev?.type === "resize" && innerWidth === lat && matchMedia("(pointer: coarse)").matches && document.activeElement?.matches?.("input")) { sarit = true; return; }
  sarit = false;
  cerut = requestAnimationFrame(() => {
    cerut = 0;
    if (!acum?.joc.isConnected) return;
    lat = innerWidth;
    const cat = ecranul();
    if (tinut.cat !== cat) tinut = { cat, i: 0 };
    potriveste(tinut.i);
  });
};
if (typeof document !== "undefined") {
  addEventListener("resize", dinNou);
  document.addEventListener("joc-ecran", dinNou);
  document.addEventListener("focusout", () => { if (sarit) dinNou(); }); // s-a terminat de scris
  document.fonts?.addEventListener?.("loadingdone", dinNou);
}

/** Cât ține runda, ecranul e al jocului. `da`: antetul site-ului se retrage (jocuri.css); `plin`: și restul paginii, iar
 *  <main> ia tot ecranul (joc-incape.css). */
export function inRunda(da, plin = da) {
  document.body.classList.toggle("joc-in-runda", da);
  document.body.classList.toggle("joc-pe-ecran", plin);
  lat = innerWidth;
  if (!plin) elibereaza();
}
