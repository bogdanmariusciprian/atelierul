// =========================================================
// TABLA DE REDACTARE: eseul pe trepte (fără bază, fără pagină).
//
// Aleasă de Marius dintre modelele din Grafica/Machete/tabla-redactare-modele (v01,
// „Ora cu elevul”, varianta simplă), trecută pe site pe 1 decembrie 2026.
//
// TIPURILE DE ESEU au etichetele și treptele tablei de dinainte (încadrare,
// liric, personaj, relație). Fără coduri de culoare: toate au culoarea site-ului
// (cerut pe 30 nov.).
//
// TREPTELE LIBERE. O treaptă nu mai desface fiecare enunț de dedesubt în
// două-trei. Pe fiecare treaptă, fiecare parte a eseului (Intro, Temă, Reper 1-3,
// Concluzie) are enunțurile ei, câte vrea elevul:
//   - o treaptă nouă pornește, pe fiecare parte, cu tot atâtea câmpuri câte
//     avea treapta de dinainte, dar cel puțin câte modele are (vezi MODELE);
//   - deasupra câmpurilor fiecărei părți se văd enunțurile ei de pe treapta de
//     dinainte, ca sprijin;
//   - un enunț încuiat (lăcățelul) rămâne neschimbat pe treptele de sus: apare
//     acolo deja scris. Descuiat, se poate scrie din nou ori i se adaugă altele.
// De la treapta a II-a, Reper 2 și Reper 3 au căsuțe: fiecare căsuță e un
// paragraf în PDF; enunțul își ține căsuța în `c` (0, 1, 2).
//
// LUCRAREA (data din `learn_lessons_boards`, versiunea 2):
//   { versiune: 2, rev, opera: { id?, nume, autor, gen? }, tip, zi, ora,
//     stare: "in-lucru" | "incheiata", clasa?, tema?, singur?, treapta,
//     trepte: [{ n }], foi: { [n]: [[enunț, ...] partea 0, ...] } }
//   enunț = { id, t, a?, lac?, din?, adus?, c? }
//   (t: textul; a: elevul care l-a scris; lac: încuiat; din: enunțul de pe
//   treapta de dinainte din care a pornit; adus: venit încuiat de jos și
//   nerescris aici; c: căsuța.)
// O treaptă fără foi[n] n-a fost încă atinsă: se vede pornită din cea de
// dinainte și devine a lucrării la prima schimbare făcută pe ea. `n` rămâne
// cheia treptei (5, 8, 14, 18), dar pe ecran treptele sunt I, II, III, IV.
//
// SCHIMBĂRILE sunt pași mici (`aplica`): scrie, adaugă, șterge, pune la loc,
// încuie, schimbă un câmp al lucrării. La oră scriu doi oameni deodată; fiecare
// își pune pașii peste lucrarea de acum din bază (vezi tabla-redactare-sync.js),
// așa că un pas trebuie să dea același lucru oriunde e pus și să nu strice
// nimic dacă se pune de două ori.
//
// Lucrările de dinainte (versiunea 1: enunțuri pe treaptă, câmp lângă câmp) se
// citesc prin `normalizeaza`; devin versiunea 2 abia la prima schimbare.
// Cuprins în română, nume în engleză acolo unde e cod comun.
// =========================================================

/* ================= mărunțișuri ================= */
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const copie = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
const suma = (a) => a.reduce((x, y) => x + y, 0);

const LUNI = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august",
  "septembrie", "octombrie", "noiembrie", "decembrie"];
/** „2026-11-30” → „30 noiembrie 2026” (ori „30 nov.” cu `scurt`). */
export function ziFrumoasa(zi, scurt = false) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(zi || ""));
  if (!m) return "";
  const luna = LUNI[Number(m[2]) - 1] || "";
  return scurt ? `${Number(m[3])} ${luna.slice(0, 3)}.` : `${Number(m[3])} ${luna} ${m[1]}`;
}
/** Ziua de azi, după ceasul calculatorului: „2026-12-01”. */
export function ziDeAzi() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function oraAcum(d = new Date()) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
/** „acum 4 s”, „acum 2 min” (pentru starea salvării). */
export function deCand(ms) {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 3) return "chiar acum";
  if (s < 60) return `acum ${s} s`;
  const m = Math.round(s / 60);
  return m < 60 ? `acum ${m} min` : `acum ${Math.round(m / 60)} h`;
}

/* ================= tipurile de eseu ================= */
const TIPURI_PAGINA = [
  {
    cheie: "incadrare", nume: "Încadrare în curent", scurt: "Încadrare",
    etichete: ["Intro", "Reper 1 - trăsături", "Reper 2 - scene semnificative", "Reper 3 - structură și compoziție", "Concluzie"],
    trepte: "5:1,1,1,1,1;8:1,2,2,2,1;14:1,4,4,4,1;18:1,4,8,4,1",
  },
  {
    cheie: "liric", nume: "Particularități (liric)", scurt: "Liric",
    etichete: ["Intro", "Reper 1 - trăsături", "Reper 2 - două imagini poetice", "Reper 3 - compoziție și limbaj", "Concluzie"],
    trepte: "5:1,1,1,1,1;8:1,2,2,2,1;14:1,4,4,4,1;18:1,4,8,4,1",
  },
  {
    cheie: "personaj", nume: "Construcția personajului", scurt: "Personaj",
    etichete: ["Intro", "Reper 1 - statutul social, psihologic, moral", "Reper 2 - o trăsătură, prin două scene",
      "Reper 3 - două elemente de structură, compoziție, limbaj", "Concluzie"],
    trepte: "5:1,1,1,1,1;9:1,3,2,2,1;16:1,6,4,4,1;20:1,6,8,4,1",
  },
  {
    cheie: "relatie", nume: "Relația dintre două personaje", scurt: "Relație",
    etichete: ["Intro", "Reper 1 - statutul celor două personaje", "Reper 2 - evoluția relației, prin două secvențe",
      "Reper 3 - două elemente de structură, compoziție, limbaj", "Concluzie"],
    trepte: "5:1,1,1,1,1;12:1,6,2,2,1;16:1,6,4,4,1;20:1,6,8,4,1",
  },
];
const citesteTrepte = (s) => s.split(";").map((t) => {
  const [n, p] = t.split(":");
  return { n: Number(n), parti: p.split(",").map(Number) };
});
export const TIPURI = TIPURI_PAGINA.map((t) => ({ ...t, culoare: "var(--accent)", trepte: citesteTrepte(t.trepte) }));
export const tipul = (cheie) => TIPURI.find((t) => t.cheie === cheie) || TIPURI[0];

