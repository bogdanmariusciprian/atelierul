// =========================================================
// „CU COLEGII” · FlashGame: randatorul camerei. joc-camera.js îl aduce când camera e de FlashGame și îi
// cere numai HTML, din ce a trimis baza: formularul „Fă o cameră”, rezumatul setărilor, întrebarea (pe tablă
// și pe telefon), rezultatul și recapitularea de la sfârșit. Fără ceasuri, fără cereri spre bază, fără
// evenimente: pe toate le are joc-camera.js. VerbGame are, în faza 2, aceeași interfață (joc-camera-verb.js).
//
// Rădăcina e `.cam.fls`, deci variantele (.fls-opt), culorile lor și tușul din joc-flash.css se aplică și aici.
// Butoanele au numai data-cam (secțiunea 2.25 din proiect): atributele și formularele jocului de unul singur
// nu apar aici, fiindcă el ascultă pe aceeași rădăcină și pe document.
//
// Pe TABLĂ variantele sunt neutre: fără numere și fără culori pe poziții (fiecare telefon le are în altă
// ordine, deci „apasă pe a doua” ori „pe roșu” nu înseamnă nimic). Pe TELEFON sunt numerotate și colorate,
// ca la jocul de unul singur.
// =========================================================
import { TEME_FLASH, TEME_FLASH_12 } from "../../shared/scripts/jocuri-repo.js";
import { aduTextele } from "../../shared/scripts/flash-repo.js";
import { countNoun, plural } from "../../shared/scripts/format.js";
import { esc } from "./joc-comun.js";

export const JOC = "flashgame";
export const NUME = "FlashGame";
/** Clasa rădăcinii, lângă `.cam` (lumea jocului, din jocuri.js, e „flash”). */
export const CLASA = "fls";

