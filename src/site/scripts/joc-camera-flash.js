// =========================================================
// „CU COLEGII” · FlashGame: randatorul camerei. joc-camera.js îl aduce când camera e de FlashGame și îi
// cere HTML, din ce a trimis baza: formularul „Fă o cameră”, rezumatul setărilor, întrebarea (pe tablă și pe
// telefon), rezultatul și recapitularea de la sfârșit. Fără cereri spre bază și fără evenimente: pe toate le are
// joc-camera.js. Sunetele, animațiile și mascota, ca la jocul de unul singur, sunt în joc-camera-flash-viu.js
// (`viu`). VerbGame are, în faza 2, aceeași interfață (joc-camera-verb.js).
//
// Rădăcina e `.cam.fls`, deci variantele (.fls-opt), culorile lor și tușul din joc-flash.css se aplică și aici.
// Butoanele au numai data-cam (secțiunea 2.25 din proiect): atributele și formularele jocului de unul singur
// nu apar aici, fiindcă el ascultă pe aceeași rădăcină și pe document.
//
// Pe TABLĂ variantele sunt neutre: fără numere și fără culori pe poziții (fiecare telefon le are în altă
// ordine, deci „apasă pe a doua” ori „pe roșu” nu înseamnă nimic). Pe TELEFON sunt numerotate și colorate,
// ca la jocul de unul singur, fără verde: verdele e păstrat pentru răspunsul corect (joc-flash.css).
//
// La REZULTAT, pe toate ecranele: varianta corectă e singura verde, celelalte își pierd culoarea, iar sub fiecare
// stau numele celor care au ales-o (rezultat.cine, de la 0166; dacă baza nu-l trimite, numele nu apar).
// Cine joacă mai vede, lângă rezultatul lui, două grupuri de colegi: „Au răspuns corect” (se bucură) și „Au greșit”
// (se întristează o clipă). Pe un ecran lat stau pe laturile cărții, pe telefon sub verdict (joc-camera.css).
// =========================================================
import { TEME_FLASH, TEME_FLASH_12 } from "../../shared/scripts/jocuri-repo.js";
import { aduTextele } from "../../shared/scripts/flash-repo.js";
import { countNoun, plural } from "../../shared/scripts/format.js";
import { esc } from "./joc-comun.js";
import { vorbaPunctajului } from "./joc-flash-simt.js";
import { eticheta } from "./joc-flash-eticheta.js";
import { cuLamuriri } from "./joc-lamuriri.js";
import { viu, celulele, fitilul } from "./joc-camera-flash-viu.js";

export { viu };

export const JOC = "flashgame";
export const NUME = "FlashGame";
/** Clasa rădăcinii, lângă `.cam` (lumea jocului, din jocuri.js, e „flash”). */
export const CLASA = "fls";
/** Clasa mesei (.cam-masa): mascota se ițește de după carte, ca la jocul de unul singur. */
export const MASA = "fls-asaza";

const SECUNDE = [20, 30, 45];
const IMPLICIT = { tema: null, secunde: 30, minus: true };
const FELURI = {
  grila: { nume: "Grilă", indemn: "Alege varianta corectă." },
  completare: { nume: "Completare", indemn: "Scrie cuvântul care lipsește, apoi apasă „Trimite”." },
  intrus: { nume: "Intrusul", indemn: "Trei variante se potrivesc, una nu: apasă pe cea care nu se potrivește." },
  adevarat: { nume: "Adevărat sau fals", indemn: "Citește afirmația. Este adevărată sau falsă?" },
};
const STEA = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3.5L24.7 14.5L36.6 15.6L27.6 23.5L30.3 35.2L20 29L9.7 35.2L12.4 23.5L3.4 15.6L15.3 14.5z"/></svg>`;

/* {cuvânt} din enunț = cuvântul subliniat la care se referă întrebarea; [[fragment]] = un text citat (liceu, 0160):
   în enunț, pe rândul lui, deasupra întrebării, cu bara din stânga; în variante, cursiv (ca text() din joc-flash.js). */