/* ================= operele de BAC ================= */
export const OPERE = [
  { id: "luceafarul", nume: "Luceafărul", autor: "Mihai Eminescu", gen: "liric" },
  { id: "plumb", nume: "Plumb", autor: "George Bacovia", gen: "liric" },
  { id: "testament", nume: "Testament", autor: "Tudor Arghezi", gen: "liric" },
  { id: "corola", nume: "Eu nu strivesc corola de minuni a lumii", autor: "Lucian Blaga", gen: "liric" },
  { id: "leoaica", nume: "Leoaica tânără, iubirea", autor: "Nichita Stănescu", gen: "liric" },
  { id: "riga", nume: "Riga Crypto și lapona Enigel", autor: "Ion Barbu", gen: "liric" },
  { id: "harap-alb", nume: "Povestea lui Harap-Alb", autor: "Ion Creangă", gen: "epic" },
  { id: "moara", nume: "Moara cu noroc", autor: "Ioan Slavici", gen: "epic" },
  { id: "ion", nume: "Ion", autor: "Liviu Rebreanu", gen: "epic" },
  { id: "baltagul", nume: "Baltagul", autor: "Mihail Sadoveanu", gen: "epic" },
  { id: "otilia", nume: "Enigma Otiliei", autor: "George Călinescu", gen: "epic" },
  { id: "ultima-noapte", nume: "Ultima noapte de dragoste, întâia noapte de război", autor: "Camil Petrescu", gen: "epic" },
  { id: "morometii", nume: "Moromeții", autor: "Marin Preda", gen: "epic" },
  { id: "scrisoare", nume: "O scrisoare pierdută", autor: "Ion Luca Caragiale", gen: "dramatic" },
  { id: "iona", nume: "Iona", autor: "Marin Sorescu", gen: "dramatic" },
];
/** Opera din listă, după id ori null. */
export const opera = (id) => OPERE.find((o) => o.id === id) || null;
/** Opera unei lucrări, ca obiect din listă (când o știm) ori cum a fost scrisă. */
export const operaLucrarii = (l) => opera(l?.opera?.id) || (l?.opera?.nume ? { nume: l.opera.nume, autor: l.opera.autor || "", gen: l.opera.gen || "" } : null);
/** Tipurile potrivite unei opere: la poezie doar particularitățile; la proză și la teatru,
 *  încadrarea, construcția personajului și relația dintre personaje. */
export function tipuriPentru(operaId) {
  const o = opera(operaId);
  if (!o) return TIPURI.map((t) => t.cheie);
  return o.gen === "liric" ? ["liric"] : ["incadrare", "personaj", "relatie"];
}
export const titluLucrare = (l) => `${operaLucrarii(l)?.nume || "Operă nealeasă"} · ${tipul(l.tip).nume}`;
/** Titlul rândului din bază (unic pentru un om și o lecție): opera, eseul, ziua și ora. */
export const titluRand = (l) => `${titluLucrare(l)} · ${ziFrumoasa(l.zi)}${l.ora ? `, ${l.ora}` : ""}`;

/* ================= părțile ================= */
export const MAX_PE_PARTE = 12;
const ROMANE = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
export const TEMA = 1;
const REPER2 = 3, REPER3 = 4;
/** Numele părților, cum sunt ținute în lucrare: cele ale tipului, cu „Temă” după Intro. */
export function partile(l) {
  const et = tipul(l.tip).etichete;
  return [et[0], "Temă", ...et.slice(1)];
}
const etichete = partile;
/**
 * În ce ordine se văd și se scriu părțile (pe foaie, în cititor, în eseu și în PDF):
 * Intro, Reper 1, Temă, Reper 2, Reper 3, Concluzie. În lucrare, „Temă” rămâne a doua
 * (`TEMA`), ca lucrările deja scrise și pașii trimiși de la un calculator la altul să
 * nu se schimbe; doar arătarea o pune după Reper 1 (cerut pe 8 dec. 2026).
 */
export const ordinea = (cate) => [0, ...(cate > 2 ? [2, TEMA] : [TEMA]), ...Array.from({ length: Math.max(0, cate - 3) }, (_, i) => i + 3)];
const clasaParte = (p, cate) => (p === 0 ? "intro" : p === TEMA ? "tema" : p === cate - 1 ? "concluzie" : `r${p - 1}`);
const scris = (e) => !!String(e?.t ?? "").trim();

let contor = 0;
/** Un id nou de enunț: ceasul, un număr și câteva litere la întâmplare (doi oameni scriu deodată). */
export function idNou() {
  const a = new Uint8Array(3);
  try { crypto.getRandomValues(a); } catch { a[0] = Math.random() * 255; a[1] = Math.random() * 255; a[2] = Math.random() * 255; }
  return `x${Date.now().toString(36)}${(contor++).toString(36)}${[...a].map((x) => (x % 36).toString(36)).join("")}`;
}

/* ---------------- căsuțele: paragrafele din Reper 2 și Reper 3 ---------------- */
// De la treapta a II-a, Reper 2 are două căsuțe (prima și a doua scenă, imagine poetică ori secvență),
// iar Reper 3 are „Primul element”, „Al doilea element” și, după „+ Alt element”, „Alte elemente”: toate
// elementele în plus față de primele două, într-un singur paragraf. Odată deschisă, căsuța „Alte elemente”
// rămâne, ca primele două, cu măcar un enunț. Pe treapta I, fiecare parte e un singur paragraf.
const DOUA = { liric: ["Prima imagine poetică", "A doua imagine poetică"], relatie: ["Prima secvență", "A doua secvență"] };
const OBLIGATORII = 2;
/** Căsuțele părții `p` pe treapta `n` (numele lor) ori null, dacă partea e un singur paragraf. */
export function casutele(l, n, p) {
  if (cheile(l).indexOf(n) < 1) return null;
  if (p === REPER2) return DOUA[l.tip] || ["Prima scenă", "A doua scenă"];
  if (p === REPER3) return ["Primul element", "Al doilea element", "Alte elemente"];
  return null;
}
export const casuta = (e) => (Number.isInteger(e?.c) ? e.c : 0);

/* ---------------- treptele ---------------- */
export const cheile = (l) => (l?.trepte || []).map((x) => x.n);
export const roman = (l, n) => ROMANE[cheile(l).indexOf(n)] || "?";
/** „treapta I”, „treapta a II-a” (cu majusculă: „Treapta I”). */
export function numeTreapta(l, n, mare = false) {
  const k = cheile(l).indexOf(n);
  const t = k <= 0 ? "treapta I" : `treapta a ${ROMANE[k]}-a`;
  return mare ? `T${t.slice(1)}` : t;
}
export const dinainte = (l, n) => { const c = cheile(l); const k = c.indexOf(n); return k > 0 ? c[k - 1] : null; };
export const urmatoarea = (l, n) => { const c = cheile(l); const k = c.indexOf(n); return k >= 0 && k < c.length - 1 ? c[k + 1] : null; };

