// =========================================================
// CURENTUL ELECTRIC: „zzz”-ul care se aude odată cu fulgerul din FlashGame (joc-sunet.js).
//
// Un arc electric la priză se aprinde de o sută de ori pe secundă, de fiecare dată altfel: de aici
// vine bâzâitul. Pârâitul vine din clipele în care se rupe și prinde la loc. Ca pe ecran, lovește de
// două ori: întâi varianta, apoi bateria, iar la sfârșit se stinge sughițând.
//
// Totul se socotește aici, o singură dată: nimic de descărcat.
// =========================================================
export const RATA = 44100;
const CAT = 0.95;                 // secunde
const LOVITURI = [0, 0.23];       // când lovește fulgerul (joc-flash.js, arataVerdictul)

/** Un „zzz”, ca șir de mostre între −1 și 1. `zar`: de unde ia întâmplarea, între 0 și 1. */
export function curentul(zar = Math.random) {
  const n = Math.round(RATA * CAT), d = new Float32Array(n);
  let faza = 1, stinge = 3, putere = 1, jos = 0, jos2 = 0, a = 0, b = 0, inainte = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATA, k = t < LOVITURI[1] ? t : t - LOVITURI[1];
    faza += (104 + 9 * Math.sin(t * 43) + 5 * Math.sin(t * 91)) / RATA;
    if (faza >= 1) { // arcul se aprinde din nou
      faza -= 1;
      stinge = 0.9 + zar() * 2.6;
      const sfarsit = Math.max(0, (t - 0.6) / (CAT - 0.6)); // spre sfârșit, tot mai multe sughițuri
      putere = k > 0.05 && zar() < 0.06 + sfarsit * 0.6 ? 0.05 + zar() * 0.15 : 0.6 + zar() * 0.4;
    }
    const scanteie = zar() < 0.03 ? (zar() * 2 - 1) * 2.6 : 0;
    let x = Math.exp(-faza * stinge) * putere * ((zar() * 2 - 1) * 0.8 + (1 - 2 * faza) * 2.8 + scanteie);
    // Sub 200 Hz ar huui, nu ar bâzâi; în jur de 3 kHz se aude „z”-ul.
    jos += (x - jos) * 0.03; x -= jos;
    jos2 += (x - jos2) * 0.03; x -= jos2;
    const f = 2 * Math.sin(Math.PI * (2300 + 2200 * Math.exp(-k * 9)) / RATA);
    a += f * b; b += f * (x - a - 0.8 * b);
    const prinde = Math.min(1, k / 0.0015) * (0.8 + 0.7 * Math.exp(-k * 10));
    const pleaca = t < 0.68 ? 1 : ((CAT - t) / (CAT - 0.68)) ** 1.4;
    const y = Math.tanh((x * 0.7 + b * 1.25) * 1.6 * prinde) * pleaca;
    inainte += (y - inainte) * 0.5; // fără șuierat peste 8 kHz
    d[i] = inainte;
  }
  return d;
}
