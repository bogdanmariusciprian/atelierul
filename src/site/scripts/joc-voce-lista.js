// =========================================================
// VOCEA STRIGĂTELOR din FlashGame: ce strigăte se aud și rostite, și din ce fișier. Vocile le-a ales
// Marius, ascultându-le (22 dec. 2026): Chatterbox (MIT) și ZONOS3 (Apache 2.0), în engleză și câteva în română.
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

export const VOCI = [
  ["Oops!", "oops-q"],
  ["Oops!", "oops-n"],
  ["Oops!", "oops-z"],
  ["So close!", "so-close-u"],
  ["So close!", "so-close-z"],
  ["Time's up!", "time-s-up-u"],
  ["Time's up!", "time-s-up-z"],
  ["Time's up!", "time-s-up-aa"],
  ["Bravo!", "bravo-ro-c", { dupa: 320 }], // balonul se desface: cuvântul are toată înălțimea abia pe la 300 ms
  ["Super!", "super-ro-c"],
  ["Wow!", "wow-s"],
  ["Wow!", "wow-z"],
  ["Wow!", "wow-aa"],
  ["Nice!", "nice-z"],
  ["Cool!", "cool-a"],
  ["Cool!", "cool-z"],
  ["Cool!", "cool-aa"],
  ["Great!", "great-a"],
  ["Great!", "great-z"],
  ["Great!", "great-aa"],
  ["Nailed it!", "nailed-it-u"],
  ["Nailed it!", "nailed-it-z"],
  ["Nailed it!", "nailed-it-aa"],
  ["Amazing!", "amazing-q"],
  ["Amazing!", "amazing-a"],
  ["Amazing!", "amazing-z"],
  ["Amazing!", "amazing-aa"],
  ["Awesome!", "awesome-a"],
  ["Awesome!", "awesome-z"],
  ["Awesome!", "awesome-aa"],
  ["Unstoppable!", "unstoppable-u"],
  ["Unstoppable!", "unstoppable-aa"],
  ["De neoprit!", "de-neoprit-ro-a"],
  ["Mind-blowing!", "mind-blowing-j", { dupa: 780 }], // balonul vine după explozie, la 620 ms, și se citește pe la 770
  ["Mind-blowing!", "mind-blowing-z", { dupa: 780 }],
  ["Mind-blowing!", "mind-blowing-aa", { dupa: 780 }],
];