const text = (t) => esc(t).replace(/\{([^{}]+)\}/g, "<u>$1</u>").replace(/\[\[([\s\S]+?)\]\]/g, '<i class="fls-pasaj">$1</i>');
const felul = (tip) => FELURI[tip] || FELURI.grila;

/* Temele, după clasă (0160): la clasa a 12-a „Toate” trimite „liceu”. */
const temele = (clasa) => (clasa === 12 ? TEME_FLASH_12 : TEME_FLASH);
/* Un text de liceu (o operă de pe raftul clasei a 12-a, 0164) e din clasele 9–12; ale gimnaziului, din 5–8. */
const deLiceu = (t) => Number(t?.clasa) > 8;
/* Clasa unor setări: cheile de liceu sunt numai ale lor, un text își are clasa lui, iar tema goală rămâne „toate de
   la a 8-a” (0161). */
function clasaTemei(tema, texte = []) {
  if (TEME_FLASH_12.some((t) => t.key === tema)) return 12;
  const slug = typeof tema === "string" && tema.startsWith("text:") ? tema.slice(5) : null;
  return slug && deLiceu(texte.find((t) => t.slug === slug)) ? 12 : 8;
}

/** Ce mai trebuie formularului și rezumatului: textele studiate (titlul și clasa lor), din bază, de la amândouă
 *  clasele; setariHtml le alege pe ale clasei. */
export async function pregateste() {
  const texte = await aduTextele().catch(() => []);
  return { texte: Array.isArray(texte) ? texte : [] };
}

// ---------- „Fă o cameră” ----------

/* O pastilă de ales: un buton radio, îmbrăcat ca pastilele jocului (joc-camera.css). */
const pastila = (nume, val, ales, eticheta) => `<label class="tgame-chip cam-pastila">
    <input type="radio" name="${nume}" value="${esc(val)}"${String(val) === String(ales) ? " checked" : ""} /><span>${esc(eticheta)}</span></label>`;

/** Câmpurile formularului „Fă o cameră” (ori „Schimbă setările”). Toate au name="cam-…". `clasa`: a paginii, la
 *  „Fă o cameră”; fără ea (în cameră), clasa camerei, din tema ei: o cameră de liceu își păstrează temele. */
export function setariHtml(setari = {}, { texte = [], clasa = null } = {}) {
  const s = { ...IMPLICIT, ...(setari || {}) };
  const cl = clasa === 12 || clasa === 8 ? clasa : clasaTemei(s.tema, texte);
  const teme = temele(cl);
  texte = texte.filter((t) => deLiceu(t) === (cl === 12)); // raftul clasei: textele gimnaziului ori operele liceului
  const slug = typeof s.tema === "string" && s.tema.startsWith("text:") ? s.tema.slice(5) : null;
  const cuText = !!slug && texte.some((t) => t.slug === slug);
  const tema = cuText ? "text" : (teme.find((t) => t.key === s.tema) ?? teme[0]).key ?? "";
  const minus = s.minus === false ? "nu" : "da";
  return `<fieldset class="cam-alegere">
      <legend class="tgame-cfg-lab">Tema</legend>
      <div class="tgame-chips">${teme.map((t) => pastila("cam-tema", t.key ?? "", tema, t.nume)).join("")}${texte.length ? pastila("cam-tema", "text", tema, cl === 12 ? "O operă studiată" : "Un text studiat") : ""}</div>
      ${texte.length ? `<select class="cam-text" name="cam-text" aria-label="${cl === 12 ? "Opera studiată" : "Textul studiat"}">${texte.map((t) =>
        `<option value="${esc(t.slug)}"${t.slug === slug ? " selected" : ""}>${esc(t.titlu)}</option>`).join("")}</select>` : ""}
    </fieldset>
    <fieldset class="cam-alegere">
      <legend class="tgame-cfg-lab">Timp pe întrebare</legend>
      <div class="tgame-chips">${SECUNDE.map((x) => pastila("cam-secunde", x, SECUNDE.includes(Number(s.secunde)) ? Number(s.secunde) : 30, `${x} de secunde`)).join("")}</div>
    </fieldset>
    <fieldset class="cam-alegere">
      <legend class="tgame-cfg-lab">Răspuns greșit</legend>
      <div class="tgame-chips">${pastila("cam-minus", "da", minus, "−10 puncte (la întrebările cu variante)")}${pastila("cam-minus", "nu", minus, "Fără minus")}</div>
    </fieldset>`;
}

