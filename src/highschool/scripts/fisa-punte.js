// =========================================================
// PUNTEA DINTRE MODUL ȘI FIȘĂ.
//
// Modulul are nevoie de două lucruri de la o fișă deschisă în cadru:
//   1. LA CE SLIDE E și du-te la al n-lea. Asta cere ca fișa să vorbească
//      (vezi cele trei trepte de mai jos).
//   2. CE S-A APĂSAT ȘI UNDE. Asta NU cere nimic de la fișă: apăsările se
//      ascultă din afară, iar pe celălalt ecran se apasă din nou în același
//      loc. Merge și pe o fișă care nu vorbește deloc.
//   3. CÂT S-A DERULAT. Tot din afară, ca apăsările: orice casetă care se
//      derulează (textul unei lecturi, pagina întreagă) se ține minte după
//      drumul ei și după CE SE VEDE ÎN MIJLOCUL EI: elementul de acolo (un
//      cuvânt, un alineat) și cât din el e deasupra mijlocului. Pe tablă se
//      derulează până când același element ajunge tot în mijloc.
//
//      DE CE NU UN PROCENT. Așa a fost întâi, și pe ecrane diferite nu se
//      potrivea: pe tabla lată rândurile sunt mai lungi, textul se așază pe
//      mai puține rânduri, iar același procent din înălțime cade pe alt rând.
//      Cuvântul din mijloc e același oriunde. Procentul pleacă și el, ca
//      rezervă, dacă pe tablă cuvântul nu se găsește.
//   4. CE S-A TRAS CU DEGETUL. Markerul care colorează cuvintele, creionul
//      care desenează peste slide: nu sunt apăsări, ci mișcări (`pointerdown`,
//      `pointermove`, `pointerup`). Se ascultă tot din afară, iar la ridicarea
//      degetului gestul întreg intră în jurnal, ca o apăsare. Pe tablă se
//      reface mișcare cu mișcare, deci codul lecției colorează și desenează
//      singur, ca la tine.
//
//      UNDE, PE UN ALT ECRAN. Lecția se scalează cât ecranul, iar textul se
//      poate așeza pe alte rânduri, deci punctele nu pot pleca în pixeli.
//      Fiecare punct pleacă față de ELEMENTUL DE SUB EL (cuvântul peste care
//      trece markerul): pe tablă se pune pe același cuvânt, oriunde ar fi
//      ajuns el pe rând. Când sub deget e un strat cât tot ecranul (creionul
//      desenează pe unul), punctele pleacă toate față de un singur reper luat
//      la începutul gestului, ca linia să nu se rupă în bucăți.
//   5. CE S-A APĂSAT PE TASTATURĂ. Săgețile, Page Down, Space, Escape: cu ele
//      treci prin slide-uri și prin pașii unui slide, ca din săgețile de pe
//      ecran. Se ascultă tot din afară, pe captare: fiecare tastă intră în
//      jurnal împreună cu elementul pe care stătea focusul, iar pe tablă se
//      apasă aceeași tastă, pe același element (strofa mărită, de pildă, își
//      ascultă tastele numai pe ea). Nu intră ce scrii într-un câmp (e al tău),
//      nici tastele F, care sunt ale browserului (F5 reîncarcă), nici Shift ori
//      Ctrl apăsate singure. Ctrl+→ intră: dacă lecția îl ia drept →, la tine
//      a făcut un pas, deci și pe tablă trebuie să-l facă.
//   6. CE A ÎNCHIS BROWSERUL SINGUR. Escape și o atingere în afara unei
//      ferestre (`<dialog>`, popover „auto") o închid fără ca lecția să facă
//      ceva, iar o tastă ori o apăsare refăcută de la distanță n-are puterea
//      asta: browserul o ascultă numai pe cea adevărată. Așa că cel care
//      conduce spune singur „s-a închis fereastra asta", iar tabla o închide.
//      Dacă era deja închisă (a închis-o lecția, la o apăsare refăcută), nu se
//      mai întâmplă nimic.
//
// DE CE APĂSAREA, NU URMA EI. S-ar fi putut copia urma: ce clase s-au pus pe
// elemente, ce s-a ascuns, ce s-a aprins. Dar jumătate din ce face o lecție nu
// lasă urmă de copiat: panoul de explicații de sub zapis își scrie textul la
// fața locului, cronometrul își numără secundele lui. Dacă, în schimb, tabla
// APASĂ, atunci codul lecției rulează și acolo, și face singur tot ce ar fi
// făcut la tine. Nu trebuie să știu dinainte ce face fiecare buton – și nici
// nu voi ști, fiindcă fișele de mâine vor avea butoane la care azi nu mă
// gândesc.
//
// PREȚUL: cele două ecrane trebuie să pornească IDENTIC. De-aia modulul pune
// pe amândouă același zar (vezi `cuAcelasiZar` în highschool.js): o fișă care
// amestecă ceva la întâmplare ar fi așezat cuvintele altfel pe tablă, iar
// „apasă al treilea" ar fi nimerit alt cuvânt.
//
// TREI TREPTE PENTRU SLIDE, ÎN ORDINEA ASTA:
//
//   1. ÎNȚELEGEREA (`window.fisaLiceu`). Fișa își spune singură starea, prin
//      patru rânduri lipite la sfârșitul scriptului ei. E treapta bună: fișa
//      hotărăște ce înseamnă „unde sunt", iar modulul n-are nevoie să știe
//      nimic despre cum e făcută pe dinăuntru.
//
//   2. NUMELE VECHI (`goTo`, `current`, `slides`). Fișele făcute înainte de
//      înțelegere le au la vedere, fiindcă așa le-a scris generatorul. Modulul
//      le folosește ca să meargă și cu ele – dar e o portiță, nu o ușă: prima
//      fișă generată altfel nu le va mai avea.
//
//   3. NIMIC. Atunci se spune pe față că fișa nu se lasă dusă de la un slide la
//      altul, în loc să tacă și să pară stricată. APĂSĂRILE MERG ȘI AȘA.
//
// DE CE E CU PUTINȚĂ. Fișele vin din găleată ca adresă `blob:`, făcută chiar de
// modul, iar Luceafărul stă în site: amândouă sunt pe aceeași origine cu pagina,
// deci se poate vorbi cu ele. Dacă vreodată o fișă ar veni de pe alt domeniu,
// `contentWindow` ar arunca, iar aici se întoarce puntea goală.
// Cuprins în română, nume în engleză.
// =========================================================

