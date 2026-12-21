// =========================================================
// MESAJELE din FlashGame: aproape o mie, fiecare cu întâmplarea lui desenată și cu sunetul ei.
//
// TREI FELURI. Bucuria vine pe cinci trepte, după câte răspunsuri bune sunt la rând: la primul, o
// ștampilă ori un clopoțel; spre al zecelea, un stadion întreg. Supărarea e blândă: nimeni nu râde de
// cine a greșit. Ironia râde de întâmplare, nu de om, și vine mai des după câteva greșeli la rând, ca să
// mai destindă. Când trece timpul, vin numai cele despre timp (clepsidra, melcul, trenul plecat).
//
// UN MESAJ = [ce scrie, subiectul, replica]. Subiectul e întâmplarea (o minge care intră în coș, o vază
// care se sparge, un GPS care recalculează): joc-mesaje-bucurie.js (și -bucurie2, -bucurie3, pe trepte),
// -suparare.js, -suparare2.js, -ironie.js; lista lor, în joc-mesaje-lista.js. Fiecare subiect are tăria
// lui (`tarie`), potrivită cu urechea, ca toate să se audă cam la fel de tare pe aceeași treaptă. Un subiect
// poate avea mai multe feluri: „cos.dunk”. Culorile, drumul și ritmul vin dintr-un zar care pornește din
// mesaj: aceeași frază arată mereu la fel, iar două fraze cu același subiect, altfel. Replica e rândul
// mic de deasupra, când e.
//
// Strigătele vechi (joc-strigate-lista.js) rămân în joc, amestecate printre cele noi: vezi `alege`.
// =========================================================
import { amesteca } from "./joc-comun.js";
import { BUCURIE_S } from "./joc-mesaje-bucurie.js";
import { BUCURIE2_S } from "./joc-mesaje-bucurie2.js";
import { BUCURIE3_S } from "./joc-mesaje-bucurie3.js";
import { SUPARARE2_S } from "./joc-mesaje-suparare2.js";
import { SUPARARE_S } from "./joc-mesaje-suparare.js";
import { IRONIE_S } from "./joc-mesaje-ironie.js";
import { BUCURIE, SUPARARE, IRONIE } from "./joc-mesaje-lista.js";

export const SUBIECTE = { ...BUCURIE_S, ...BUCURIE2_S, ...BUCURIE3_S, ...SUPARARE_S, ...SUPARARE2_S, ...IRONIE_S };
{ // două subiecte cu același nume s-ar acoperi unul pe altul, fără zgomot
  const toate = [BUCURIE_S, BUCURIE2_S, BUCURIE3_S, SUPARARE_S, SUPARARE2_S, IRONIE_S].flatMap(Object.keys);
  if (toate.length !== Object.keys(SUBIECTE).length) console.warn("mesajele: subiecte cu același nume", toate.filter((k, i) => toate.indexOf(k) !== i));
}

/* Zarul unui mesaj: același text, aceleași numere. */
export function zarul(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Numai ce se potrivește lunii acesteia (sania și globul de zăpadă vin doar iarna). */
const luna = new Date().getMonth();
const acum = (l) => l.filter(([, cheie]) => { const s = SUBIECTE[cheie.split(".")[0]]; return s && (!s.luni || s.luni.includes(luna)); });
const PE_TREPTE = BUCURIE.map(acum);
const RELE = acum(SUPARARE), IRONICE = acum(IRONIE);
const despreTimp = (l) => l.filter(([, cheie]) => SUBIECTE[cheie.split(".")[0]].timp);
const faraTimp = (l) => l.filter(([, cheie]) => !SUBIECTE[cheie.split(".")[0]].timp);
const RELE_TIMP = despreTimp(RELE), IRONICE_TIMP = despreTimp(IRONICE);
const RELE_GRESIT = faraTimp(RELE), IRONICE_GRESIT = faraTimp(IRONICE); // un răspuns greșit nu e despre timp

/** Treapta bucuriei, după câte răspunsuri bune sunt la rând. */
export const treapta = (sir) => (sir <= 1 ? 1 : sir <= 3 ? 2 : sir <= 5 ? 3 : sir <= 8 ? 4 : 5);

/* Pungile: fiecare mesaj iese o dată, până se golește punga; niciodată același subiect de două ori la rând. */
const pungi = new Map();
let ultimul = "";
function dinPunga(cheie, lista) {
  if (!pungi.get(cheie)?.length) pungi.set(cheie, amesteca(lista));
  const l = pungi.get(cheie);
  let i = l.length - 1;
  while (i > 0 && l[i][1].split(".")[0] === ultimul) i--;
  const [m] = l.splice(i, 1);
  ultimul = m[1].split(".")[0];
  return m;
}

/** Rețeta unui mesaj, ca a unui strigăt: { cuvant, replica, k, rau, cat, scena, sunet, tarie, zar }. */
export function reteta([cuvant, cheie, replica], { k, rau }) {
  const [nume, fel = ""] = cheie.split("."), sub = SUBIECTE[nume], zar = zarul(cuvant + cheie);
  const p = { fel, k, rau, cuvant };
  p.v = sub.alege?.(zar, p) || {};
  return {
    cuvant, replica, k, rau, zar, subiect: nume,
    cat: Math.max(rau ? 1350 : 1080 + k * 130, typeof sub.cat === "function" ? sub.cat(p) : sub.cat || 0), // cât cere întâmplarea, dar cel puțin cât un strigăt
    scena: (U) => sub.scena(U, p),
    sunet: (F) => sub.sunet(F, p),
    tarie: typeof sub.tarie === "object" ? sub.tarie[fel] ?? sub.tarie[""] ?? 1 : sub.tarie ?? 1, // potriveala: un număr ori unul pe fiecare fel
  };
}

/** Mesajul următor, ori null: atunci vine unul dintre strigătele vechi. `greseli`: câte greșeli sunt
 *  la rând, cu tot cu aceasta. */
export function alege(fel, sir = 1, greseli = 1) {
  if (fel === "bun") {
    if (Math.random() < 0.16) return null;
    const t = treapta(sir);
    return PE_TREPTE[t - 1].length ? reteta(dinPunga(`b${t}`, PE_TREPTE[t - 1]), { k: Math.min(10, sir), rau: false }) : null;
  }
  if (fel === "gresit" || fel === "expirat") {
    if (Math.random() < 0.12) return null;
    const ironic = Math.random() < [0.14, 0.14, 0.32, 0.5][Math.min(3, greseli)];
    const [cheie, lista] = fel === "expirat" ? (ironic ? ["it", IRONICE_TIMP] : ["rt", RELE_TIMP]) : ironic ? ["i", IRONICE_GRESIT] : ["r", RELE_GRESIT];
    return lista.length ? reteta(dinPunga(cheie, lista), { k: 2, rau: true }) : null;
  }
  return null;
}