/** Setările alese în formular, ca în contractul 5.1. */
export function citesteSetari(form) {
  const f = new FormData(form);
  const tema = String(f.get("cam-tema") || "") || null;
  const secunde = Number(f.get("cam-secunde"));
  return {
    tema: tema === "text" ? (f.get("cam-text") ? `text:${f.get("cam-text")}` : null) : tema,
    secunde: SECUNDE.includes(secunde) ? secunde : 30,
    minus: f.get("cam-minus") !== "nu",
  };
}

/** Numele temei, ca pentru oameni, din amândouă clasele: un telefon intrat prin /camera e pe pagina clasei a 8-a,
 *  dar camera poate fi de liceu. */
function numeleTemei(tema, texte = []) {
  if (!tema) return "Toate temele";
  if (tema === "liceu") return "Toate temele (clasa a 12-a)";
  if (String(tema).startsWith("text:")) return texte.find((t) => t.slug === tema.slice(5))?.titlu || "Un text studiat";
  return [...TEME_FLASH, ...TEME_FLASH_12].find((t) => t.key === tema)?.nume || "Toate temele";
}

/** „Gramatică · 30 de secunde · 12 întrebări”. */
export function rezumat(setari = {}, { texte = [] } = {}) {
  const s = { ...IMPLICIT, ...(setari || {}) };
  const cate = (Number(s.cate) || 10) + (s.speciale == null ? 2 : Number(s.speciale) || 0);
  return [numeleTemei(s.tema, texte), countNoun(Number(s.secunde) || 30, "secundă", "secunde"), countNoun(cate, "întrebare", "întrebări")].join(" · ");
}

/** Ce se spune la minus, pe telefon, în sala de așteptare ("" = fără minus). */
export const despreMinus = (setari = {}) => (setari?.minus === false ? "" : "Răspuns greșit: −10 puncte, la întrebările cu variante.");

// ---------- întrebarea și rezultatul ----------

/** Pe telefon, între bord și carte: bateria rundei și fitilul, ca la jocul de unul singur. */
export function deasupra(st, faza, trimis = null) {
  if (!st.eu?.joaca) return "";
  const c = celulele(st, faza), judecate = c.filter((x) => x.cum && x.cum !== "acum").length, bune = c.filter((x) => x.cum === "ok").length;
  const { k, oprit, putin } = fitilul(st, faza, trimis);
  return `<div class="fls-baterie cam-baterie" role="img" aria-label="Întrebarea ${st.loc} din ${st.n}. ${bune} ${plural(bune, "corectă", "corecte")} din ${judecate}.">${c.map((x) =>
    `<i class="${x.stea ? "stea " : ""}${x.cum}">${x.stea ? STEA : ""}</i>`).join("")}</div>
    <div class="fls-ceas cam-fitil${putin ? " is-putin" : ""}${oprit ? " is-oprit" : ""}" style="--k:${k}" aria-hidden="true"><i style="transform:scaleX(${k})"></i></div>`;
}

/** La sfârșit, pe telefon: cercul cu răspunsurile corecte, mascota lângă el și vorba de sub ele. `din`: câte s-au
 *  judecat. Cifrele se spun și în rândul de dedesubt, deci cercul nu se mai citește o dată. */
export function scorHtml(st, din) {
  if (!(din > 0)) return "";
  const b = Number(st.eu?.bune) || 0, p = Math.round((100 * b) / din);
  return `<div class="fls-scor cam-scor" style="--p:${p}" aria-hidden="true"><b class="fls-scor__n">${b}</b><span>din <span data-din>${din}</span></span><div class="fls-mascota"></div></div>
    <p class="cam-final__vorba">${p >= 100 ? "Fără nicio greșeală!" : vorbaPunctajului(p)}</p>`;
}

/** Vestea răspunsului meu, pe cartea de pe telefon, fără s-o desenez din nou: baloanele rămân unde pluteau, iar
 *  varianta apăsată rămâne apăsată. Aceleași stări ca în varianteHtml și completareHtml. */
