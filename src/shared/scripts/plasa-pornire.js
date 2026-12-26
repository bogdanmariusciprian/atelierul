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
// Tot aici stă DESCHIDEREA PAGINII (26 dec. 2026, mai jos): întâi animația „Se încarcă…”, apoi pagina întreagă.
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

  /* ---------- deschiderea paginii ----------
     Întâi animația, iar pagina abia când are totul: datele cerute la pornire, foile de stil, literele și pozele
     din primul ecran. Până acum se arăta când răspundea poarta, iar restul se așeza sub ochii tăi.
       • Poarta hotărăște ca înainte (`gate-ready`), iar pagina lucrează în spate de la acea clipă: e doar
         nepictată (`se-deschide`), deci cine își pune focusul ori se măsoară la pornire merge ca până acum.
       • Sub PRAG nu se arată animația: paginile următoare vin de obicei în câteva zecimi de secundă, iar un desen
         ivit și dispărut ar clipi. Odată arătată, stă cel puțin MACAR.
       • Ce nu mai vine (o poză, un răspuns) nu ține pagina în loc la nesfârșit: după CEL_MULT, se arată așa cum e.
     Cine mai are ceva de adus la pornire, în afara bazei, spune cu `window.atelierAsteapta?.(promisiune)`.
     După ce s-a arătat pagina, vine evenimentul `atelier:deschis`.

     PE SECȚIUNI: <html data-deschidere="sectiune"> (Comunitatea). Acolo rama paginii nu așteaptă datele: se arată
     de îndată, iar animația trece din mijlocul ecranului în secțiunea care le așteaptă (`.asteptare`) și rămâne
     numai acolo. Rama nu întârzie mai mult de RAMA după o poză ori o foaie de stil. Tabloul profesorului (#admin) e tot din date, deci se deschide ca orice altă pagină. */
  const PRAG = 400, MACAR = 700, CEL_MULT = 8000, RAMA = 2500, LITERE = 3000;
  let inchideAnimatia = () => {};
  if (window === top && !pornita()) deschidere();

  function deschidere() {
    const stil = document.createElement("style");
    stil.textContent = `
      html.se-deschide body { opacity: 0 !important; pointer-events: none; }
      html.se-deschide body :not(.asteptare), html.se-deschide body ::before, html.se-deschide body ::after { animation-play-state: paused !important; }
      .deschidere { position: fixed; inset: 0; z-index: 2147483646; display: grid; place-items: center; pointer-events: none;
        background: var(--color-bg, #f4fbf8); opacity: 0; transition: opacity .25s ease, background-color .25s ease; }
      .deschidere.e-sus { opacity: 1; }
      .deschidere.trece { background-color: transparent; }
      .deschidere img { display: block; width: min(230px, 60vw); height: auto; }`;
    document.head.append(stil);
    html.classList.add("se-deschide");

    let inLucru = 0;
    window.atelierAsteapta = (p) => { inLucru++; const gata = () => { inLucru--; }; Promise.resolve(p).then(gata, gata); };
    const peSectiuni = html.dataset.deschidere === "sectiune" && !location.hash.startsWith("#admin");
    window.atelierAsteaptaBaza = peSectiuni ? undefined : window.atelierAsteapta;

    /* animația */
    const strat = document.createElement("div");
    strat.className = "deschidere";
    strat.setAttribute("role", "status");
    strat.innerHTML = `<picture><source media="(prefers-reduced-motion: reduce)" srcset="/assets/logo/se-incarca-fix.svg">
      <img src="/assets/logo/se-incarca.svg" width="1080" height="900" alt="Se încarcă pagina…"></picture>`;
    let sus = 0, gataPagina = false;
    const ceas = setTimeout(async () => {
      html.append(strat);
      await strat.querySelector("img").decode().catch(() => {});
      if (gataPagina) return;
      strat.classList.add("e-sus");
      sus = performance.now();
    }, Math.max(0, PRAG - performance.now()));
    inchideAnimatia = () => {
      gataPagina = true;
      clearTimeout(ceas);
      strat.classList.remove("e-sus");
      setTimeout(() => strat.remove(), 300);
    };
    /* Pagina se ivește în jurul animației, iar ea alunecă la locul ei din secțiune. */
    const treceInSectiune = (loc) => {
      const img = strat.querySelector("img"), a = img.getBoundingClientRect(), b = loc.getBoundingClientRect();
      loc.style.visibility = "hidden";
      strat.classList.add("trece");
      img.animate({ transform: ["none", `translate(${b.x + b.width / 2 - a.x - a.width / 2}px, ${b.y + b.height / 2 - a.y - a.height / 2}px) scale(${b.width / a.width})`] },
        { duration: 400, easing: "cubic-bezier(.3, 0, .2, 1)", fill: "forwards" })
        .finished.catch(() => {}).then(() => { loc.style.visibility = ""; strat.remove(); });
    };
    const locInSectiune = () => {
      const loc = peSectiuni && sus && !matchMedia("(prefers-reduced-motion: reduce)").matches && document.querySelector(".asteptare__desen");
      const r = loc && loc.getBoundingClientRect();
      return r && r.top + r.height * 0.7 < innerHeight ? loc : null; // altfel ar aluneca în afara ecranului
    };

    /* ce mai lipsește; foile din pagină au venit deja (scriptul ăsta le așteaptă), se urmăresc cele puse de module */
    const vechi = new WeakSet(document.querySelectorAll("link")), cazute = new WeakSet();
    addEventListener("error", (e) => { if (e.target instanceof Element) cazute.add(e.target); }, true);
    const foaieInDrum = (l) => !l.sheet && !l.disabled && !vechi.has(l) && !cazute.has(l);
    const pozaInDrum = (i) => {
      if (i.complete || !i.getClientRects().length) return false;
      const r = i.getBoundingClientRect();
      return r.top < innerHeight && r.bottom >= 0 && r.left < innerWidth && r.right >= 0;
    };
    const lipseste = (trecut) => inLucru > 0
      || (trecut < LITERE && document.fonts?.status === "loading")
      || [...document.querySelectorAll('link[rel~="stylesheet"]')].some(foaieInDrum)
      || [...document.body.querySelectorAll("img")].some(pozaInDrum); // ale paginii, nu și desenul animației, care stă în afara ei

    const paza = new MutationObserver(() => { if (pornita()) { paza.disconnect(); arataPagina(); } });
    paza.observe(html, { attributes: true, attributeFilter: ["class"] });

    async function arataPagina() {
      const de = performance.now();
      for (let liniste = 0; liniste < 2;) { // de două ori la rând: între un răspuns și cererea următoare e o clipă goală
        await stai(50);
        const trecut = performance.now() - de;
        if (trecut > (peSectiuni ? RAMA : CEL_MULT)) break;
        liniste = lipseste(trecut) ? 0 : liniste + 1;
      }
      if (sus && !locInSectiune()) await stai(MACAR - (performance.now() - sus));
      window.atelierAsteapta = window.atelierAsteaptaBaza = undefined;
      html.classList.remove("se-deschide");
      const loc = locInSectiune();
      if (loc) treceInSectiune(loc);
      else inchideAnimatia();
      dispatchEvent(new CustomEvent("atelier:deschis"));
    }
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
    inchideAnimatia();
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