/* ---------------- modelele: ce arată câmpurile goale ---------------- */
// Pe treptele I–III, fiecare câmp gol arată, stins, ce se scrie în el; pe ultima
// treaptă, doar „Scrie un enunț…”. Când o parte are alt număr de câmpuri decât
// modele (s-a adăugat ori s-a șters unul), câmpurile ei spun toate „Scrie un enunț…”.
const ab = (xs) => xs.flatMap((x) => [`${x}: a`, `${x}: b`]);
const ELEMENTE = ["Elementul X", "Elementul Y"];
const MODELE = {
  liric: [
    [["Introducere"], ["Cele două trăsături sunt x și y."], ["Cele două imagini sunt x și y."],
      ["Două elemente de compoziție și de limbaj sunt x și y."], ["Concluzie"]],
    [["Introducere"], ["Trăsătura X", "Trăsătura Y"], ["Imaginea X", "Imaginea Y"], ELEMENTE, ["Concluzie"]],
    [["Introducere"], ab(["Trăsătura X", "Trăsătura Y"]), ab(["Imaginea X", "Imaginea Y"]), ab(ELEMENTE), ["Concluzie"]],
  ],
  incadrare: [
    [["Introducere"], ["Cele două trăsături sunt x și y."], ["Cele două scene sunt x și y."],
      ["Două elemente de structură și de compoziție sunt x și y."], ["Concluzie"]],
    [["Introducere"], ["Trăsătura X", "Trăsătura Y"], ["Scena X", "Scena Y"], ELEMENTE, ["Concluzie"]],
    [["Introducere"], ab(["Trăsătura X", "Trăsătura Y"]), ab(["Scena X", "Scena Y"]), ab(ELEMENTE), ["Concluzie"]],
  ],
  personaj: [
    [["Introducere"], ["Personajul are statutul social x, psihologic y și moral z."],
      ["O trăsătură a personajului se vede în două scene: x și y."],
      ["Două elemente de structură, compoziție sau limbaj sunt x și y."], ["Concluzie"]],
    [["Introducere"], ["Statutul social", "Statutul psihologic", "Statutul moral"], ["Scena X", "Scena Y"], ELEMENTE, ["Concluzie"]],
    [["Introducere"], ab(["Statutul social", "Statutul psihologic", "Statutul moral"]), ab(["Scena X", "Scena Y"]), ab(ELEMENTE), ["Concluzie"]],
  ],
  relatie: [
    [["Introducere"], ["Cele două personaje sunt x și y."], ["Relația evoluează prin două secvențe: x și y."],
      ["Două elemente de structură, compoziție sau limbaj sunt x și y."], ["Concluzie"]],
    [["Introducere"], ["Personajul X", "Personajul Y"], ["Secvența X", "Secvența Y"], ELEMENTE, ["Concluzie"]],
    [["Introducere"], ["X", "Y"].flatMap((x) => ["social", "psihologic", "moral"].map((s) => `Personajul ${x}: statutul ${s}`)),
      ab(["Secvența X", "Secvența Y"]), ab(ELEMENTE), ["Concluzie"]],
  ],
};
// „Temă”: pe treapta I, o propoziție de pornire; mai sus, un singur câmp (se pot adăuga altele)
const MODEL_TEMA = (tip) => [[tip === "liric" ? "Tema poeziei este x." : "Tema operei este x."], ["Tema"], ["Tema"]];
/** Modelele treptei `n`, pe părți; null pe ultima treaptă. */
export function modelul(l, n) {
  const k = cheile(l).indexOf(n);
  const m = MODELE[l.tip]?.[k];
  return m ? [m[0], MODEL_TEMA(l.tip)[k], ...m.slice(1)] : null;
}
const catiPe = (l, n, p) => Math.min(MAX_PE_PARTE, Math.max(1, modelul(l, n)?.[p]?.length || 0));
/** Modelele căsuței `c`: prima jumătate a modelelor părții e a primei căsuțe, a doua jumătate a celei de-a doua. */
function modeleCasuta(l, n, p, c) {
  const m = modelul(l, n)?.[p];
  if (!m || c >= OBLIGATORII) return null;
  const jum = Math.ceil(m.length / 2);
  return c === 0 ? m.slice(0, jum) : m.slice(jum);
}

/* ================= citirea ================= */
/** Enunțurile treptei `n`, pe părți. Pentru o treaptă neatinsă: pornite din cea de dinainte (nu schimbă lucrarea). */
export function foaia(l, n) {
  if (l.foi?.[n]) return l.foi[n];
  const jos = dinainte(l, n);
  if (jos == null) return etichete(l).map((_, p) => completeaza(l, n, p, [], jos));
  return foaia(l, jos).map((parte, p) => completeaza(l, n, p, parte.map((e) => {
    const c = Number.isInteger(e.c) ? { c: e.c } : {};
    return e.lac
      ? { id: `${n}~${e.id}`, t: e.t, ...(e.a ? { a: e.a } : {}), lac: true, din: e.id, adus: true, ...c }
      : { id: `${n}~${e.id}`, t: "", din: e.id, ...c };
  }), jos));
}
/** Partea `p` a unei trepte neatinse: câmpuri goale până la câte modele are (pe căsuțe, unde are căsuțe). */
function completeaza(l, n, p, parte, jos) {
  const cas = casutele(l, n, p);
  if (!cas) {
    for (let j = parte.length; j < catiPe(l, n, p); j++) parte.push({ id: `${n}~${p}.${j}`, t: "" });
    return parte;
  }
  // venite de pe o treaptă fără căsuțe: prima jumătate în prima căsuță, restul în a doua
  if (jos == null || !casutele(l, jos, p)) {
    const jum = Math.ceil(parte.length / 2);
    parte.forEach((e, j) => { e.c = j < jum ? 0 : 1; });
  }
  return cas.flatMap((_, c) => {
    const ale = parte.filter((e) => casuta(e) === c);
    const cate = c < OBLIGATORII ? Math.min(MAX_PE_PARTE, Math.max(1, modeleCasuta(l, n, p, c)?.length || 0)) : 0;
    for (let j = ale.length; j < cate; j++) ale.push({ id: `${n}~${p}.${c}.${j}`, t: "", c });
    return ale;
  });
}
/**
 * Eseul de pe treapta `n`, pe paragrafe, doar cu enunțurile scrise, în ordinea părților (`ordinea`):
 * Intro, Reper 1, Temă și Concluzie câte unul; Reper 2 și Reper 3 câte unul pe căsuță (pe treapta I, câte unul).
 */