/** Fereastra fișei, ori `null` dacă încă nu s-a încărcat ori nu se poate atinge. */
function fereastraFisei(cadru) {
  try {
    const w = cadru?.contentWindow;
    /* `document` se atinge dinadins: la un cadru de pe altă origine, chiar
       citirea asta aruncă, și atunci știm că nu se poate vorbi cu el. */
    return w && w.document ? w : null;
  } catch { return null; }
}

/**
 * Drumul până la un element, ca șir de numere: „1.3.0.2" înseamnă al doilea
 * copil al lui `<html>`, al patrulea copil al aceluia, și așa mai departe.
 *
 * DE CE NUMERE ȘI NU UN SELECTOR CSS. Un selector ar fi cerut ca elementul să
 * aibă ceva de care să-l prinzi – un `id`, o clasă anume – iar într-o lecție
 * cele mai multe lucruri apăsate n-au nimic: sunt al șaptelea `<li>` dintr-o
 * listă. Numărătoarea merge pe orice, fără să cer nimic de la fișă.
 *
 * Se numără DOAR elementele (`children`), nu și textele dintre ele: spațiile
 * dintr-un HTML scris frumos ar fi mutat numerele.
 *
 * @returns {string|null} drumul, „" pentru `<html>`, ori `null` dacă elementul
 *   nu mai e în pagină.
 */
export function caleaCatre(el) {
  const sus = el?.ownerDocument?.documentElement;
  if (!el || !sus) return null;
  if (el === sus) return "";
  const pasi = [];
  let n = el;
  while (n && n !== sus) {
    const parinte = n.parentElement;
    if (!parinte) return null;          // scos din pagină între timp
    pasi.push(Array.prototype.indexOf.call(parinte.children, n));
    n = parinte;
  }
  return pasi.reverse().join(".");
}

/** Elementul de la capătul unui drum. `null` dacă drumul nu duce nicăieri. */
export function elementulDe(doc, cale) {
  const sus = doc?.documentElement;
  if (!sus || typeof cale !== "string") return null;
  if (cale === "") return sus;
  let n = sus;
  for (const bucata of cale.split(".")) {
    const i = Number(bucata);
    if (!Number.isInteger(i) || i < 0) return null;
    n = n.children?.[i];
    if (!n) return null;
  }
  return n;
}

/** Partea de slide-uri a punții: care din cele trei trepte se potrivește. */
function comandaSlideurilor(w) {
  const fara = { fel: "fara", versiune: 0, slide: () => 0, cate: () => 0, laSlide: () => {} };
  if (!w) return fara;

  /* Treapta 1: înțelegerea. */
  const f = w.fisaLiceu;
  if (f && typeof f.laSlide === "function" && typeof f.slide === "function") {
    return {
      fel: "intelegere",
      versiune: Number(f.versiune) || 1,
      slide: () => Number(f.slide()) || 0,
      cate: () => Number(f.cateSlideuri?.()) || 0,
      laSlide: (n) => f.laSlide(n),
    };
  }

  /* Treapta 2: numele vechi. `current` și `slides` sunt `let`/`const` la
     nivelul de sus al scriptului fișei, deci NU stau pe `window` – se citesc
     prin `eval` în fereastra ei, singura cale de a ajunge la cuprinsul acela.
     E scris o dată aici, ca urâțenia să nu se împrăștie prin modul. */
  const vechi = (cod) => {
    try { return w.eval(cod); } catch { return undefined; }
  };
  if (vechi("typeof goTo") === "function") {
    return {
      fel: "vechi",
      versiune: 0,
      slide: () => Number(vechi("current")) || 0,
      cate: () => Number(vechi("slides.length")) || 0,
      laSlide: (n) => vechi(`goTo(${Number(n) || 0})`),
    };
  }

  return fara;
}

