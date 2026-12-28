// =========================================================
// JOCURILE unei categorii de teste: ecranul în care duce bila „Jocuri”.
//
//   #jocuri                                 cartonașele cu jocuri
//   #flashgame, #verbgame                   jocul (joc-flash.js, joc-verb.js)
//   #flashgame-intrebari, #verbgame-verbe   tabelul lui, numai pentru profesor
//   #album                                  cartonașele, cu albumul cu piese deschis peste ele
//   #puzzle-imagini                         imaginile albumului, numai pentru profesor
//   #camera, #camera=48217                  „Cu colegii”: camera cu cod din 5 cifre (joc-camera.js)
//
// ALBUMUL nu e un joc: se deschide din fiecare (album-buton.js, album.js). Poveștile din el sunt pe nivelul
// jocului (data-nivel): de liceu la clasa a 12-a, de gimnaziu la a 8-a.
//
// UN JOC NOU = un rând în JOCURI (cum arată cartonașul și ce fișier îl pornește),
// cheia lui în `jocuri` la categoria din test-categories.js, lumea lui de culori și
// cartonașul în jocuri.css, demonstrația în jocuri-demo.js și, dacă se salvează, numele și
// temele lui în jocuri-repo.js. Fiecare joc stă în fișierul lui și se aduce abia când intri
// în el: paginile fără jocuri nu încarcă nimic în plus.
//
// PUNCTAJELE rămân în contul elevului (jocuri_runde, 0143) și se văd în Comunitate:
// elevul la „Jocuri”, profesorul la Useri → Jocuri și pe profilul fiecăruia.
// =========================================================
import { isLoggedIn } from "../../shared/scripts/session.js";
import { intoarceAiciDupaConectare } from "../../shared/scripts/auth.js";
import { showToast } from "../../shared/scripts/toast.js";
import { countNoun } from "../../shared/scripts/format.js";
import { esc, puneStilul, puneLitera } from "./joc-comun.js";
import { pornesteEcranul, opresteEcranul } from "./joc-ecran.js";

/* `aduce`: fișierul jocului. `intra(root)` îl desenează, `pleaca()` îi oprește ceasul,
   `bilant()` dă recordul, ca HTML. `lume`: culorile paginii cât ești în el (jocuri.css).
   `font`: litera titlurilor lui. `stiluri`: foile lui, pe lângă jocuri.css.
   `profesor`: tabelul lui; `pas` e numele din drumul paginii.
   Exo 2 (VerbGame): cea aplecată vine ca font variabil, cu toate grosimile de la 200 la 900 într-un singur
   fișier, ca literele să se poată îngroșa lin (verbul care sosește, „×2”, „+10”); cea dreaptă rămâne numai
   la 700 (butoanele și albumul), într-un fișier mic. Aplecata era deja fișierul variabil, dar cerut la două
   grosimi fixe: acum se aduce la fel de mult. */
const JOCURI = {
  flashgame: {
    nume: "FlashGame", lume: "flash", font: "Bangers", stiluri: ["joc-flash.css", "joc-flash-text.css", "joc-mascota.css", "album.css"],
    spune: "10 întrebări rapide din gramatică, din textul literar și din textele studiate la clasă.",
    feluri: ["Peste 12.000 de întrebări", "Singur sau cu colegii", "Speciale, cu bonus"],
    aduce: () => import("./joc-flash.js").then((m) => ({
      intra: m.initJocFlash, pleaca: m.plecDinFlash, bilant: m.bilantFlash })),
    profesor: { hash: "flashgame-intrebari", nume: "Întrebările jocului", pas: "Întrebările",
      stiluri: ["flash-intrebari.css"],
      aduce: () => import("./flash-intrebari.js").then((m) => m.initFlashIntrebari) },
  },
  verbgame: {
    nume: "VerbGame", lume: "verb", font: "Exo+2:ital,wght@0,700;1,200..900", stiluri: ["joc-verb.css", "joc-mascota.css", "album.css"],
    spune: "O călătorie prin timpurile verbului: vezi o formă și îi alegi modul și timpul. Ai 3 vieți.",
    feluri: ["Peste 10.000 de forme", "3 niveluri", "Verbul de aur"],
    aduce: () => import("./joc-verb.js").then((m) => ({
      intra: m.initJocVerb, pleaca: m.plecDinVerb, bilant: m.bilantVerb })),
    profesor: { hash: "verbgame-verbe", nume: "Verbele jocului", pas: "Verbele",
      stiluri: ["flash-intrebari.css", "verb-tabel.css"],
      aduce: () => import("./verb-tabel.js").then((m) => m.initVerbTabel) },
  },
};

/* Pagina profesorului cu imaginile albumului, al tuturor jocurilor. */
const IMAGINI = { hash: "puzzle-imagini", nume: "Imaginile albumului", stiluri: ["flash-intrebari.css", "puzzle-imagini.css"],
  aduce: () => import("./puzzle-imagini.js").then((m) => m.initPuzzleImagini) };