export function paragrafele(l, n) {
  const f = foaia(l, n);
  return ordinea(f.length).map((p) => [f[p] || [], p]).flatMap(([parte, p]) => {
    const cas = casutele(l, n, p);
    const grupe = cas ? cas.map((_, c) => parte.filter((e) => casuta(e) === c)) : [parte];
    return grupe.map((g) => g.filter(scris).map((e) => String(e.t).replace(/\s+/g, " ").trim()).join(" ")).filter(Boolean);
  });
}
export function numara(l, n) {
  const toate = foaia(l, n).flat();
  return { scrise: toate.filter(scris).length, total: toate.length };
}
/** Treptele cu ceva scris chiar pe ele, măcar un caracter (nu doar adus de jos). */
export const atinse = (l) => cheile(l).filter((n) => l.foi?.[n]?.flat().some((e) => !e.adus && scris(e)));
/** Câte enunțuri au scris elevii, pe toate treptele (fără cele aduse de jos). */
export const deLaElevi = (l) => Object.values(l.foi || {}).flat(2).filter((e) => e?.a && !e.adus && scris(e)).length;
/**
 * De unde se deschide o lucrare, oricine ar deschide-o: de pe cea mai avansată treaptă pe care
 * s-a scris ceva chiar acolo, măcar un caracter. Nicio treaptă scrisă: de pe prima.
 */
export const deDeschis = (l) => atinse(l).at(-1) ?? cheile(l)[0];

/* ================= schimbările (pe lucrarea dată) ================= */
function asigura(l, n) {
  l.foi = l.foi || {};
  if (!l.foi[n]) l.foi[n] = foaia(l, n).map((parte) => parte.map((e) => ({ ...e })));
  return l.foi[n];
}
function gaseste(f, id) {
  for (let p = 0; p < f.length; p++) {
    const j = f[p].findIndex((e) => e.id === id);
    if (j >= 0) return { p, j, e: f[p][j] };
  }
  return null;
}
const cuDin = (f, id) => { for (const parte of f) { const e = parte.find((x) => x.din === id); if (e) return e; } return null; };
/** Unde e enunțul `id` pe treapta `n` (fără să atingă lucrarea): { p, j, e } ori null. */
export const undeE = (l, n, id) => gaseste(foaia(l, n), id);

/** Scrie textul unui enunț descuiat. `cine`: elevul (id-ul lui) ori null, profesorul. */
export function scrieIn(l, n, id, text, cine) {
  if (!gaseste(foaia(l, n), id)) return false;
  const g = gaseste(asigura(l, n), id);
  if (!g || g.e.lac) return false;
  if (g.e.t !== text) delete g.e.adus;   // rescris aici: nu mai e adus
  g.e.t = String(text ?? "");
  if (cine) g.e.a = cine; else delete g.e.a;
  return true;
}
/**
 * Un câmp nou, cu id-ul dat, la capătul părții `p` (ori, unde partea are căsuțe, la capătul căsuței `c`).
 * Dacă id-ul e deja pe treaptă, nu face nimic. Întoarce `true` dacă a pus câmpul.
 */
export function adauga(l, n, p, c = null, id = idNou()) {
  const f0 = foaia(l, n);
  if (!f0[p] || gaseste(f0, id)) return false;
  const e = { id, t: "" };
  const cas = casutele(l, n, p);
  if (!cas) {
    if (f0[p].length >= MAX_PE_PARTE) return false;
    asigura(l, n)[p].push(e);
    return true;
  }
  const k = Number.isInteger(c) && c >= 0 && c < cas.length ? c : OBLIGATORII - 1;
  if (f0[p].filter((x) => casuta(x) === k).length >= MAX_PE_PARTE) return false;
  e.c = k;
  const parte = asigura(l, n)[p];
  // după ultimul enunț al căsuței (ori al celor de dinaintea ei)
  parte.splice(parte.reduce((i, x, j) => (casuta(x) <= k ? j + 1 : i), 0), 0, e);
  return true;
}
/** Se mai poate adăuga un câmp în partea `p` (ori în căsuța `c`)? */
export function incapeUnul(l, n, p, c = null) {
  const parte = foaia(l, n)[p];
  if (!parte) return false;
  const cas = casutele(l, n, p);
  if (!cas) return parte.length < MAX_PE_PARTE;
  const k = Number.isInteger(c) && c >= 0 && c < cas.length ? c : OBLIGATORII - 1;
  return parte.filter((x) => casuta(x) === k).length < MAX_PE_PARTE;
}
/** De ce nu se poate șterge enunțul (un text de arătat) ori null, dacă se poate. */
export function nuSeSterge(l, n, id) {
  const f = foaia(l, n);
  const g = gaseste(f, id);
  if (!g) return null;
  if (g.e.lac) return "Descuie enunțul întâi.";
  if (!casutele(l, n, g.p)) return f[g.p].length <= 1 ? "Fiecare parte are cel puțin un enunț." : null;
  const c = casuta(g.e);
  return f[g.p].filter((x) => casuta(x) === c).length <= 1 ? "Fiecare căsuță are cel puțin un enunț." : null;
}
/** Șterge un enunț descuiat; fiecare parte (și fiecare căsuță) rămâne cu cel puțin unul. Întoarce { p, j, e } ori null. */
export function sterge(l, n, id) {
  if (!gaseste(foaia(l, n), id) || nuSeSterge(l, n, id)) return null;
  const f = asigura(l, n);
  const g = gaseste(f, id);
  if (!g) return null;
  f[g.p].splice(g.j, 1);
  return { p: g.p, j: g.j, e: g.e };
}
/** Pune la loc un enunț șters (anularea ștergerii): în partea `p`, pe locul `j`. Nimic, dacă e deja acolo. */
export function reinsera(l, n, p, j, e) {
  if (!e?.id || !foaia(l, n)[p] || gaseste(foaia(l, n), e.id)) return false;
  const parte = asigura(l, n)[p];
  parte.splice(Math.max(0, Math.min(Number(j) || 0, parte.length)), 0, copie(e));
  return true;
}
/**
 * Încuie (da = true) ori descuie un enunț. Încuiat, rămâne la fel pe treptele
 * de sus: cele neatinse îl iau singure; pe cele deja atinse, enunțul pornit din
 * el se încuie cu același text, dacă acolo e încă gol (ori la fel). Unde a fost
 * scris altfel, rămâne cum l-a scris elevul. Descuierea e doar pe treapta asta.
 */
