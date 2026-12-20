// =========================================================
// JOCURILE unei categorii de teste: ecranul în care duce bila „Jocuri”.
//
//   #jocuri                  cartonașele cu jocuri
//   #flashgame               jocul (joc-flash.js)
//   #flashgame-intrebari     întrebările lui, numai pentru profesor (flash-intrebari.js)
//
// UN JOC NOU = un rând în JOCURI (cum arată cartonașul și ce fișier îl pornește)
// și cheia lui în `jocuri` la categoria din test-categories.js. Fiecare joc stă în
// fișierul lui și se aduce abia când intri în el: paginile fără jocuri nu încarcă
// nimic în plus.
//
// PUNCTAJELE rămân în contul elevului (jocuri_runde, 0143) și se văd în Comunitate:
// elevul la „Jocuri”, profesorul la Useri → Jocuri și pe profilul fiecăruia.
// =========================================================
import { isLoggedIn } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { countNoun } from "../../shared/scripts/format.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const JOCURI = {
  flashgame: {
    nume: "FlashGame", semn: "⚡",
    spune: "10 întrebări rapide din gramatică și din textul literar: narativ, liric, dramatic.",
    feluri: ["Grilă", "Completare", "Eliminarea intrusului"],
    aduce: () => import("./joc-flash.js").then((m) => ({
      intra: m.initJocFlash, pleaca: m.plecDinFlash, bilant: m.bilantFlash })),
    profesor: { hash: "flashgame-intrebari", nume: "Întrebările jocului" },
  },
};

let deschis = null; // { cheie, joc }: jocul în care ești acum, ca să i se oprească ceasul când pleci
let bilet = 0;      // ultima cerere; una mai veche, venită târziu, nu mai desenează

function puneStilurile() {
  if (document.querySelector("link[data-jocuri-css]")) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = new URL("../styles/joc-flash.css", import.meta.url).href;
  l.setAttribute("data-jocuri-css", "");
  document.head.appendChild(l);
}

/* „Acasă › Teste › Clasa a 8-a › Jocuri › FlashGame”: drumul de sus al paginii se
   lungește cu ecranul jocurilor și revine cum era când pleci de acolo. */
let drumulPaginii = null;
function drumul(cat, ...mai) {
  const nav = document.querySelector(".page-crumbs");
  if (!nav) return;
  drumulPaginii ??= nav.innerHTML;
  if (!cat) { nav.innerHTML = drumulPaginii; return; }
  const sageata = ` <span aria-hidden="true">›</span> `;
  const pasi = [["", cat.title], ["jocuri", "Jocuri"], ...mai];
  nav.innerHTML = `<a href="/">Acasă</a>${sageata}<a href="../">Teste</a>${sageata}`
    + pasi.map(([hash, nume], i) => (i === pasi.length - 1 ? esc(nume) : `<a href="#${hash}">${esc(nume)}</a>`)).join(sageata);
}

/** Desenează ce cere adresa (`unde` = hash-ul, fără „#”). */
export async function arataJocurile(root, cat, unde, { profesor = false } = {}) {
  const acesta = ++bilet;
  puneStilurile();
  if (unde === "flashgame-intrebari" && profesor) {
    pleacaDinJoc();
    drumul(cat, ["flashgame", "FlashGame"], ["", "Întrebările"]);
    const { initFlashIntrebari } = await import("./flash-intrebari.js");
    if (acesta === bilet) initFlashIntrebari(root);
    return;
  }
  const cheie = (cat.jocuri || []).find((k) => k === unde);
  if (!cheie) { pleacaDinJoc(); drumul(cat); return ecranulCuJocuri(root, cat, profesor, acesta); }
  drumul(cat, [cheie, JOCURI[cheie].nume]);
  const joc = await JOCURI[cheie].aduce();
  if (acesta !== bilet) return;
  // Același joc, desenat din nou (s-a aflat cine e conectat): runda începută rămâne.
  if (deschis?.cheie !== cheie) pleacaDinJoc();
  deschis = { cheie, joc };
  joc.intra(root);
}

/** Ai plecat de la jocuri (înapoi la pagina clasei). */
export function pleacaDeLaJocuri() {
  bilet += 1;
  drumul(null);
  pleacaDinJoc();
}

function pleacaDinJoc() {
  deschis?.joc.pleaca();
  deschis = null;
}

async function ecranulCuJocuri(root, cat, profesor, acesta) {
  const salvare = profesor ? "Punctajele elevilor rămân în conturile lor."
    : isLoggedIn() ? `Punctajul fiecărei runde rămâne în <a href="/comunitate/#jocuri">contul tău</a>.`
    : `Merge și fără cont, dar atunci punctajele nu se salvează. <a href="/comunitate/login/" data-cont>Intră în cont</a>`;
  root.className = "jcr-wrap";
  const chei = (cat.jocuri || []).filter((k) => JOCURI[k]);
  root.innerHTML = `<div class="jcr">
      <header class="jcr__cap">
        <h1 class="jcr__titlu">Jocuri</h1>
        <p class="jcr__sub">Alege un joc. ${salvare}</p>
      </header>
      <ul class="jcr__lista">
        ${chei.map((k) => cartonas(k, JOCURI[k], profesor)).join("")}
        <li class="jcr__card jcr__card--urmeaza"><span aria-hidden="true">🎲</span><p>Urmează și alte jocuri.</p></li>
      </ul>
      ${profesor ? `<p class="jcr__prof">Numai pentru tine: <a href="/comunitate/#admin/jocuri">punctajele elevilor</a> · <a href="#joc">grila de itemi a categoriei</a></p>` : ""}
    </div>`;
  root.querySelector("[data-cont]")?.addEventListener("click", intoarceAiciDupaConectare);
  // Recordul îl știe fișierul jocului (din cont ori din browser): vine imediat după.
  // Dacă nu vine, lista rămâne fără record, iar fișierul se mai cere o dată când intri în joc.
  for (const k of chei) {
    const joc = await JOCURI[k].aduce().catch(() => null);
    const b = await joc?.bilant?.();
    const loc = acesta === bilet && root.querySelector(`[data-record="${k}"]`);
    if (loc && b) loc.innerHTML = `Recordul tău: <b>${b.record}</b> din 100${b.runde ? ` · ${countNoun(b.runde, "rundă", "runde")}` : ""}`;
  }
}

function cartonas(cheie, j, profesor) {
  return `<li class="jcr__card">
      <span class="jcr__semn" aria-hidden="true">${j.semn}</span>
      <div class="jcr__corp">
        <h2 class="jcr__nume"><a href="#${cheie}">${esc(j.nume)}</a></h2>
        <p class="jcr__spune">${esc(j.spune)}</p>
        <p class="jcr__feluri">${j.feluri.map((f) => `<span>${esc(f)}</span>`).join("")}</p>
        <p class="jcr__record" data-record="${cheie}"></p>
      </div>
      <span class="tgame-btn tgame-btn--primary jcr__joaca" aria-hidden="true">Joacă</span>
      ${profesor && j.profesor ? `<a class="jcr__intrebari" href="#${j.profesor.hash}">🛠️ ${esc(j.profesor.nume)}</a>` : ""}
    </li>`;
}
