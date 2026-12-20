// =========================================================
// VerbGame: cum se numesc căsuțele conjugării și regulile jocului.
//
// O CĂSUȚĂ e un număr de la 1 la 75, același ca în bază (migrarea 0144): 1–66 sunt
// cele unsprezece timpuri cu șase persoane, câte șase la rând (eu, tu, el/ea, noi, voi,
// ei/ele); 67–70 imperativul (tu, voi, apoi negativ: tu, voi); 71–75 modurile
// nepersonale. TIMPUL e de la 1 la 17, în aceeași ordine.
//
// Le folosesc jocul (joc-verb.js), tabelul profesorului (verb-tabel.js) și punctajele din
// Comunitate (punctaje-jocuri.js). Punctele se socotesc și în bază (_verb_puncte, 0145):
// regula se schimbă în amândouă locurile.
// =========================================================

/** Cele 17 timpuri. `inseamna`: ce arată modul; `regula`: după ce se recunoaște. */
export const TIMPURI = [null,
  { mod: "indicativ", timp: "prezent", regula: "Prezentul indicativ n-are nici auxiliar, nici „să”: „eu plec”." },
  { mod: "indicativ", timp: "imperfect", regula: "Imperfectul arată o acțiune trecută, neterminată. Se recunoaște după -am, -ai, -a, -am, -ați, -au: „eu plecam”." },
  { mod: "indicativ", timp: "perfect compus", regula: "Perfectul compus = am, ai, a, am, ați, au + participiul: „eu am plecat”." },
  { mod: "indicativ", timp: "perfect simplu", regula: "Perfectul simplu arată o acțiune încheiată de curând. Se recunoaște după -i, -și, -răm, -răți, -ră; la „el/ea” n-are terminație: „eu plecai”, „noi plecarăm”." },
  { mod: "indicativ", timp: "mai-mult-ca-perfect", regula: "Mai-mult-ca-perfectul arată o acțiune petrecută înaintea alteia, tot din trecut. Se recunoaște după -se-: „eu plecasem”, „noi plecaserăm”." },
  { mod: "indicativ", timp: "viitor", regula: "Viitorul = voi, vei, va, vom, veți, vor + infinitivul fără „a”: „eu voi pleca”." },
  { mod: "indicativ", timp: "viitor anterior", regula: "Viitorul anterior = voi, vei, va, vom, veți, vor + „fi” + participiul: „eu voi fi plecat”." },
  { mod: "conjunctiv", timp: "prezent", regula: "Conjunctivul se recunoaște după „să”. La prezent, după „să” vine verbul: „eu să plec”." },
  { mod: "conjunctiv", timp: "perfect", regula: "Conjunctivul perfect = „să fi” + participiul. Forma e aceeași la toate persoanele; numai pronumele spune cine." },
  { mod: "condițional-optativ", timp: "prezent", regula: "Condiționalul-optativ prezent = aș, ai, ar, am, ați, ar + infinitivul fără „a”: „eu aș pleca”." },
  { mod: "condițional-optativ", timp: "perfect", regula: "Condiționalul-optativ perfect = aș, ai, ar, am, ați, ar + „fi” + participiul: „eu aș fi plecat”." },
  { mod: "imperativ", timp: "", regula: "Imperativul e un ordin ori un îndemn și are numai persoana a II-a: „tu pleacă!”, „voi plecați!”." },
  { mod: "infinitiv", timp: "prezent", regula: "Infinitivul e forma din dicționar, cu „a” în față. N-are persoană, deci nici pronume." },
  { mod: "infinitiv", timp: "perfect", regula: "Infinitivul perfect = „a fi” + participiul. N-are persoană, deci nici pronume." },
  { mod: "gerunziu", timp: "", regula: "Gerunziul se termină în -ând ori în -ind. N-are persoană, deci nici pronume." },
  { mod: "participiu", timp: "", regula: "Participiul se termină în -t ori în -s; cu el se fac timpurile compuse: „am plecat”. N-are persoană, deci nici pronume." },
  { mod: "supin", timp: "", regula: "Supinul = o prepoziție („de”, „la”, „pentru”) + forma participiului: „de plecat”. N-are persoană, deci nici pronume." },
];

export const PRONUME = ["", "eu", "tu", "el/ea", "noi", "voi", "ei/ele"];
const PERSOANE = ["", "persoana I, singular", "persoana a II-a, singular", "persoana a III-a, singular",
  "persoana I, plural", "persoana a II-a, plural", "persoana a III-a, plural"];

/** Timpul (1–17) și persoana (1–6; 0 = fără) ale unei căsuțe. */
export const timpul = (cod) => (cod <= 66 ? Math.floor((cod + 5) / 6) : cod <= 70 ? 12 : cod - 58);
export const persoana = (cod) => (cod <= 66 ? ((cod - 1) % 6) + 1 : cod <= 70 ? (cod % 2 ? 2 : 5) : 0);

