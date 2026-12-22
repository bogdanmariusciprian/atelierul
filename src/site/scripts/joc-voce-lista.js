// =========================================================
// VOCEA STRIGĂTELOR din FlashGame: ce strigăte se aud și rostite, și din ce fișier. Vocile le-a ales
// Marius, ascultându-le (22 dec. 2026): Chatterbox (MIT), după timbrele Kokoro (Apache 2.0) și vocea lui implicită.
// Cum și când se aud: joc-voce.js. Fișierele: /assets/voce/strigate/, MP3 mono, toate la −16 LUFS.
//
// UN FIȘIER NOU = UN RÂND AICI: [strigătul, exact cum e scris în joc-strigate-lista.js, numele
// fișierului, fără „.mp3”]. Numele: strigătul cu litere mici, cu „-” în loc de spații și semne,
// apoi litera vocii de pe pagina de ascultat („amazing-q”, „time-s-up-u”, „bravo-ro-c”).
// Același strigăt pe două rânduri = două voci: se alege una la întâmplare, niciodată aceeași de
// două ori la rând.
//
// Al treilea loc, când trebuie:
//   dupa  când începe vorba, în ms de la apariția strigătului, dacă balonul vine mai târziu decât
//         de obicei (U.balon(…, { d: 620 }): cuvântul se vede abia după întâmplare);
//   db    cu câți decibeli mai tare (+) ori mai încet (−) decât celelalte, dacă una iese din rând.
//
// Ordinea contează puțin: în ordinea asta se aduc, deci întâi cele care vin mai devreme într-o
// rundă (greșelile și primele trepte).
// =========================================================

// Vocile făcute cu vocile gata făcute din ZONOS3 (Jett, Wyatt, Lorenzo: literele Z, AA, RO-A, RO-C) au fost
// scoase pe 22 dec. 2026, până se lămurește licența lor: Zyphra a scris pe 24 nov. 2026 că probabil le va da
// licență necomercială (huggingface.co/Zyphra/ZONOS3-Mini/discussions/5). Fișierele sunt păstrate pe laptop
// (C:\Users\bogda\voce-joc\alese); se pun la loc cu un rând fiecare, dacă licența o permite.
export const VOCI = [
  ["Oops!", "oops-q"],
  ["Oops!", "oops-n"],
  ["So close!", "so-close-u"],
  ["Time's up!", "time-s-up-u"],
  ["Wow!", "wow-s"],
  ["Cool!", "cool-a"],
  ["Great!", "great-a"],
  ["Nailed it!", "nailed-it-u"],
  ["Amazing!", "amazing-q"],
  ["Amazing!", "amazing-a"],
  ["Awesome!", "awesome-a"],
  ["Unstoppable!", "unstoppable-u"],
  ["Mind-blowing!", "mind-blowing-j", { dupa: 780 }], // balonul vine după explozie, la 620 ms, și se citește pe la 770
];
