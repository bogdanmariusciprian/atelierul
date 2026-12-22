// =========================================================
// NOTELE PROFESORULUI din VerbGame (0159). La o formă, profesorul poate completa cerința ori scrie o
// explicație (Jocuri → „Verbele jocului”, verb-tabel.js); de obicei, după ce un elev a semnalat-o.
//
//   • CERINȚA se vede sub formă, cât se răspunde, în locul ținut pentru „ce înseamnă timpul”, care vine
//     abia după răspuns. Niciodată la verbul de aur: acolo se alege chiar forma, iar cerința ar putea-o
//     da (nici baza nu o trimite acolo).
//   • EXPLICAȚIA vine numai cu verdictul: în cartonașul lui și, la sfârșitul rundei, la „De reținut”.
//     Lângă ea, ca să se înțeleagă, și cerința de la întrebare.
//
// Textul profesorului se arată ca text, niciodată ca HTML; rândurile lui rămân, iar cuvintele legate cu
// cratimă („naște-mă”) nu se rup la cratimă. Le cheamă joc-verb.js: cerintaHtml în scenă (scenaHtml),
// explicatieHtml la explicația verdictului (explicatiaHtml). joc-verb.js aduce modulul fără să depindă de
// el: dacă lipsește ori nu vine, jocul merge mai departe fără note.
// Stilurile: joc-verb-note.css, aduse odată cu modulul.
// =========================================================
import { esc, puneStilul } from "./joc-comun.js";

if (typeof document !== "undefined") puneStilul("joc-verb-note.css")?.catch(() => {});

const text = (t) => (typeof t === "string" ? t.trim() : "");

/* Cuvintele legate cu cratimă („naște-mă”, „într-o”, „dă-mi-l”) stau pe un singur rând: altfel „naște-”
   ar rămâne la capăt de rând, iar „mă” ar trece singur pe următorul. Un lanț foarte lung se poate rupe
   totuși, ca să nu iasă din ecran pe un telefon îngust. Pe textul deja scăpat de HTML: entitățile lui
   („&amp;”) se termină în „;”, deci nu se pot lipi de o cratimă. */
const legate = (h) => h.replace(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)+/gu, (w) => (w.length <= 24 ? `<span class="vrb-cratima">${w}</span>` : w));
const textHtml = (t) => legate(esc(t));

/** Cerința profesorului, sub formă, cât se răspunde. "" după răspuns, la verbul de aur ori fără cerință.
 *  Poartă și „vrb-sens”: are haina pastilei de dedesubt și locul ei, iar balonul astronautului o ocolește.
 *  `--semne`: cât de lungă e; pe ecranele mici, cea lungă se scrie mai mărunt (joc-verb-note.css). */
export function cerintaHtml(q) {
  const t = q && !q.aur && !q.raspuns ? text(q.cerinta) : "";
  return t ? `<p class="vrb-sens vrb-ceri" style="--semne:${[...t].length}">${textHtml(t)}</p>` : "";
}

/** Nota profesorului, după verdict: cerința de la întrebare (nu și la verbul de aur, unde nu s-a văzut)
 *  și explicația. "" dacă n-are niciuna. `q`: verbul, cu `raspuns` (verdictul serverului). */
export function explicatieHtml(q) {
  const r = q?.raspuns || {}, cer = q?.aur ? "" : text(r.cerinta), exp = text(r.explicatie);
  if (!cer && !exp) return "";
  return `<div class="vrb-prof" role="note">${cer ? `<p class="vrb-prof__cer"><b>Cerința:</b> ${textHtml(cer)}</p>` : ""}${
    exp ? `<p class="vrb-prof__exp">${textHtml(exp)}</p>` : ""}</div>`;
}