const mare = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** „Indicativ, mai-mult-ca-perfect”; „Gerunziu”. */
export const numeleTimpului = (g) => mare([TIMPURI[g].mod, TIMPURI[g].timp].filter(Boolean).join(", "));
/** „persoana I, plural”; la modurile nepersonale, chiar asta. */
export const numelePersoanei = (cod) => PERSOANE[persoana(cod)] || "mod nepersonal";
/** „indicativ, mai-mult-ca-perfect, persoana I, plural”; „gerunziu”. Fără persoană: numai
 *  modul și timpul. */
export const numeleFormei = (cod, cuPersoana = true) => {
  const t = numeleTimpului(timpul(cod));
  return t.charAt(0).toLowerCase() + t.slice(1) + (cuPersoana && persoana(cod) ? `, ${PERSOANE[persoana(cod)]}` : "");
};

/** A câta e o căsuță în rândul timpului ei, cum vine rândul în verdict (`rand`), de la 0. */
export const loculInRand = (cod) => (cod <= 66 ? persoana(cod) - 1 : cod <= 70 ? cod - 67 : cod - 71);

/** Numărul căsuței la timpul `g` și persoana `p`. */
export const casuta = (g, p) => (g <= 11 ? (g - 1) * 6 + p : g === 12 ? (p === 5 ? 68 : 67) : g + 58);

/** Pronumele și verbul, separat: „noi cântaserăm” → ["noi", "cântaserăm"]. */
export function cuPronume(forma) {
  const m = /^(eu|tu|el|ea|noi|voi|ei|ele) (.+)$/.exec(forma || "");
  return m ? [m[1], m[2]] : ["", forma || ""];
}

/** Bucățile unei forme (fără pronume), cu semnul timpului scos în față:
 *  [["cânta", false], ["serăm", true]]. Semnul e ce spune regula: auxiliarul, „să”,
 *  terminația. La prezent nu e niciunul. */
export function semnele(verb, cod) {
  const g = timpul(cod), p = persoana(cod);
  const inceput = { 3: /^\S+/, 6: /^\S+/, 7: /^\S+ fi/, 8: /^să/, 9: /^să fi/, 10: /^\S+/, 11: /^\S+ fi/, 12: /^nu/, 13: /^a(?= )/, 14: /^a fi/, 17: /^de/ }[g];
  const sfarsit = {
    2: [null, /am$/, /ai$/, /a$/, /am$/, /ați$/, /au$/][p],
    4: [null, /i$/, /și$/, null, /răm$/, /răți$/, /ră$/][p],
    5: /se(m|și|răm|răți|ră)?$/, 12: /!$/, 15: /(ând|ind)$/, 16: /[ts]$/,
  }[g];
  const a = inceput?.exec(verb)?.[0] || "";
  const rest = verb.slice(a.length);
  const z = (sfarsit && sfarsit.exec(rest)?.[0]) || "";
  return [[a, true], [rest.slice(0, rest.length - z.length), false], [z, true]].filter(([t]) => t);
}

/* Imperativele cu două forme: cea în -e cere, de obicei, un complement direct. */
const CU_COMPLEMENT = { ajunge: "ajunge-l din urmă!", arde: "arde-l!", crește: "crește-i nota!", atinge: "atinge-l!",
  naște: "naște idei!", petrece: "petrece-l până la ușă!", plânge: "plânge-l!" };

/** Ce mai e de știut la o formă anume: omonimia, scrierea, a doua formă primită de normă
 *  (DOOM 3). `rand`: tot timpul conjugat, din verdict. Gol = nimic. */
