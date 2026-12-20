// =========================================================
// PLASA DE LA PORNIRE (20 dec. 2026)
//
// O pagină obișnuită cere la deschidere 35-70 de module. Dacă UNUL nu vine (un 503 de moment, de la
// găzduire ori de la esm.sh), nu mai rulează niciunul, poarta nu se mai deschide, iar pagina, ținută
// ascunsă până atunci (main.css), rămâne albă. Cine a mai fost pe site are copii în service worker
// (sw.js); cine intră prima oară are plasa asta:
//   1. browserul spune singur că un modul a dat greș, deci nu se ghicește după ceas: pe un internet
//      lent, pagina are voie să vină oricât de târziu;
//   2. fișierele căzute se cer din nou, iar când răspund, pagina se reîncarcă O SINGURĂ DATĂ;
//   3. dacă nu răspund, ori dacă nici a doua oară nu pornește, un bilet spune ce s-a întâmplat și
//      are butonul „Reîncarcă pagina”. De la sine nu se mai reîncarcă nimic.
// O foaie de stil căzută nu ține pagina albă, dar o lasă fără stil: și pentru ea, o reîncărcare.
//
// POARTA RĂMÂNE ÎNCHISĂ: plasa nu pune niciodată `gate-ready`, iar biletul nu arată nimic din pagină.
//
// Script obișnuit, nu modul, și fără importuri: trebuie să meargă tocmai când modulele nu merg. Îl
// cheamă în <head> orice pagină cu poartă (și una nouă) și tabla albă (/tabla/), cu `defer`: nu ține
// pagina în loc, iar browserul îl rulează înaintea modulelor, deci niciun eșec nu-i scapă.
// =========================================================
(() => {
  const html = document.documentElement;
  const pornita = () => html.classList.contains("gate-ready");
  const stai = (ms) => new Promise((gata) => setTimeout(gata, ms));
  /* Vine abia după ce toate scripturile paginii au rulat ori au dat greș. */
  const scripturileGata = new Promise((gata) => addEventListener("DOMContentLoaded", gata, { once: true }));
  /* Ce a cerut pagina până acum, după adresă. Safari nu spune starea răspunsului (`responseStatus`). */
  const cerute = (fel) => performance.getEntriesByType("resource").filter((r) => fel.test(r.name.split("?")[0]));

  /* ---------- paza porții ----------
     Regula care ascunde pagina stă în main.css. Dacă tocmai foaia aceea n-a venit, pagina s-ar vedea
     cu poarta închisă, deci regula se pune și de aici. */
  if (document.querySelector('link[href$="/main.css"]')) {
    const regula = document.createElement("style");
    regula.textContent = "html:not(.gate-ready) body { visibility: hidden; }";
    document.head.append(regula);
  }

  /* ---------- o singură dată ----------
     Înainte de reîncărcare, plasa scrie aici adresa paginii; la fiecare încărcare, urma se citește și se
     golește. Adresa găsită spune că asta e deja a doua încercare. La fel o reîncărcare fără nicio urmă
     (browserul uită de la o încărcare la alta) ori lipsa memoriei (cookie-uri blocate): n-am ști când
     să ne oprim, deci nu se reîncarcă nimic de la sine. */
  const SEMN = "atelier_plasa";
  let aDoua = true;
  try {
    const urma = sessionStorage.getItem(SEMN);
    const reincarcata = performance.getEntriesByType("navigation")[0]?.type === "reload";
    aDoua = urma === location.pathname || (urma === null && reincarcata);
    sessionStorage.setItem(SEMN, "");
  } catch { /* rămâne true */ }

  function reincarca() {
    try { sessionStorage.setItem(SEMN, location.pathname); } catch { return arataBiletul(); }
    location.reload();
  }

  /* ---------- foile de stil ---------- */
  scripturileGata.then(() => {
    if (!aDoua && cerute(/\.css$/).some((r) => r.responseStatus >= 500 || r.responseStatus === 429)) reincarca();
  });

  /* ---------- modulele ---------- */
  /* Un modul care n-a venit, unul care nu se potrivește cu celelalte (un fișier vechi din cache lângă
     unul nou, după o publicare) ori unul căzut la pornire. Erorile din afara site-ului (extensii,
     browserul din alte aplicații) nu contează. */
  function eAlSiteului(e) {
    if (e.target instanceof Element) return e.target.matches('script[type="module"]');
    const er = e.error ?? e.reason;
    return er instanceof SyntaxError || /\/src\/|module/.test(`${e.filename} ${er?.message} ${er?.stack}`);
  }

  let prins = false;
  async function laEroare(e) {
    if (prins || pornita() || !eAlSiteului(e)) return;
    prins = true;
    await scripturileGata;
    /* Dacă poarta întreabă deja baza (`gate-asked`), modulele paginii au pornit: poate a căzut doar unul
       de care ea nu depinde. Are răgaz să se deschidă. */
    if (html.classList.contains("gate-asked")) await stai(2500);
    if (pornita()) return;
    if (aDoua) return arataBiletul();
    let ramase = deCerutDinNou();
    for (const pauza of [0, 1500, 3000]) {
      await stai(pauza);
      ramase = await ceNuRaspunde(ramase);
      if (!ramase.length) return pornita() || reincarca();
    }
    arataBiletul();
  }
  addEventListener("error", laEroare, true); // „error” al unui script nu urcă singur până la window
  addEventListener("unhandledrejection", laEroare);

  /* Modulele căzute; dacă niciunul nu pare căzut (versiuni amestecate, Safari), toate. */
  function deCerutDinNou() {
    const module = cerute(/\.m?js$|\/\/esm\.sh\//);
    const cazute = module.filter((r) => r.responseStatus >= 400);
    return [...new Set((cazute.length ? cazute : module).map((r) => r.name))];
  }

  /* `no-cache`: browserul ține fișierele 10 minute (GitHub Pages: max-age=600), iar o simplă
     reîncărcare le-ar lua tot de acolo, vechi lângă noi. */
  async function ceNuRaspunde(adrese) {
    const bune = await Promise.all(adrese.map((a) =>
      fetch(a, { cache: "no-cache", signal: AbortSignal.timeout?.(8000) })
        .then((r) => r.arrayBuffer().then(() => r.ok))
        .catch(() => false)));
    return adrese.filter((_, i) => !bune[i]);
  }

  /* ---------- biletul ----------
     Stă lângă <body>, nu în el: corpul rămâne ascuns. Dacă pagina pornește totuși, biletul pleacă. */
  function arataBiletul() {
    const stil = document.createElement("style");
    stil.textContent = `
      .plasa { position: fixed; inset: 0; z-index: 2147483647; display: grid; place-items: center; padding: 24px;
        background: #f4fbf8; color: #16241f; text-align: center;
        font: 400 16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
      .plasa > div { max-width: 27em; }
      .plasa h1 { margin: 0 0 8px; font-size: 1.5em; line-height: 1.25; }
      .plasa p { margin: 0 0 20px; color: #4f645a; text-wrap: balance; }
      .plasa button { padding: 10px 20px; border: 0; border-radius: 10px; background: #088060; color: #fff;
        font: inherit; font-weight: 700; cursor: pointer; }
      .plasa button:hover { background: #06664b; }
      .plasa button:focus-visible { outline: 3px solid #16241f; outline-offset: 2px; }
      .plasa button:disabled { opacity: .7; cursor: default; }
      html:not(.gate-ready) { overflow: hidden; }
      html.gate-ready > .plasa { display: none; }`;
    document.head.append(stil);

    const bilet = document.createElement("div");
    bilet.className = "plasa";
    bilet.setAttribute("role", "alert");
    bilet.innerHTML = `<div>
        <h1>Pagina nu s-a încărcat</h1>
        <p>De obicei e un necaz de câteva clipe. Mai încearcă o dată, iar dacă se repetă, verifică și internetul.</p>
        <button type="button">Reîncarcă pagina</button>
      </div>`;
    const buton = bilet.querySelector("button");
    buton.addEventListener("click", async () => {
      buton.disabled = true;
      buton.textContent = "Se reîncarcă…";
      await ceNuRaspunde(deCerutDinNou());
      location.reload();
    });
    html.append(bilet);
    buton.focus();
  }
})();
