// =========================================================
// BUTONUL ALBUMULUI din ecranele jocurilor și ce se întâmplă după o rundă care aduce piese: fiindcă a fost
// fără greșeală, fiindcă s-a umplut rezervorul (joc-rezervor.js) ori din amândouă.
//
// Pe buton, imaginea la care lucrează elevul, în mic: luminate, locurile pieselor câștigate. Fereastra
// (album.js, cu desenul 3D cu tot) se aduce abia când o deschide cineva.
// =========================================================
import { albumul } from "../../shared/scripts/puzzle-repo.js";
import { isLoggedIn, isAdmin } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { countNoun } from "../../shared/scripts/format.js";

const somn = (ms) => new Promise((gata) => setTimeout(gata, ms));
const eElev = () => isLoggedIn() && !isAdmin();
const deschide = (ce) => import("./album.js").then((m) => m.deschideAlbumul(ce));
const cateva = (n) => ["", "o piesă", "două piese", "trei piese"][n] || countNoun(n, "piesă", "piese");
const deVazut = (a) => (a ? a.lista.reduce((n, p) => n + p.piese.filter((x) => x.noua).length, 0) : 0);

/* Câmpuri fixe pentru cine n-are album: se vede ce e. */
const MODEL = { coloane: 4, randuri: 6, cate: 24, piese: [1, 4, 5, 6, 9, 10, 14, 17].map((i) => ({ i })) };

function desen(loc, a) {
  const p = a?.lista.find((x) => x.piese.length < x.cate) || a?.lista.at(-1) || MODEL, are = new Set(p.piese.map((x) => x.i));
  const noi = deVazut(a), gata = a?.lista.filter((x) => x.piese.length === x.cate).length || 0;
  const spune = !a ? "Vezi cum e" : noi ? `${countNoun(noi, "piesă nouă", "piese noi")}` : are.size === p.cate ? "Toate imaginile, strânse" : `${are.size} din ${p.cate} de piese`;
  loc.innerHTML = `<button type="button" class="alb-buton${noi ? " are-noi" : ""}">
      <span class="alb-buton__harta" style="--col:${p.coloane}" aria-hidden="true">${Array.from({ length: p.cate }, (_, i) => `<i${are.has(i) ? ` class="da"` : ""}></i>`).join("")}</span>
      <span class="alb-buton__text"><b>${isAdmin() ? "Albumul elevului" : a ? "Albumul tău" : "Albumul cu piese"}</b><small>${spune}</small>${gata ? `<small>${countNoun(gata, "imagine colecționată", "imagini colecționate")}</small>` : ""}</span></button>`;
  loc.hidden = false;
}

/** Pune butonul în `loc`. Fără nicio imagine în joc, elevul nu-l vede. */
export async function puneButonul(loc) {
  const arata = async () => {
    const a = eElev() ? await albumul() : null;
    if (!loc.isConnected) return null;
    if (eElev() && a && !a.total) { loc.hidden = true; return a; }
    desen(loc, a);
    return a;
  };
  loc.addEventListener("click", (e) => { if (e.target.closest("button")) deschide({ main: loc.closest("main"), laInchidere: arata }); });
  loc.addEventListener("album:nou", arata);
  return arata();
}

/** După o rundă cu piese: rândul de pe ecranul de la sfârșit și, pentru elev, albumul, în care piesele cad
 *  singure. `loc`: cutia goală; `cate`: câte aduce runda fără greșeală; `pline`: câte, rezervorul; `vas`:
 *  cum îi zice; `asteapta`: se împlinește când s-a văzut umplându-se; `salvata`: a intrat în cont? */
export async function dupaRunda(loc, { cate, pline = 0, vas = "rezervorul", asteapta, salvata }) {
  const main = loc.closest("main"), dela = performance.now();
  const scrie = (html) => { if (loc.isConnected) { loc.className = "alb-rand"; loc.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 10h6.2a3.6 3.6 0 1 1 6.6 0H24v6.2a3.6 3.6 0 1 1 0 6.6V29H5z"/></svg><p>${html}</p>`; } };
  const buton = loc.parentElement.querySelector("[data-album]"), reia = () => buton?.dispatchEvent(new Event("album:nou"));
  if (!eElev()) {
    if (!cate) return;
    const piese = `${cateva(cate)} pentru album`;
    scrie(isAdmin() ? `Fără nicio greșeală: un elev ar fi primit acum ${piese}. <button type="button">Arată-mi</button>`
      : `Fără nicio greșeală! Cu un cont, primeai acum ${piese}. <a href="/comunitate/login/">Intră în cont</a> <button type="button">Vezi cum e</button>`);
    loc.querySelector("a")?.addEventListener("click", intoarceAiciDupaConectare);
    loc.querySelector("button")?.addEventListener("click", () => deschide({ main, dupaRunda: true, arata: cate }));
    return;
  }
  if (!salvata) return;
  const a = await albumul(), noi = deVazut(a), Vas = vas[0].toUpperCase() + vas.slice(1);
  const pentruCe = cate && pline ? `Fără nicio greșeală și cu ${vas} plin` : cate ? "Fără nicio greșeală" : `${Vas} s-a umplut`;
  if (pline) await asteapta; // întâi se vede umplându-se
  if (!a) return scrie(`${pentruCe}! Ai primit piese: te așteaptă în album.`);
  if (!a.total) return;
  if (!noi) return scrie(`${pentruCe}! Ai deja toate imaginile din album.`);
  scrie(`${pentruCe}: ai primit ${cateva(cate + pline)} pentru album.`);
  // Întâi se văd punctajul și bucuria mascotei; albumul vine după ele.
  await somn(Math.max(0, 2700 - (performance.now() - dela)));
  if (loc.isConnected && !document.querySelector("dialog[open]")) deschide({ main, dupaRunda: true, date: a, laInchidere: reia });
}