let deschis = null; // { cheie, joc }: jocul în care ești acum, ca să i se oprească ceasul când pleci
let bilet = 0;      // ultima cerere; una mai veche, venită târziu, nu mai desenează
let peEcran = null; // ce se vede acum; un ecran nou începe de sus

/* Lumea de culori a ecranului. null = a paginii, cum era. */
function puneLumea(lume) {
  if ((lume || undefined) === document.body.dataset.lume) return;
  if (lume) document.body.dataset.lume = lume; else delete document.body.dataset.lume;
  masoaraAntetul();
}
/* La FlashGame, antetul site-ului e mai mic (jocuri.css), după cât de înalt e ecranul ori ce s-a ales în „Setări”:
   locul lui, pe care îl ține site-chrome.js, se măsoară din nou. */
const masoaraAntetul = () => dispatchEvent(new Event("resize"));
document.addEventListener("joc-ecran", masoaraAntetul);

/* Camera „Cu colegii” se îmbracă în lumea jocului ei: litera, foile, culorile, dispunerea din „Setări”. */
async function imbracaLumea(cheie) {
  const { stiluri, lume, font } = JOCURI[cheie];
  puneLitera(font);
  await Promise.all(["jocuri.css", "joc-ecran.css", "joc-incape.css", "joc-camera.css", ...stiluri].map(puneStilul));
  puneLumea(lume);
  pornesteEcranul();
}
function dezbracaLumea() { opresteEcranul(); puneLumea("hol"); }

/* Demonstrațiile din cartonașe, cât ești pe ecranul cu jocuri. */
let demonstratii = [];
function opresteDemonstratiile() {
  demonstratii.forEach((opreste) => opreste());
  demonstratii = [];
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
  nav.innerHTML = `<a href="/">Acasă</a>${sageata}<a href="/teste/">Teste</a>${sageata}`
    + pasi.map(([hash, nume], i) => (i === pasi.length - 1 ? esc(nume) : `<a href="#${hash}">${esc(nume)}</a>`)).join(sageata);
}

/** Desenează ce cere adresa (`unde` = hash-ul, fără „#”). */
export async function arataJocurile(root, cat, unde, { profesor = false } = {}) {
  const acesta = ++bilet;
  if (peEcran && peEcran !== unde) window.scrollTo({ top: 0, behavior: "instant" });
  peEcran = unde;
  document.body.dataset.nivel = cat.slug === "clasa-12" ? "liceu" : "gimnaziu";
  opresteDemonstratiile();
  if (profesor) taieImaginile();
  const alSau = profesor && (cat.jocuri || []).find((k) => JOCURI[k]?.profesor?.hash === unde);
  if (alSau || (profesor && unde === IMAGINI.hash)) {
    const { nume, profesor: tabel } = JOCURI[alSau] || { profesor: IMAGINI };
    pleacaDinJoc();
    puneLumea(null);
    drumul(cat, ...(alSau ? [[alSau, nume], ["", tabel.pas]] : [["", tabel.nume]]));
    const [deschideTabelul] = await Promise.all([tabel.aduce(), ...tabel.stiluri.map(puneStilul)]);
    if (acesta === bilet) deschideTabelul(root, cat);
    return;
  }
  // „Cu colegii” (joc-camera.js) ține de FlashGame, singurul joc cu camere: #camera, ori #camera=48217 (codul doar
  // se pune în câmp).
  if (unde === "camera" || unde.startsWith("camera=")) {
    drumul(cat, ["flashgame", JOCURI.flashgame.nume], ["", "Cu colegii"]);
    const [camera] = await Promise.all([import("./joc-camera.js"), ...["jocuri.css", "joc-ecran.css", "joc-incape.css", "joc-camera.css"].map(puneStilul)]);
    if (acesta !== bilet) return;
    if (deschis?.cheie !== "camera") { pleacaDinJoc(); puneLumea("hol"); }
    deschis = { cheie: "camera", joc: { pleaca: camera.plecDinCamera } };
    camera.intraInCamera(root, { cod: unde.slice(7), cat, imbraca: imbracaLumea, dezbraca: dezbracaLumea });
    return;
  }
  const cheie = (cat.jocuri || []).find((k) => k === unde && JOCURI[k]);
  if (!cheie) {
    pleacaDinJoc();
    drumul(cat);
    await puneStilul("jocuri.css");
    if (acesta !== bilet) return;
    puneLumea("hol");
    const gata = ecranulCuJocuri(root, cat, profesor, acesta);
    if (unde === "album" || unde === "puzzle") import("./album.js").then((m) => { if (acesta === bilet) m.deschideAlbumul({ main: root.closest("main") }); }).catch(() => {});
    await gata;
    return;
  }
  drumul(cat, [cheie, JOCURI[cheie].nume]);
  const { aduce, stiluri, lume, font } = JOCURI[cheie];
  puneLitera(font);
  const [joc] = await Promise.all([aduce(), ...["jocuri.css", "joc-ecran.css", "joc-incape.css", ...stiluri].map(puneStilul)]);
  if (acesta !== bilet) return;
  puneLumea(lume);
  // Același joc, desenat din nou (s-a aflat cine e conectat): runda începută rămâne.
  if (deschis?.cheie !== cheie || deschis?.cat !== cat.slug) pleacaDinJoc();
  deschis = { cheie, joc, cat: cat.slug };
  pornesteEcranul(); // dispunerea aleasă în „Setări” (joc-ecran.js), înainte de primul desen
  joc.intra(root, cat);
}