export function potrivesteCartea(card, pas, { faza, trimis = null }) {
  const reia = trimis?.stare === "nu", ales = reia ? null : trimis?.ales ?? null;
  const incuiat = faza !== "intrebare" || (trimis ? !reia : false);
  card.classList.toggle("is-verific", incuiat); // baloanele stau pe loc, ca la „se verifică”
  if (pas?.intrebare?.tip === "completare") {
    const camp = card.querySelector(".cam-camp");
    if (camp && incuiat && ales != null && camp.value !== ales) camp.value = ales;
    for (const x of card.querySelectorAll(".cam-form :is(input, button)")) x.disabled = incuiat;
    return;
  }
  for (const b of card.querySelectorAll(".cam-opt")) {
    const eu = ales != null && b.dataset.k === String(ales);
    b.classList.toggle("opt-picked", eu);
    b.classList.toggle("is-stinsa", incuiat && !eu);
    b.disabled = incuiat;
    if (eu) b.setAttribute("aria-pressed", "true"); else b.removeAttribute("aria-pressed");
  }
}

/** Îndemnul de sub variante, pe telefon, cât nu ai răspuns. */
export const indemn = (pas) => felul(pas?.intrebare?.tip).indemn;

/** Ce spune telefonul după judecare (clasa verdictului, textul). */
export function verdict(pas) {
  const r = pas?.rezultat;
  if (!r) return null;
  if (r.anulata) return ["is-mute", "Întrebarea a fost anulată."];
  if (r.bun == null) return ["is-mute", "Nu a venit niciun răspuns."];
  if (r.bun) return ["ok", `Răspuns corect: +${countNoun(Math.max(0, Number(r.puncte) || 0), "punct", "puncte")}`];
  if (pas.intrebare?.tip === "completare") return ["no", "Nu e cuvântul căutat."];
  const p = Number(r.puncte) || 0;
  return ["no", p < 0 ? `Răspuns greșit: −${countNoun(-p, "punct", "puncte")}` : "Răspuns greșit."];
}

/** De unde vin punctele unui răspuns bun: 50 pentru răspuns, iar restul (cel mult 50) pentru viteză; la o întrebare
 *  specială, de două ori pe atât. "" = nu e nimic de împărțit. (Socoteala e a bazei: _camera_puncte.) */
export function deUndeVin(pas) {
  const r = pas?.rezultat, p = Number(r?.puncte) || 0, baza = pas?.intrebare?.special ? 100 : 50;
  if (!r || r.anulata || r.bun !== true || p < baza) return "";
  return `${baza} pentru răspuns, ${p - baza} pentru viteză`;
}

/* Cine ce a răspuns: numele, cu bulina lor. `om` (din joc-camera.js) scrie numele ca text, `eu` e numărul meu. */
const numeleLor = (lista, { om, eu }) => lista.map((j) => `<span class="cam-ales${j.nr === eu ? " is-eu" : ""}">${om(j)}</span>`).join(`<span class="cam-ascuns">, </span>`);
/* Sub o variantă: cei care au ales-o. */
const cineAAles = (lista, cu) => (lista.length ? `<span class="cam-cine"><span class="cam-ascuns">${lista.length === 1 ? "A ales-o" : "Au ales-o"}: </span>${numeleLor(lista, cu)}</span>` : "");
/* (Nu cu plural(): acela pune „de” de la 20 în sus, bun la substantive, nu la verbe.)
   Un rând întreg: „N-au răspuns: …”; la completare și „Au răspuns corect: …”, „Au greșit: …” (nu și ce a scris fiecare:
   un cuvânt scris de un elev n-ajunge pe ecranele celorlalți). */
const randulLor = (lista, cu, cls, unul, multi) => (lista.length
  ? `<p class="cam-cine-rand ${cls}"><b>${lista.length === 1 ? unul : multi}:</b> ${numeleLor(lista, cu)}</p>` : "");
