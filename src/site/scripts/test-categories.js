// =========================================================
// Test categories — ONE source of truth (DRY), shared by:
//   • the /teste/ hub grid (tests-hub.js), and
//   • the dedicated category pages (test-category.js), one folder each.
// `slug` e numele examenului în bază și nu se schimbă. `adresa` e locul paginii, sub /teste/: admitere,
// gimnaziu sau liceu (din 28 dec. 2026; adresele vechi trec prin adrese-mutate.js).
// Each page borrows its category's colour, so the symbol and the page agree.
// Content Romanian, identifiers English.
// =========================================================
export const TEST_CATEGORIES = [
  { slug: "clasa-6", adresa: "gimnaziu/clasa-6", icon: "📘", color: "#0284c7", live: false,
    title: "Clasa a 6-a", desc: "Evaluarea Națională la clasa a VI-a — limbă și comunicare." },
  /* `jocuri`: bila nu mai duce la grila de itemi, ci la ecranul cu jocuri
     (jocuri.js), deschis tuturor. Lista spune ce jocuri are categoria; `live`
     rămâne despre banca de itemi, care aici încă nu e gata. */
  { slug: "clasa-8", adresa: "gimnaziu/clasa-8", icon: "📗", color: "#15803d", live: false, jocuri: ["flashgame", "verbgame"],
    title: "Clasa a 8-a", desc: "Evaluarea Națională — limba și literatura română." },
  { slug: "clasa-12", adresa: "liceu/clasa-12", icon: "🎓", color: "#6d28d9", live: false, jocuri: ["flashgame"],
    title: "Clasa a 12-a", desc: "Bacalaureat: proba de limba și literatura română." },
  { slug: "admitere-politie", adresa: "admitere/politie", icon: "🛡️", color: "#1d4ed8", live: false,
    title: "Admitere Poliție", desc: "Subiecte de limba română pentru admiterea la Academia de Poliție." },
  /* `pdfAici`: un clic pe un subiect îl deschide pe site, într-o fereastră cât ecranul
     (pdf-fereastra.js), cu buton de descărcare. Fără el, clicul îl descarcă. */
  { slug: "admitere-drept", adresa: "admitere/drept", icon: "⚖️", color: "#b45309", live: true, pdfAici: true,
    title: "Admitere Drept", desc: "Itemi de limba română de la admiterea la Facultatea de Drept (2002–2026)." },
  /* `coloane: "varianta"` spune cum e citit numele fișierului: aici primul
     cuvânt e VARIANTA (V1/V2), iar restul e sesiunea, deci un rând = o sesiune,
     cu variantele ei alături. Fără el (cazul obișnuit, ca la Drept), primul
     cuvânt e chiar sesiunea, iar un rând = un an. Două forme de tabel, spuse
     limpede, în loc de o ghicire care merge la unul și strică la celălalt. */
  /* `asezare: "banda"` schimbă FORMA panoului, nu citirea numelui: în loc de
     tabel, o bandă de ani cu buline (o bulină = o sesiune) și, dedesubt,
     sesiunile anului ales. Numai aici; Dreptul și celelalte rămân pe tabel. */
  { slug: "admitere-campina", adresa: "admitere/campina", icon: "👮", color: "#0f766e", live: true,
    coloane: "varianta", asezare: "banda",
    title: "Admitere Câmpina", desc: "Subiecte de limba română pentru admiterea la Școala de Agenți de Poliție „Vasile Lascăr” Câmpina." },
];

export const TEST_CAT_BY_SLUG = Object.fromEntries(TEST_CATEGORIES.map((c) => [c.slug, c]));
