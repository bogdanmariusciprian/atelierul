// =========================================================
// ETICHETA DE DEASUPRA ÎNTREBĂRII, la FlashGame: de unul singur (joc-flash.js) și „Cu colegii” (joc-camera-flash.js).
//
// Stă în fișierul ei cu un motiv: în primele minute după publicare, un elev poate avea joc-flash-simt.js vechi lângă
// joc-flash.js nou, iar un import care nu se găsește în cel vechi ar opri tot jocul. Un fișier nou nu poate fi vechi.
// =========================================================

/** Eticheta de deasupra întrebării: titlul și autorul operei („„Moara cu noroc”, de Ioan Slavici”; de la bază, care lasă la o
 *  parte ce ar spune răspunsul: _flash_opera, 0168) ori, la celelalte, numai domeniul. `opera` goală: nicio etichetă.
 *  Tema întreagă („Ghiță și Lică își măsoară puterile”) putea spune răspunsul. La fel genul unui text de gimnaziu: narativul,
 *  liricul și dramaticul au aceeași etichetă, care nu spune nici că textul e literar („Din ce fel de text face parte…?”). */
const ETICHETE = {
  gramatica: "Gramatică", narativ: "Teorie literară", liric: "Teorie literară", dramatic: "Teorie literară", nonliterar: "Textul nonliterar", redactare: "Redactare",
  opere: "Opere literare", interpretari: "Opere literare", critica: "Critică literară", teorie: "Teorie literară", subiect1a: "Subiectul I A",
  argumentativ: "Textul argumentativ", corectare: "Comunicare",
};
export const eticheta = (q) => q.opera ?? ETICHETE[q.domeniu] ?? "";