const faraRaspuns = (cine, cu) => randulLor(cine.filter((j) => j.bun == null), cu, "is-fara", "N-a răspuns", "N-au răspuns");
/* Semnele grupurilor: o stea care râde, un nor care plouă puțin, trei puncte. */
const SEMN = {
  "is-bine": `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3.5L24.7 14.5L36.6 15.6L27.6 23.5L30.3 35.2L20 29L9.7 35.2L12.4 23.5L3.4 15.6L15.3 14.5z"/><g><path d="M16.2 17.2v2.2M23.8 17.2v2.2M15.6 22.4q4.4 4.4 8.8 0"/></g></svg>`,
  "is-rau": `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11.5 25.5a6.8 6.8 0 0 1-.6-13.5 9.6 9.6 0 0 1 18.3-1.6 7.6 7.6 0 0 1-.4 15.1z"/><g><path d="M16.2 14.8v2.2M23.8 14.8v2.2M16.4 21.6q3.6-2.8 7.2 0"/></g><g class="cam-picuri"><path d="M13.5 29.5v3.4"/><path d="M20 29.5v3.4"/><path d="M26.5 29.5v3.4"/></g></svg>`,
  "is-fara": `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15"/><g><path d="M13 20v.1M20 20v.1M27 20v.1"/></g></svg>`,
};
/* Colegii mei, după cum au răspuns, fără mine (pe mine mă spune verdictul). Întâi ceilalți: cui a greșit i se arată
   primii cei care au răspuns corect, cui a răspuns corect, cei care au greșit. La întrebările cu variante, numele celor
   care au răspuns sunt deja sub variante, deci aici ajung primele opt; la completare sunt numai aici, deci toate. Cine
   n-a răspuns nu e sub nicio variantă: se scriu mereu toți. */
function grupurile(cine, cu, { bun, toate }) {
  const grup = (cls, unul, multi, care, toti = toate) => {
    const l = cine.filter((j) => j.nr !== cu.eu && care(j)), n = !toti && l.length > 9 ? 8 : l.length;
    return !l.length ? "" : `<div class="cam-grup ${cls}"><p class="cam-grup__t">${SEMN[cls]}<b>${l.length === 1 ? unul : multi}<span class="cam-ascuns">:</span></b></p>
        <p class="cam-grup__nume">${numeleLor(l.slice(0, n), cu)}${n < l.length ? `<span class="cam-ales cam-ales--rest"><span class="cam-ascuns"> și încă </span>+${l.length - n}</span>` : ""}</p></div>`;
  };
  const bine = grup("is-bine", "A răspuns corect", "Au răspuns corect", (j) => j.bun === true);
  const rau = grup("is-rau", "A greșit", "Au greșit", (j) => j.bun === false) + grup("is-fara", "N-a răspuns", "N-au răspuns", (j) => j.bun == null, true);
  const st = bine && `<div class="cam-latura is-st">${bine}</div>`, dr = rau && `<div class="cam-latura is-dr">${rau}</div>`;
  return st || dr ? `<div class="cam-grupuri">${bun ? dr + st : st + dr}</div>` : "";
}
/* Lista din bază, numai când are cu cine să te compari. */
const cineRaspunde = (r, om) => (om && r && !r.anulata && Array.isArray(r.cine) && r.cine.length > 1 ? r.cine : []);

/** Întrebarea, ori, cu `pas.rezultat` și faza „rezultate”, rezultatul.
 *  `tabla`: ecranul gazdei care nu joacă (variante neutre, mari; la rezultat, câți au ales fiecare variantă).
 *  `faza`: „intrebare” (se poate răspunde), „timp” (s-a terminat timpul), „rezultate”.
 *  `trimis`: răspunsul meu la întrebarea aceasta ({ ales, stare: trimite | trimis | nu | tarziu }), ori null.
 *  `scris`: ce era scris în câmpul de la completare, ca să nu se piardă când foaia se desenează din nou.
 *  `om`, `eu`: cum se scrie un nume și numărul meu din cameră, pentru „cine ce a răspuns”. */