export function deStiut(cod, infinitiv, forma = "", rand = []) {
  const g = timpul(cod), p = persoana(cod);
  const doua = (rand[loculInRand(cod)] || "").split(" / ").map((x) => `„${x}”`);
  if (doua.length > 1) {
    const amandoua = `Sunt bune amândouă: ${doua[0]} și ${doua[1]}.`;
    if (infinitiv === "așeza") return `${amandoua} Norma o primește și pe „așează” din 2021.`;
    return CU_COMPLEMENT[infinitiv] ? `${amandoua} Cea în -e cere, de obicei, un complement direct: „${CU_COMPLEMENT[infinitiv]}”.` : amandoua;
  }
  if (infinitiv === "fi" && g === 4) return "Din 2021, norma păstrează la „a fi” numai „fui, fuși, fu, furăm, furăți, fură”. „Fusei” nu mai e primit.";
  if (infinitiv === "avea" && g === 4) return "Din 2021, norma păstrează la „a avea” numai „avui, avuși, avu, avurăm, avurăți, avură”. „Avusei” nu mai e primit.";
  if (infinitiv === "vrea" && g === 2) return "„Vream” se folosește rar. Mai des se aude „voiam”, de la „a voi”.";
  if (["fi", "avea", "vrea"].includes(infinitiv) && g === 5) return "La „a fi”, „a avea” și „a vrea”, mai-mult-ca-perfectul are de două ori „se”: „fusesem”, „avusesem”, „vrusesem”, deși perfectul simplu e „fui”, „avui”, „vrui”.";
  if ((g === 4 && /se(i|și|răm|răți|ră)?$/.test(forma)) || (g === 5 && /sese(m|și|răm|răți|ră)?$/.test(forma))) {
    return "La verbele ca „a merge”, „se” apare și la perfectul simplu: „noi merserăm”. Mai-mult-ca-perfectul îl are de două ori: „noi merseserăm”.";
  }
  if (cod === 67 && infinitiv === "minți") return "Norma cere „tu minte!”, deși se aude și „minți!”.";
  if (cod === 67 && infinitiv === "simți") return "Norma cere „tu simte!”, deși se aude și „simți!”.";
  if (infinitiv === "fi" && g === 12) return "La „a fi”: „fii!” se scrie cu doi i, dar „nu fi!” cu unul singur.";
  if (cod === 69) return "La singular, forma negativă a imperativului se face cu infinitivul: „nu pleca!”.";
  if (g === 9) return "„Fi” se scrie aici cu un singur i: „tu să fi plecat”. Cu doi i, „tu să fii plecat”, e prezentul lui „a fi”, urmat de „plecat”.";
  if (g === 11 && p <= 2) return "Omonimie: „tu ai fi plecat” înseamnă că ți-ai fi dorit să pleci (perfect), dar și că ți-ai dori acum să fii plecat. Atunci e prezentul lui „a fi”, urmat de „plecat”.";
  if (g === 7 && p <= 2) return "Omonimie: „tu vei fi plecat” se poate citi și ca viitorul lui „a fi”, urmat de „plecat”.";
  if (g === 14) return "Omonimie: „a fi plecat” se poate citi și ca „a fi”, la infinitiv prezent, urmat de „plecat”.";
  return "";
}

// ---------- regulile jocului ----------

export const VERBE_PE_RUNDA = 20;
export const VIETI = 3;

/** Nivelurile. La Ușor sunt cele mai multe variante, dar bine deosebite, deci se pot elimina
 *  pe rând; la Greu rămân două, tocmai cele care se confundă (_verb_variante, 0146). Se cer
 *  numai modul și timpul. Greu+ e Greu cu bifa „și persoana, și numărul” (0147). */
export const NIVELURI = {
  1: { nume: "Ușor", variante: 4, spune: "Variantele sunt bine deosebite: le poți elimina pe rând." },
  2: { nume: "Mediu", variante: 3, spune: "Una dintre variantele greșite seamănă mult cu cea bună." },
  3: { nume: "Greu", variante: 2, spune: "Rămân numai două variante, tocmai cele care se confundă." },
  4: { nume: "Greu+", variante: 2, persoane: true, spune: "Tot două variante, dar uneori diferă numai persoana ori numărul." },
};

/** Ce verbe intră în rundă. `key: null` = din toate; `la`: cum se spune în rezumat. */
export const TEME_VERB = [
  { key: null, nume: "Toate modurile", la: "din toate modurile", spune: "Indicativ, conjunctiv, condițional-optativ, imperativ și modurile nepersonale, amestecate." },
  { key: "indicativ", nume: "Indicativ", la: "la indicativ", spune: "Prezent, imperfect, perfect compus, perfect simplu, mai-mult-ca-perfect, viitor, viitor anterior." },
  { key: "trecut", nume: "Numai trecutul", la: "la timpurile trecute ale indicativului", spune: "Imperfect, perfect compus, perfect simplu, mai-mult-ca-perfect." },
  { key: "personale", nume: "Conjunctiv, condițional, imperativ", la: "la conjunctiv, condițional și imperativ", spune: "Conjunctiv și condițional-optativ, la prezent și la perfect, și imperativ." },
  { key: "nepersonale", nume: "Moduri nepersonale", la: "la modurile nepersonale", spune: "Infinitiv, gerunziu, participiu, supin." },
];

/** Secundele de verb și ce aduc în plus la fiecare răspuns corect. */
export const CEASURI = [
  { s: 0, nume: "Fără", bonus: 0 },
  { s: 30, nume: "30 de secunde", bonus: 5 },
  { s: 15, nume: "15 secunde", bonus: 10 },
];

/** De la câte corecte la rând se înmulțesc punctele. */
export const TREPTE = [[10, 4], [6, 3], [3, 2], [0, 1]];
export const inmultitor = (sir) => TREPTE.find(([de]) => sir >= de)[1];

/** Punctele unui răspuns corect. `sir`: al câtelea corect la rând, cu acesta cu tot. */
export function puncteVerb(nivel, ceas, sir, aur) {
  const bonus = ceas === 0 ? 0 : ceas <= 15 ? 10 : 5;
  return (nivel * 10 + bonus) * inmultitor(sir) * (aur ? 2 : 1);
}

/** Cât aduce, la capătul rundei, fiecare viață rămasă. */
export const bonusulVietii = (nivel) => nivel * 50;
