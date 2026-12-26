// =========================================================
// Lessons catalogue — single source of truth (DRY).
// `ready: true` + `href` + `slug` = lesson has a real page.
// `href` is the CLEAN root-relative URL (folder with index.html —
// no .html in the address). `slug` is the STABLE internal id used by
// exercises, progress, notebook links etc. — never rename it, even if
// the URL changes.
// Entries without `ready` are just planned titles (shown as
// "în curând", not clickable) so we can preview the structure.
// `domain` matches a slug in domains.js.
// =========================================================
export const LESSONS = [
  // ---------- Morfologie ----------
  {
    domain: "morfologie",
    slug: "morfologie-substantiv",
    title: "Substantivul: cazuri și funcții sintactice",
    href: "lectii/morfologie/substantivul/",
    summary: "Cele cinci cazuri și rolul substantivului în propoziție.",
    ready: true,
  },
  {
    domain: "morfologie",
    slug: "morfologie-verbul",
    title: "Verbul: moduri, timpuri și conjugare",
    href: "lectii/morfologie/verbul/",
    summary: "Moduri personale și nepersonale, timpuri și persoana/numărul.",
    ready: true,
  },
  {
    domain: "morfologie",
    slug: "morfologie-adjectivul",
    title: "Adjectivul: acord și grade de comparație",
    href: "lectii/morfologie/adjectivul/",
    summary: "Acordul cu substantivul și cele patru grade de comparație.",
    ready: true,
  },
  /* gimnaziu:morfologie – lecții interactive, scrise în Diverse/lectii-gimnaziu */
  {
    domain: "morfologie",
    slug: "morfologie-substantivul-feluri",
    title: "Substantivul: felurile, genul și numărul",
    href: "lectii/morfologie/substantivul-feluri-gen-numar/",
    summary: "Comun și propriu, simplu și compus, cele trei genuri, defective, colective, plurale cu sensuri diferite.",
    clase: "V–VII",
    ready: true,
  },
  {
    domain: "morfologie",
    slug: "morfologie-articolul",
    title: "Articolul: hotărât, nehotărât, genitival, demonstrativ",
    href: "lectii/morfologie/articolul/",
    summary: "Cele patru feluri de articole, acordul lui „al, a, ai, ale”, „cel” și scrierea cu un i, doi sau trei.",
    clase: "V–VII",
    ready: true,
  },
  {
    domain: "morfologie",
    slug: "morfologie-prepozitia",
    title: "Prepoziția și cazul cerut de ea",
    href: "lectii/morfologie/prepozitia/",
    summary: "Simple, compuse, locuțiuni: ce leagă, ce caz cer și ce greșeli te pândesc.",
    clase: "V–VII",
    ready: true,
  },
  /* /gimnaziu:morfologie */
  { domain: "morfologie", title: "Pronumele: tipuri și forme" },
  { domain: "morfologie", title: "Numeralul: cardinal, ordinal și celelalte" },
  { domain: "morfologie", title: "Adverbul și gradele lui de comparație" },
  { domain: "morfologie", title: "Conjuncția: coordonatoare și subordonatoare" },
  { domain: "morfologie", title: "Interjecția" },

  // ---------- Vocabular ----------
  {
    domain: "vocabular",
    slug: "vocabular-imbogatire",
    title: "Mijloacele de îmbogățire a vocabularului",
    href: "lectii/vocabular/imbogatirea-vocabularului/",
    summary: "Derivarea, compunerea, conversiunea și împrumuturile.",
    ready: true,
  },
  /* gimnaziu:vocabular – lecții interactive, scrise în Diverse/lectii-gimnaziu */
  {
    domain: "vocabular",
    slug: "vocabular-camp-lexical",
    title: "Câmpul lexical",
    href: "lectii/vocabular/campul-lexical/",
    summary: "Cuvinte legate prin sens: cum le aduni, cum scoți intrusul, cum le deosebești de familia lexicală.",
    clase: "V–VII",
    ready: true,
  },
  {
    domain: "vocabular",
    slug: "vocabular-familia-lexicala",
    title: "Familia lexicală",
    href: "lectii/vocabular/familia-lexicala/",
    summary: "Cuvânt de bază, rădăcină, derivate, compuse, conversiune și cum scoți intrușii din familie.",
    clase: "VII–VIII",
    ready: true,
  },
  {
    domain: "vocabular",
    slug: "vocabular-sinonimele",
    title: "Sinonimele",
    href: "lectii/vocabular/sinonimele/",
    summary: "Alt cuvânt, același sens: cum recunoști sinonimele, cum le alegi după context și cum scapi de repetiții.",
    clase: "V–VIII",
    ready: true,
  },
  {
    domain: "vocabular",
    slug: "vocabular-derivarea-cu-sufixe",
    title: "Derivarea cu sufixe. Diminutive și augmentative",
    href: "lectii/vocabular/derivarea-cu-sufixe/",
    summary: "Rădăcină și sufix, ce arată sufixele, diminutive și augmentative, explicarea unui derivat.",
    clase: "VII–VIII",
    ready: true,
  },
  /* /gimnaziu:vocabular */
  { domain: "vocabular", title: "Antonimele" },
  { domain: "vocabular", title: "Omonimele" },
  { domain: "vocabular", title: "Paronimele" },
  { domain: "vocabular", title: "Cuvântul polisemantic. Sensurile cuvântului" },
  { domain: "vocabular", title: "Sensul propriu și sensul figurat" },
  { domain: "vocabular", title: "Arhaisme, regionalisme și neologisme" },

  // ---------- Fonetică ----------
  // Introducerea stă PRIMA: e temelia pe care se sprijină restul domeniului.
  // Ea împarte sunetele în vocale, semivocale și consoane; fără împărțirea
  // asta, „diftong" și „hiat" din lecția următoare n-au din ce fi făcute.
  {
    domain: "fonetica",
    slug: "fonetica-introducere",
    title: "Noțiuni de fonetică",
    href: "lectii/fonetica/introducere/",
    summary: "Definiția, clasificarea sunetelor articulate și grupurile de sunete vocalice.",
    ready: true,
    // `board` = lecția are tablă interactivă, adică butonul #LaTablă. Steagul
    // stă AICI, lângă lecție, nu în hub: catalogul e singurul loc care știe
    // ce cuprinde fiecare lecție, iar semnul din traseu se desenează din el.
    board: true,
  },
  {
    domain: "fonetica",
    slug: "fonetica-grupuri-vocalice",
    title: "Grupurile de sunete vocalice: diftong, triftong, hiat",
    href: "lectii/fonetica/grupurile-vocalice/",
    summary: "Cum recunoști și desparți grupurile vocalice.",
    ready: true,
  },
  /* gimnaziu:fonetica – lecții interactive, scrise în Diverse/lectii-gimnaziu */
  {
    domain: "fonetica",
    slug: "fonetica-litera-i",
    title: "Litera „i” și valorile ei",
    href: "lectii/fonetica/litera-i/",
    summary: "Vocală, semivocală, i „șoptit” ori literă ajutătoare; când scrii i, ii sau iii.",
    clase: "V–VIII",
    ready: true,
  },
  /* /gimnaziu:fonetica */
  { domain: "fonetica", title: "Sunetul și litera. Alfabetul limbii române" },
  { domain: "fonetica", title: "Silaba" },
  { domain: "fonetica", title: "Despărțirea cuvintelor în silabe" },
  { domain: "fonetica", title: "Accentul" },
  { domain: "fonetica", title: "Grupurile de litere: ce, ci, ge, gi, che, chi, ghe, ghi" },
  { domain: "fonetica", title: "Corespondența sunet – literă" },

  // ---------- Sintaxa propoziției ----------
  /* gimnaziu:sintaxa-propozitiei – lecții interactive, scrise în Diverse/lectii-gimnaziu */
  {
    domain: "sintaxa-propozitiei",
    slug: "propozitie-predicatul-verbal",
    title: "Predicatul verbal",
    href: "lectii/sintaxa-propozitiei/predicatul-verbal/",
    summary: "Cum îl găsești, prin ce se exprimă, ce cuvinte intră în el și ce forme nu pot fi predicat.",
    clase: "V–VIII",
    ready: true,
  },
  {
    domain: "sintaxa-propozitiei",
    slug: "propozitie-predicatul-nominal",
    title: "Predicatul nominal",
    href: "lectii/sintaxa-propozitiei/predicatul-nominal/",
    summary: "Opt verbe copulative, numele predicativ, cele trei roluri ale lui „a fi”, acordul și capcanele.",
    clase: "VI–VIII",
    ready: true,
  },
  /* /gimnaziu:sintaxa-propozitiei */

  // ---------- Sintaxa frazei ----------
  {
    domain: "sintaxa-frazei",
    slug: "sintaxa-frazei-introducere",
    title: "Introducere: metoda de analiză a frazei",
    href: "lectii/sintaxa-frazei/introducere/",
    summary: "Câte predicate, atâtea propoziții – descâlcim fraza pas cu pas, cu cercuri, pătrate și bare.",
    ready: true,
    board: true,
  },
  /* gimnaziu:sintaxa-frazei – lecții interactive, scrise în Diverse/lectii-gimnaziu */
  {
    domain: "sintaxa-frazei",
    slug: "fraza-atributiva",
    title: "Propoziția subordonată atributivă",
    href: "lectii/sintaxa-frazei/atributiva/",
    summary: "Cum o recunoști, pe cine determină, ce o introduce și când o desparți prin virgulă.",
    clase: "a VIII-a",
    ready: true,
  },
  {
    domain: "sintaxa-frazei",
    slug: "fraza-completiva-directa",
    title: "Completiva directă",
    href: "lectii/sintaxa-frazei/completiva-directa/",
    summary: "Cum o recunoști, cine o cere, ce o introduce, cum o contragi și ce virgulă primește.",
    clase: "a VIII-a",
    ready: true,
  },
  {
    domain: "sintaxa-frazei",
    slug: "fraza-completiva-indirecta",
    title: "Completiva indirectă",
    href: "lectii/sintaxa-frazei/completiva-indirecta/",
    summary: "Propoziția care răspunde la „cui?”: cine o cere, prin ce se leagă și cu ce se confundă.",
    clase: "a VIII-a",
    ready: true,
  },
  /* /gimnaziu:sintaxa-frazei */
  { domain: "sintaxa-frazei", title: "Propoziția și fraza" },
  { domain: "sintaxa-frazei", title: "Propoziția principală și propoziția secundară" },
  { domain: "sintaxa-frazei", title: "Coordonarea (copulativă, adversativă…)" },
  { domain: "sintaxa-frazei", title: "Subordonarea în frază" },
  { domain: "sintaxa-frazei", title: "Propoziția subordonată subiectivă" },
  { domain: "sintaxa-frazei", title: "Propoziția subordonată predicativă" },
  { domain: "sintaxa-frazei", title: "Propozițiile circumstanțiale" },

  // ---------- Redactare ----------
  {
    domain: "redactare",
    slug: "redactare-text-argumentativ",
    title: "Textul argumentativ",
    href: "lectii/redactare/textul-argumentativ/",
    summary: "Structura unei argumentări clare și convingătoare.",
    ready: true,
  },
  { domain: "redactare", title: "Textul descriptiv" },
  { domain: "redactare", title: "Textul narativ (redactare)" },
  { domain: "redactare", title: "Rezumatul" },
  { domain: "redactare", title: "Caracterizarea unui personaj" },
  { domain: "redactare", title: "Scrisoarea și cererea" },
  { domain: "redactare", title: "Eseul structurat" },
  { domain: "redactare", title: "Comentariul literar" },
  { domain: "redactare", title: "Compunerea liberă" },

  // ---------- Lectură ----------
  {
    domain: "lectura",
    slug: "lectura-text-narativ",
    title: "Textul narativ: lectură și înțelegere",
    href: "lectii/lectura/textul-narativ/",
    summary: "Un text narativ cu întrebări de înțelegere.",
    ready: true,
  },
  {
    domain: "lectura",
    slug: "lectura-redactare-enunturi",
    title: "Redactare: de la 5 la 18 enunțuri",
    href: "lectii/lectura/redactare-enunturi/",
    summary: "Cinci enunțuri, rescrise cu tot mai multe detalii: 8, 14, 18.",
    ready: true,
    board: true,
  },
  /* gimnaziu:lectura – lecții interactive, scrise în Diverse/lectii-gimnaziu */
  {
    domain: "lectura",
    slug: "lectura-figuri-de-stil-1",
    title: "Figuri de stil: personificarea, comparația, epitetul, enumerația, repetiția",
    href: "lectii/lectura/figuri-de-stil-1/",
    summary: "Cum recunoști cinci figuri de stil, cu ce se confundă și cum le explici rolul într-un răspuns.",
    clase: "V–VIII",
    ready: true,
  },
  /* /gimnaziu:lectura */
  { domain: "lectura", title: "Textul liric" },
  { domain: "lectura", title: "Textul dramatic" },
  { domain: "lectura", title: "Textul nonliterar" },
  { domain: "lectura", title: "Moduri de expunere: narațiune, descriere, dialog" },
  { domain: "lectura", title: "Genurile literare: epic, liric, dramatic" },
  { domain: "lectura", title: "Ideea principală și ideea secundară" },
  { domain: "lectura", title: "Planul simplu și planul dezvoltat de idei" },

  // ---------- Literatură (liceu) ----------
  /* O PAGINĂ ÎNTREAGĂ, ADUSĂ DIN AFARĂ, ca tabla de la sintaxa frazei: poemul
     cu adnotările lui Marius, cu tema și cu uneltele lui. Nu cheamă bara
     site-ului, dinadins („fără titlul paginii, fără navul paginii; pui doar o
     săgeată discretă «Către site»"), deci în listă e singurul loc din care se
     poate ajunge la ea.
     A stat la Lectură până la 4 octombrie 2026. S-a mutat doar domeniul:
     adresa și `slug`-ul rămân, fiindcă pe ele stau progresul elevilor și fișa
     claselor a XII-a din modulul Liceu (`school_fise`, 0096). */
  {
    domain: "literatura-liceu",
    slug: "lectura-luceafarul",
    title: "Luceafărul: strofe și adnotări",
    href: "lectii/lectura/luceafarul/",
    summary: "Poemul întreg, pe tablouri, cu adnotări și zece imagini.",
    ready: true,
  },
  {
    domain: "literatura-liceu",
    slug: "literatura-simbolismul",
    title: "Simbolismul",
    href: "lectii/literatura-liceu/simbolismul/",
    summary: "De la manifestul lui Moréas la trăsăturile curentului.",
    ready: true,
  },
];

/** The lesson entry for a STABLE slug (or null). Use this instead of
 *  building URLs from the slug — the URL lives only in `href`. */
export function lessonBySlug(slug) {
  return LESSONS.find((l) => l.slug === slug) || null;
}

/** Clean root-relative URL for a slug ("" if the lesson has no page). */
export function lessonHrefBySlug(slug) {
  return lessonBySlug(slug)?.href || "";
}

/** The STABLE slug of the lesson page we're ON (reads data-lesson-slug,
 *  with a legacy fallback to the old filename convention). */
export function currentLessonSlug() {
  const el = document.querySelector("[data-lesson-slug]");
  if (el) return el.dataset.lessonSlug;
  const file = location.pathname.split("/").pop().replace(".html", "");
  return file === "index" || file === "" ? null : file;
}
