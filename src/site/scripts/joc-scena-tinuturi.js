// =========================================================
// SCENA din VerbGame: ținuturile prin care trece drumul (câte patru verbe fiecare, în altă ordine la fiecare
// rundă), lumea fiecărui timp (numai după răspuns) și momentele de drum.
//
// Ținuturile sunt teren adevărat, întunecat, în culorile nopții; lumea timpului e altceva: o arătare de lumină,
// în culoarea timpului, care răsare din orizont după răspuns și se retrage la verbul următor. Așa nu se
// confundă: ce e pe drum în timpul întrebării nu spune nimic despre răspuns.
// =========================================================

/* Felurile munților (ca în joc-scena-gl.js): 0 creste ascuțite, 1 dealuri rotunde, 2 cristale, 3 orașul în ruine,
   4 insule care plutesc, 5 stânci în mare, 6 dune.
   pod: materialul podelei (0 sticla drumului, 1 nisip, 2 sticlă cu stele, 3 dale, 4 apă, 5 nori).
   munti: felurile, cu cât de des apar; nuanta: cum se colorează munții; inalt: cât de înalți;
   becuri: culoarea becurilor de pe margini; cratere: cât de des. */
export const TINUTURI = {
  start: { pod: 0, munti: [[0, 0.7], [1, 0.3]], nuanta: [1, 1, 1], inalt: 1, becuri: "#5ff2ff", cratere: 0 },
  dune: { pod: 1, munti: [[6, 0.78], [1, 0.22]], nuanta: [1.34, 1.02, 0.72], inalt: 0.6, becuri: "#ffb35c", cratere: 0.8 },
  cristal: { pod: 2, munti: [[2, 0.72], [0, 0.28]], nuanta: [1.06, 0.84, 1.34], inalt: 1, becuri: "#d78bff", cratere: 0.3 },
  ruine: { pod: 3, munti: [[3, 0.66], [0, 0.34]], nuanta: [0.82, 0.86, 1], inalt: 0.82, becuri: "#ffd27a", cratere: 0.2 },
  ocean: { pod: 4, munti: [[5, 0.86], [1, 0.14]], nuanta: [0.74, 0.96, 1.08], inalt: 0.42, becuri: "#7fe7ff", cratere: 0 },
  insule: { pod: 5, munti: [[4, 0.64], [1, 0.36]], nuanta: [0.92, 1.1, 0.95], inalt: 1, becuri: "#b6ff9a", cratere: 0 },
};
export const ORDINE = ["dune", "cristal", "ruine", "ocean", "insule"];

/* Lumea fiecărui timp, după răspuns: forma (ca în lumeaT din joc-scena-gl.js), culoarea ei, a luminilor ei. */
export const LUMI = {
  trecut: { fel: 1, c: "#9a6436", e: "#ffd9a0" },
  acum: { fel: 2, c: "#2c62c8", e: "#ffe3a0" },
  viitor: { fel: 3, c: "#178a7c", e: "#b8fff0" },
  poate: { fel: 4, c: "#7a4ac8", e: "#ffd0f4" },
  ordin: { fel: 5, c: "#7a1c26", e: "#ff9a3a" },
  fara: { fel: 6, c: "#3462c8", e: "#e2f4ff" },
};

/* Momentele de drum (câte trei pe rundă, fiecare cât un verb): podul peste prăpastie, canionul, tunelul de lumină. */
/* La ce verbe pot cădea (de la 0): nu la primul și nici la ultimul, nu când se schimbă ținutul (4, 8, 12, 16), nu la
   reperele rundei (poarta la 4, statuia la 9, stația la 14) și nici imediat după ele; la verbele de aur, deloc. */
export const LOC_MOMENTE = [1, 2, 3, 6, 7, 11, 13, 15, 17, 18];
