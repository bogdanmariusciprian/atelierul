// =========================================================
// SEMNELE ATELIERULUI (26 dec. 2026): desenele animate ale logoului, puse acolo unde se așteaptă ori unde
// nu s-a găsit ceva. Fișierele stau în /assets/logo/, stilul în layout.css („Semnele”).
//
//   asteptare(ce)        „Se încarcă…”, în locul unui rând de text. Vine abia după o jumătate de secundă:
//                        o așteptare scurtă nu trebuie să clipească.
//   asteptarePeste(p)    același desen, peste pagină, cât vine ceva care n-are încă locul lui (un joc).
//   negasit({...})       fața tristă, pentru o lecție care nu mai e la adresa ei.
//   nAVenit(titlu)       n-a putut fi adusă acum (internetul, gazda): se mai încearcă.
//
// „Se încarcă…” e scris chiar în desen, deci sub el se pune numai ce spune în plus (cât la sută a venit).
// Cine a cerut mai puțină mișcare vede desenele oprite. Animația de la deschiderea paginii e aceeași, dar
// o pune plasa-pornire.js, care merge fără module.
// =========================================================
const LOGO = "/assets/logo/";
const CALM = "(prefers-reduced-motion: reduce)";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const incarcaHtml = (ce) => `<picture>
    <source media="${CALM}" srcset="${LOGO}se-incarca-fix.svg">
    <img class="asteptare__desen" src="${LOGO}se-incarca.svg" width="1080" height="900" alt="${esc(ce)}">
  </picture>`;

/** @param ce    ce se așteaptă, pentru cititorul de ecran: „Se aduc itemii…”
 *  @param cat   true → loc sub desen pentru procent: `.asteptare__cat` */
export function asteptare(ce = "Se încarcă…", { cat = false } = {}) {
  /* Două așteptări una după alta sunt, pentru ochi, una singură: a doua nu mai pornește de la gol.
     `.deschidere` e animația de la deschiderea paginii (plasa-pornire.js). */
  const deja = [...document.querySelectorAll(".asteptare, .deschidere")].some((e) => Number(getComputedStyle(e).opacity) > 0.2);
  return `<div class="asteptare${deja ? " asteptare--deja" : ""}" role="status">${incarcaHtml(ce)}${cat ? `<p class="asteptare__cat"></p>` : ""}</div>`;
}

/** Arată așteptarea peste pagină dacă `promisiune` ține mai mult de o jumătate de secundă. Întoarce promisiunea.
 *  Cine pleacă între timp (alt `#`) nu mai așteaptă nimic: stratul se dă la o parte pe loc. */
export function asteptarePeste(promisiune, ce) {
  window.atelierAsteapta?.(promisiune);
  const RABDARE = 500, inceput = performance.now();
  let strat = null, de = 0, incheiat = false;
  const arata = () => {
    if (incheiat || strat || performance.now() - inceput < RABDARE - 20) return;
    if (document.documentElement.classList.contains("se-deschide")) return; // animația deschiderii e deja sus
    strat = document.createElement("div");
    strat.className = "asteptare-peste";
    strat.innerHTML = `<div class="asteptare asteptare--deja" role="status">${incarcaHtml(ce)}</div>`;
    document.body.append(strat);
    de = performance.now();
  };
  const ceas = setTimeout(arata, RABDARE);
  const incheie = (celPutin) => {
    if (incheiat) return;
    incheiat = true;
    clearTimeout(ceas);
    removeEventListener("atelier:deschis", arata);
    removeEventListener("hashchange", laPlecare);
    if (!strat) return;
    setTimeout(() => {
      strat.classList.add("pleaca");
      setTimeout(() => strat.remove(), 250);
    }, Math.max(0, celPutin - (performance.now() - de)));
  };
  const laPlecare = () => incheie(0);
  const gata = () => incheie(600); // odată venit, desenul stă destul cât să nu pară o clipire
  addEventListener("atelier:deschis", arata); // pagina s-a arătat (după cel mult 8 secunde), iar ce se aduce tot n-a venit
  addEventListener("hashchange", laPlecare);
  promisiune.then(gata, gata);
  return promisiune;
}

/** Ceva ce nu mai e la adresa lui. „404” și „Pagină indisponibilă” sunt scrise în desen. */
export const negasit = ({ titlu, text, legatura, eticheta }) => `
  <div class="negasit">
    <h1 class="numai-citit">${esc(titlu)}</h1>
    <picture>
      <source media="${CALM}" srcset="${LOGO}trist.webp">
      <source type="image/avif" srcset="${LOGO}trist.avif">
      <img class="negasit__desen" src="${LOGO}trist.webp" width="560" height="560" alt="">
    </picture>
    <p>${esc(text)}</p>
    <p><a class="btn btn--primary" href="${esc(legatura)}">${esc(eticheta)}</a></p>
  </div>`;

/** Ceva ce poate există, dar n-a putut fi adus acum: nu spunem că lipsește. */
export const nAVenit = (titlu) => `
  <div class="negasit" role="alert">
    <h1>${esc(titlu)}</h1>
    <p>De obicei e un necaz de câteva clipe. Mai încearcă o dată, iar dacă se repetă, verifică și internetul.</p>
    <p><button type="button" class="btn btn--primary" onclick="location.reload()">Reîncarcă pagina</button></p>
  </div>`;