export function pasHtml(pas, { tabla = false, faza = "intrebare", trimis = null, scris = "", om = null, eu = null } = {}) {
  const q = pas?.intrebare;
  if (!q) return "";
  const r = faza === "rezultate" ? pas.rezultat || null : null;
  const ales = trimis?.ales ?? (pas.ales == null ? null : String(pas.ales));
  const incuiat = tabla || !!r || faza !== "intrebare" || (trimis ? trimis.stare !== "nu" : ales != null);
  // „Nu s-a putut trimite”: răspunsul n-a ajuns, deci variantele arată ca înainte de el (alese din nou, nu stinse)
  const reia = !r && trimis?.stare === "nu";
  const f = felul(q.tip);
  const cine = cineRaspunde(r, om), cu = { om, eu };
  const stare = r ? (r.anulata || r.bun == null ? "" : r.bun ? " is-bun" : " is-gresit") : "";
  const corp = q.tip === "completare" ? completareHtml(q, { tabla, r, ales, incuiat, scris })
    : varianteHtml(q, { tabla, r, ales: reia ? null : ales, incuiat, cine, cu });
  const noua = faza === "intrebare" && (tabla || !incuiat) ? " is-noua" : !r && incuiat && !tabla ? " is-verific" : "";
  return `<div class="fls-mascota"></div>
    <article class="tgame-card fls-card cam-card${q.special ? " is-speciala" : ""}${stare}${noua}">
      <div class="fls-meta cam-meta">
        <span class="fls-fel fls-fel--${esc(q.tip)}">${esc(f.nume)}</span>
        <span class="fls-tema">${esc(eticheta(q))}</span>
      </div>
      ${q.special ? `<p class="cam-insigna">${STEA}<span>Specială: punctele se dublează</span></p>` : ""}
      ${corp}
      ${r ? rezultatHtml(pas, { tabla, ales, cine, cu }) : ""}
    </article>`;
}

function varianteHtml(q, { tabla, r, ales, incuiat, cine, cu }) {
  const variante = Array.isArray(q.variante) ? q.variante : [];
  const intrus = q.tip === "intrus";
  const bunLa = r && !r.anulata ? r.bun_la : null;
  const aratata = bunLa != null ? " is-aratata" : "", auAles = (k) => cineAAles(cine.filter((j) => j.la === k), cu);
  if (tabla) {
    const cati = r && Array.isArray(r.cati) ? r.cati.map((x) => Number(x) || 0) : null;
    const tot = cati ? cati.reduce((a, b) => a + b, 0) : 0;
    return `<p class="tgame-q fls-q cam-q">${text(q.enunt)}</p>
      <div class="cam-variante cam-variante--tabla${aratata}${cine.length ? " are-nume" : ""}${cine.length > 16 ? " are-multi" : ""}" data-cate="${variante.length}">${variante.map((v, k) => {
        const buna = bunLa === k;
        return `<div class="cam-v${buna ? " is-buna" : r ? " is-alta" : ""}" style="--i:${k}">
            <span class="cam-v__t">${text(v)}</span>
            ${buna ? `<span class="fls-opt__spune is-corecta">răspunsul corect</span>` : ""}
            ${cati ? `<span class="cam-v__cati"><i style="--p:${tot ? (cati[k] / tot).toFixed(3) : 0}"></i><b>${cati[k]}</b><span class="cam-ascuns"> ${cati[k] === 1 ? "a ales-o" : "au ales-o"}</span></span>` : ""}
            ${auAles(k)}
          </div>`;
      }).join("")}</div>${faraRaspuns(cine, cu)}`;
  }
  const aleasa = ales != null && /^\d$/.test(ales) ? Number(ales) : null;
  return `<p class="tgame-q fls-q cam-q">${text(q.enunt)}</p>
    <div class="cam-variante fls-variante${q.tip === "adevarat" ? " fls-variante--af" : ""}${aratata}" data-cate="${variante.length}">${variante.map((v, k) => {
      const cls = ["tgame-opt", "fls-opt", "cam-opt"];
      let eticheta = "";
      if (r) {
        if (k === bunLa) { cls.push("opt-correct"); eticheta = k === aleasa ? "răspunsul tău, corect" : "răspunsul corect"; if (intrus) cls.push("is-scoasa"); }
        else if (k === aleasa && r.anulata) { cls.push("opt-picked"); eticheta = "răspunsul tău"; } // anulată: nici bun, nici greșit
        else if (k === aleasa) { cls.push("opt-wrong"); eticheta = "răspunsul tău"; }
        else cls.push("is-stinsa");
      } else if (aleasa != null) cls.push(k === aleasa ? "opt-picked" : "is-stinsa");
      else if (incuiat) cls.push("is-stinsa");
      if (intrus && !r) cls.push("fls-opt--taie");
      return `<button type="button" class="${cls.join(" ")}" style="--i:${k}" data-cam="alege" data-k="${k}" data-i="${k}"${incuiat ? " disabled" : ""}${k === aleasa ? ` aria-pressed="true"` : ""}>
          <span class="tgame-opt__k">${k + 1}</span>
          <span class="tgame-opt__t">${text(v)}</span>
          ${eticheta ? `<span class="fls-opt__spune${k === bunLa ? " is-corecta" : r.anulata ? "" : " is-gresita"}">${eticheta}</span>` : ""}
          ${auAles(k)}
        </button>`;
    }).join("")}</div>`;
}

