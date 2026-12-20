// =========================================================
// JOCURILE unei categorii de teste: ecranul în care duce bila „Jocuri”.
//
//   #jocuri                               cartonașele cu jocuri
//   #flashgame, #verbgame                 jocul (joc-flash.js, joc-verb.js)
//   #flashgame-intrebari, #verbgame-verbe tabelul lui, numai pentru profesor
//
// UN JOC NOU = un rând în JOCURI (cum arată cartonașul și ce fișier îl pornește),
// cheia lui în `jocuri` la categoria din test-categories.js și, dacă se salvează,
// numele și temele lui în jocuri-repo.js. Fiecare joc stă în fișierul lui și se aduce
// abia când intri în el: paginile fără jocuri nu încarcă nimic în plus.
//
// PUNCTAJELE rămân în contul elevului (jocuri_runde, 0143) și se văd în Comunitate:
// elevul la „Jocuri”, profesorul la Useri → Jocuri și pe profilul fiecăruia.
// =========================================================
import { isLoggedIn } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { esc } from "./joc-comun.js";

/* `aduce`: fișierul jocului. `intra(root)` îl desenează, `pleaca()` îi oprește ceasul,
   `bilant()` dă recordul, ca HTML. `stiluri`: foile lui, pe lângă joc-flash.css.
   `profesor`: tabelul lui; `pas` e numele din drumul paginii. */
const JOCURI = {
  flashgame: {
    nume: "FlashGame", semn: "⚡",
    spune: "10 întrebări rapide din gramatică și din textul literar: narativ, liric, dramatic.",
    feluri: ["Grilă", "Completare", "Eliminarea intrusului"],
    aduce: () => import("./joc-flash.js").then((m) => ({
      intra: m.initJocFlash, pleaca: m.plecDinFlash, bilant: m.bilantFlash })),
    profesor: { hash: "flashgame-intrebari", nume: "Întrebările jocului", pas: "Întrebările",
      stiluri: ["flash-intrebari.css"],
      aduce: () => import("./flash-intrebari.js").then((m) => m.initFlashIntrebari) },
  },
  verbgame: {
    nume: "VerbGame", semn: "🚀", stiluri: ["joc-verb.css"],
    spune: "O călătorie prin timpurile verbului: vezi o formă și îi alegi modul, timpul, persoana și numărul. Ai 3 vieți.",
    feluri: ["10.000 de forme", "3 niveluri", "Verbul de aur"],
    aduce: () => import("./joc-verb.js").then((m) => ({
      intra: m.initJocVerb, pleaca: m.plecDinVerb, bilant: m.bilantVerb })),
    profesor: { hash: "verbgame-verbe", nume: "Verbele jocului", pas: "Verbele",
      stiluri: ["flash-intrebari.css", "verb-tabel.css"],
      aduce: () => import("./verb-tabel.js").then((m) => m.initVerbTabel) },
  },
};

let deschis = null; // { cheie, joc }: jocul în care ești acum, ca să i se oprească ceasul când pleci
let bilet = 0;      // ultima cerere; una mai veche, venită târziu, nu mai desenează
let peEcran = null; // ce se vede acum; un ecran nou începe de sus

/* Aduce o foaie de stil, dacă nu e deja pe pagină, și așteaptă să vină: ecranul nu se
   arată neîmbrăcat. Dacă nu vine, e ca un modul care n-a venit (test-category.js mai
   încearcă o dată, apoi o spune). */
function puneStilul(fisier) {
  const href = new URL(`../styles/${fisier}`, import.meta.url).href;
  if ([...document.styleSheets].some((s) => s.href === href)) return null;
  return new Promise((gata, pica) => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    l.onload = gata;
    l.onerror = () => { l.remove(); pica(new Error(`module: ${fisier}`)); };
    document.head.appendChild(l);
  });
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
  if (peEcran && peEcran !== unde) window.scrollTo({ top: 0, behavior: "instant" });
  peEcran = unde;
  const alSau = profesor && (cat.jocuri || []).find((k) => JOCURI[k]?.profesor?.hash === unde);
  if (alSau) {
    const { nume, profesor: tabel } = JOCURI[alSau];
    pleacaDinJoc();
    drumul(cat, [alSau, nume], ["", tabel.pas]);
    const [deschideTabelul] = await Promise.all([tabel.aduce(), ...tabel.stiluri.map(puneStilul)]);
    if (acesta === bilet) deschideTabelul(root);
    return;
  }
  const cheie = (cat.jocuri || []).find((k) => k === unde && JOCURI[k]);
  if (!cheie) {
    pleacaDinJoc();
    drumul(cat);
    await puneStilul("joc-flash.css");
    if (acesta === bilet) await ecranulCuJocuri(root, cat, profesor, acesta);
    return;
  }
  drumul(cat, [cheie, JOCURI[cheie].nume]);
  const { aduce, stiluri = [] } = JOCURI[cheie];
  const [joc] = await Promise.all([aduce(), ...["joc-flash.css", ...stiluri].map(puneStilul)]);
  if (acesta !== bilet) return;
  // Același joc, desenat din nou (s-a aflat cine e conectat): runda începută rămâne.
  if (deschis?.cheie !== cheie) pleacaDinJoc();
  deschis = { cheie, joc };
  joc.intra(root);
}

/** Ai plecat de la jocuri (înapoi la pagina clasei). */
export function pleacaDeLaJocuri() {
  bilet += 1;
  peEcran = null;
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
    const record = await joc?.bilant();
    const loc = acesta === bilet && root.querySelector(`[data-record="${k}"]`);
    if (loc && record) loc.innerHTML = record;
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