/** Cât din pixelii ecranului face un pixel al casetei. Lecțiile se scalează cu
 *  `transform` cât ecranul, iar `scrollTop` e în pixelii casetei, nu ai ecranului. */
function scara(el) {
  const h = el.offsetHeight || el.clientHeight;
  const r = el.getBoundingClientRect().height;
  return h > 0 && r > 0 ? r / h : 1;
}

/**
 * Ce se vede în mijlocul casetei: `{ a: drum, f: cât din element e deasupra
 * mijlocului }`, ori `null` dacă acolo nu e nimic bun (un gol între alineate se
 * ocolește încercând puțin mai sus și mai jos).
 */
function ancoraDinMijloc(w, el) {
  const doc = w.document;
  const r = el === doc.scrollingElement || el === doc.documentElement
    ? { left: 0, top: 0, width: w.innerWidth, height: w.innerHeight }
    : el.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const x = r.left + r.width / 2;
  const mijloc = r.top + r.height / 2;
  for (const dy of [0, -12, 12, -28, 28, -50, 50]) {
    const t = doc.elementFromPoint(x, mijloc + dy);
    if (!t || t === el || !el.contains(t)) continue;
    const tr = t.getBoundingClientRect();
    if (!tr.height) continue;
    const cale = caleaCatre(t);
    if (cale === null) continue;
    return { a: cale, f: Math.round(((mijloc - tr.top) / tr.height) * 1000) / 1000 };
  }
  return null;
}

/** Cât se poate derula un element: `null` dacă nu se derulează deloc. */
function cursa(el) {
  const max = el.scrollHeight - el.clientHeight;
  return max > 1 ? max : null;
}

/* ---------- gesturile ---------- */

/** Un gest intră în jurnal ca șir care începe cu „g", ca să nu se încurce cu un
 *  drum de apăsare (acelea sunt doar cifre și puncte). */
const SEMN_GEST = "g";
/* Cât de des se păstrează un punct: unul la câțiva pixeli e destul pentru o
   linie lină, iar jurnalul nu se umple cu sute de puncte pe gest. */
const PAS_PUNCT = 3;
const MAX_PUNCTE = 400;

/** Un element „din slide", bun de luat ca reper: nu cât tot ecranul (stratul de
 *  desen, scena întreagă), ci ceva mai mic, care se mută odată cu slide-ul. */
/** Un element mic, care se mută odată cu slide-ul: nu cât tot ecranul. */
function eMic(w, el) {
  if (!el || el.nodeType !== 1) return false;
  const doc = w.document;
  if (el === doc.documentElement || el === doc.body) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && (r.width < w.innerWidth * 0.9 || r.height < w.innerHeight * 0.9);
}

function reperSub(w, x, y, tinta) {
  const doc = w.document;
  const bun = (el) => eMic(w, el);
  if (tinta && tinta.nodeType === 1 && bun(tinta)) return tinta;
  for (const el of doc.elementsFromPoint?.(x, y) || []) {
    if (el !== tinta && el !== doc.documentElement && el !== doc.body && bun(el)) return el;
  }
  return null;
}

const rotund = (n) => Math.round(n * 10000) / 10000;

/* ---------- tastele și ferestrele închise de browser ---------- */

/** O tastă intră în jurnal ca șir care începe cu „k", o fereastră închisă de
 *  browser cu „x": niciuna nu se încurcă cu un drum de apăsare (doar cifre și
 *  puncte) ori cu un gest („g"). */
const SEMN_TASTA = "k";
const SEMN_INCHIS = "x";

/* Tastele care nu spun nimic lecției: cele care doar se țin apăsate odată cu
   altele (Shift, Ctrl singure; ținute apăsate, se repetă de zeci de ori pe
   secundă), cele ale scrisului compus (căciula lui „â" pe unele tastaturi) și
   tastele F, care sunt ale browserului (F5 reîncarcă, F11 pune ecranul plin). */
const TASTE_LASATE = new Set([
  "Shift", "Control", "Alt", "AltGraph", "Meta", "OS", "Hyper", "Super", "Fn", "FnLock",
  "CapsLock", "NumLock", "ScrollLock", "Symbol", "SymbolLock",
  "Dead", "Process", "Compose", "Unidentified",
]);
const TASTA_F = /^F\d{1,2}$/;
/* Un nume de tastă e scurt („ArrowRight", „a"); unul lung e o stricăciune. */
const LUNG_TASTA = 40;
/* Tastele ținute odată cu ea, într-un singur număr: 1 Shift, 2 Ctrl, 4 Alt, 8 Cmd. */
const MODIFICATORI = [["shiftKey", 1], ["ctrlKey", 2], ["altKey", 4], ["metaKey", 8]];

