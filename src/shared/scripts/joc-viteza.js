// =========================================================
// PUNCTELE PENTRU TIMPUL RĂMAS și rezervorul pe care îl umplu (migrarea 0154).
//
// Le socotește serverul pentru rundele din cont; regula de aici e aceeași (_joc_viteza, _rezervor), ca
// jocul să le poată arăta și fără cont. Aici stă și anunțul „întrebarea e pe ecran”, cu care serverul
// măsoară și el timpul.
//
// E un fișier aparte, nu o parte din jocuri-repo.js: o pagină care ține minte fișierele vechi ale
// jocurilor nu se încurcă în numele noi.
// =========================================================
import { supabase } from "./supabase-client.js";

/* Cel mult câte puncte aduce un răspuns bun și în cât timp se topesc, după cronometru (0 = fără). Aceeași
   regulă e în bază (_joc_viteza, 0154): cu cont de elev, hotărăște ea. */
const VITEZA = {
  flashgame: { 0: { max: 3, s: 30, special: 45 }, 45: { max: 5, s: 45, special: 70 }, 25: { max: 10, s: 25, special: 40 } },
  verbgame: { 0: { max: 5, s: 15 }, 30: { max: 10, s: 30 }, 15: { max: 20, s: 15 } },
};
/** Cât aduce un răspuns bun dat în `ms`. */
export function puncteViteza(joc, ceas, ms, special = false) {
  const v = VITEZA[joc][ceas];
  return Math.max(0, Math.round(v.max * (1 - ms / ((special ? v.special : v.s) * 1000))));
}
export const celMultViteza = (joc, ceas) => VITEZA[joc][ceas].max;

/** Cât încape în rezervor, la fiecare joc, și de la câte răspunsuri bune din zece intră o rundă în el. */
export const REZERVOR = { flashgame: 100, verbgame: 400 };
export const INTRA_DE_LA = 7;

/** Ce ar face cu rezervorul o rundă care nu se salvează (oaspete, profesor): ca la elev, pornind de la gol. */
export function rezervorDeProba(joc, viteza, corecte, total) {
  const din = REZERVOR[joc], intra = corecte * 10 >= total * INTRA_DE_LA;
  return { din, intra, inainte: 0, plus: intra ? viteza : 0, piese: intra ? Math.floor(viteza / din) : 0 };
}

/** Îi spune serverului că întrebarea `loc` (de la 1) tocmai a apărut pe ecran: măsoară și el timpul. Dacă nu
 *  ajunge, jocul merge înainte. */
export const anuntaIntrebarea = (runda, loc) =>
  supabase.rpc("joc_arat", { p_runda: runda, p_loc: loc }).then(({ error }) => { if (error) console.warn("anuntaIntrebarea:", error.message); }, () => {});
