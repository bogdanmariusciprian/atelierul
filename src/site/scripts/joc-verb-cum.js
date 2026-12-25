// „Cum se joacă” (VerbGame): regulile și un verb de probă, fără miză, într-o fereastră. Ecranele de pornire rămân
// astfel numai cu ce se alege (joc-verb.js). Stilurile: joc-verb.css.
import { drumulHtml } from "./joc-rezervor.js";
import { TREPTE, CEASURI } from "../../shared/scripts/verb-coduri.js";

/** `inimi`: două vieți din trei, desenate; `proba()`: pune verbul de probă în .vrb-proba__loc. Fereastra stă în `root`,
 *  ca apăsările pe variante și vârtejul din ele să meargă ca în joc. */
export function arataCum(root, { inimi, proba }) {
  if (root.querySelector(".vrb-cumf")) return;
  const dlg = document.createElement("dialog");
  dlg.className = "vrb vrb-cumf";
  dlg.setAttribute("aria-labelledby", "vrb-cum-t");
  dlg.innerHTML = `<div class="vrb-cumf__in" tabindex="0">
      <h2 class="vrb-titlu2" id="vrb-cum-t">Cum se joacă</h2>
      <section class="vrb-proba" aria-labelledby="vrb-proba">
        <h3 class="tgame-cfg-lab" id="vrb-proba">Încearcă aici, fără miză</h3>
        <div class="vrb-proba__loc" tabindex="-1"></div>
      </section>
      <ol class="vrb-cum">
        <li><b>Apare un verb.</b> Cu pronume în față, e la un mod personal; fără, la unul nepersonal.</li>
        <li><b>Apeși pe numele lui:</b> modul și timpul. La Greu poți cere și persoana, și numărul: 40 de puncte în loc de 30.</li>
        <li><b>Ai grijă de vieți.</b> <span class="vrb-inimi" role="img" aria-label="Două vieți din trei">${inimi}</span> O greșeală îți ia una. La zero, runda se încheie.</li>
        <li><b>Ține-o tot așa.</b> La ${TREPTE[2][0]} răspunsuri bune la rând punctele se dublează, la ${TREPTE[1][0]} se triplează, la ${TREPTE[0][0]} se fac de patru ori mai multe.</li>
        <li class="vrb-cum__puteri"><b>Puteri.</b> La 3, la 6 și la 10 răspunsuri bune la rând primești câte una: 50:50, timpul înghețat ori scutul, care la o greșeală îți păstrează viața și șirul.</li>
        <li class="vrb-cum__aur"><b>Verbul de aur</b> vine la fiecare al cincilea: alegi forma, nu numele. Aduce puncte duble și o viață înapoi.</li>
        <li class="vrb-cum__timp"><b>Răspunde repede.</b> Timpul rămas aduce puncte de viteză și, în cont, umple rezervorul navei. Plin, îți dă o piesă pentru album, chiar dacă ai și greșeli. Cronometrul mai aduce, la fiecare răspuns bun, ${CEASURI.filter((c) => c.s).map((c) => `${c.bonus} puncte la ${c.nume}`).join(" și ")}.${drumulHtml("verb")}</li>
        <li class="vrb-cum__piesa"><b>Nicio greșeală?</b> Primești piese pentru album: una la Ușor, două la Mediu, trei la Greu.</li>
        <li class="vrb-cum__reia"><b>Nimic pierdut.</b> Un verb greșit se întoarce din două în două runde, până îl știi de trei ori la rând. Runda întreruptă se poate continua timp de o zi. Dacă te sună cineva, cronometrul te așteaptă un minut, o dată pe rundă.</li>
      </ol>
    </div>
    <button type="button" class="vrb-x" aria-label="Închide">×</button>`;
  root.append(dlg);
  proba();
  const inchide = () => dlg.close();
  addEventListener("hashchange", inchide);
  dlg.addEventListener("close", () => { removeEventListener("hashchange", inchide); dlg.remove(); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".vrb-x")) dlg.close(); });
  dlg.showModal();
}
