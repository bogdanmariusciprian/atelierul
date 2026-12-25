// =========================================================
// CE ȚINE RUNDA ÎN PICIOARE, la FlashGame, la VerbGame și „Cu colegii”:
//
//   ecranul rămâne aprins cât merge cronometrul (tineEcranul);
//   pauza: o dată pe rundă, cel mult un minut cât pagina stă ascunsă nu se socotește (pauzaLaAscundere);
//   runda întreruptă se poate continua: cu cont o ține baza (runda-repo.js), fără cont, browserul (rundaTinuta);
//   întrebările greșite se întorc, până le știi de trei ori la rând, dar niciodată în runda imediat următoare:
//   cu cont le alege baza (_joc_istoric, 0169), fără cont, după aceeași regulă, greselileDeAici;
//   „Netul merge greu…”, cât se retrimite o cerere (cerere.js).
// =========================================================
import { iaLocal, punLocal } from "../../shared/scripts/session.js";
import { showToast } from "../../shared/scripts/toast.js";
import { countNoun } from "../../shared/scripts/format.js";
import { pauzaRundei } from "../../shared/scripts/runda-repo.js";
import { INGHETAT } from "../../shared/scripts/puteri-repo.js";
import { esc } from "./joc-comun.js";

// ---------- ecranul aprins ----------

let vrea = false, tine = null, cer = false;
/** Cât e `da`, telefonul nu-și stinge ecranul. Unde nu se poate, nu se întâmplă nimic. */
export async function tineEcranul(da) {
  vrea = !!da;
  if (!vrea) { tine?.release().catch(() => {}); tine = null; return; }
  if (tine || cer || document.hidden || !navigator.wakeLock) return;
  cer = true;
  try {
    const t = await navigator.wakeLock.request("screen");
    t.addEventListener("release", () => { if (tine === t) tine = null; });
    if (vrea) tine = t; else t.release().catch(() => {});
  } catch { /* baterie puțină ori browser vechi: rămâne cum era */ }
  cer = false;
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && vrea) tineEcranul(true); });

// ---------- pauza ----------

const PAUZA = 60000, CLIPA = 1500;
/** Oprește cronometrul cât pagina stă ascunsă (un apel, altă filă). O singură dată pe rundă, și cel mult un minut; ce trece
 *  peste se scade din timp, ca și a doua oară. `J`: starea jocului (ecran, tic, ramas, ingheatDe, loc, bilet, runda, id,
 *  seVerifica, anuntat, pauza, duPauza); `topeste`: încheie „Timp înghețat”. Întoarce funcția de chemat când un cronometru pornește cu pagina deja ascunsă. */
export function pauzaLaAscundere(J, { opreste, porneste, topeste }) {
  let plecat = null;
  const ascunde = () => {
    if (J.ecran !== "joc" || (!J.tic && !J.ingheatDe)) return;
    // Cu timpul înghețat, lipsa se socotește abia de când s-ar fi topit gheața.
    plecat ??= { la: Date.now() + (J.ingheatDe ? Math.max(0, J.ingheatDe + INGHETAT - performance.now()) : 0), ramas: J.ramas, bilet: J.bilet, loc: J.loc };
    if (J.tic) opreste();
  };
  const revino = () => {
    const p = plecat;
    plecat = null;
    if (!p || J.ecran !== "joc" || J.bilet !== p.bilet || J.loc !== p.loc || J.runda[J.loc]?.raspuns || J.seVerifica) return;
    const stat = Math.max(0, Date.now() - p.la);
    if (J.ingheatDe) { // gheața încă ține ori, cu pagina adormită de telefon, n-a mai apucat să se topească
      if (!stat) return;
      topeste();
    }
    let iertat = 0;
    if (stat > CLIPA && !J.pauza) {
      J.pauza = true;
      iertat = Math.min(stat, PAUZA);
      if (J.id) {
        const p1 = [J.id, J.loc + 1, iertat];
        J.duPauza = p1; // până ajunge la bază; altfel, încă o dată înaintea răspunsului (pauzaAjunsa)
        J.anuntat = Promise.all([J.anuntat, pauzaRundei(...p1).then((ok) => { if (ok && J.duPauza === p1) J.duPauza = null; })]);
      }
      showToast(`Cronometrul te-a așteptat ${countNoun(Math.max(1, Math.round(iertat / 1000)), "secundă", "secunde")}. Așteaptă o singură dată pe rundă.`, { duration: 4500 });
    }
    porneste(Math.max(0, p.ramas - (stat - iertat)));
  };
  document.addEventListener("visibilitychange", () => (document.hidden ? ascunde() : revino()));
  return ascunde;
}

/** Înaintea răspunsului: dacă pauza s-a pierdut pe drum, mai pleacă o dată, altfel baza ar socoti toată absența. */
export async function pauzaAjunsa(J) {
  const p = J.duPauza;
  if (!p) return;
  J.duPauza = null;
  await pauzaRundei(...p, 1);
}

// ---------- runda fără cont, ținută în browser ----------

const CHEIE_RUNDA = "joc:runda", O_ZI = 24 * 3600e3;
/** Runda neterminată, fără cont. `joc`: „flash8”, „flash12”, „verb”. Întoarce ce s-a pus cu tineRunda, ori null. */
export function rundaTinuta(joc) {
  const r = (iaLocal(CHEIE_RUNDA, {}) || {})[joc];
  return r && Date.now() - r.la < O_ZI && Array.isArray(r.runda) && r.runda.length > r.loc ? r : null;
}
export const tineRunda = (joc, stare) => punLocal(CHEIE_RUNDA, { ...(iaLocal(CHEIE_RUNDA, {}) || {}), [joc]: { ...stare, la: Date.now() } });
export function uitaRunda(joc) {
  const tot = iaLocal(CHEIE_RUNDA, {}) || {};
  if (!(joc in tot)) return;
  delete tot[joc];
  punLocal(CHEIE_RUNDA, tot);
}