export function incuie(l, n, id, da) {
  const g0 = gaseste(foaia(l, n), id);
  if (!g0 || (da && !scris(g0.e)) || !!g0.e.lac === !!da) return false;
  const g = gaseste(asigura(l, n), id);
  if (da) g.e.lac = true; else delete g.e.lac;
  if (!da) return true;
  const { t, a } = g.e;
  let sus = urmatoarea(l, n), sursa = g.e.id;
  while (sus != null) {
    if (!l.foi?.[sus]) { sursa = `${sus}~${sursa}`; sus = urmatoarea(l, sus); continue; }
    const d = cuDin(l.foi[sus], sursa);
    if (!d || (scris(d) && d.t !== t)) break;
    d.t = t; d.lac = true; d.adus = true;
    if (a) d.a = a; else delete d.a;
    sursa = d.id;
    sus = urmatoarea(l, sus);
  }
  return true;
}

/* Câmpurile lucrării care se pot schimba cu un pas „meta” (restul nu se ating). */
const META = new Set(["stare", "tema", "treapta"]);
/**
 * Pune un pas pe lucrare. Pașii:
 *   { f: "scrie", n, id, t, a }        { f: "adauga", n, p, c, id }
 *   { f: "sterge", n, id }             { f: "reinsera", n, p, j, e }
 *   { f: "lacat", n, id, da }          { f: "meta", k, v }   (v null: scos)
 * Întoarce `true` dacă lucrarea s-a schimbat. Un pas care nu se mai potrivește
 * (enunțul a fost șters între timp de celălalt) nu face nimic.
 */
export function aplica(l, op) {
  if (!op || typeof op !== "object") return false;
  const n = Number(op.n);
  if (op.f !== "meta" && !cheile(l).includes(n)) return false;
  switch (op.f) {
    case "scrie": return scrieIn(l, n, op.id, op.t, op.a || null);
    case "adauga": return adauga(l, n, Number(op.p), op.c ?? null, op.id);
    case "sterge": return !!sterge(l, n, op.id);
    case "reinsera": return reinsera(l, n, Number(op.p), op.j, op.e);
    case "lacat": return incuie(l, n, op.id, !!op.da);
    case "meta":
      if (!META.has(op.k)) return false;
      if (op.v == null || op.v === false) { if (!(op.k in l)) return false; delete l[op.k]; return true; }
      if (l[op.k] === op.v) return false;
      l[op.k] = op.v;
      return true;
    default: return false;
  }
}

/** Datele unei lucrări noi, cu prima treaptă a tipului (câte un câmp pentru fiecare model). */
export function lucrareGoala({ opera: o, tip, clasa = false, tema = false, singur = false }) {
  const t = tipul(tip);
  const l = { tip: t.cheie, trepte: t.trepte.map((x) => ({ n: x.n })) };
  const n = t.trepte[0].n;
  const d = new Date();
  return {
    versiune: 2,
    opera: o?.id ? { id: o.id, nume: o.nume, autor: o.autor, gen: o.gen } : { nume: o?.nume || "", autor: o?.autor || "" },
    tip: t.cheie, zi: ziDeAzi(), ora: oraAcum(d), stare: "in-lucru",
    ...(clasa ? { clasa: true } : {}), ...(tema ? { tema: true } : {}), ...(singur ? { singur: true } : {}),
    treapta: n, trepte: l.trepte,
    foi: { [n]: foaia(l, n).map((parte) => parte.map((e) => ({ id: idNou(), t: "", ...(Number.isInteger(e.c) ? { c: e.c } : {}) }))) },
  };
}

/* ================= lucrările de dinainte ================= */
/* Logica treptelor de pe tabla de dinainte (ce parte se rescrie pe o treaptă), doar cât trebuie ca
   o lucrare veche să se citească: `forme` sunt câte enunțuri avea fiecare parte pe fiecare treaptă. */
function eseuVechi(T) {
  const lista = () => T.map((x) => x.n);
  const partiLa = (n) => T.find((x) => x.n === n).parti;
  const jos = (n) => { const l = lista(); return l[l.indexOf(n) - 1]; };
  const inceputul = (n, p) => suma(partiLa(n).slice(0, p));
  const seScrie = (n, p) => { const sus = jos(n); return !sus || partiLa(n)[p] > catiLa(sus, p); };
  function catiLa(n, p) { return seScrie(n, p) ? partiLa(n)[p] : catiLa(jos(n), p); }
  function enuntul(E, n, p, j) {
    if (!seScrie(n, p)) return enuntul(E, jos(n), p, j);
    const i = inceputul(n, p) + j;
    return { text: String(E?.[n]?.[i] ?? ""), n, i };
  }
  return { trepte: lista, inceputul, seScrie, catiLa, enuntul };
}
/** O lucrare scrisă pe treptele vechi devine una cu trepte libere (fiecare treaptă își păstrează enunțurile). */
function dinVechi(id, tip, T, E, A = {}) {
  const t = tipul(tip);
  const m = eseuVechi(T);
  const ch = m.trepte();
  let ultima = 0;
  ch.forEach((n, k) => { if ((E[n] || []).some((x) => String(x ?? "").trim())) ultima = k; });
  const foi = {};
  const idLa = {};
  ch.slice(0, ultima + 1).forEach((n, k) => {
    foi[n] = t.etichete.map((_, p) => Array.from({ length: m.catiLa(n, p) }, (_, j) => {
      const eid = `${id}.${n}.${p}.${j}`;
      idLa[`${n}:${p}:${j}`] = eid;
      if (k === 0 || m.seScrie(n, p)) {
        const i = m.inceputul(n, p) + j;
        const a = A[`${n}:${i}`];
        return { id: eid, t: String(E[n]?.[i] ?? ""), ...(a ? { a } : {}) };
      }
      const de = m.enuntul(E, n, p, j);
      const a = A[`${de.n}:${de.i}`];
      const din = idLa[`${ch[k - 1]}:${p}:${j}`];
      return de.text.trim() ? { id: eid, t: de.text, ...(a ? { a } : {}), lac: true, din, adus: true } : { id: eid, t: "", din };
    }));
  });
  return laZiParti({ id, tip: t.cheie, trepte: ch.map((n) => ({ n })), foi });
}
/**
 * O lucrare de dinainte de „Temă” și de căsuțe primește, pe treptele atinse, partea „Temă” (un câmp gol)
 * și căsuțele din Reper 2 și Reper 3. Schimbă lucrarea dată și o întoarce.
 */
