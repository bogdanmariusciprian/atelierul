// „Cum se joacă” (FlashGame): felurile de întrebări, bateria, puterile și borcanul, într-o fereastră. Ecranul de
// pornire rămâne astfel numai cu ce se alege (joc-flash.js). Stilurile: joc-flash.css, joc-flash-text.css.
import { esc } from "./joc-comun.js";
import { celMultViteza } from "../../shared/scripts/joc-viteza.js";
import { drumulHtml } from "./joc-rezervor.js";
import { piesePeRunda } from "../../shared/scripts/puzzle-repo.js";

/** `feluri`: [{ cheie, nume, scurt, desen }]; `ceas`: secundele alese; `cont`: rundele i se salvează. */
export function arataCum(main, { feluri, puncte, ceas, cont }) {
  const piese = ["o piesă", "două piese", "trei piese"], dlg = document.createElement("dialog");
  dlg.className = "fls fls-cum";
  dlg.setAttribute("aria-labelledby", "fls-cum-t");
  dlg.innerHTML = `<div class="fls-cum__in" tabindex="0">
      <h2 class="fls-titlu" id="fls-cum-t">Cum se joacă</h2>
      <p>O rundă are 10 întrebări. Fiecare răspuns bun încarcă bateria cu ${puncte}, iar după fiecare vezi și explicația.</p>
      <ul class="fls-feluri">${feluri.map((f) => `
        <li class="fls-feluri__${f.cheie}"><span class="fls-mini fls-mini--${f.cheie}" aria-hidden="true">${f.desen}</span><b>${esc(f.nume)}</b><small>${esc(f.scurt)}</small></li>`).join("")}</ul>
      <dl>
        <dt>Bateria plină</dt>
        <dd>O rundă fără nicio greșeală aduce piese pentru album: ${piese[piesePeRunda.flash(0) - 1]} fără cronometru, ${piese[piesePeRunda.flash(45) - 1]} la 45 de secunde și ${piese[piesePeRunda.flash(25) - 1]} la 25 de secunde.</dd>
        <dt>Puterile</dt>
        <dd>${ceas ? "La 3, la 5 și la 8 răspunsuri bune la rând primești câte o putere: 50:50, timpul înghețat și scutul, care îți dă a doua încercare."
          : "La 3 și la 5 răspunsuri bune la rând primești câte un 50:50, iar la 8, scutul, care îți dă a doua încercare. Cu cronometru, vine și timpul înghețat."}</dd>
        <dt>Borcanul cu scântei</dt>
        <dd>${drumulHtml("flash")}Timpul rămas la un răspuns bun se face scântei: cel mult ${celMultViteza("flashgame", 0)} la o întrebare fără cronometru, ${celMultViteza("flashgame", 45)} la 45 de secunde și ${celMultViteza("flashgame", 25)} la 25 de secunde. Borcanul plin aduce și el o piesă, chiar dacă ai și greșeli.${cont ? "" : " Scânteile se strâng numai în cont."}</dd>
        <dt>Nimic pierdut</dt>
        <dd>O întrebare greșită se întoarce din două în două runde, până o știi de trei ori la rând. Runda întreruptă se poate continua timp de o zi.${ceas ? " Dacă te sună cineva, cronometrul te așteaptă un minut, o dată pe rundă." : ""}</dd>
        <dt>Cu colegii</dt>
        <dd>Cineva face o cameră și primește un cod din 5 cifre. Ceilalți scriu codul și intră, fiecare din contul lui. Toți răspund deodată la aceleași întrebări, iar la sfârșit vine clasamentul.</dd>
      </dl>
    </div>
    <button type="button" class="flt-x" aria-label="Închide">×</button>`;
  main.append(dlg); // în pagina jocului, ca să ia culorile ei
  const inchide = () => dlg.close();
  addEventListener("hashchange", inchide);
  dlg.addEventListener("close", () => { removeEventListener("hashchange", inchide); dlg.remove(); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".flt-x")) dlg.close(); });
  dlg.showModal();
}