/** „Continui runda de adineauri?”, pe ecranul de pornire, în locul butonului de pornire. `ce`: atributul de apăsare al
 *  jocului (data-fls, data-vrb); `spune`: din ce era runda și cât s-a jucat din ea. */
export const reiaHtml = (ce, spune) => `<div class="joc-reia" role="group" aria-labelledby="joc-reia">
    <p id="joc-reia"><b>Continui runda de adineauri?</b> <span>${esc(spune)}</span></p>
    <button type="button" class="tgame-btn tgame-btn--primary tgame-btn--lg" ${ce}="reia">Continui</button>
    <button type="button" class="tgame-btn" ${ce}="porneste">Rundă nouă</button>
  </div>`;

/** Fereastra de ieșire spune același lucru la amândouă jocurile: nu se pierde nimic. */
export const IESIRE = ["Runda rămâne pe loc: o poți continua de pe ecranul de pornire, timp de o zi.",
  { title: "Ieși din joc?", okLabel: "Ies", cancelLabel: "Rămân" }];

/** „Înapoi” al telefonului, în timpul rundei: runda are pasul ei în istorie („joc”), deci prima apăsare nu iese din joc, ci
 *  întreabă, ca „← Ieși”. `ce`: numele jocului în istorie („fls”, „vrb”). Pasul 2 al pornirii se preface în rundă: din ea se
 *  ajunge tot la primul ecran, unde așteaptă și „Continui runda de adineauri?”. */
export function pasulRundei(ce) {
  const s = history.state?.[ce];
  if (s !== "joc") history[s === 2 ? "replaceState" : "pushState"]({ [ce]: "joc" }, "");
}
/** S-a apăsat „Înapoi” (popstate) cu runda pe ecran. `inceputa`: s-a răspuns la ceva; `gata`: verdictul ultimei întrebări. */
export function inapoiInRunda(ce, { inceputa, gata, maiDeparte, iesi }) {
  if (history.state?.[ce] === "joc") return; // „Înainte”
  if (!inceputa) { location.hash = "#jocuri"; return; } // nimic de pierdut
  history.pushState({ [ce]: "joc" }, "");
  const deschise = [...document.querySelectorAll("main dialog[open]")];
  if (deschise.length) return deschise.forEach((d) => d.close()); // „Înapoi” închide întâi fereastra de deasupra
  return gata ? maiDeparte() : iesi();
}

// ---------- greșelile care se întorc, fără cont ----------

const CHEIE_GRESELI = "joc:greseli", DE_LA_RAND = 3, CATE = 200;
/** Socoteala din browser, după regula bazei. `q`: { numărul întrebării: [de câte ori la rând a fost bună de la ultima
 *  greșeală, în a câta rundă jucată a apărut ultima oară] }; `r`: câte runde s-au jucat. */
export function greselileDeAici(joc) {
  const citeste = () => (iaLocal(CHEIE_GRESELI, {}) || {})[joc] || { r: 0, q: {} };
  return {
    /** Cele care se pot întoarce acum: întâi cele știute o dată ori de două ori, apoi cele mai vechi. */
    deReluat() {
      const { r, q } = citeste();
      return Object.entries(q).filter(([, [, ultima]]) => r - ultima >= 1)
        .sort(([, [s1, u1]], [, [s2, u2]]) => (s2 > 0) - (s1 > 0) || u1 - u2).map(([id]) => id);
    },
    /** Un răspuns dat. `prima`: e primul din rundă, deci începe altă rundă. */
    noteaza(id, bun, prima) {
      const al = citeste(), sir = al.q[id]?.[0];
      if (prima) al.r += 1;
      if (!bun) al.q[id] = [0, al.r];
      else if (sir != null) { if (sir + 1 >= DE_LA_RAND) delete al.q[id]; else al.q[id] = [sir + 1, al.r]; }
      const toate = Object.entries(al.q);
      if (toate.length > CATE) al.q = Object.fromEntries(toate.sort(([, a], [, b]) => b[1] - a[1]).slice(0, CATE));
      punLocal(CHEIE_GRESELI, { ...(iaLocal(CHEIE_GRESELI, {}) || {}), [joc]: al });
    },
  };
}

// ---------- netul ----------

/** Runda nu ajunge în cont: se spune de la început, nu la sfârșit. */
export const spuneNesalvata = () => showToast("Runda asta nu se salvează: n-am ajuns la contul tău. Poți juca mai departe, dar punctele nu rămân.", { kind: "error", duration: 8000 });
export const NESALVATA = `<span class="joc-nesalvat" title="N-am ajuns la contul tău: punctele rundei nu rămân.">nu se salvează</span>`;

let banda = null;
document.addEventListener("cerere-reia", () => {
  if (banda || !document.body.dataset.lume) return; // numai în jocuri
  banda = Object.assign(document.createElement("p"), { className: "joc-net", textContent: "Netul merge greu. Mai încerc…" });
  banda.setAttribute("role", "status");
  document.body.append(banda);
});
document.addEventListener("cerere-gata", () => { banda?.remove(); banda = null; });