function laZiParti(l) {
  if (!l?.foi) return l;
  const cate = etichete(l).length;
  cheile(l).forEach((n) => {
    const f = l.foi[n];
    if (!Array.isArray(f)) { delete l.foi[n]; return; }
    if (f.length === cate - 1) {
      const jos = dinainte(l, n);
      const dedesubt = jos != null ? l.foi[jos]?.[TEMA]?.[0] : null;
      f.splice(TEMA, 0, [{ id: `${l.id || "l"}.${n}.tema`, t: "", ...(dedesubt ? { din: dedesubt.id } : {}) }]);
    }
    [REPER2, REPER3].forEach((p) => {
      const parte = f[p];
      if (!parte || !casutele(l, n, p) || parte.every((e) => Number.isInteger(e.c))) return;
      const m = modelul(l, n)?.[p];
      const jum = m && m.length === parte.length ? modeleCasuta(l, n, p, 0).length : Math.ceil(parte.length / 2);
      parte.forEach((e, j) => { e.c = j < jum ? 0 : 1; });
      for (let c = 0; c < OBLIGATORII; c++) {
        if (!parte.some((e) => e.c === c)) parte.push({ id: `${l.id || "l"}.${n}.${p}.${c}`, t: "", c });
      }
    });
  });
  return l;
}
/* Opera unei lucrări vechi (scrisă de mână): din listă, dacă numele se potrivește. */
const fara = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[„”"«»]/g, "").trim().toLowerCase();
function operaVeche(o) {
  const g = OPERE.find((x) => fara(x.nume) === fara(o?.nume));
  return g ? { id: g.id, nume: g.nume, autor: g.autor, gen: g.gen } : { nume: String(o?.nume || "").slice(0, 160), autor: String(o?.autor || "").slice(0, 120) };
}

/**
 * Lucrarea dintr-un rând al bazei, gata de lucru: `{ ...data, id, user_id, updated_at }`.
 * Versiunea 1 (tabla de dinainte) se citește aici: treptele ei devin trepte libere, iar lucrarea
 * e „încheiată” (în bază rămâne cum era până la prima schimbare). Altceva: null.
 */
export function normalizeaza(rand) {
  const d = rand?.data;
  if (!d || typeof d !== "object" || !TIPURI.some((t) => t.cheie === d.tip)) return null;
  const meta = { id: rand.id, user_id: rand.user_id, updated_at: rand.updated_at };
  const t = tipul(d.tip);
  if (d.versiune === 2) {
    const l = copie(d);
    if (!Array.isArray(l.trepte) || !l.trepte.length) l.trepte = t.trepte.map((x) => ({ n: x.n }));
    l.foi = l.foi && typeof l.foi === "object" ? l.foi : {};
    l.id = rand.id;
    laZiParti(l);
    l.rev = Number.isInteger(l.rev) ? l.rev : 0;
    if (l.stare !== "incheiata") l.stare = "in-lucru";
    return Object.assign(l, meta);
  }
  if (d.versiune !== 1 || !d.trepte || typeof d.trepte !== "object") return null;
  const forme = d.forme && typeof d.forme === "object" ? d.forme : {};
  const T = t.trepte.map((x) => {
    const f = forme[x.n];
    const bun = Array.isArray(f) && f.length === t.etichete.length && f.every((y) => Number.isInteger(y) && y >= 0);
    return { n: x.n, parti: bun ? f.map(Number) : [...x.parti] };
  });
  const E = Object.fromEntries(Object.entries(d.trepte).filter(([, v]) => Array.isArray(v)));
  const l = dinVechi(rand.id, t.cheie, T, E);
  const ora = /^\d{1,2}:\d{2}$/.test(String(d.ora || "")) ? d.ora : (/(\d{1,2}:\d{2})\s*$/.exec(String(rand.title || ""))?.[1] || "");
  const zi = /^\d{4}-\d{2}-\d{2}$/.test(String(d.zi || "")) ? d.zi : String(rand.updated_at || "").slice(0, 10);
  return Object.assign(l, {
    versiune: 2, rev: 0, opera: operaVeche(d.opera), zi, ora, stare: "incheiata", treapta: deDeschis(l),
  }, meta);
}
/** Ce pleacă în bază dintr-o lucrare (fără câmpurile rândului). */
export function deTrimis(l) {
  const { id, user_id, updated_at, rev, ...rest } = l;
  void id; void user_id; void updated_at; void rev;
  return { ...rest, versiune: 2 };
}

/* ================= desenul ================= */
const SVG_LACAT = (inchis) => `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7.2" width="10" height="7" rx="1.6"/><path d="${inchis ? "M5.4 7.2V5.1a2.6 2.6 0 0 1 5.2 0v2.1" : "M5.4 7.2V5.1a2.6 2.6 0 0 1 5-1"}"/></svg>`;
const SVG_STERGE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>`;
// lăcățelul mic, de citit: spune dacă enunțul a venit de jos ori a fost încuiat chiar aici
const lacatMic = (e) => `<i class="fl-lacat-mic" title="${e.adus ? "Încuiat: adus neschimbat de pe treapta de dinainte" : "Încuiat: rămâne la fel pe treptele de sus"}">${SVG_LACAT(true)}</i>`;
const prenume = (nume) => String(nume || "").trim().split(/\s+/)[0] || "";

/** Comutatorul treptelor: I · II · III · IV, cu câte sunt scrise din câte. `atr(n)` dă atributul butonului. */
export function fileTrepte(l, n, atr = (t) => `data-treapta="${t}"`) {
  return cheile(l).map((t) => {
    const { scrise, total } = numara(l, t);
    return `<button type="button" class="fx-treapta${t === n ? " is-on" : ""}${total && scrise === total ? " is-gata" : ""}" ${atr(t)}${t === n ? ' aria-current="step"' : ""}
      title="${numeTreapta(l, t, true)}: ${total} ${total === 1 ? "enunț" : "enunțuri"}, ${scrise} ${scrise === 1 ? "scris" : "scrise"}">${roman(l, t)}<small>${scrise}/${total}</small></button>`;
  }).join("");
}
/** Treptele, mici, în listele de lucrări. */
export function miniTrepte(l) {
  const at = atinse(l);
  return `<span class="mini-trepte">${cheile(l).map((t) => {
    const { scrise, total } = numara(l, t);
    const proprii = at.includes(t);
    return `<i class="${proprii && scrise === total ? "on" : proprii ? "part" : ""}" title="${numeTreapta(l, t, true)}: ${scrise} din ${total} scrise">${roman(l, t)}</i>`;
  }).join("")}</span>`;
}
/**
 * O treaptă, doar de citit (cititorul lucrărilor).
 * `autorul(id)` → { nume, culoare } ori null: cine a scris un enunț (null: nu se arată).
 */
export function citesteFoaia(l, n, { autorul = null } = {}) {
  const et = etichete(l);
  const jos = dinainte(l, n);
  let nr = 0;
  const enunt = (e) => {
    const a = autorul && e.a ? autorul(e.a) : null;
    return `<p class="ct-enunt${jos != null && !e.adus && scris(e) ? " is-nou" : ""}"><b>${++nr}.</b><span>${scris(e) ? esc(e.t) : "<em>(nescris)</em>"}${e.lac ? ` ${lacatMic(e)}` : ""}${a ? ` <i class="ct-autor" style="--autor:${esc(a.culoare)}">${esc(prenume(a.nume))}</i>` : ""}</span></p>`;
  };
  const f = foaia(l, n);
  return `<div class="ct">${ordinea(f.length).map((p) => [f[p] || [], p]).map(([parte, p]) => {
    const cas = casutele(l, n, p);
    const corp = cas
      ? cas.map((nume, c) => [nume, parte.filter((e) => casuta(e) === c)]).filter(([, ale]) => ale.length)
        .map(([nume, ale]) => `<div class="ct-casuta"><span class="ct-casuta__et">${esc(nume)}</span>${ale.map(enunt).join("")}</div>`).join("")
      : parte.map(enunt).join("");
    return `<section class="ct-parte ct-parte--${clasaParte(p, et.length)}"><span class="ct-et">${esc(et[p])}</span>${corp}</section>`;
  }).join("")}</div>`;
}

/**
 * Foaia de scris, cu trepte libere.
 *   const f = foaieLibera(el, { laScris(n, id, text), laFapta(fel, { n, id, p, c }) });
 *   f.pune({ l, n, scrie, autorul, cineScrie: { id, nume, culoare } | null, marime });
 * `fel` e „adauga” (cu p și c), „sterge” ori „lacat” (cu id). `autorul(id)` → { nume, culoare } ori null:
 * cu el, fiecare enunț al unui elev își arată prenumele.
 */
export function foaieLibera(el, ev = {}) {
  el.classList.add("fx-foaie", "fl-foaie");
  let cheie = "";
  let ultim = null;

  const creste = (ta) => { ta.style.height = "auto"; ta.style.height = `${ta.scrollHeight + 2}px`; };
  const crescToate = () => el.querySelectorAll("textarea.fx-camp").forEach(creste);
  let latime = 0;
  const ro = "ResizeObserver" in window ? new ResizeObserver((x) => {
    const w = Math.round(x[0]?.contentRect.width || 0);
    if (w === latime) return;
    latime = w;
    requestAnimationFrame(crescToate);
  }) : null;
  ro?.observe(el);

  el.addEventListener("input", (e) => {
    const t = e.target.closest("textarea.fx-camp");
    if (!t || !ultim) return;
    creste(t);
    t._scrisLa = Date.now();
    ev.laScris?.(ultim.n, t.dataset.id, t.value);
  });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fl]");
    if (!b || !ultim) return;
    ev.laFapta?.(b.dataset.fl, { n: ultim.n, id: b.dataset.id, p: b.dataset.p != null ? Number(b.dataset.p) : null,
      c: b.dataset.c != null ? Number(b.dataset.c) : null });
  });
  // Enter trece la enunțul următor (un enunț nu are rând nou).
  el.addEventListener("keydown", (e) => {
    const t = e.target.closest("textarea.fx-camp");
    if (!t || e.key !== "Enter" || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    const toate = [...el.querySelectorAll("textarea.fx-camp:not([readonly])")];
    toate[toate.indexOf(t) + 1]?.focus();
  });

  // `ramane`: de ce nu se poate șterge (ultimul enunț al părții ori al căsuței) ori "", dacă se poate
  function rand(e, nr, o, ramane, indiciu) {
    const lac = !!e.lac;
    const unelte = o.scrie ? `<span class="fl-unelte">
        <button type="button" class="fl-u fl-u--lacat${lac ? " is-lac" : ""}" data-fl="lacat" data-id="${esc(e.id)}" aria-pressed="${lac}"
          title="${lac ? "Descuie: enunțul se poate scrie din nou pe treapta asta" : "Încuie: enunțul rămâne la fel pe treptele de sus"}" aria-label="${lac ? "Descuie" : "Încuie"} enunțul ${nr}">${SVG_LACAT(lac)}</button>
        ${lac ? "" : `<button type="button" class="fl-u fl-u--sterge" data-fl="sterge" data-id="${esc(e.id)}" title="${ramane || "Șterge enunțul"}" aria-label="Șterge enunțul ${nr}"${ramane ? ' aria-disabled="true"' : ""}>${SVG_STERGE}</button>`}
      </span>` : lac ? `<span class="fl-unelte">${lacatMic(e)}</span>` : "";
    const autor = o.autorul ? `<span class="fx-autor" hidden></span>` : "";
    if (lac) {
      return `<div class="fx-rand fl-rand is-lac" data-loc="${esc(e.id)}"><span class="fx-nr">${nr}.</span><p class="fx-fix" data-id="${esc(e.id)}">${esc(e.t)}</p>${autor}${unelte}</div>`;
    }
    const loc = o.scrie ? indiciu || "Scrie un enunț…" : "(încă nescris)";
    return `<div class="fx-rand fl-rand" data-loc="${esc(e.id)}"><span class="fx-nr">${nr}.</span>
      <textarea class="fx-camp" rows="1" data-id="${esc(e.id)}" placeholder="${esc(loc)}" aria-label="Enunțul ${nr}"${o.scrie ? "" : ' readonly tabindex="-1"'}>${esc(e.t)}</textarea>${autor}${unelte}</div>`;
  }

  function desen(o) {
    const { l, n } = o;
    const f = foaia(l, n);
    const jos = dinainte(l, n);
    const fj = jos != null ? foaia(l, jos) : null;
    const et = etichete(l);
    let nr = 0;
    // enunțurile scrise ale părții (ori ale căsuței) de pe treapta de dinainte, doar textul, unul sub altul;
    // cele aduse aici încuiate se văd deja mai jos
    const referinta = (dedesubt, parte) => {
      const aduse = new Set(parte.filter((e) => e.lac && e.din).map((e) => e.din));
      const r = dedesubt.filter((e) => scris(e) && !aduse.has(e.id));
      return r.length ? `<div class="fl-jos"><span class="fl-jos__et">Pe ${numeTreapta(l, jos)}</span>${r.map((e) =>
        `<p class="fl-jos__e">${esc(e.t)}</p>`).join("")}</div>` : "";
    };
    // al j-lea câmp arată al j-lea model, cât timp partea (ori căsuța) are tot atâtea câmpuri câte modele
    const randuri = (ale, model, ramane) => {
      const cuModel = model && model.length === ale.length ? model : null;
      return ale.map((e, j) => rand(e, ++nr, o, ramane(ale), cuModel?.[j])).join("");
    };
    const butonAdauga = (p, c, ale, text = "+ Adaugă un enunț") => (o.scrie
      ? `<button type="button" class="fl-adauga${c === 2 && !ale.length ? " fl-adauga--alt" : ""}" data-fl="adauga" data-p="${p}"${c != null ? ` data-c="${c}"` : ""}${ale.length >= MAX_PE_PARTE ? ` disabled title="Cel mult ${MAX_PE_PARTE} enunțuri ${c != null ? "într-o căsuță" : "pe o parte"}"` : ""}>${text}</button>`
      : "");
    return ordinea(f.length).map((p) => [f[p] || [], p]).map(([parte, p]) => {
      const cas = casutele(l, n, p);
      let corp;
      if (!cas) {
        corp = `${fj ? referinta(fj[p] || [], parte) : ""}${randuri(parte, modelul(l, n)?.[p], (ale) => (ale.length <= 1 ? "Fiecare parte are cel puțin un enunț" : ""))}${butonAdauga(p, null, parte)}`;
      } else {
        const cuCasuteJos = fj && casutele(l, jos, p);
        const sus = fj && !cuCasuteJos ? referinta(fj[p] || [], parte) : "";
        corp = sus + cas.map((nume, c) => {
          const ale = parte.filter((e) => casuta(e) === c);
          if (c >= OBLIGATORII && !ale.length) return "";
          const ref = cuCasuteJos ? referinta((fj[p] || []).filter((e) => casuta(e) === c), parte) : "";
          const ramane = (x) => (x.length <= 1 ? "Fiecare căsuță are cel puțin un enunț" : "");
          return `<div class="fl-casuta"><span class="fl-casuta__et">${esc(nume)}</span>${ref}${randuri(ale, modeleCasuta(l, n, p, c), ramane)}${butonAdauga(p, c, ale)}</div>`;
        }).join("");
        // „+ Alt element”: căsuța „Alte elemente”, cât timp nu e
        if (cas.length > OBLIGATORII && !parte.some((e) => casuta(e) >= OBLIGATORII)) corp += butonAdauga(p, OBLIGATORII, [], "+ Alt element");
      }
      return `<section class="fx-grup fx-grup--${clasaParte(p, f.length)}"><span class="fx-eticheta">${esc(et[p])}</span>${corp}</section>`;
    }).join("");
  }

  function pune(o) {
    ultim = o;
    const { l, n } = o;
    if (o.marime) el.style.setProperty("--fx-marime", o.marime);
    const f = foaia(l, n);
    const jos = dinainte(l, n);
    const forma = JSON.stringify([l.id, n, !!o.scrie, !!o.autorul,
      f.map((parte) => parte.map((e) => [e.id, e.lac ? e.t : 0, casuta(e)])),
      jos != null ? foaia(l, jos).map((parte) => parte.map((e) => [e.id, e.t])) : 0]);
    if (forma !== cheie) {
      cheie = forma;
      const activ = document.activeElement?.closest?.("textarea.fx-camp");
      const loc = activ && el.contains(activ) ? [activ.dataset.id, activ.selectionStart, activ.selectionEnd] : null;
      el.innerHTML = desen(o);
      requestAnimationFrame(crescToate);
      if (loc) {
        const t = [...el.querySelectorAll("textarea.fx-camp")].find((x) => x.dataset.id === loc[0]);
        if (t) { t.focus({ preventScroll: true }); try { t.setSelectionRange(loc[1], loc[2]); } catch { /* nimic */ } }
      }
    } else {
      // Aceeași formă: doar textele. Câmpul în care scrii chiar acum nu se atinge.
      const dupaId = new Map(f.flat().map((e) => [e.id, e]));
      el.querySelectorAll("textarea.fx-camp").forEach((t) => {
        const v = String(dupaId.get(t.dataset.id)?.t ?? "");
        if (t.value === v) return;
        if (t === document.activeElement && Date.now() - (t._scrisLa || 0) < 1500) return;
        const a = t === document.activeElement ? [t.selectionStart, t.selectionEnd] : null;
        t.value = v;
        creste(t);
        if (a) { try { t.setSelectionRange(Math.min(a[0], v.length), Math.min(a[1], v.length)); } catch { /* nimic */ } }
      });
    }
    // Cine a scris fiecare enunț.
    if (o.autorul) {
      const dupaId = new Map(f.flat().map((e) => [e.id, e]));
      el.querySelectorAll(".fx-rand[data-loc]").forEach((r) => {
        const e = dupaId.get(r.dataset.loc);
        const a = e?.a ? o.autorul(e.a) : null;
        const t = r.querySelector(".fx-autor");
        if (!t) return;
        if (a && scris(e)) {
          t.hidden = false; t.textContent = prenume(a.nume); t.title = `Scris de ${a.nume}`;
          r.style.setProperty("--autor", a.culoare); r.classList.add("are-autor");
        } else { t.hidden = true; r.classList.remove("are-autor"); }
      });
    }
    // Cine scrie acum, și unde.
    el.querySelectorAll(".fx-rand.is-scrie").forEach((r) => { r.classList.remove("is-scrie"); r.querySelector(".fx-cine")?.remove(); });
    const cs = o.cineScrie;
    if (cs) {
      const r = [...el.querySelectorAll(".fx-rand[data-loc]")].find((x) => x.dataset.loc === cs.id);
      if (r) {
        r.classList.add("is-scrie");
        r.style.setProperty("--cine", cs.culoare);
        r.insertAdjacentHTML("beforeend", `<span class="fx-cine">${esc(prenume(cs.nume))} scrie…</span>`);
      }
    }
  }

  return {
    pune,
    camp: (id) => [...el.querySelectorAll("textarea.fx-camp")].find((x) => x.dataset.id === id) || null,
    reface() { cheie = ""; if (ultim) pune(ultim); },
    opreste() { ro?.disconnect(); },
  };
}