function completareHtml(q, { tabla, r, ales, incuiat, scris }) {
  if (r) {
    const cuvant = r.anulata ? `<span class="cam-gol" aria-label="cuvântul care lipsește"></span>`
      : `<b class="fls-cuvant${r.bun ? "" : " is-corectat"}">${esc(r.raspuns)}</b>`;
    return `<p class="tgame-q fls-q cam-q">${text(q.enunt).replace("___", () => cuvant)}</p>`;
  }
  if (tabla) return `<p class="tgame-q fls-q cam-q">${text(q.enunt).replace("___", () => `<span class="cam-gol" aria-label="cuvântul care lipsește"></span>`)}</p>`;
  const valoare = ales ?? scris ?? "";
  const camp = `<input class="fls-camp cam-camp" name="cam-cuvant" type="text" size="15" maxlength="40" autocomplete="off"
      autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Răspunsul tău..." aria-label="Cuvântul care lipsește" value="${esc(valoare)}"${incuiat ? " disabled" : ""} />`;
  return `<form class="cam-form" novalidate>
      <p class="tgame-q fls-q cam-q">${text(q.enunt).replace("___", () => camp)}</p>
      <div class="fls-taste cam-taste">
        <button type="submit" class="tgame-btn tgame-btn--primary"${incuiat ? " disabled" : ""}>Trimite</button>
      </div>
    </form>`;
}

/* Sub întrebare, după judecare. Pe telefon: verdictul, răspunsul corect, explicația. Pe tablă: explicația. */
function rezultatHtml(pas, { tabla, ales, cine, cu }) {
  const q = pas.intrebare, r = pas.rezultat;
  if (r.anulata) return `<div class="cam-jos"><p class="tgame-verdict is-mute">Întrebarea a fost anulată: nu se dau puncte pentru ea.</p></div>`;
  const explicatie = r.explicatie ? `<p class="fls-explicatie cam-explicatie">${cuLamuriri(text(r.explicatie))}</p>` : "";
  const lor = !tabla || q.tip !== "completare" ? "" : randulLor(cine.filter((j) => j.bun === true), cu, "is-bine", "A răspuns corect", "Au răspuns corect")
    + randulLor(cine.filter((j) => j.bun === false), cu, "is-rau", "A greșit", "Au greșit") + faraRaspuns(cine, cu);
  if (tabla) {
    const raspuns = q.tip === "completare" ? "" : `<p class="cam-corect">${q.tip === "intrus" ? "Intrusul" : "Răspunsul corect"}: <b>${text(r.raspuns)}</b></p>`;
    return `<div class="cam-jos">${lor}${raspuns}${explicatie}</div>`;
  }
  const [cls, spus] = verdict(pas), impartite = deUndeVin(pas);
  const scris = q.tip === "completare" && r.bun === false && ales ? `<p class="cam-scris">Ai scris: „${esc(ales)}”.</p>` : "";
  return `<div class="cam-jos">
      <p class="tgame-verdict ${cls} cam-verdict">${esc(spus)}</p>
      ${impartite ? `<p class="cam-impartite">${esc(impartite)}</p>` : ""}
      ${scris}
      <p class="cam-corect">${q.tip === "intrus" ? "Intrusul" : "Răspunsul corect"}: <b>${text(r.raspuns)}</b></p>
      ${grupurile(cine, cu, { bun: r.bun === true, toate: q.tip === "completare" })}
      ${explicatie}
    </div>`;
}