/** Ai plecat de la jocuri (înapoi la pagina clasei). */
export function pleacaDeLaJocuri() {
  bilet += 1;
  peEcran = null;
  drumul(null);
  opresteDemonstratiile();
  puneLumea(null);
  pleacaDinJoc();
}

function pleacaDinJoc() {
  deschis?.joc.pleaca();
  deschis = null;
  opresteEcranul();
}

/* Elevii primesc imaginile albumului bucată cu bucată, iar bucățile le taie browserul profesorului. De
   obicei sunt gata; dacă a rămas vreuna, se taie acum, fără să fie nevoie să faci ceva. */
let taiate = false;
async function taieImaginile() {
  if (taiate) return;
  taiate = true;
  try {
    const { gata, din } = await (await import("./album-taie.js")).taieCeARamas();
    if (gata) showToast(`Albumul e pregătit pentru elevi: ${countNoun(gata, "imagine tăiată", "imagini tăiate")} în piese.`, { kind: "success", duration: 5000 });
    if (gata < din) taiate = false; // mai încearcă la ecranul următor
  } catch { taiate = false; }
}

async function ecranulCuJocuri(root, cat, profesor, acesta) {
  const salvare = profesor ? "Punctajele elevilor rămân în conturile lor."
    : isLoggedIn() ? `Punctajul fiecărei runde rămâne în <a href="/comunitate/#jocuri">contul tău</a>.`
    : `Merge și fără cont, dar atunci punctajele nu se salvează. <a href="/comunitate/login/" data-cont>Intră în cont</a>`;
  root.className = "jcr-wrap";
  const chei = (cat.jocuri || []).filter((k) => JOCURI[k]);
  root.innerHTML = `<div class="jcr">
      <header class="jcr__cap">
        <h1 class="jcr__titlu jcr__cuburi" aria-label="Jocuri">${[..."Jocuri"].map((l, i) => `<span style="--i:${i}" aria-hidden="true">${l}</span>`).join("")}</h1>
        <p class="jcr__sub">Alege un joc. ${salvare}</p>
      </header>
      <ul class="jcr__lista">
        ${chei.map((k) => cartonas(k, JOCURI[k], profesor)).join("")}
      </ul>
      <p class="jcr__urmeaza">Urmează și alte jocuri.</p>
      ${profesor ? `<p class="jcr__prof">Numai pentru tine: <a href="/comunitate/#admin/jocuri">punctajele elevilor</a> · <a href="#puzzle-imagini">imaginile albumului</a> · <a href="#joc">grila de itemi a categoriei</a></p>` : ""}
    </div>`;
  root.querySelector("[data-cont]")?.addEventListener("click", intoarceAiciDupaConectare);
  puneLitera(...chei.map((k) => JOCURI[k].font));
  // Demonstrațiile vin după: cartonașele sunt bune de apăsat și fără ele.
  import("./jocuri-demo.js").then(({ pornesteDemo }) => {
    if (acesta !== bilet) return;
    opresteDemonstratiile();
    demonstratii = chei.map((k) => pornesteDemo(k, root.querySelector(`[data-demo="${k}"]`)));
  }).catch(() => {});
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
  return `<li class="jcr__card jcr__card--${cheie}">
      <div class="jcr__ecran" data-demo="${cheie}" aria-hidden="true"></div>
      <div class="jcr__corp">
        <div class="jcr__text">
          <h2 class="jcr__nume"><a href="#${cheie}"><span>${esc(j.nume)}</span></a></h2>
          <p class="jcr__spune">${esc(j.spune)}</p>
          <p class="jcr__feluri">${j.feluri.map((f) => `<span>${esc(f)}</span>`).join("")}</p>
          <p class="jcr__record" data-record="${cheie}"></p>
        </div>
        <span class="jcr__joaca" aria-hidden="true">Joacă</span>
        ${profesor && j.profesor ? `<a class="jcr__intrebari" href="#${j.profesor.hash}">🛠️ ${esc(j.profesor.nume)}</a>` : ""}
      </div>
    </li>`;
}
