// =========================================================
// Adresele tabloului de administrare: ce scrie după „#admin" și ce unealtă
// se deschide. Desenul e în admin-tablou.js; aici e numai drumul.
//
// Adresele vechi (`#admin/moderare`, `#admin/utilizatori`, `#admin/prezentare`)
// rămân în picioare: sunt scrise în bara site-ului, în pagina jocurilor și în
// semnele tale de carte, iar o adresă moartă e o pagubă tăcută.
// Content Romanian, identifiers English.
// =========================================================
import { LESSONS } from "../../shared/scripts/lessons-index.js";
import { TEST_CATEGORIES } from "../../site/scripts/test-categories.js";

/** Părțile unei lecții în tablou. „Textul” nu e printre ele: el stă în pagina
 *  lecției, deci acolo duce o legătură, nu o filă goală. */
export const PARTI_LECTIE = [
  { slug: "tabla", nume: "Banca de cuvinte" },
  { slug: "exercitii", nume: "Exerciții" },
];

/** Uneltele care se deschid în tablou. `id` e ce ține minte starea, `slug` e ce
 *  scrie în adresă. */
export const INTRARI = [
  { id: "acasa", slug: "" },
  { id: "moderation", slug: "moderare" },
  { id: "lessonQueue", slug: "lectii-propuse" },
  { id: "todos", slug: "de-facut" },
  { id: "lessons", slug: "lectii" },
  { id: "tests", slug: "teste" },
  { id: "challenges", slug: "provocari" },
  { id: "challengeQueue", slug: "provocari-propuse" },
  { id: "bonus", slug: "bonus" },
  { id: "users", slug: "utilizatori" },
  { id: "pupil", slug: "elev" },
  { id: "games", slug: "jocuri" },
  { id: "overview", slug: "statistici" },
  { id: "site", slug: "setari" },
  { id: "gamification", slug: "gamificare" },
];

/** Adresele vechi, care trebuie să ducă tot undeva. Se citesc, nu se scriu. */
const ALIAS = { prezentare: "statistici", dashboard: "statistici", descarcabile: "teste", conturi: "utilizatori" };

const PE_SLUG = Object.fromEntries(INTRARI.map((i) => [i.slug, i]));
const PE_ID = Object.fromEntries(INTRARI.map((i) => [i.id, i]));
const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;

/**
 * Citește `#admin/...` și întoarce ce trebuie deschis; `null` = nu e adresă de tablou.
 *
 *   #admin                           → tabloul, cu toate uneltele
 *   #admin/moderare                  → o unealtă
 *   #admin/lectii/<lectie>/<parte>   → o parte a unei lecții
 *   #admin/teste/<examen>            → un examen
 *   #admin/elev/<cont>               → fișa unui elev
 */
export function citesteRuta(hash) {
  const h = String(hash || "").replace(/^#/, "");
  if (h !== "admin" && !h.startsWith("admin/")) return null;
  const buc = h.split("/").filter(Boolean).slice(1);
  const gol = { tab: "acasa", lectie: null, parte: null, examen: null, elev: null };
  const intrare = buc[0] ? PE_SLUG[ALIAS[buc[0]] || buc[0]] : null;
  if (!intrare) return gol;

  if (intrare.id === "lessons") {
    const lectie = buc[1] && LESSONS.some((l) => l.slug === buc[1]) ? buc[1] : null;
    // „/lectie” e partea veche, cu textul; acum lecția se deschide la banca ei.
    const parte = !lectie ? null : PARTI_LECTIE.some((p) => p.slug === buc[2]) ? buc[2] : "tabla";
    return { ...gol, tab: "lessons", lectie, parte };
  }
  if (intrare.id === "tests") {
    return { ...gol, tab: "tests", examen: TEST_CATEGORIES.some((c) => c.slug === buc[1]) ? buc[1] : null };
  }
  if (intrare.id === "pupil") return UUID.test(buc[1] || "") ? { ...gol, tab: "pupil", elev: buc[1] } : { ...gol, tab: "users" };
  return { ...gol, tab: intrare.id };
}

/** Adresa pentru starea de acum. Perechea lui `citesteRuta`. */
export function scrieRuta({ tab, lectie, parte, examen, elev }) {
  const intrare = PE_ID[tab];
  if (!intrare?.slug) return "#admin";
  if (tab === "lessons" && lectie) return `#admin/lectii/${lectie}/${parte || "tabla"}`;
  if (tab === "tests" && examen) return `#admin/teste/${examen}`;
  if (tab === "pupil") return elev ? `#admin/elev/${elev}` : "#admin/utilizatori";
  return `#admin/${intrare.slug}`;
}