/** Un câmp în care se scrie. Tastele de acolo nu pleacă: ce scrii e al tău și
 *  n-are ce căuta pe canal, iar o literă apăsată de la distanță nici n-ar
 *  scrie ceva pe tablă. */
function eDeScris(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.isContentEditable) return true;
  return ["INPUT", "TEXTAREA", "SELECT"].includes(String(el.tagName).toUpperCase());
}

/** Rândul de jurnal al unei taste, citit înapoi și curățat; `null` dacă e stricat. */
function citesteTasta(sir) {
  let t;
  try { t = JSON.parse(sir.slice(SEMN_TASTA.length)); } catch { return null; }
  if (!t || typeof t !== "object" || Array.isArray(t)) return null;
  if (typeof t.k !== "string" || !t.k || t.k.length > LUNG_TASTA) return null;
  return {
    k: t.k,
    c: typeof t.c === "string" ? t.c.slice(0, LUNG_TASTA) : "",
    n: Number.isInteger(t.n) && t.n >= 0 && t.n < 256 ? t.n : 0,
    t: typeof t.t === "string" ? t.t : null,
    m: Number.isInteger(t.m) && t.m > 0 && t.m < 16 ? t.m : 0,
    r: t.r === 1,
  };
}

/**
 * Face puntea spre fișa dintr-un cadru.
 *
 * @param {HTMLIFrameElement} cadru
 */