const SECUNDE = [20, 30, 45];
const IMPLICIT = { tema: null, secunde: 30, minus: true, pas: "singur" };
const FELURI = {
  grila: { nume: "Grilă", indemn: "Alege varianta corectă." },
  completare: { nume: "Completare", indemn: "Scrie cuvântul care lipsește, apoi apasă „Trimite”." },
  intrus: { nume: "Intrusul", indemn: "Trei variante se potrivesc, una nu: apasă pe cea care nu se potrivește." },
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
    </fieldset>
    <fieldset class="cam-alegere">
      <legend class="tgame-cfg-lab">După fiecare întrebare</legend>
      <div class="tgame-chips">${pastila("cam-pas", "singur", s.pas === "gazda" ? "gazda" : "singur", "Merge singur mai departe")}${pastila("cam-pas", "gazda", s.pas === "gazda" ? "gazda" : "singur", "Aștept să apăs eu „Mai departe”")}</div>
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
    pas: f.get("cam-pas") === "gazda" ? "gazda" : "singur",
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

/** Întrebarea, ori, cu `pas.rezultat` și faza „rezultate”, rezultatul.
 *  `tabla`: ecranul gazdei care nu joacă (variante neutre, mari; la rezultat, câți au ales fiecare variantă).
 *  `faza`: „intrebare” (se poate răspunde), „timp” (s-a terminat timpul), „rezultate”.
 *  `trimis`: răspunsul meu la întrebarea aceasta ({ ales, stare: trimite | trimis | nu | tarziu }), ori null.
 *  `scris`: ce era scris în câmpul de la completare, ca să nu se piardă când foaia se desenează din nou. */
export function pasHtml(pas, { tabla = false, faza = "intrebare", trimis = null, scris = "" } = {}) {
  const q = pas?.intrebare;
  if (!q) return "";
  const r = faza === "rezultate" ? pas.rezultat || null : null;
  const ales = trimis?.ales ?? (pas.ales == null ? null : String(pas.ales));
  const incuiat = tabla || !!r || faza !== "intrebare" || (trimis ? trimis.stare !== "nu" : ales != null);
  // „Nu s-a putut trimite”: răspunsul n-a ajuns, deci variantele arată ca înainte de el (alese din nou, nu stinse)
  const reia = !r && trimis?.stare === "nu";
  const f = felul(q.tip);
  const stare = r ? (r.anulata || r.bun == null ? "" : r.bun ? " is-bun" : " is-gresit") : "";
  const corp = q.tip === "completare" ? completareHtml(q, { tabla, r, ales, incuiat, scris })
    : varianteHtml(q, { tabla, r, ales: reia ? null : ales, incuiat });
  return `<article class="tgame-card fls-card cam-card${q.special ? " is-speciala" : ""}${stare}">
      <div class="fls-meta cam-meta">
        <span class="fls-fel fls-fel--${esc(q.tip)}">${esc(f.nume)}</span>
        <span class="fls-tema">${q.text && !TEME_FLASH_12.some((t) => t.key === q.domeniu) ? "Text studiat: " : ""}${esc(q.tema)}</span>
      </div>
      ${q.special ? `<p class="cam-insigna">${STEA}<span>Specială: punctele se dublează</span></p>` : ""}
      ${corp}
      ${r ? rezultatHtml(pas, { tabla, ales }) : ""}
    </article>`;
}

function varianteHtml(q, { tabla, r, ales, incuiat }) {
  const variante = Array.isArray(q.variante) ? q.variante : [];
  const intrus = q.tip === "intrus";
  const bunLa = r && !r.anulata ? r.bun_la : null;
  if (tabla) {
    const cati = r && Array.isArray(r.cati) ? r.cati.map((x) => Number(x) || 0) : null;
    const tot = cati ? cati.reduce((a, b) => a + b, 0) : 0;
    return `<p class="tgame-q fls-q cam-q">${text(q.enunt)}</p>
      <div class="cam-variante cam-variante--tabla" data-cate="${variante.length}">${variante.map((v, k) => {
        const buna = bunLa === k;
        return `<div class="cam-v${buna ? " is-buna" : r ? " is-alta" : ""}" style="--i:${k}">
            <span class="cam-v__t">${text(v)}</span>
            ${buna && intrus ? `<span class="fls-opt__spune">intrusul</span>` : ""}
            ${cati ? `<span class="cam-v__cati"><i style="--p:${tot ? (cati[k] / tot).toFixed(3) : 0}"></i><b>${cati[k]}</b><span class="cam-ascuns"> ${cati[k] === 1 ? "a ales-o" : "au ales-o"}</span></span>` : ""}
          </div>`;
      }).join("")}</div>`;
  }
  const aleasa = ales != null && /^\d$/.test(ales) ? Number(ales) : null;
  return `<p class="tgame-q fls-q cam-q">${text(q.enunt)}</p>
    <div class="cam-variante" data-cate="${variante.length}">${variante.map((v, k) => {
      const cls = ["tgame-opt", "fls-opt", "cam-opt"];
      let eticheta = "";
      if (r) {
        if (k === bunLa) { cls.push("opt-correct"); if (intrus) { cls.push("is-scoasa"); eticheta = "intrusul"; } }
        else if (k === aleasa) { cls.push("opt-wrong"); eticheta = intrus ? "se potrivea" : "ai ales"; }
        else cls.push("is-stinsa");
      } else if (aleasa != null) cls.push(k === aleasa ? "opt-picked" : "is-stinsa");
      else if (incuiat) cls.push("is-stinsa");
      if (intrus && !incuiat) cls.push("fls-opt--taie");
      return `<button type="button" class="${cls.join(" ")}" style="--i:${k}" data-cam="alege" data-k="${k}"${incuiat ? " disabled" : ""}${k === aleasa ? ` aria-pressed="true"` : ""}>
          <span class="tgame-opt__k">${k + 1}</span>
          <span class="tgame-opt__t">${text(v)}</span>
          ${eticheta ? `<span class="fls-opt__spune">${eticheta}</span>` : ""}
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
  const camp = `<input class="fls-camp cam-camp" name="cam-cuvant" type="text" size="11" maxlength="40" autocomplete="off"
      autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Cuvântul care lipsește" value="${esc(valoare)}"${incuiat ? " disabled" : ""} />`;
  return `<form class="cam-form" novalidate>
      <p class="tgame-q fls-q cam-q">${text(q.enunt).replace("___", () => camp)}</p>
      <div class="fls-taste cam-taste">
        <span class="fls-litere" role="group" aria-label="Litere cu diacritice">${["ă", "â", "î", "ș", "ț"].map((l) =>
          `<button type="button" class="fls-litera" data-cam="litera" data-v="${l}"${incuiat ? " disabled" : ""}>${l}</button>`).join("")}</span>
        <button type="submit" class="tgame-btn tgame-btn--primary"${incuiat ? " disabled" : ""}>Trimite</button>
      </div>
    </form>`;
}

/* Sub întrebare, după judecare. Pe telefon: verdictul, răspunsul corect, explicația. Pe tablă: explicația. */
function rezultatHtml(pas, { tabla, ales }) {
  const q = pas.intrebare, r = pas.rezultat;
  if (r.anulata) return `<div class="cam-jos"><p class="tgame-verdict is-mute">Întrebarea a fost anulată: nu se dau puncte pentru ea.</p></div>`;
  const explicatie = r.explicatie ? `<p class="fls-explicatie cam-explicatie">${text(r.explicatie)}</p>` : "";
  if (tabla) {
    const raspuns = q.tip === "completare" ? "" : `<p class="cam-corect">${q.tip === "intrus" ? "Intrusul" : "Răspunsul corect"}: <b>${text(r.raspuns)}</b></p>`;
    return `<div class="cam-jos">${raspuns}${explicatie}</div>`;
  }
  const [cls, spus] = verdict(pas);
  const scris = q.tip === "completare" && r.bun === false && ales ? `<p class="cam-scris">Ai scris: „${esc(ales)}”.</p>` : "";
  return `<div class="cam-jos">
      <p class="tgame-verdict ${cls} cam-verdict">${esc(spus)}</p>
      ${scris}
      <p class="cam-corect">${q.tip === "intrus" ? "Intrusul" : "Răspunsul corect"}: <b>${text(r.raspuns)}</b></p>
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
      ${completare ? "" : `<p class="fls-recap__r">${q.tip === "intrus" ? "Intrusul" : "Corect"}: <b>${text(r.raspuns)}</b></p>`}
      ${tu}
      ${cati}
      ${r.explicatie ? `<p class="fls-recap__e">${text(r.explicatie)}</p>` : ""}
    </li>`;
}

/** „Întrebarea 3 din 12” (tabla, numărătoarea), ori, scurt, „3 / 12” (telefonul). */
export const aCata = (loc, n, scurt = false) => (scurt ? `${loc} / ${n}` : `Întrebarea ${loc} din ${n}`);
/** Cum se cheamă ce vine: „Prima întrebare vine în” / „Următoarea întrebare vine în”. */
export const vineIn = (loc) => (loc <= 1 ? "Prima întrebare vine în" : "Următoarea întrebare vine în");
/** „7 răspunsuri corecte din 12”. */
export const bune = (b, n) => `${b} ${plural(b, "răspuns corect", "răspunsuri corecte")} din ${n}`;