/** O întrebare din recapitularea de la podium: enunțul, răspunsul corect, explicația și, pe telefon, ce ai
 *  răspuns tu. `tabla`: ecranul gazdei care nu joacă; n-are răspunsuri ale lui (baza îi trimite `ales: null`),
 *  deci nici rândul „Ai ales…” / „Nu a venit niciun răspuns.”, ci câți au ales fiecare variantă. */
export function recapHtml(pas, { tabla = false } = {}) {
  const q = pas?.intrebare, r = pas?.rezultat || {};
  if (!q) return "";
  if (r.anulata) return `<li class="fls-recap cam-recap is-neutra"><p class="fls-recap__q">${text(q.enunt)}</p><p class="fls-recap__t">Întrebarea a fost anulată.</p></li>`;
  const completare = q.tip === "completare";
  const enunt = completare ? text(q.enunt).replace("___", () => `<b class="fls-cuvant">${esc(r.raspuns)}</b>`) : text(q.enunt);
  const aTa = tabla || pas.ales == null ? null : completare ? String(pas.ales) : q.variante?.[Number(pas.ales)] ?? null;
  const puncte = r.puncte == null ? "" : ` <span class="cam-recap__p">${r.puncte > 0 ? "+" : r.puncte < 0 ? "−" : ""}${countNoun(Math.abs(r.puncte), "punct", "puncte")}</span>`;
  const tu = tabla ? ""
    : r.bun === true ? `<p class="fls-recap__r">Ai răspuns corect.${puncte}</p>`
    : aTa != null ? `<p class="fls-recap__t">Ai ${completare ? "scris" : q.tip === "intrus" ? "eliminat" : "ales"}: ${completare ? `„${esc(aTa)}”` : text(aTa)}.${puncte}</p>`
    : r.bun === false || pas.ales === undefined ? "" : `<p class="fls-recap__t">Nu a venit niciun răspuns.</p>`;
  const cati = Array.isArray(r.cati) && q.variante ? `<p class="cam-recap__cati">${q.variante.map((v, k) =>
    `<span${k === r.bun_la ? ` class="is-buna"` : ""}>${text(v)}: <b>${Number(r.cati[k]) || 0}</b></span>`).join("")}</p>` : "";
  // marginea din stânga: verde la răspunsul bun, roșie la cel greșit ori lipsă (ca la jocul de unul singur), neutră pe tablă
  return `<li class="fls-recap cam-recap ${tabla ? "is-neutra" : r.bun === true ? "ok" : "no"}">
      ${q.special ? `<p class="fls-recap__s">${STEA}Specială</p>` : ""}
      <p class="fls-recap__q">${enunt}</p>
      ${completare ? "" : `<p class="fls-recap__r">${q.tip === "intrus" ? "Intrusul" : q.tip === "adevarat" ? "Răspunsul" : "Corect"}: <b>${text(r.raspuns)}</b></p>`}
      ${tu}
      ${cati}
      ${r.explicatie ? `<p class="fls-recap__e">${cuLamuriri(text(r.explicatie))}</p>` : ""}
    </li>`;
}

/** „Întrebarea 3 din 12” (tabla, numărătoarea), ori, scurt, „3 / 12” (telefonul). */
export const aCata = (loc, n, scurt = false) => (scurt ? `${loc} / ${n}` : `Întrebarea ${loc} din ${n}`);
/** Cum se cheamă ce vine: „Prima întrebare vine în” / „Următoarea întrebare vine în”. */
export const vineIn = (loc) => (loc <= 1 ? "Prima întrebare vine în" : "Următoarea întrebare vine în");
/** „7 răspunsuri corecte din 12”. */
export const bune = (b, n) => `${b} ${plural(b, "răspuns corect", "răspunsuri corecte")} din ${n}`;