export function puntea(cadru) {
  const w = fereastraFisei(cadru);
  const comanda = comandaSlideurilor(w);
  let ascultator = null;
  let ascultatorDerulare = null;
  let ascultatoriGest = null;
  let ascultatorTaste = null;
  let ascultatoriInchidere = null;

  return {
    ...comanda,

    /** Spune-mi, de fiecare dată când se apasă ceva, pe ce s-a apăsat. */
    pePunere(spune) {
      this.uita();
      if (!w) return;
      /* ÎN FAZA DE CAPTARE, adică înainte să apuce fișa să-și facă treaba. Așa
         prindem apăsarea chiar dacă lecția oprește drumul evenimentului în sus
         (`stopPropagation`), ceea ce fac multe butoane. */
      ascultator = (ev) => {
        const cale = caleaCatre(ev.target);
        if (cale !== null) spune(cale);
      };
      try { w.document.addEventListener("click", ascultator, true); }
      catch { ascultator = null; }
    },

    /**
     * Spune-mi, de fiecare dată când se derulează ceva, ce și cât:
     * `spune(cale, procent)`, cu procentul între 0 și 1.
     *
     * Derularea nu urcă prin pagină ca o apăsare, dar trece totuși prin faza de
     * captare, deci un singur ascultător pe document le prinde pe toate. Pagina
     * întreagă se derulează pe `document`; i se dă drumul lui `<html>` („").
     */
    pePunereDerulare(spune) {
      this.uitaDerularea();
      if (!w) return;
      ascultatorDerulare = (ev) => {
        const doc = w.document;
        const el = ev.target === doc ? (doc.scrollingElement || doc.documentElement) : ev.target;
        if (!el || el.nodeType !== 1) return;
        const max = cursa(el);
        if (max === null) return;
        const cale = ev.target === doc ? "" : caleaCatre(el);
        if (cale === null) return;
        const p = Math.round(Math.min(1, Math.max(0, el.scrollTop / max)) * 10000) / 10000;
        spune(cale, { p, ...(ancoraDinMijloc(w, el) || {}) });
      };
      try { w.document.addEventListener("scroll", ascultatorDerulare, { capture: true, passive: true }); }
      catch { ascultatorDerulare = null; }
    },

    /**
     * Derulează caseta de la capătul drumului cum a spus cel care conduce:
     * `{ p, a, f }` – elementul `a` adus în mijloc (cu partea `f` din el
     * deasupra mijlocului), ori, dacă nu se găsește, procentul `p`. Un număr
     * simplu e procentul (mesajele de dinainte de ancoră).
     * Nu face nimic dacă e deja acolo, ca să nu tremure la fiecare mesaj.
     */
    deruleaza(cale, loc) {
      const doc = w?.document;
      if (!doc) return;
      const el = cale === "" ? (doc.scrollingElement || doc.documentElement) : elementulDe(doc, cale);
      if (!el) return;
      const max = cursa(el);
      if (max === null) return;
      const l = typeof loc === "number" ? { p: loc } : (loc || {});

      let tinta = null;
      const ancora = typeof l.a === "string" ? elementulDe(doc, l.a) : null;
      if (ancora && el.contains(ancora) && ancora !== el) {
        const pagina = el === doc.scrollingElement || el === doc.documentElement;
        const r = pagina ? { top: 0, height: w.innerHeight } : el.getBoundingClientRect();
        const ar = ancora.getBoundingClientRect();
        if (ar.height > 0) {
          const f = Math.min(1, Math.max(0, Number(l.f) || 0));
          /* Cât trebuie mutat, în pixeli de ecran, ca punctul ancorei să ajungă
             în mijloc; apoi în pixelii casetei, care pot fi scalați. */
          const mutare = (ar.top + f * ar.height) - (r.top + r.height / 2);
          tinta = el.scrollTop + mutare / (pagina ? 1 : scara(el));
        }
      }
      if (tinta === null) tinta = Math.min(1, Math.max(0, Number(l.p) || 0)) * max;
      tinta = Math.round(Math.min(max, Math.max(0, tinta)));
      if (Math.abs(el.scrollTop - tinta) > 2) el.scrollTop = tinta;
    },

    /**
     * Spune-mi, la ridicarea degetului, ce gest s-a făcut, ca șir de pus în
     * jurnal. Doar ce se întâmplă între apăsare și ridicare; mouse-ul plimbat
     * fără buton nu e gest.
     */
    pePunereGest(spune) {
      this.uitaGesturile();
      if (!w) return;
      let gest = null;            // { r, t: [drumuri], p: [[fel, ți, x, y]], ultim: {x,y}, ref }
      /* Locul unui punct: față de elementul mic de sub el, dacă există (al
         cincilea număr spune care, din `t`); altfel față de reperul gestului. */
      const loc = (ev) => {
        const sub = w.document.elementFromPoint(ev.clientX, ev.clientY);
        if (eMic(w, sub)) {
          const j = tinta(sub);
          const r = sub.getBoundingClientRect();
          if (j >= 0) return [rotund((ev.clientX - r.left) / r.width), rotund((ev.clientY - r.top) / r.height), j];
        }
        const r = gest.ref?.getBoundingClientRect();
        if (r && r.width > 0 && r.height > 0) {
          return [rotund((ev.clientX - r.left) / r.width), rotund((ev.clientY - r.top) / r.height)];
        }
        return [rotund(ev.clientX / w.innerWidth), rotund(ev.clientY / w.innerHeight)];
      };
      const tinta = (el) => {
        const cale = caleaCatre(el);
        if (cale === null) return -1;
        let i = gest.t.indexOf(cale);
        if (i < 0) { gest.t.push(cale); i = gest.t.length - 1; }
        return i;
      };
      const adauga = (fel, ev) => {
        if (gest.p.length >= MAX_PUNCTE && fel === "m") return;
        const i = tinta(ev.target);
        if (i < 0) return;
        gest.p.push([fel, i, ...loc(ev)]);
        gest.ultim = { x: ev.clientX, y: ev.clientY };
      };
      const jos = (ev) => {
        if (w.__licDeLaDistanta) return;
        const ref = reperSub(w, ev.clientX, ev.clientY, ev.target);
        gest = { r: ref ? caleaCatre(ref) : null, ref, t: [], p: [], ultim: null,
                 peComanda: !!ev.target?.closest?.("button, a, input, select, textarea, label, summary") };
        adauga("d", ev);
      };
      const misca = (ev) => {
        if (!gest || w.__licDeLaDistanta) return;
        const u = gest.ultim;
        const lista = ev.getCoalescedEvents?.();
        const evs = lista && lista.length ? lista : [ev];
        for (const e of evs) {
          if (u && Math.hypot(e.clientX - gest.ultim.x, e.clientY - gest.ultim.y) < PAS_PUNCT) continue;
          adauga("m", { target: ev.target, clientX: e.clientX, clientY: e.clientY });
        }
      };
      const sus = (ev) => {
        if (!gest || w.__licDeLaDistanta) return;
        adauga(ev.type === "pointercancel" ? "c" : "u", ev);
        const { r, t, p, peComanda } = gest;
        gest = null;
        /* O apăsare simplă pe un buton, un link, un câmp: click-ul ei intră
           oricum în jurnal și spune tot. Ca gest ar fi doar un rând în plus. */
        if (peComanda && !p.some(([fel]) => fel === "m")) return;
        if (p.length) spune(SEMN_GEST + JSON.stringify({ r, t, p }));
      };
      ascultatoriGest = { pointerdown: jos, pointermove: misca, pointerup: sus, pointercancel: sus };
      try {
        for (const [tip, f] of Object.entries(ascultatoriGest)) w.document.addEventListener(tip, f, true);
      } catch { ascultatoriGest = null; }
    },

    /** Reface un gest din jurnal, mișcare cu mișcare. */
    refaGestul(sir) {
      const doc = w?.document;
      if (!doc) return false;
      let g;
      try { g = JSON.parse(sir.slice(SEMN_GEST.length)); } catch { return false; }
      if (!g || !Array.isArray(g.t) || !Array.isArray(g.p)) return false;
      const ref = typeof g.r === "string" ? elementulDe(doc, g.r) : null;
      const r = ref?.getBoundingClientRect();
      const bun = r && r.width > 0 && r.height > 0;
      const tipuri = { d: "pointerdown", m: "pointermove", u: "pointerup", c: "pointercancel" };
      this.lasaCapturile();
      try {
        w.__licDeLaDistanta = true;
        for (const [fel, i, x, y, j] of g.p) {
          const tip = tipuri[fel];
          const el = typeof g.t[i] === "string" ? elementulDe(doc, g.t[i]) : null;
          if (!tip || !el || !Number.isFinite(x) || !Number.isFinite(y)) continue;
          /* Punctul se pune față de elementul lui, dacă are unul și se găsește
             aici; altfel față de reperul gestului; altfel față de ecran. */
          const sub = Number.isInteger(j) && typeof g.t[j] === "string" ? elementulDe(doc, g.t[j]) : null;
          const rs = sub?.getBoundingClientRect();
          const cuSub = rs && rs.width > 0 && rs.height > 0;
          const clientX = cuSub ? rs.left + x * rs.width : bun ? r.left + x * r.width : x * w.innerWidth;
          const clientY = cuSub ? rs.top + y * rs.height : bun ? r.top + y * r.height : y * w.innerHeight;
          const e = new w.PointerEvent(tip, {
            bubbles: true, cancelable: true, composed: true, view: w,
            clientX, clientY, pointerId: 1, pointerType: "mouse", isPrimary: true,
            button: fel === "m" ? -1 : 0, buttons: fel === "u" || fel === "c" ? 0 : 1,
          });
          /* Un eveniment făcut de mână întoarce o listă GOALĂ de puncte
             intermediare, iar lecțiile care desenează lin citesc tocmai lista
             asta: n-ar fi tras nicio linie. Îi dăm punctul lui, ca unul adevărat. */
          Object.defineProperty(e, "getCoalescedEvents", { value: () => [e] });
          el.dispatchEvent(e);
        }
        return true;
      } catch { return false; }
      finally { w.__licDeLaDistanta = false; }
    },

    /**
     * Pe tablă, un gest refăcut n-are un deget adevărat în spate, iar lecția
     * cere des „ține pointerul" (`setPointerCapture`) chiar la începutul
     * gestului. Browserul ar fi aruncat o greșeală acolo, iar codul lecției s-ar
     * fi oprit înainte să coloreze ori să deseneze. Cât ține refacerea, cererea
     * asta se lasă să treacă fără greșeală.
     */
    lasaCapturile() {
      if (!w || w.__licCapturiLasate) return;
      for (const nume of ["setPointerCapture", "releasePointerCapture"]) {
        try {
          const vechi = w.Element.prototype[nume];
          if (typeof vechi !== "function") continue;
          Object.defineProperty(w.Element.prototype, nume, {
            configurable: true, writable: true,
            value: function (...ce) {
              try { return vechi.apply(this, ce); }
              catch (e) { if (w.__licDeLaDistanta) return undefined; throw e; }
            },
          });
        } catch { /* filă care nu se lasă: las-o */ }
      }
      w.__licCapturiLasate = true;
    },

    /**
     * Spune-mi, la fiecare tastă apăsată în fișă, ce tastă și pe ce element
     * stătea focusul, ca șir de pus în jurnal. Pe captare, ca apăsările:
     * prinsă înainte s-o poată opri lecția. Se ia `keydown`, cel pe care îl
     * ascultă lecțiile; ridicarea tastei se reface pe tablă odată cu el.
     */
    pePunereTasta(spune) {
      this.uitaTastele();
      if (!w) return;
      ascultatorTaste = (ev) => {
        if (w.__licDeLaDistanta) return;
        const k = ev.key;
        if (typeof k !== "string" || !k || k.length > LUNG_TASTA) return;
        if (ev.isComposing || TASTE_LASATE.has(k) || TASTA_F.test(k)) return;
        if (eDeScris(ev.target)) return;
        const rand = {
          k,
          c: typeof ev.code === "string" ? ev.code.slice(0, LUNG_TASTA) : "",
          n: Number(ev.keyCode) || 0,
          t: caleaCatre(ev.target),
        };
        /* Ctrl+C și ceilalți intră și ei, cu tot cu Ctrl: browserul face
           copierea numai la tine, iar o lecție care nu se uită la Ctrl ia
           tasta drept „c" simplu, la tine și pe tablă deopotrivă. */
        const m = MODIFICATORI.reduce((s, [nume, bit]) => (ev[nume] ? s | bit : s), 0);
        if (m) rand.m = m;
        if (ev.repeat) rand.r = 1;
        spune(SEMN_TASTA + JSON.stringify(rand));
      };
      try { w.document.addEventListener("keydown", ascultatorTaste, true); }
      catch { ascultatorTaste = null; }
    },

    /**
     * Reface o tastă din jurnal: aceeași tastă, pe același element, cu semnul
     * de la distanță ridicat (ecranul plin al tablei nu se atinge, ca la
     * apăsări).
     *
     * O tastă făcută de mână nu face nimic de una singură: nu derulează, nu
     * apasă butonul cu focus, nu închide fereastra. Se aude numai în codul
     * lecției, și tocmai cât trebuie: ce face browserul singur la tine vine pe
     * drumul lui (derularea ca derulare, butonul apăsat cu Enter ca apăsare,
     * fereastra închisă cu Escape ca închidere), deci nimic nu se face de două
     * ori.
     */
    refaTasta(sir) {
      const doc = w?.document;
      if (!doc || typeof w.KeyboardEvent !== "function") return false;
      const t = citesteTasta(sir);
      if (!t) return false;
      /* Pe elementul cu focusul de la tine; dacă nu se mai găsește, pe pagină. */
      const tinta = (t.t !== null && elementulDe(doc, t.t)) || doc.body || doc.documentElement;
      if (!tinta) return false;
      const fel = {
        key: t.k, code: t.c, keyCode: t.n, repeat: t.r,
        ...Object.fromEntries(MODIFICATORI.map(([nume, bit]) => [nume, (t.m & bit) !== 0])),
        bubbles: true, cancelable: true, composed: true, view: w,
      };
      try {
        w.__licDeLaDistanta = true;
        const jos = new w.KeyboardEvent("keydown", fel);
        tinta.dispatchEvent(jos);
        /* `keypress` vine, la tine, numai după tastele care scriu ceva și după
           Enter, și numai dacă lecția n-a oprit tasta. E învechit, dar fișele
           mai vechi îl ascultă. */
        if (!jos.defaultPrevented && ([...t.k].length === 1 || t.k === "Enter")) {
          const cod = t.k === "Enter" ? 13 : t.k.codePointAt(0);
          tinta.dispatchEvent(new w.KeyboardEvent("keypress", { ...fel, keyCode: cod, charCode: cod }));
        }
        /* RIDICAREA, O SINGURĂ DATĂ PE APĂSARE. O tastă ținută apăsată vine ca
           un șir de `keydown` cu `repeat` și o singură ridicare, la sfârșit.
           Se pune după primul: o lecție care ascultă ridicarea face un pas, ca
           la tine, nu câte unul la fiecare repetare. */
        if (!t.r) tinta.dispatchEvent(new w.KeyboardEvent("keyup", { ...fel, repeat: false }));
        return true;
      } catch { return false; }
      finally { w.__licDeLaDistanta = false; }
    },

    /**
     * Spune-mi, de fiecare dată când se închide o fereastră în fișă, care
     * anume. E pentru ce închide browserul singur (Escape, o atingere în
     * afară): pe tablă, aceeași tastă ori aceeași apăsare refăcută n-ar
     * închide-o. `close` și `toggle` nu urcă prin pagină, dar trec prin
     * captare, deci un singur ascultător pe document le prinde pe toate.
     */
    pePunereInchidere(spune) {
      this.uitaInchiderile();
      if (!w) return;
      const inchisa = (ev) => {
        if (w.__licDeLaDistanta) return;
        const el = ev.target;
        if (!el || el.nodeType !== 1) return;
        if (ev.type === "close") {
          /* Deschisă la loc între timp (lecția a închis-o și a deschis-o în
             aceeași clipă): închiderea a fost doar o trecere. */
          if (el.open) return;
        } else if (ev.newState !== "closed" || el.popover !== "auto") {
          /* Numai popover-ele „auto": doar pe ele le închide browserul. Cele
             „manual" (biletele tale de la trecerea mouse-ului) le închide
             numai lecția, iar fiecare trecere a mouse-ului ar fi umplut
             jurnalul. Un `<details>` se deschide și se închide din apăsări. */
          return;
        }
        const cale = caleaCatre(el);
        if (cale !== null) spune(SEMN_INCHIS + cale);
      };
      ascultatoriInchidere = { close: inchisa, toggle: inchisa };
      try {
        for (const [tip, f] of Object.entries(ascultatoriInchidere)) w.document.addEventListener(tip, f, true);
      } catch { ascultatoriInchidere = null; }
    },

    /** Închide și aici fereastra pe care a închis-o browserul la cel care
     *  conduce. Una închisă deja rămâne cum e. */
    refaInchiderea(sir) {
      const el = elementulDe(w?.document, sir.slice(SEMN_INCHIS.length));
      if (!el) return false;
      try {
        w.__licDeLaDistanta = true;
        if (String(el.tagName).toUpperCase() === "DIALOG") {
          if (el.open) el.close();
        } else if (typeof el.hidePopover === "function" && el.matches(":popover-open")) {
          el.hidePopover();
        }
        return true;
      } catch { return false; }
      finally { w.__licDeLaDistanta = false; }
    },

    /** Apasă din nou, în același loc. Întoarce `false` dacă n-a găsit locul.
     *  Un rând de jurnal care e gest (vezi `pePunereGest`) se reface ca gest,
     *  unul care e tastă ca tastă, unul care e fereastră închisă ca închidere. */
    apasa(cale) {
      if (typeof cale === "string" && cale.startsWith(SEMN_GEST)) return this.refaGestul(cale);
      if (typeof cale === "string" && cale.startsWith(SEMN_TASTA)) return this.refaTasta(cale);
      if (typeof cale === "string" && cale.startsWith(SEMN_INCHIS)) return this.refaInchiderea(cale);
      const el = elementulDe(w?.document, cale);
      if (!el) return false;
      try {
        /* Se ridică un semn cât ține apăsarea, ca fișa să poată deosebi o
           comandă venită de pe laptop de un deget adevărat. Vezi mai jos, la
           ecranul plin: e singurul loc unde deosebirea contează. Apăsarea se
           face în întregime în rândul următor, deci semnul se stinge la timp. */
        w.__licDeLaDistanta = true;
        /* NU `el.click()`: acela e doar pe elementele HTML, iar în lecții se
           apasă des pe un `<use>` dintr-o iconiță SVG, care n-are metoda. Un
           eveniment făcut de mână merge pe orice și urcă la fel ca unul
           adevărat, deci ascultătorii fișei îl prind unde l-ar fi prins. */
        el.dispatchEvent(new w.MouseEvent("click", {
          bubbles: true, cancelable: true, composed: true, view: w,
        }));
        return true;
      } catch { return false; }
      finally { w.__licDeLaDistanta = false; }
    },

    /**
     * ECRANUL PLIN AL TABLEI RĂMÂNE AL CELUI CARE STĂ LÂNGĂ EA.
     *
     * Se pune pe aparatul care URMEAZĂ, și face O SINGURĂ deosebire: butonul
     * de ecran plin apăsat cu degetul, pe tablă, merge ca oricând; aceeași
     * apăsare venită de pe laptop se lasă baltă.
     *
     * DE CE. Fără nimic, apăsarea ta pe butonul de ecran plin al laptopului
     * ajungea și la tablă și o SCOTEA din ecranul plin pe care tocmai îl
     * pusesei cu mâna – fix pe dos decât vrei. Am oprit-o întâi cu totul, și a
     * ieșit mai rău: nu mai mergea nici butonul tablei. Acum se oprește doar ce
     * vine de departe.
     *
     * (Browserul nu lasă oricum o filă să intre pe tot ecranul fără ca omul să
     * apese chiar acolo; ieșirea, în schimb, n-are nevoie de nicio apăsare, și
     * tocmai ea făcea stricăciunea.)
     */
    ecranulPlinRamaneAlTau() {
      if (!w || w.__licEcranPazit) return;
      const imbraca = (unde, nume) => {
        try {
          const vechi = unde[nume];
          if (typeof vechi !== "function") return;
          Object.defineProperty(unde, nume, {
            configurable: true, writable: true,
            value: function (...ce) {
              if (w.__licDeLaDistanta) return Promise.resolve();
              return vechi.apply(this, ce);
            },
          });
        } catch { /* filă care nu se lasă: las-o */ }
      };
      imbraca(w.Element.prototype, "requestFullscreen");
      imbraca(w.Element.prototype, "webkitRequestFullscreen");
      imbraca(w.document, "exitFullscreen");
      imbraca(w.document, "webkitExitFullscreen");
      w.__licEcranPazit = true;
    },

    /** Lasă fișa în pace: se cheamă înainte de a face altă punte. */
    uita() {
      this.uitaDerularea();
      this.uitaGesturile();
      this.uitaTastele();
      this.uitaInchiderile();
      if (!ascultator) return;
      try { w?.document.removeEventListener("click", ascultator, true); } catch { /* dusă */ }
      ascultator = null;
    },

    uitaGesturile() {
      if (!ascultatoriGest) return;
      try {
        for (const [tip, f] of Object.entries(ascultatoriGest)) w?.document.removeEventListener(tip, f, true);
      } catch { /* dusă */ }
      ascultatoriGest = null;
    },

    uitaDerularea() {
      if (!ascultatorDerulare) return;
      try { w?.document.removeEventListener("scroll", ascultatorDerulare, { capture: true }); } catch { /* dusă */ }
      ascultatorDerulare = null;
    },

    uitaTastele() {
      if (!ascultatorTaste) return;
      try { w?.document.removeEventListener("keydown", ascultatorTaste, true); } catch { /* dusă */ }
      ascultatorTaste = null;
    },

    uitaInchiderile() {
      if (!ascultatoriInchidere) return;
      try {
        for (const [tip, f] of Object.entries(ascultatoriInchidere)) w?.document.removeEventListener(tip, f, true);
      } catch { /* dusă */ }
      ascultatoriInchidere = null;
    },
  };
}

/** Ce scrie pe ecran despre puntea găsită. Numai despre SLIDE-uri: apăsările
 *  merg pe toate trei treptele, deci n-au ce să anunțe. */
export const vorbaPuntii = {
  intelegere: "",
  vechi: "fișa asta e dinaintea înțelegerii: apăsările merg, slide-urile se duc pe portița veche",
  fara: "fișa asta nu se lasă dusă de la un slide la altul; apăsările merg",
};
