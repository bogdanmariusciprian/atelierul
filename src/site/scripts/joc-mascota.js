// =========================================================
// MASCOTELE jocurilor: un pilot de vreo 14 ani la VerbGame, un fulger cu mantie la FlashGame.
//
// CUM TRĂIESC. Nimic nu e film: fiecare parte a trupului și fiecare mușchi al feței are o țintă și un arc
// care o duce acolo, cu greutatea ei (ARC). Un gest (joc-mascota-gesturi.js) schimbă numai țintele;
// trecerea, avântul dinaintea săriturii și clătinatul de după vin singure din arcuri. Peste gest se adună
// ce face oricine e viu: respiră, clipește, se mută de pe un picior pe altul, se uită la ce citești, iar
// capul vine după ochi. Fiecare stare are mai multe gesturi, trase pe rând, ca să nu se repete.
//
// PIESELE: corp (formele și placa video) · trup (scheletul) · maini (pozițiile) · fata (mușchii și
// expresiile) · gesturi (ce se întâmplă, clipă de clipă) · semne (steluțe, note, zzz) · forme (ajutorul
// care face formele pe alt fir).
//
// UNDE STĂ o spune foaia de stil a jocului: .msc are poziție absolută, iar mărimea e --msc. Cu --dupa: 1
// se uită peste marginea de sus a locului unde e pusă: ce e sub margine se taie, iar mâinile stau pe ea.
//
// Sunt numai pentru plăcere: cititoarele de ecran le sar. Cine a cerut mai puțină mișcare le vede
// schimbând poziția și expresia, fără nicio mișcare. Fără WebGL, jocul merge la fel, fără ele.
// =========================================================
import { calm, timp, amesteca } from "./joc-comun.js";
import { calitate } from "./joc-calitate.js";
import { ritm, tarie } from "./joc-sunet.js";
import { faMotorul, culoare, inmulteste, inversa, muta, punct, directie, aduna, unu } from "./joc-mascota-corp.js";
import { picteaza, picteazaIrisul, expresia, STILURI } from "./joc-mascota-fata.js";
import { MASURI, FORMELE, schelet, astronaut, fulger, faMantia, primeste, pregateste, areForma, rucsacul, duza } from "./joc-mascota-trup.js";
import { tintaMainii } from "./joc-mascota-maini.js";
import { GESTURI, STARI, MARUNTE, catarea } from "./joc-mascota-gesturi.js";
import { faSemnele } from "./joc-mascota-semne.js";

const TAU = Math.PI * 2;
const prins = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const la = (a, b) => a + Math.random() * (b - a);
const lin = (x) => { const t = prins(x); return t * t * (3 - 2 * t); };
/* Zgomotul lin, ca la Perlin: la întâmplare, dar legat lin de la o clipă la alta; fiecare canal are sămânța lui. */
const ZG = Float32Array.from({ length: 512 }, () => Math.random() * 2 - 1);
const zgomot = (x, s) => {
  const i = Math.floor(x), f = x - i, a = ZG[(i + s * 53) & 511] * f, b = ZG[(i + 1 + s * 53) & 511] * (f - 1), u = f * f * f * (f * (f * 6 - 15) + 10);
  return 2 * (a + (b - a) * u);
};

// ---------- camera ----------

const D = 7.5, HU = 3.2, LU = 3.1, CY = 1.18; // cât de departe e, cât vede în sus și în lături, la ce înălțime
const VP = (() => { const t = D / (HU / 2), n = 1, f = 20; return inmulteste([t / (LU / HU), 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0], muta(0, -CY, -D)); })();

/* `intins`: cât de departe ajunge mâna când arată ceva; `deget`: cât mai e de la palmă la vârf. */
const FELUL = {
  verb: { deseneaza: astronaut, stil: 0, contur: 1.3, tus: "#2b0b66", intins: 0.6, deget: 0.16, gura: [0, -0.15, 0.25], umbre: true,
    lumina: { sus: "#4c1791", orizont: "#ffb062", jos: "#3a0f73", rim1: "#ff4d8d", rim2: "#5cf2ff" } }, // apusul, până spune jocul altă lume
  flash: { deseneaza: fulger, stil: 1, contur: 2.2, tus: "#1a1033", intins: 0.72, deget: 0.25, gura: [-0.07, -0.25, 0.3] },
};

// ---------- arcurile ----------

/* Cât de repede ajunge fiecare parte unde trebuie (de câte ori pe secundă) și cât se mai clatină după (1 = deloc).
   Trupul e greu, mâinile mai iuți, ochii cei mai iuți; obrajii se înroșesc încet. */
const ARC = {
  x: [3, 0.8], y: [4, 0.68], z: [4, 0.8], rx: [3, 0.75], ry: [3.2, 0.72], rz: [2.4, 0.6], sq: [5, 0.4], aer: [2, 1], bz: [3.4, 0.6], tx: [3.6, 0.55], ty: [3.4, 0.62], tz: [3.4, 0.6],
  cy: [4.2, 0.66], cp: [4.2, 0.56], cr: [3.6, 0.56], cz: [4, 0.7], us: [5, 0.6], uf: [4.4, 0.7], m: [4.4, 0.64], d: [5.2, 0.74], n: [5.2, 0.78], g: [7.5, 0.82], co: [3.6, 0.85], p: [5, 0.78],
  vant: [2.2, 1], flacara: [5, 0.8], gri: [1.6, 1], spre: [4, 0.9], emotie: [3, 1], kx: [2.6, 0.9], ky: [2.6, 0.9], ax: [2.7, 0.12], az: [2.7, 0.12], rb: [2.1, 0.2], rr: [2.3, 0.2],
  pv: [2.4, 0.7], // pivotul (joc-mascota-trup.js): cam cât rotirea în lături, ca să nu se mute trupul când se întorc amândouă la loc
};
const ARCF = {
  si: [7.5, 0.62], se: [7.5, 0.62], sq: [8, 0.75], ps: [11, 0.85], pi: [8, 0.8], pu: [7, 0.8], gx: [15, 0.86], gy: [15, 0.86], pup: [3.2, 0.9], stral: [4, 0.8], co: [7, 0.62], lat: [7, 0.62], sus: [7, 0.7], desc: [8.5, 0.62], asim: [7, 0.7],
  ds: [10, 0.95], dj: [10, 0.95], cl: [10, 0.95], li: [9, 0.9], lc: [7, 0.8], bot: [7, 0.8], mus: [7, 0.8], rosu: [1.1, 1], pal: [1.8, 1], lac: [0.9, 1], nas: [8, 0.8], mari: [2.6, 0.9], ini: [5, 0.9],
};
/* De unde vine lumina: din stânga, de sus, din față (aceeași ca în joc-mascota-corp.js). */
const LUMINA = [-0.56, 0.74, 0.5];
const amestec = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** Lumina unei lumi, gata de dat plăcii video: cerul de sus, orizontul, podeaua și cele două lumini de contur. */
const lumineaza = (l) => ({ rim1: amestec(culoare(l.rim1), [1, 1, 1], 0.3), rim2: culoare(l.rim2), cer: [culoare(l.sus), culoare(l.orizont), culoare(l.jos)] });
const grupa = (n) => (ARC[n] ? n : ARC[n.slice(0, 2)] ? n.slice(0, 2) : n[0]);
const grupaF = (n) => (ARCF[n] ? n : n.slice(0, -1));

/* Pasul exact al unui arc: oricât de rar ar veni cadrele, nu scapă de sub control. */
function pasul([f, z], dt, iute) {
  const w = TAU * f * iute, q = Math.min(z, 0.999), wd = w * Math.sqrt(1 - q * q), e = Math.exp(-q * w * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt), k = (q * w) / wd;
  return [e * (c + k * s), (e * s) / wd, ((-e * w * w) / wd) * s, e * (c - k * s)];
}
function trage(p, v, t, lista, grupe, arce, dt, iute) {
  const pasi = {};
  for (let i = 0; i < lista.length; i++) {
    const n = lista[i], g = grupe[i], a = (pasi[g] ||= pasul(arce[g], dt, iute)), x = p[n] - t[n], u = v[n];
    p[n] = t[n] + a[0] * x + a[1] * u; v[n] = a[2] * x + a[3] * u;
  }
}

// ---------- gesturile, desfăcute: cu ambele părți scrise și, la nevoie, oglindite ----------

/* Canalele care își schimbă semnul în oglindă și cele care au o parte stângă și una dreaptă. */
const INVERS = new Set(["x", "ry", "rz", "bz", "ty", "tz", "cy", "cr", "mx", "dx", "nx", "px", "gx", "asim", "ax"]);
const PERECHI = new Set(["us", "uf", "px", "py", "pz", "pe", "pt", "mx", "my", "mz", "dx", "dy", "dz", "nx", "ny", "nz", "si", "se", "ps", "pi", "co"]);
function desfa(b, og) {
  const r = {};
  for (const [n, v] of Object.entries(b)) for (const q of PERECHI.has(n) ? [`${n}0`, `${n}1`] : [n]) {
    const cif = /^(.+)([01])$/.exec(q), baza = cif ? cif[1] : q, nou = og && cif ? `${baza}${1 - cif[2]}` : q, sg = og && INVERS.has(baza) ? -1 : 1;
    r[nou] = Array.isArray(v) ? [v[0] * sg, ...v.slice(1)] : v * sg;
  }
  return r;
}
const desfacute = {};
function gestul(nume, og) {
  return (desfacute[nume + (og ? "~" : "")] ||= (() => {
    const g = GESTURI[nume];
    return { ...g, nume, og, rot: g.rot?.map(([t, a, n, d]) => [t, a, og && a !== "rx" ? -n : n, d]), k: g.k.map(([t, c]) => {
      const { am, st = am, dr = am, b, x, o, imp, ochi, ...rest } = c, q = { ...rest };
      if (am) q.am = 1; // amândouă mâinile în aceeași poză: dacă se ating, trebuie să rămână lipite
      if (st) q[og ? "dr" : "st"] = st;
      if (dr) q[og ? "st" : "dr"] = dr;
      if (b) q.b = desfa(b, og);
      if (x) q.x = desfa(x, og);
      if (o) q.o = desfa(o, og);
      if (imp) q.imp = desfa(imp, og);
      if (ochi) q.ochi = og && Array.isArray(ochi) ? [-ochi[0], ochi[1]] : ochi;
      return [t, q];
    }) };
  })());
}
const fete = {};
const fataLui = (nume, og) => (fete[nume + (og ? "~" : "")] ||= og ? desfa(expresia(nume), true) : expresia(nume));

// ---------- stările ----------

const FIXE = new Set(["flacara", "vant", "spre", "pv"]); // în gesturi, acestea nu se măresc, nici nu se micșorează: sunt praguri, nu mișcări
// Tălpile (locul, ridicarea, rularea, întoarcerea lor) se măresc ori se micșorează o dată pe tot gestul, nu la fiecare cheie:
// o talpă pusă pe podea rămâne unde a pus-o, nu alunecă puțin de la o cheie la alta (foot locking).
const TALPI = /^p[xyzte][01]$/;
/* Pozițiile în care palmele se întâlnesc: acolo nu trec una prin alta (vezi `traieste`). */
const LIPITE = new Set(["palmaPalma", "palmaPalmaSus", "impreunate"]);
const PANA_LA_ALTA = new Set(["bine", "atent", "mandru", "panica", "gandeste", "plictisit", "somn", "gata"]); // restul țin cât gestul lor
const TEMELII = new Set(["bine", "atent", "mandru", "gata"]); // la ele se întoarce după ce s-a gândit, s-a plictisit ori a fost gâdilată
const LENESE = new Set(["bine", "atent", "gandeste", "plictisit"]);
const SOMNIC = { gandeste: 7000, plictisit: 16000, somn: 27000 }; // după cât timp fără nicio mișcare
/* Expresia de la care pleacă și la care rămâne fiecare stare. */
const FATA = { bine: "bine", atent: "atent", salut: "zambet", bucurie: "zambet", dans: "bucuros", mandru: "mandru", uimit: "uimit", tinteste: "hotarat", zbor: "bucuros", frig: "frig", scut: "hotarat", lansare: "hotarat", parasuta: "bucuros", frica: "necaz", trist: "necaz", panica: "frica", gandeste: "atent", plictisit: "plictisit", somn: "doarme", trezit: "bine", gata: "cald", gadilat: "bucuros" };
const EMOTIE = { bucurie: 1, dans: 1, uimit: 0.9, gadilat: 0.8, frica: 0.7, mandru: 0.5 };
const PULS = { panica: 165, frica: 140, dans: 128, bucurie: 118, uimit: 112, somn: 42, plictisit: 60 };
/* Cât se ridică deasupra foii, când se uită de după ea. */
const RIDICA = { bucurie: 0.4, dans: 0.42, mandru: 0.34, uimit: 0.2, salut: 0.22, tinteste: 0.4, gadilat: 0.24, trezit: 0.2, gandeste: 0.1, panica: 0.06, frica: -0.04, trist: -0.1, somn: -0.1 };
/* Cum stă când nu face nimic; din când în când se mută. */
const ODIHNA = {
  verb: [{ st: "usor", dr: "usor" }, { st: "usor", dr: "sold", b: { tz: -0.04, bz: 0.07, cr: -0.05 } }, { st: "plutesc", dr: "usor", b: { tx: 0.03, tz: 0.03 } }, { st: "sold", dr: "usor", b: { tz: 0.04, bz: -0.07, cr: 0.05 } }, { st: "inauntru", dr: "inauntru", b: { tx: -0.03 } }, { st: "sold", dr: "sold", b: { tx: -0.03 } }],
  flash: [{ st: "soldPumn", dr: "soldPumn", b: { tx: -0.04, cp: -0.03, vant: 0.35 } }, { st: "usor", dr: "soldPumn", b: { tz: -0.04, bz: 0.06 } }, { st: "usor", dr: "usor" }, { st: "soldPumn", dr: "usor", b: { tz: 0.04, bz: -0.06 } }, { st: "incrucisate", dr: "incrucisateSus", b: { tx: -0.04, bz: 0.06 } }],
};
/* Mâinile la spate: de acolo, o mână care pornește a doua iese întâi pe lângă șold. */
const LA_SPATE = new Set(["inauntru", "inapoi", "flossSpate"]);
/* De după foaie, mâinile lăsate în jos nu s-ar vedea: stau pe marginea ei. */
const PE_MARGINE = new Set(["usor", "jos", "josMoale", "josStrans", "sold", "soldPumn", "inauntru", "inapoi", "subCot", "lesinate", "plutesc"]);
/* Fiecare încheietură, cu viața ei: [canal, cât, de câte ori pe secundă]. Trunchiul și umerii încet, degetele și fața mai iute. */
const VIU = [["cy", 0.026, 0.21], ["cp", 0.02, 0.26], ["cr", 0.018, 0.19], ["tz", 0.01, 0.16], ["tx", 0.009, 0.18], ["ty", 0.014, 0.14], ["us0", 0.04, 0.28], ["us1", 0.04, 0.31],
  ["mx0", 0.005, 0.37], ["my0", 0.007, 0.41], ["mx1", 0.005, 0.39], ["my1", 0.007, 0.43], ["g00", 0.045, 0.62], ["g10", 0.04, 0.57], ["g20", 0.04, 0.52], ["g01", 0.045, 0.6], ["g11", 0.04, 0.55], ["g21", 0.04, 0.5]];
const VIU_F = [["si0", 0.035, 0.47], ["si1", 0.035, 0.44], ["se0", 0.025, 0.41], ["se1", 0.025, 0.43], ["co0", 0.018, 0.36], ["co1", 0.018, 0.39], ["lat", 0.014, 0.31]];
/* Succesiunea: mișcarea pornește din bazin și curge spre vârfuri. Cu câte secunde mai târziu primește ținta fiecare verigă. */
const VERIGA = (n) => (/^t[xyz]$/.test(n) ? 0.025 : /^c[yprz]$/.test(n) ? 0.04 : /^u[sf]/.test(n) ? 0.045 : /^co/.test(n) ? 0.06 : /^[mdn][xyz]/.test(n) ? 0.075 : /^g/.test(n) ? 0.1 : 0);
/* Cât de iute trăiește fiecare mascotă. Astronautul poartă un costum greu, cu încheieturi tari, și stă pe o lume cu
   gravitația cam ca pe Marte: gesturile lui țin mai mult (`tempo`), arcurile lui sunt mai moi, smuciturile se domolesc
   (`smucit`: cât rămâne din graba unei chei; `arc`: arcurile, încă puțin mai moi decât tempoul), iar mâinile (și cum
   se întorc palmele), trupul întreg, trunchiul, capul și umerii nu trec de o viteză, în unități (cam metri) ori radiani pe
   secundă, oricât de mare ar fi avântul: costumul nu le lasă. Eroul din FlashGame rămâne iute. */
/* Cât de ample sunt gesturile pe fiecare treaptă: bucuria crește cu șirul, supărarea, cu greșelile la rând. */
const BUN_AMPLU = [0.92, 0.96, 1, 1.04, 1.08, 1.13, 1.18], RAU_AMPLU = [0.84, 0.88, 0.92, 0.96, 1, 1.03, 1.06];
const TEMPO = {
  verb: { tempo: 0.58, arc: 0.85, smucit: 0.4, maini: 2.4, palme: 7, trup: 2.4, roti: 3, trunchi: 2.2, cap: 3.2, umeri: 2.6 },
  flash: { tempo: 1, smucit: 1 },
};
/* Cu câte milisecunde înainte de bătaie pornește fiecare mascotă spre o poză de dans scrisă chiar pe bătaie (gesturile cu
   `peBataie`): cât le trebuie arcurilor ei să ajungă acolo, ca lovitura (umărul sus, șoldul afară, palmele în tavan) să cadă
   pe bătaie, nu după ea. Măsurat cu muzica jocurilor: astronautul, cu arcurile lui moi, ajunge mai târziu decât fulgerul.
   Mâinile ajung și ele pe bătaie, cât timp fiecare drum al lor are un pas întreg și pornesc amândouă odată (vezi `ajunge`). */
const BATAIA = { verb: 290, flash: 105 };
/* Cât de luminos e cerul lumii (0–1), după culorile lui de sus și de la orizont. */
const luminos = (cer) => cer.slice(0, 2).reduce((s, c) => s + (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 2, 0);

// ---------- vorbele: gura ia forma fiecărui sunet ----------

/* Ca la desenele animate: fiecare sunet are forma lui de gură, ținută cât se aude. Peste expresie: cine
   vorbește zâmbind vorbește tot zâmbind. `rotund`: buzele se strâng (o, u, ș). */
const GURI = {
  a: { desc: 0.62, lat: 0.12, ds: 0.75, dj: 0.25, li: 0.9 },
  ă: { desc: 0.38, lat: 0.04, ds: 0.6, dj: 0.2, li: 0.9 },
  î: { desc: 0.22, lat: 0.16, ds: 0.75, dj: 0.5, li: 0.6 },
  e: { desc: 0.36, lat: 0.38, ds: 0.95, dj: 0.45, li: 0.9 },
  i: { desc: 0.2, lat: 0.52, ds: 1, dj: 0.85, li: 0.5 },
  o: { desc: 0.5, lat: -0.45, ds: 0.25, li: 0.6, rotund: 1 },
  u: { desc: 0.26, lat: -0.68, bot: 0.35, li: 0.3, rotund: 1 },
  m: { lat: -0.04, bot: 0.18 }, // m, b, p: buzele lipite
  f: { mus: 0.7 }, // f, v: dinții de sus pe buza de jos
  t: { desc: 0.18, lat: 0.22, ds: 0.85, dj: 0.65, li: 0.95 }, // t, d, n, l, s, z, ț, r: vârful limbii la dinți
  ș: { desc: 0.2, lat: -0.32, ds: 0.85, dj: 0.65, bot: 0.12, rotund: 0.6 }, // ș, j, ce, ci, ge, gi
  c: { desc: 0.3, lat: 0.1, ds: 0.5, dj: 0.2, li: 0.75 }, // c, g, k, h
  _: { desc: 0.05 }, // între cuvinte
  ".": {}, // la virgulă și la punct, o clipă de tăcere
};
const SUNETE = { a: "a", ă: "ă", â: "î", î: "î", e: "e", i: "i", y: "i", o: "o", u: "u", w: "u", m: "m", b: "m", p: "m", f: "f", v: "f",
  t: "t", d: "t", n: "t", l: "t", s: "t", z: "t", ț: "t", ţ: "t", r: "t", ș: "ș", ş: "ș", j: "ș", c: "c", g: "c", k: "c", h: "c", q: "c", x: "c" };
const CAT_SUNET = { a: 95, ă: 80, î: 80, e: 90, i: 80, o: 100, u: 90, m: 75, f: 75, t: 55, ș: 75, c: 60, _: 45, ".": 210 }; // milisecunde
/** Sunetele unui text, pe rând: { v: forma gurii, la: când începe, cat: cât ține }. */
function rostire(text) {
  const s = text.toLowerCase().normalize("NFC"), l = [];
  let la = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], urm = s[i + 1];
    if (ch === "h" && (s[i - 1] === "c" || s[i - 1] === "g")) continue; // che, chi, ghe, ghi: h nu se aude
    let v = SUNETE[ch] || (/[\s\-–]/.test(ch) ? "_" : /[.,!?;:…]/.test(ch) ? "." : null);
    if ((ch === "c" || ch === "g") && (urm === "e" || urm === "i")) v = "ș"; // ce, ci, ge, gi
    if (!v || ((v === "_" || v === ".") && (!l.length || l.at(-1).v === "." || l.at(-1).v === "_"))) continue;
    l.push({ v, la, cat: CAT_SUNET[v] });
    la += CAT_SUNET[v];
  }
  while (l.length && (l.at(-1).v === "." || l.at(-1).v === "_")) l.pop(); // la sfârșit, gura se închide singură
  return l;
}

// ---------- parașuta ----------

const SVG = "http://www.w3.org/2000/svg";
const FELII = ["#6f4bdb", "#fbf8ff", "#ff5c9e", "#57e9ff", "#ff5c9e", "#fbf8ff", "#6f4bdb"];
/* O cupolă din șapte felii, cu tiv de tuș și sfori până în mâini. Totul în pixeli, după lățimea mascotei `w`;
   pânza SVG stă de la 0,25·w în stânga cutiei și de la 1·w deasupra ei. */
function faParasuta(w) {
  const W = w * 1.5, H = w * 2.2, el = document.createElementNS(SVG, "svg"), g = document.createElementNS(SVG, "g"), cx = W / 2, hw = w * 0.62, sus = w * 0.03, jos = w * 0.37;
  el.setAttribute("class", "msc-parasuta"); el.setAttribute("aria-hidden", "true"); el.setAttribute("width", W.toFixed(1)); el.setAttribute("height", H.toFixed(1));
  el.style.cssText = `left:${(-0.25 * w).toFixed(1)}px;top:${(-1 * w).toFixed(1)}px`;
  const xs = Array.from({ length: 8 }, (_, i) => cx + ((i - 3.5) / 3.5) * hw), boltita = (x) => [cx + (x - cx) * 1.16, sus + (jos - sus) * 0.32];
  const felie = (a, b) => `M${cx},${sus} Q${boltita(a).join(",")} ${a},${jos} Q${(a + b) / 2},${jos + w * 0.075} ${b},${jos} Q${boltita(b).join(",")} ${cx},${sus}Z`;
  for (let i = 0; i < 7; i++) { const p = document.createElementNS(SVG, "path"); p.setAttribute("d", felie(xs[i], xs[i + 1])); p.setAttribute("fill", FELII[i]); g.append(p); }
  const tiv = document.createElementNS(SVG, "path");
  tiv.setAttribute("d", `M${xs[0]},${jos} ` + xs.slice(1).map((b, i) => `Q${(xs[i] + b) / 2},${jos + w * 0.075} ${b},${jos}`).join(" ") + ` Q${boltita(xs[7]).join(",")} ${cx},${sus} Q${boltita(xs[0]).join(",")} ${xs[0]},${jos}Z`);
  tiv.setAttribute("fill", "none"); tiv.setAttribute("stroke", "#2b0b66"); tiv.setAttribute("stroke-width", (w * 0.016).toFixed(2)); tiv.setAttribute("stroke-linejoin", "round");
  const luciu = document.createElementNS(SVG, "path"); // o lucire pe bolta din stânga
  luciu.setAttribute("d", `M${cx - hw * 0.62},${jos - w * 0.1} Q${cx - hw * 0.66},${sus + w * 0.1} ${cx - hw * 0.18},${sus + w * 0.035}`);
  luciu.setAttribute("fill", "none"); luciu.setAttribute("stroke", "rgba(255,255,255,.55)"); luciu.setAttribute("stroke-width", (w * 0.028).toFixed(2)); luciu.setAttribute("stroke-linecap", "round");
  g.append(tiv, luciu);
  const sfori = xs.map(() => { const l = document.createElementNS(SVG, "line"); l.setAttribute("stroke", "#2b0b66"); l.setAttribute("stroke-width", (w * 0.0075).toFixed(2)); l.setAttribute("stroke-opacity", "0.8"); return l; });
  el.append(...sfori, g);
  return { el, g, sfori, xs, jos, cx, dx: 0.25 * w, dy: 1 * w };
}

// ---------- formele, făcute pe alt fir ----------

const venite = {};
export function pregatesteMascota(cine) {
  return (venite[cine] ||= new Promise((gata) => {
    const lipsa = () => FORMELE[cine].find((n) => !areForma(n));
    const aici = () => { const n = lipsa(); if (!n) return gata(); pregateste(n); setTimeout(aici); }; // fără ajutor: câte una, printre cadre
    if (!lipsa()) return gata();
    try {
      const w = new Worker(new URL("./joc-mascota-forme.js", import.meta.url), { type: "module" });
      w.onmessage = ({ data }) => { primeste(data.nume, data.f); if (!lipsa()) { w.terminate(); gata(); } };
      w.onerror = () => { w.terminate(); aici(); };
      w.postMessage(cine);
    } catch { aici(); }
  }));
}

/* Pânzele și placa video trec de la un ecran al jocului la altul: nu se fac de fiecare dată. */
const rezerva = {};
function panzele(cine) {
  const r = rezerva[cine];
  if (r) { rezerva[cine] = null; r.semne.width = r.semne.width; return r; }
  const fa = (cls) => Object.assign(document.createElement("canvas"), { className: cls }), gl = fa("msc-gl"), semne = fa("msc-semne"), fata = document.createElement("canvas"), iris = document.createElement("canvas");
  let motor = null;
  try { motor = faMotorul(gl); } catch (e) { console.warn("mascota:", e.message); }
  return { gl, semne, fata, iris, motor };
}

// ---------- mascota ----------

/** Pune mascota în `loc`. `cine`: „verb” ori „flash”. `manual`: pentru probe, cadrele se cer cu `pas(ms)`. */
export function faMascota(loc, cine, { manual = false } = {}) {
  const el = document.createElement("span"), lucruri = panzele(cine), { gl, semne: ps, fata: fp, motor } = lucruri, fel = FELUL[cine], S = STILURI[cine], UMAR = MASURI[cine].umar;
  el.className = `msc msc--${cine}${motor ? "" : " msc--fara"}`;
  el.setAttribute("aria-hidden", "true");
  const atinge = Object.assign(document.createElement("span"), { className: "msc-atinge" });
  const umbra = Object.assign(document.createElement("span"), { className: "msc-umbra" });
  el.append(umbra, gl, ps, atinge);
  const ir = S.ochi3d ? { canvas: lucruri.iris, f: null, ochi: [0, 1].map(() => ({ canvas: lucruri.iris, loc: [0, 0, 1, 1], noua: true })) } : null; // irisul ochilor adevărați
  const TP = TEMPO[cine], tempo = TP.tempo;
  /* Undele iuți (de la 3,5 pe secundă în sus) nu trec prin arcuri ori frâne la cine se mișcă mai încet decât e scris:
     arcurile mai moi le-ar înghiți. Se pun la urmă, peste poziție, cam cât lăsau să treacă arcurile de dinainte. Un
     tremur (frig, râs, spaimă) ține de trup, nu de voință, deci nici nu încetinește; ce se face înadins, des și repede
     (pumnii mărunți, scărpinatul, bătutul din degete în braț, mișcatul degetelor în mănușa nouă), da, ca restul gestului. */
  const tremura = (hz) => tempo < 1 && hz >= 3.5;
  const INADINS = new Set(["pumniMarunti", "scarpina", "tropaie", "saritura", "trezire", "brateIncrucisate", "aranjeazaManusa"]);
  const linistita = calm(), semne = faSemnele(ps, cine), gs = fp.getContext("2d"), mantie = cine === "flash" ? faMantia() : null, poza = { canvas: fp, loc: S.loc, noua: true };
  const culori = { tus: culoare(fel.tus), rim1: culoare("#ff8ad0"), rim2: culoare("#8ff3ff"), cer: null, ...(fel.lumina ? lumineaza(fel.lumina) : {}) }, aer = cine === "verb" ? 1 : 0;
  let tintaLum = null;
  /* Lumina trece încet într-a lumii noi. */
  const apropieLumina = (dt) => {
    const q = dt > 0 ? Math.min(1, dt * 2.5) : 1;
    culori.rim1 = amestec(culori.rim1, tintaLum.rim1, q); culori.rim2 = amestec(culori.rim2, tintaLum.rim2, q); culori.cer = culori.cer.map((c, i) => amestec(c, tintaLum.cer[i], q));
    if (q >= 1 || Math.abs(culori.rim2[0] - tintaLum.rim2[0]) + Math.abs(culori.cer[0][2] - tintaLum.cer[0][2]) < 0.003) { Object.assign(culori, tintaLum); tintaLum = null; }
  };

  // ——— poziția: `p` unde e, `v` cu ce viteză, `t` unde trebuie ———
  const baza = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, pv: 0, sq: 0, aer, bz: 0, tx: 0, ty: 0, tz: 0, cy: 0, cp: 0, cr: 0, cz: 0, us0: 0, us1: 0, uf0: 0, uf1: 0,
    mx0: 0, mx1: 0, my0: 0, my1: 0, mz0: 0, mz1: 0, dx0: -0.2, dx1: 0.2, dy0: -1, dy1: -1, dz0: 0.15, dz1: 0.15, nx0: 1, nx1: -1, ny0: 0, ny1: 0, nz0: -0.1, nz1: -0.1, g00: 0, g01: 0, g10: 0, g11: 0, g20: 0, g21: 0, gp0: 0, gp1: 0, gs0: 0, gs1: 0, co0: 0, co1: 0,
    px0: aer ? -0.12 : -0.2, px1: aer ? 0.12 : 0.22, py0: 0, py1: 0, pz0: 0.03, pz1: 0.03, pe0: 0.25, pe1: 0.25, pt0: aer * 0.25, pt1: aer * 0.25,
    vant: 0.2, flacara: 0.3, gri: 0, spre: 0, emotie: 0, kx: 0, ky: 0, ax: 0, az: 0, rb: 0, rr: 0 };
  const CAN = Object.keys(baza), GR = CAN.map(grupa), p = { ...baza }, v = Object.fromEntries(CAN.map((n) => [n, 0])), t = { ...baza };
  const f = { ...expresia("bine") }, CANF = Object.keys(f), GRF = CANF.map(grupaF), vf = Object.fromEntries(CANF.map((n) => [n, 0])), tf = { ...f };
  const PICTATI = S.ochi3d ? CANF.filter((n) => !/^(ps|gx|gy|pup|stral|mari|ini)|^pu$/.test(n)) : CANF; // cu ochi adevărați, clipitul și privirea nu mai repictează fața
  let k = schelet(cine, p), maini = ["usor", "usor"];

  // ——— ce face acum ———
  let acum = "", pana = 0, dupaEa = "bine", temelia = "bine", poz = {}, G = null, sir = 0, dispozitie = 0.15, foc = 0, parte = -1;
  let tBun = 0, tRau = 0; // treptele date de joc (1–7): cât de mare e bucuria (bune la rând), cât de mare supărarea (greșeli la rând); 0 = nu se știe
  let viata = true, gata = false, doarme = true, seVede = true, dupa = false, margine = 1.03;
  let ceas = la(0, 50), cheia = 0, ultima = performance.now(), ultim = 0, raf = 0, urmMic = 0, odihna = ODIHNA[cine][0], urmOdihna = 0;
  let cutie = { w: 0, h: 0 }, kk = 1, kg = 1, pxu = 80, rect = null, rectLa = 0, pictate = null;
  let tinta = null, mouse = null, spreTinta = 0, g0 = [0, 0], tintit = null, vorba = 0, rostite = null, apasari = [];
  const privire = { la: "tinta", pana: 0, sare: 0, jx: 0, jy: 0, ax: 0, ay: 0, cuv: 0, cuvLa: 0 };
  let amanat = null; // un gest cerut cât era în aer: vine după aterizare
  /* Stratul adunat peste orice face (straturile aditive): un gest cu `strat` (frigul) își pune poza și tremurul peste el
     însuși și peste tot ce urmează, apoi se stinge încet, așa că salută ori ascultă „cu frig” până se încălzește.
     { b, x, o: ca la gesturi; ms: cât se stinge după gest; val: tremurul vine în valuri [de câte ori pe secundă, cât rămâne între ele] } */
  let strat = null;
  let drum = null, zboruri = 0; // intrarea cu parașuta ori plecarea cu racheta: { fel, anim, ... }; câte zboruri de pe o parte pe alta
  let palmeDeparte = true, mainiV = [0, 0, 0], lipite = null, lipiteInca = null; // palmele nu trec una prin alta: ține minte dacă erau desfăcute; viteza mâinilor, pentru trup
  let prinsa = [false, false], prinsAbatere = [[0, 0, 0], [0, 0, 0]], prinsDrum = [[0, 0, 0], [0, 0, 0]], prinsSub = [null, null]; // de după foaie: mâna care ține muchia (cât se abate acolo, cât mai are până la ea, cât era sub ea)
  let clip = -1, clipCat = 0.2, urmClip = 1.5, clipDublu = false, respira = 0, inima = 0, capV = [0, 0, 0], capP = null, rucV = [0, 0, 0], rucP = null;
  const sac = {};
  // Privirea care urmărește și capul care vine după ochi; pulsul ascuns; respirația cu inspir scurt; pupila după lumină;
  // „cântatul” cu muzica; viteza pe ecran, pentru înclinarea de dronă; ce ținte au avut părțile corpului în ultimele clipe.
  const ochiul = { g: [0, 0], ant: [0, 0], v: [0, 0], sac: 0, cap: [0, 0], capLa: 0 };
  let puls = 76, rsp = 0, faza = 0, expira = 0, pupLum = 1, cant = 0, cantMax = 0.05, bataie = { f: 0, n: 0 }, clipLung = 0, viteza = null, zburat = 0;
  const urme = Array.from({ length: 40 }, () => ({ c: -1, t: new Float32Array(CAN.length) })), td = { ...baza }, INTARZIERI = CAN.map(VERIGA);
  let urmI = 0, deo = -Infinity; // reflexul (`deodata` pe o cheie): Infinity cât ține, apoi clipa în care s-a încheiat

  const merge = (g) => (!GESTURI[g].numai || GESTURI[g].numai === cine) && (dupa ? !GESTURI[g].intreg : !GESTURI[g].laFoaie) && (!GESTURI[g].muzica || ritm());
  /* Un gest nou din listă: toate pe rând, amestecate, niciodată același de două ori la rând. */
  const trageDin = (cheie, lista) => {
    let r = (sac[cheie] || []).filter(merge);
    if (!r.length) { r = amesteca(lista.filter(merge)); if (r.length > 1 && r.at(-1) === sac[`${cheie}!`]) r.unshift(r.pop()); }
    const g = r.pop();
    sac[cheie] = r; sac[`${cheie}!`] = g;
    return g;
  };
  const alege = (s) => {
    // pe trepte, când jocul spune pe care e: de la treapta cerută în jos, prima care are gesturi pentru mascota asta
    const { gesturi, tare, trepte } = STARI[s], n = s === "frica" || s === "trist" ? tRau : tBun;
    if (trepte && n) for (let i = Math.min(n, trepte.length) - 1; i >= 0; i--) if (trepte[i].some(merge)) return trageDin(`${s}${i}`, trepte[i]);
    const multe = s === "bucurie" && sir >= 3 && tare;
    return trageDin(s + (multe ? "+" : ""), multe ? tare : gesturi);
  };
  const clipeste = (incet = false, cat = 0) => { clip = 0; clipCat = cat || (incet ? 0.46 : la(0.17, 0.23)); clipDublu = !incet && Math.random() < 0.18; };
  /* Clipitul după ce face: cam de 17 ori pe minut când stă, de 26 când vorbește și de vreo 5 când citește. */
  const pauzaClip = () => (acum === "panica" ? la(0.4, 1.6) : acum === "plictisit" ? la(2, 4) : performance.now() < vorba ? la(1.2, 3.4) : poz.ochi === "citeste" ? la(6, 12) : la(2, 5.2));
  /* Exagerarea după moment: la multe răspunsuri bune la rând, aceleași gesturi, mai ample; după o greșeală, mai mici și mai blânde. */
  const exagerare = () => (acum === "bucurie" || acum === "dans" ? (tBun ? BUN_AMPLU[tBun - 1] : 1 + 0.06 * Math.min(Math.max(sir - 1, 0), 4))
    : acum === "frica" && tRau ? RAU_AMPLU[tRau - 1] : acum === "trist" || acum === "frica" ? 0.88 : 1);
  const bucurieMare = (de) => (tBun ? tBun >= de + 1 : sir >= de); // pupilele inimioare, vorba strigată

  /* Motion warping: la gesturile cu `sosire` (scutul), cheia contactului își așteaptă mâinile, ca palma să fie la locul ei când
     vine lovitura, oricât de departe ar fi pornit (de la spate, de pe șold) și oricât de încet le-ar duce arcurile mascotei:
     ceasul gestului stă pe loc până ajung amândouă la 95% din drumul pornit odată cu gestul, dar cel mult SOSIRE secunde.
     Mai devreme decât e scrisă nu vine niciodată. */
  const MAINI_M = [["mx0", "my0", "mz0"], ["mx1", "my1", "mz1"]], SOSIRE = 0.15;
  const mainileAjunse = () => MAINI_M.every((l, i) => Math.hypot(...l.map((n) => t[n] - p[n])) <= 0.05 * Math.hypot(...l.map((n, j) => t[n] - G.de[i][j])) + 0.004);

  const ajunge = (c) => {
    // de unde pleacă mâinile: locul spre care mergeau până acum (la prima cheie a gestului, cel din gestul de dinainte ori din
    // repaus), ca mâna care pornește a doua să aștepte acolo, nu să plece o clipă spre „usor”; numai de la spate iese întâi
    // spre „usor”, pe lângă șold, ca să nu urce prin umăr și prin cască
    const inainte = [0, 1].map((i) => (i ? poz.dr : poz.st) ?? (LA_SPATE.has(maini[i]) ? null : maini[i]));
    for (const n of ["b", "x", "o", "f", "st", "dr", "ochi", "v", "catare"]) if (c[n] !== undefined) poz[n] = c[n];
    if (G && !linistita && (c.st !== undefined || c.dr !== undefined)) { // o mână pornește cu câteva sutimi înaintea celeilalte
      // (dintr-un reflex, amândouă odată; în dansurile scrise pe bătaie, aproape odată, ca să lovească amândouă pe bătaie)
      const prima = Math.random() < 0.5 ? 0 : 1, ecart = c.deodata ? 0 : G.g.peBataie ? la(0.004, 0.012) : la(0.014, 0.042);
      poz.ant = inainte; poz.int = [0, 1].map((i) => (i === prima ? 0 : ecart / G.ritm)); poz.intLa = ceas; // numai la cheia care schimbă mâinile
    }
    if (c.deodata) deo = Infinity; else if (deo === Infinity) deo = urme[urmI].c; // reflexul se încheie cu clipa de dinaintea cheii fără el
    if (G && !linistita) { // ca la un om: aceeași mișcare iese de fiecare dată puțin altfel, mai mare ori mai mică
      const a = G.amp * la(0.92, 1.08);
      if (c.b) poz.b = Object.fromEntries(Object.entries(c.b).map(([n, x]) => [n, FIXE.has(n) ? x : x * (TALPI.test(n) ? G.amp : a)]));
      if (c.o) poz.o = Object.fromEntries(Object.entries(c.o).map(([n, [cat, hz, faza = 0]]) => [n, [cat * a, tremura(hz) && !INADINS.has(G.g.nume) ? hz : hz * G.ritm, faza, tremura(hz)]]));
      if (c.st !== undefined || c.dr !== undefined) {
        const r = (m) => (Math.random() * 2 - 1) * m, comun = [r(0.012), r(0.012), r(0.01)];
        const lip = LIPITE.has(poz.st) && LIPITE.has(poz.dr); // palmă în palmă: pe orizontală se mută numai împreună, ca să nu intre una în alta
        poz.mj = [0, 1].map(() => (c.am ? comun : comun.map((x, j) => (lip && !j ? x : x + r(0.007))))); // mâinile care se ating se mută împreună
        poz.gj = [0, 1].map(() => [r(0.05), r(0.05), r(0.05), r(0.04), r(0.03)]); // degetele, niciodată strânse la fel
      }
    }
    cheia = ceas;
    if (linistita) return;
    if (c.imp) for (const [n, x] of Object.entries(c.imp)) v[n] += x * (G ? G.ritm : tempo);
    c.em?.forEach((e) => semne.da(e, poz.og));
    if (c.f && Math.random() < 0.3 && clip < 0) clipeste();
  };
  const incepe = (nume, og = Math.random() < 0.4) => {
    if (inZbor()) { amanat = [nume, og]; return; } // nimeni nu se oprește în aer: întâi aterizează, apoi face altceva
    amanat = null;
    poz = { f: FATA[acum] || "bine", og, st: null, dr: null, b: {}, x: {}, o: {}, v: 1, ochi: null, catare: 0 };
    G = null;
    if (deo === Infinity) deo = urme[urmI].c; // un reflex întrerupt se încheie aici, lin
    if (!nume) return;
    if (GESTURI[nume].oglinda === false) og = false; // ceasul e numai la mâna stângă
    const g = gestul(nume, og), r = /^dans|^inRitm/.test(nume) ? ritm() : null, fizic = !!(g.salt?.length || g.rot?.length);
    // Dansurile cad pe bătaia muzicii; cine se mișcă mai încet dansează pe jumătate de măsură, tot pe bătaie. Cele scrise cu
    // lovitura chiar pe bătaie (`peBataie`) pornesc cu atât mai devreme cât le trebuie arcurilor mascotei ca s-o prindă (BATAIA).
    const jum = tempo < 0.75 ? 0.5 : 1, iute = r ? (r.bpm / 114.3) * jum : tempo;
    G = { g, t: r ? r.faza * 525 * jum + (g.peBataie ? BATAIA[cine] * iute : 0) : 0, k: 0, ture: 0, iute, ritm: r ? jum : tempo };
    if (g.sosire) Object.assign(G, { de: MAINI_M.map((l) => l.map((n) => p[n])), astept: 0 }); // de unde pornesc mâinile spre contact
    /* Un om nu face niciodată un gest de două ori la fel: tempoul e altul de fiecare dată, iar în timpul gestului
       respiră (rubato), ca bătăile din palme să nu cadă ca la metronom. Dansurile rămân pe bătaie; săriturile și
       rostogolirile se clatină mai puțin, ca să-și păstreze zborul. Cele legate de un drum pe ecran (`drum`: zborul, lansarea,
       parașuta) țin pasul cu el, la fel de fiecare dată. */
    Object.assign(G, { tempo: r || g.drum ? 1 : la(0.93, 1.08), rub: r || g.drum ? 0 : fizic ? 0.045 : 0.13, w1: la(2.1, 2.9), w2: la(4.4, 6.2), f1: la(0, TAU), f2: la(0, TAU), amp: (r ? 1 : la(0.92, 1.08)) * exagerare(), sem: la(0, TAU), rs: g.rot?.map(() => ({ f: 0, u: 0 })) });
    if (g.strat) strat = { b: desfa(g.strat.b || {}, og), x: desfa(g.strat.x || {}, og), o: desfa(g.strat.o || {}, og), ms: g.strat.ms || 5000, val: g.strat.val, gest: nume, de: ceas, gata: 0, w: 0, k: 0, sem: G.sem };
    if (linistita) G.t = g.k[g.calm ?? 0][0];
    while (G.k < g.k.length && g.k[G.k][0] <= G.t) ajunge(g.k[G.k++][1]);
  };
  const pune = (s, ms, apoi = "bine", og) => {
    if (drum?.fel === "intra" && s !== "parasuta") drum.anim.updatePlaybackRate(4); // i se cere altceva: aterizează repede
    acum = s;
    el.dataset.stare = s;
    if (TEMELII.has(s)) temelia = s;
    if (s === "bucurie" || s === "dans") { sir += 1; dispozitie = prins(dispozitie + 0.22, -1, 1); }
    if (s === "bucurie" && !linistita && Math.random() < 0.55) clipLung = ceas + la(0.9, 1.6); // după un răspuns bun, o clipire lungă: „am înțeles”
    if (s === "trezit") semne.uita(); // zzz-urile pleacă odată cu somnul
    if (s === "frica" || s === "gata") { sir = 0; dispozitie = prins(dispozitie - 0.35, -1, 1); }
    incepe(alege(s), og);
    const cat = ms ? ms / tempo : PANA_LA_ALTA.has(s) ? 0 : amanat ? (amanat[0] ? GESTURI[amanat[0]].ms / tempo + 500 : 1500 / tempo) : G ? G.g.ms / (G.iute * G.tempo) : 1500 / tempo;
    pana = cat ? performance.now() + cat : 0;
    dupaEa = apoi;
    urmMic = ceas + la(2.5, 6);
    if (linistita) { incremeneste(); if (cat) setTimeout(() => { if (viata && acum === s && pana && performance.now() >= pana - 30) pune(apoi); }, cat); }
  };

  // ——— privirea ———
  const spreLoc = (x, y) => { // de la fața ei la un loc de pe ecran
    const [cx, cy] = peEcran(k.cap), dx = x - cx, dy = y - cy, z = locul().height * 0.42 || 120, l = Math.hypot(dx, dy, z);
    return [prins((dx / l) * 1.2, -1, 1), prins((-dy / l) * 1.2, -1, 1)];
  };
  const undeSeUita = (ms) => {
    const e = poz.ochi, r = tinta?.isConnected ? tinta.getBoundingClientRect() : null, q = privire;
    spreTinta = r ? prins((r.left + r.width / 2 - peEcran(k.cap)[0]) / (locul().width || 1), -1, 1) : 0;
    if (ceas > q.sare) { q.sare = ceas + la(0.35, 1.5); q.jx = la(-0.09, 0.09); q.jy = la(-0.06, 0.06); }
    if (q.inainte && ceas < q.inaintePana) return q.inainte; // înainte să zboare, se uită încotro pleacă
    if (Array.isArray(e)) return e;
    if (e === "tintit" && tintit) return spreLoc(tintit.x, tintit.y); // drept la ce țintește, fără să mai fugă cu ochii
    if (e === "citeste" && r) { // din cuvânt în cuvânt, rând după rând
      if (ceas > q.cuvLa) { q.cuv += 1; q.cuvLa = ceas + la(0.17, 0.27); }
      const randuri = prins(Math.round(r.height / 34), 1, 4), c = q.cuv % (randuri * 5);
      return spreLoc(r.left + ((c % 5) + 0.5) * (r.width / 5), r.top + (Math.floor(c / 5) + 0.5) * (r.height / randuri));
    }
    if (e === "tu") return [q.jx * 0.6, 0.04 + q.jy * 0.6];
    const proprie = fataLui(poz.f, poz.og);
    if (e !== "tinta" && (proprie.gx || proprie.gy)) return [proprie.gx + q.jx, proprie.gy + q.jy];
    if (mouse && ms - mouse.t < 2200 && e !== "tinta") return spreLoc(mouse.x, mouse.y);
    if (r && (e === "tinta" || q.la === "tinta")) {
      const g = spreLoc(r.left + r.width / 2, r.top + r.height / 2);
      if (ceas > q.pana && e !== "tinta") { q.la = "tu"; q.pana = ceas + la(0.7, 1.4); }
      return [g[0] + q.jx, g[1] + q.jy];
    }
    if (ceas > q.pana) { const aici = q.la === "tu"; q.la = r ? "tinta" : aici ? "aiurea" : "tu"; q.pana = ceas + (aici ? la(1.2, 3.4) : la(0.9, 2)); q.ax = la(-0.75, 0.75); q.ay = la(-0.35, 0.5); }
    return q.la === "aiurea" ? [q.ax, q.ay] : [q.jx, 0.03 + q.jy];
  };

  /* Ochii nu țin pasul cu orice: ce se mișcă încet urmăresc lin, cel mult cam 30 de grade pe secundă, după o zecime de secundă;
     ce sare dintr-un loc în altul ori fuge mai iute prind din urmă, din salturi mici (sacade). Capul pornește după ochi. */
  const urmareste = (vrea, dt) => {
    const o = ochiul, dx = vrea[0] - o.ant[0], dy = vrea[1] - o.ant[1];
    o.ant = vrea;
    const sare = (x, y) => { o.g = [x, y]; if (ceas >= o.capLa) o.capLa = ceas + la(0.05, 0.11); o.sac = ceas + la(0.17, 0.25); };
    if (Math.hypot(dx, dy) > 0.035) { sare(vrea[0], vrea[1]); o.v = [0, 0]; }
    else {
      const q = Math.min(1, dt / 0.12);
      o.v = [o.v[0] + (dx / dt - o.v[0]) * q, o.v[1] + (dy / dt - o.v[1]) * q];
      const vm = Math.hypot(o.v[0], o.v[1]);
      if (vm > 0.75) { o.v[0] *= 0.75 / vm; o.v[1] *= 0.75 / vm; }
      o.g = [o.g[0] + o.v[0] * dt, o.g[1] + o.v[1] * dt];
      const e = Math.hypot(vrea[0] - o.g[0], vrea[1] - o.g[1]), sta = vm < 0.05;
      if (ceas > o.sac && (e > 0.09 || (e > 0.02 && sta))) sare(vrea[0] + o.v[0] * 0.06, vrea[1] + o.v[1] * 0.06); // a rămas în urmă: sare, puțin înaintea țintei
      else if (sta) { const k = Math.min(1, dt * 6); o.g = [o.g[0] + (vrea[0] - o.g[0]) * k, o.g[1] + (vrea[1] - o.g[1]) * k]; }
    }
    if (ceas >= o.capLa) o.cap = o.g;
    return o.g;
  };

  // ——— unde trebuie să ajungă fiecare parte, acum ———
  /* O legănare de om, nu de metronom: frecvența rătăcește încet cu ±10%, iar tăria cu ±16%. Canalele cu aceeași
     frecvență rătăcesc împreună, ca să rămână în pas unele cu altele (o mișcare în opt, de pildă). `sem`: rătăcirea
     gestului de acum, ori a celui care a pornit unda (un tremur care trece de la un gest la altul nu-și schimbă pasul). */
  const unda = (cat, hz, faza, sem = G?.sem || 0) => {
    const s = hz * 7.31 + sem, w = 1.3;
    return cat * (1 + 0.16 * Math.sin(ceas * 0.77 + s * 1.7)) * Math.sin(ceas * TAU * hz + faza + ((0.1 * hz * TAU) / w) * Math.sin(ceas * w + s));
  };
  const tintele = (ms, dt = 0) => {
    const { b, o } = poz, fara = !G;
    for (const n of CAN) t[n] = baza[n];
    // respiră, se leagănă, plutește
    const amp = (acum === "somn" || acum === "gata" ? 2.1 : 1) * (1 + 0.9 * prins((puls - 92) / 60)), r = rsp * amp, s1 = Math.sin(ceas * 0.53 + 1), s2 = Math.sin(ceas * 0.83), s3 = Math.sin(ceas * 0.37 + 2);
    t.us0 += 0.1 * r; t.us1 += 0.1 * r; t.tx -= 0.014 * r; t.sq += 0.006 * r; t.cp += 0.01 * r; t.tz += 0.014 * s1; t.bz -= 0.016 * s1; t.cr += 0.018 * s2; t.cy += 0.03 * s3;
    if (aer) { t.y += 0.038 * Math.sin(ceas * 1.75); t.x += 0.016 * s3; t.rz += 0.03 * Math.sin(ceas * 1.2 + 0.6); t.pz0 += 0.035 * Math.sin(ceas * 1.3); t.pz1 += 0.035 * Math.sin(ceas * 1.3 + 2.2); t.px0 += 0.02 * s2; t.px1 += 0.02 * s1; }
    const jos = 0.1 * Math.max(0, -dispozitie);
    t.tx -= 0.03 * dispozitie; t.cp -= 0.03 * dispozitie; t.us0 -= jos; t.us1 -= jos;
    // cum stă când nu face nimic
    if (fara && ceas > urmOdihna) { odihna = ODIHNA[cine][Math.floor(Math.random() * ODIHNA[cine].length)]; urmOdihna = ceas + la(5, 11); }
    if (fara && odihna.b) for (const [n, x] of Object.entries(odihna.b)) if (n !== "vant") t[n] += x;
    t.flacara = 0.28 + 0.75 * foc; t.vant = Math.max(0.16 + 0.45 * foc, (fara && odihna.b?.vant) || 0); t.emotie = EMOTIE[acum] ?? (acum === "panica" ? 0.5 + 0.5 * Math.sin(ceas * 11) : 0);
    if (dupa) t.y += RIDICA[acum] || 0;
    t.ry += spreTinta * (poz.ochi === "tu" ? 0.1 : 0.3);
    // gestul
    for (const [n, x] of Object.entries(b)) {
      if (n === "flacara") t.flacara = x ? Math.max(t.flacara, x) : 0; else if (n === "vant") t.vant = Math.max(t.vant, x); else t[n] += x;
    }
    if (poz.catare && tintit) for (const [n, x] of Object.entries(catarea(tintit.u, tintit.i))) t[n] += x * poz.catare; // țintirea din poze: tot trupul, spre țintă
    if (strat) { // stratul: se aprinde odată cu gestul lui, apoi se stinge încet, peste orice urmează
      const alLui = G?.g.nume === strat.gest;
      if (!alLui && !strat.gata) strat.gata = ceas;
      strat.w = linistita ? +alLui : alLui ? lin((ceas - strat.de) / 0.4) : 1 - lin((ceas - strat.gata) / (strat.ms / 1000));
      strat.k = strat.w * (strat.val && !alLui && !linistita ? strat.val[1] + (1 - strat.val[1]) * Math.max(0, Math.sin((ceas - strat.gata) * TAU * strat.val[0] + 0.6)) ** 4 : 1); // după gest, tremurul vine în valuri
      if (strat.w <= 0 && !alLui) strat = null;
      else for (const [n, x] of Object.entries(strat.b)) t[n] += x * strat.w;
    }
    if (t.spre) { t.ry += parte * 0.95 * t.spre; t.rz -= parte * 0.24 * t.spre; }
    if (aer && viteza && !linistita && acum !== "parasuta" && drum?.fel !== "intra") { // ca o dronă: se înclină spre unde accelerează, iar flacăra arde după cât împinge motorul
      t.rz -= prins(Math.atan2(viteza.ax, 9.8 + viteza.ay) * 0.5, -0.3, 0.3);
      if (t.flacara > 0) t.flacara += 0.55 * prins((Math.hypot(viteza.ax, 9.8 + viteza.ay) / 9.8 - 1) / 2.5) + 0.06 * Math.cos(ceas * 1.75); // și puțin mai tare cât urcă din plutire
    }
    // fața
    const fata = fataLui(poz.f, poz.og);
    Object.assign(tf, fata, poz.x);
    for (const [n, [cat, hz, faza = 0, peste]] of Object.entries(o)) { if (peste && n in t) continue; const x = unda(cat, hz, faza); if (n in t) t[n] += x; else tf[n] += x; }
    if (strat?.w) { // tremurul stratului (cel iute, la astronaut, se pune peste poziție, în `deasupra`) și fața lui
      for (const [n, [cat, hz, faza = 0]] of Object.entries(strat.o)) { if (tremura(hz) && n in t) continue; const x = unda(cat * strat.k, tremura(hz) ? hz : hz * tempo, faza); if (n in t) t[n] += x; else tf[n] += x; }
      for (const [n, x] of Object.entries(strat.x)) tf[n] += x * strat.w;
    }
    tf.co0 += 0.13 * dispozitie; tf.co1 += 0.13 * dispozitie;
    if (!linistita) { // fiecare mușchi al feței, cu viața lui
      const z = acum === "somn" ? 0.35 : 1;
      for (let j = 0; j < VIU_F.length; j++) { const [n, cat, hz] = VIU_F[j]; tf[n] += z * cat * (zgomot(ceas * hz, 40 + j) + 0.45 * zgomot(ceas * hz * 2.3 + 9, 60 + j)); }
    }
    const R = rostite, u = R ? ms - R.de : 0;
    if (!linistita && R && u < 0 && u > -R.inspir) tf.desc = Math.max(tf.desc, 0.14 * R.adanc * Math.sin(Math.PI * Math.min(1, (1 + u / R.inspir) * 1.15))); // trage aer: gura se întredeschide o clipă
    if (!linistita && R && u > -R.inspir && ms < vorba + 250) { // pieptul se umflă la inspir, apoi se golește încet cât vorbește
      const s = u < 0 ? lin(1 + u / R.inspir) : 1 - prins(u / Math.max(1, vorba - R.de));
      t.us0 += 0.14 * R.adanc * s; t.us1 += 0.14 * R.adanc * s; t.tx -= 0.03 * R.adanc * s; t.sq += 0.014 * R.adanc * s;
    }
    if (!linistita && R && u >= 0 && ms < vorba && R.l.length) { // vorbește: gura ia forma sunetului de acum; spre capătul lui pornește deja spre următorul
      const l = R.l;
      while (R.i < l.length - 1 && l[R.i + 1].la <= u) { R.i++; if (l[R.i].v === "." && clip < 0 && Math.random() < 0.55) clipeste(); } // clipește mai ales la capăt de frază
      const a = l[R.i], urm = l[R.i + 1], V = GURI[a.v], W = urm && urm.la - u < 35 ? GURI[urm.v] : null;
      for (const n of ["desc", "lat", "ds", "dj", "li", "bot", "mus"]) {
        let x = W ? (V[n] ?? 0) * 0.65 + (W[n] ?? 0) * 0.35 : V[n] ?? 0;
        if (n === "desc") x = Math.min(1.1, x * R.ja); else if (n === "lat" || n === "bot") x *= R.li; // cât lucrează falca și cât buzele: strigat, firesc ori mormăit
        tf[n] += (x - tf[n]) * 0.8;
      }
      tf.cl *= 0.15;
      if (V.rotund) for (const n of ["co0", "co1"]) tf[n] += (0.1 - tf[n]) * 0.65 * V.rotund * Math.min(1, R.li);
      const tare = (V.desc || 0) > 0.3 ? R.ja : 0; // vocalele deschise: sprâncenele și capul urcă puțin, ca la orice om care vorbește
      tf.si0 += 0.1 * tare; tf.si1 += 0.1 * tare; t.cp -= 0.025 * tare;
    }
    if (!linistita && R?.intreb !== undefined && u >= R.intreb && ms < vorba + 700) { // o întrebare: la ultimul cuvânt, sprâncenele urcă și capul se înclină puțin
      const q = lin((u - R.intreb) / 160) * (ms < vorba ? 1 : 1 - (ms - vorba) / 700);
      tf.si0 += 0.34 * q; tf.si1 += 0.34 * q; tf.se0 += 0.22 * q; tf.se1 += 0.22 * q; t.cr += 0.1 * q * R.parte; t.cy += 0.04 * q * R.parte; t.cp -= 0.035 * q;
    }
    if (!linistita && acum === "dans" && ms >= vorba && dt > 0) { // cântă cu muzica: falca se deschide după cât de tare se aude, iar gura schimbă vocala din două în două bătăi
      const l = tarie(), r = ritm();
      if (l != null && r) {
        if (r.faza < bataie.f) bataie.n++;
        bataie.f = r.faza;
        cantMax = Math.max(l, cantMax - dt * 0.04, 0.02);
        const niv = prins((l / cantMax - 0.3) / 0.7), V = GURI[["a", "e", "a", "o"][(bataie.n >> 1) % 4]];
        cant += (niv - cant) * Math.min(1, dt / (niv > cant ? 0.035 : 0.13));
        tf.desc = tf.desc * 0.3 + V.desc * 1.15 * cant; tf.lat += (V.lat - tf.lat) * 0.35 * cant; tf.ds = Math.max(tf.ds * 0.5, (V.ds ?? 0) * cant); tf.li = Math.max(tf.li * 0.5, (V.li ?? 0) * cant);
        if (V.rotund) for (const n of ["co0", "co1"]) tf[n] += (0.2 - tf[n]) * 0.4 * cant;
      } else cant = 0;
    }
    if (acum === "somn") tf.desc += 0.08 * expira;
    const gafaie = prins((puls - 100) / 45); // după efort mai gâfâie o vreme: gura întredeschisă, mai ales la inspir
    if (!linistita && gafaie > 0 && ms >= vorba && tf.desc < 0.2) tf.desc += 0.2 * gafaie * (0.45 + 0.55 * Math.max(rsp, 0));
    if (bucurieMare(3) && (acum === "bucurie" || acum === "dans") && tf.stral > 0.5) tf.ini = Math.max(tf.ini, prins((tf.stral - 0.5) * 2)); // la multe la rând, încântarea face pupilele inimioare
    // ochii sar, capul vine după ei, iar ochii se întorc la loc pe măsură ce ajunge capul
    const vrea = linistita ? (Array.isArray(poz.ochi) ? poz.ochi : [fata.gx, fata.gy]) : undeSeUita(ms), inchisi = tf.ps0 + tf.ps1 < 0.2;
    const g = linistita || !dt ? vrea : urmareste(vrea, dt), cap = linistita || !dt ? g : ochiul.cap;
    if (!linistita && clip < 0 && Math.hypot(g[0] - g0[0], g[1] - g0[1]) > 0.55 && Math.random() < 0.4) clipeste();
    g0 = g;
    if (poz.x.gx === undefined) tf.gx = g[0] - p.kx * 0.45;
    if (poz.x.gy === undefined) tf.gy = g[1] - p.ky * 0.45;
    t.kx = inchisi ? 0 : cap[0]; t.ky = inchisi ? 0 : cap[1];
    tf.pup = tf.pup * pupLum + (poz.ochi === "citeste" || acum === "gandeste" ? 0.09 : 0); // pe întuneric, pupila mai mare; cât citește ori se gândește, și mai mare
    t.cy = prins(t.cy + p.kx * 0.36, aer ? -0.44 : -0.6, aer ? 0.44 : 0.6); t.cp -= p.ky * 0.2; // în cască, o întoarcere mai mare i-ar ascunde fața
    t.ty += p.kx * 0.1; t.cr -= p.kx * 0.035;
    // mâinile, după trunchi ori după cap
    const H = inmulteste(k.K, muta(0, k.m.cap, 0)), osc = (n) => (o[n] && !o[n][3] ? unda(o[n][0], o[n][1], o[n][2] || 0) : 0);
    lipite = !dupa && LIPITE.has(poz.st) && LIPITE.has(poz.dr) ? [0, 0] : null; // unde se vor întâlni palmele (pe orizontală)
    for (let i = 0; i < 2; i++) {
      const vrea = i ? poz.dr : poz.st, intarzie = poz.int && ceas - poz.intLa < poz.int[i];
      let nume = (intarzie ? poz.ant[i] : vrea) || (fara ? (i ? odihna.dr : odihna.st) : "usor"), q;
      if (nume === "ramane") nume = maini[i]; // „ramane”: mâna își așteaptă rândul unde era când a pornit gestul (pe șold, încrucișată, lăsată), nu pleacă degeaba
      if (dupa && PE_MARGINE.has(nume)) nume = "margine";
      maini[i] = nume;
      if (nume === "tinta") { // vârful degetului rămâne lipit de locul din care a plecat trăsnetul, oricum ar veni trupul după țintă
        const Ti = inversa(k.T), u = directie(Ti, tintit?.u || [i ? 0.6 : -0.6, 0.6, 0.4]);
        q = { loc: tintit?.P && tintit.i === i ? punct(Ti, tintit.P) : aduna(UMAR[i], u, fel.intins), d: u, n: directie(Ti, [0, -0.9, 0.2]), g: [0, 1, 1, -0.8, 0], c: 0.2 };
      } else q = tintaMainii(cine, nume, i, k.T, H, margine);
      ["x", "y", "z"].forEach((a, j) => { t[`m${a}${i}`] = q.loc[j] + osc(`m${a}${i}`) + (poz.mj?.[i][j] || 0); t[`d${a}${i}`] = q.d[j] + osc(`d${a}${i}`); t[`n${a}${i}`] = q.n[j]; });
      ["g0", "g1", "g2", "gp", "gs"].forEach((a, j) => { const x = q.g[j] + osc(a + i) + (poz.gj?.[i][j] || 0); t[a + i] = j < 3 ? prins(x, -0.05, 1.05) : x; }); // degetul mare poate merge și înapoi
      t[`co${i}`] = q.c;
      if (lipite) lipite[i] = (intarzie ? tintaMainii(cine, vrea, i, k.T, H, margine).loc[0] : q.loc[0]) + (poz.mj?.[i][0] || 0);
      if (G && !linistita) { // cât ține o poză, mâna nu încremenește: plutește câțiva milimetri, ca la un om (palmele lipite, împreună)
        const s = (G.sem || 0) + (lipite ? 0 : i * 1.9), s2 = (G.sem || 0) + i * 1.9;
        t[`mx${i}`] += 0.0045 * (Math.sin(ceas * 0.83 + s) + 0.6 * Math.sin(ceas * 1.37 + 2 * s));
        t[`my${i}`] += 0.0045 * (Math.sin(ceas * 0.71 + 3 * s2) + 0.5 * Math.sin(ceas * 1.91 + s2));
        t[`mz${i}`] += 0.0035 * Math.sin(ceas * 0.59 + 4 * s2);
      }
      if (aer && fara) { t[`my${i}`] += 0.02 * Math.sin(ceas * 1.6 + i * 2); t[`mx${i}`] += 0.012 * Math.sin(ceas * 1.1 + i); }
    }
    if (!linistita) { // fiecare încheietură, cu viața ei: zgomot lin, mai încet la trunchi și la umeri, mai iute la degete
      const z = acum === "somn" ? 0.4 : 1;
      for (let j = 0; j < VIU.length; j++) { const [n, cat, hz] = VIU[j]; t[n] += z * cat * (zgomot(ceas * hz, j) + 0.45 * zgomot(ceas * hz * 2.3 + 5, 20 + j)); }
    }
  };

  /* Succesiunea: fiecare verigă primește ținta cu câteva sutimi după cea dinaintea ei (bazin, piept, cap și umeri, cot, palmă,
     degete), ca mișcarea să curgă prin trup ca un bici. La dansuri, pe jumătate, ca să rămână pe bătaie. Un reflex (`deodata`
     pe o cheie: tresăritul) le dă tuturor ținta odată; după el succesiunea revine fără ca vreo parte să sară înapoi: până îi
     trece întârzierea, fiecare rămâne cu ținta pe care o avea când s-a încheiat reflexul (`deo`). */
  const intarzie = () => {
    if (linistita) return t;
    const r = urme[(urmI = (urmI + 1) % urme.length)];
    r.c = ceas;
    for (let j = 0; j < CAN.length; j++) r.t[j] = t[CAN[j]];
    const k = (G?.g.deodata ? 0 : G && /^dans|^inRitm/.test(G.g.nume) ? 0.5 : 1) / (G ? G.ritm : tempo), cand = new Map(); // țintitul (`deodata`): toate odată
    const clipe = (c) => { // cele două clipe dintre care se ia ținta de la clipa c
      let a = null, b = null;
      for (let s = 0; s < urme.length; s++) { const x = urme[(urmI - s + urme.length) % urme.length]; if (x.c < 0) break; if (x.c <= c) { a = x; break; } b = x; }
      return !a ? [b || r, b || r, 0] : !b ? [a, a, 0] : [a, b, (c - a.c) / Math.max(1e-6, b.c - a.c)];
    };
    for (let j = 0; j < CAN.length; j++) {
      const n = CAN[j], c = Math.max(ceas - INTARZIERI[j] * k, Math.min(ceas, deo));
      if (c >= ceas) { td[n] = t[n]; continue; }
      if (!cand.has(c)) cand.set(c, clipe(c));
      const [a, b, w] = cand.get(c);
      td[n] = a.t[j] + (b.t[j] - a.t[j]) * w;
    }
    return td;
  };

  /* În aer ori la jumătatea unei rostogoliri. */
  const inZbor = () => !!G && !linistita && !!(G.g.salt?.some(([a, , c]) => G.t > a && G.t < a + c) || G.g.rot?.some(([a, , , c]) => G.t > a && G.t < a + c));

  /* Costumul nu lasă nimic să zboare: mâinile, trunchiul, capul și umerii nu trec de viteza lor. Se taie din drumul
     făcut într-un cadru, nu numai din viteză, ca să nu scape niciodată. */
  const FRANE = TP.maini ? [[["mx0", "my0", "mz0"], TP.maini], [["mx1", "my1", "mz1"], TP.maini], ...["dx0", "dx1", "nx0", "nx1"].map((n) => [[n, n.replace("x", "y"), n.replace("x", "z")], TP.palme]),
    [["x", "y", "z"], TP.trup], ...["rx", "ry", "rz"].map((n) => [[n], TP.roti]), ...["tx", "ty", "tz", "bz"].map((n) => [[n], TP.trunchi]),
    ...["cy", "cp", "cr"].map((n) => [[n], TP.cap]), ...["us0", "us1", "uf0", "uf1"].map((n) => [[n], TP.umeri])] : [];
  const deDinainte = {};
  const tine = () => { for (const [l] of FRANE) for (const n of l) deDinainte[n] = p[n]; };
  const franeaza = (dt) => {
    for (const [l, vmax] of FRANE) {
      const d = l.map((n) => p[n] - deDinainte[n]), s = Math.hypot(...d) / dt;
      if (s > vmax) l.forEach((n, i) => { p[n] = deDinainte[n] + (d[i] * vmax) / s; });
      const u = Math.hypot(...l.map((n) => v[n]));
      if (u > vmax) l.forEach((n) => { v[n] *= vmax / u; });
    }
  };

  /* Tremurul gestului, pus peste poziție (la cine se mișcă mai încet decât e scris, vezi `tremura`), nu se taie și nici nu
     pornește dintr-un cadru: când o cheie, alt gest ori capătul gestului îl schimbă (îl oprește, îl pornește ori îi dă altă
     tărie), cel de dinainte se stinge și cel nou crește, amândouă în vreo 110 ms după ceasul ei, cum se domolește un tremur
     adevărat; altfel mâna ar sări dintr-un cadru în altul. Fiecare își păstrează unda lui (`sem`), chiar dacă vine alt gest. */
  const TREMUR = 0.11, NIMIC = {};
  let tremur = { o: NIMIC, de: 0, sem: 0 }, seSting = []; // cel de acum și cele care se sting ({ o, de, sem, w: de unde pornesc })
  const adunaTremur = (q, o, k, sem) => { for (const [n, [cat, hz, faza = 0, peste]] of Object.entries(o)) if (peste && n in q) q[n] += k * (/^[mg]/.test(n) ? 1 : 0.55) * unda(cat, hz, faza, sem); }; // la mâini, arcurile de dinainte le lăsau aproape întregi
  const tremurulGestului = (q) => {
    const o = poz.o || NIMIC;
    if (o !== tremur.o) {
      const w = lin((ceas - tremur.de) / TREMUR); // cât crescuse cel de până acum (poate nici n-apucase să crească de tot)
      if (w > 0 && Object.values(tremur.o).some((x) => x[3])) seSting.push({ ...tremur, de: ceas, w });
      tremur = { o, de: ceas, sem: G?.sem || 0 };
    }
    if (seSting.length) seSting = seSting.filter((x) => ceas - x.de < TREMUR);
    adunaTremur(q, o, lin((ceas - tremur.de) / TREMUR), tremur.sem);
    for (const x of seSting) adunaTremur(q, x.o, x.w * (1 - lin((ceas - x.de) / TREMUR)), x.sem);
  };

  /* Săritura și rotirile nu trec prin arcuri: au drumul lor. */
  const deasupra = () => {
    const q = { ...p };
    if (tempo < 1 && !linistita) {
      if (strat?.k) for (const [n, [cat, hz, faza = 0]] of Object.entries(strat.o)) if (tremura(hz) && n in q) q[n] += (/^[mg]/.test(n) ? 1 : 0.55) * unda(cat * strat.k, hz, faza, strat.sem); // tremurul stratului, și fără gest
      tremurulGestului(q); // și cât se stinge, după gest
    }
    if (G && !linistita) {
      // Săritura urcă mai încet decât coboară: plutește o clipă sus, apoi cade apăsat, cu o gravitație mai mare la coborâre.
      // Cu cât cade de mai sus și mai iute, cu atât se turtește mai tare când atinge podeaua.
      for (const [la0, h0, cat] of G.g.salt || []) {
        const u = (G.t - la0) / cat, A = 0.57, h = h0 * (G.amp || 1);
        if (u > 0 && u < 1) { const s = u < A ? 1 - (1 - u / A) ** 2 : 1 - ((u - A) / (1 - A)) ** 2; q.y += h * s; q.aer = Math.max(q.aer, prins(s * 3)); G.sus = true; } // tălpile se desprind de podea
        // Cine stă pe podea își mută tălpile din locul lor de pe podea în cel din aer (și înapoi) lin, cam într-o zecime de secundă
        // după desprindere și înainte de aterizare, nu dintr-odată; scheletul le mai ține și să nu alunece ori să intre în podea.
        if (u > 0 && u < 1 && !aer) q.lipit = lin(Math.min(u, 1 - u) / Math.min(0.3, 110 / cat));
        else if (u >= 1 && G.sus) { G.sus = false; const f = prins((2 * h * G.ritm) / (((1 - A) * cat) / 1000) / 1.85, 0.5, 1.6); v.sq -= (aer ? 0.7 : 1.5) * f; v.cp += 1.2 * f; if (!aer && !dupa) semne.da("praf"); }
      }
      (G.g.rot || []).forEach(([la0, axa, ture, cat], i) => { const u = prins((G.t - la0) / cat); if (u > 0 && u < 1) q[axa] += ture * TAU * (G.rs?.[i]?.f ?? u); });
    }
    if (tempo < 1 && !linistita) { // palmele lipite tot nu trec una prin alta, oricât ar tremura
      const lip = lipite || (lipiteInca && ceas < lipiteInca.pana ? lipiteInca.l : null);
      if (lip && palmeDeparte && q.mx1 - q.mx0 < lip[1] - lip[0]) { const m = (q.mx0 + q.mx1) / 2, d = (lip[1] - lip[0]) / 2; q.mx0 = m - d; q.mx1 = m + d; }
    }
    return q;
  };

  const traieste = (dt, ms) => {
    ceas += dt;
    // Pulsul ascuns: urcă repede la efort ori la spaimă și coboară încet, cam într-un minut; după un dans, mai gâfâie.
    const tp = PULS[acum] || 76, fr = acum === "panica" ? 0.95 : acum === "dans" || acum === "bucurie" ? 0.5 : acum === "somn" || acum === "gata" ? 0.2 : 0.28;
    puls += (tp - puls) * Math.min(1, dt / (tp > puls ? 2.5 : 16));
    respira += dt * TAU * (acum === "somn" || acum === "gata" ? fr : Math.max(fr, 0.28 * (puls / 76) ** 1.1));
    // Inspirul ține cam o treime din respirație, expirul două; inima bate puțin mai iute la inspir.
    faza = (respira / TAU) % 1;
    rsp = faza < 0.36 ? -Math.cos((Math.PI * faza) / 0.36) : Math.cos((Math.PI * (faza - 0.36)) / 0.64);
    expira = faza < 0.36 ? 0 : Math.sin((Math.PI * (faza - 0.36)) / 0.64);
    inima += (dt * puls * (faza < 0.36 ? 1.06 : 0.97)) / 60;
    // Pupila după lumina lumii: se strânge repede la lumină și se lărgește încet la întuneric.
    const pl = culori.cer ? prins(1 + 0.9 * (0.45 - luminos(culori.cer)), 0.82, 1.3) : 1;
    pupLum += (pl - pupLum) * Math.min(1, dt / (pl < pupLum ? 0.25 : 1.4));
    if (aer && !linistita && dt > 0 && ceas < zburat) { // cât de iute se mută pe scenă (în unitățile ei), ca să se încline ca o dronă; numai cât zboară, ca să nu ceară măsurători degeaba
      const r = el.getBoundingClientRect(), P = el.parentNode?.getBoundingClientRect(), w = locul().width;
      if (P && w) {
        const x = ((r.left - P.left) * LU) / w, y = ((P.top - r.top) * LU) / w, V = viteza;
        if (!V) viteza = { x, y, vx: 0, vy: 0, ax: 0, ay: 0 };
        else {
          let vx = (x - V.x) / dt, vy = (y - V.y) / dt;
          if (Math.hypot(vx, vy) > 60) { vx = V.vx; vy = V.vy; } // s-a mutat dintr-odată (altă așezare a ecranului): nu e zbor
          const q = Math.min(1, dt / 0.05), nx = V.vx + (vx - V.vx) * q, ny = V.vy + (vy - V.vy) * q, a = Math.min(1, dt / 0.08);
          V.ax += ((nx - V.vx) / dt - V.ax) * a; V.ay += ((ny - V.vy) / dt - V.ay) * a;
          Object.assign(V, { x, y, vx: nx, vy: ny });
        }
      }
    } else viteza = null;
    if (pana && ms > pana) pune(dupaEa);
    if (doarme && LENESE.has(acum)) {
      const sta = ms - ultima, s = sta > SOMNIC.somn ? "somn" : sta > SOMNIC.plictisit ? "plictisit" : sta > SOMNIC.gandeste ? "gandeste" : acum;
      if (s !== acum && (s === "somn" || !G || G.g.ms - G.t < 60)) pune(s);
    }
    if (amanat && !inZbor()) incepe(...amanat);
    if (G) {
      const { g } = G;
      // Până la capătul loviturii (`lovitura`), ceasul gestului merge drept, fără tempoul ales și fără rubato: un reflex ori o
      // lovitură țin pasul cu fizica (palma ajunge sus, abia apoi scutul ia lovitura); ținerea și retragerea respiră ca de obicei.
      const drept = g.lovitura && G.t < g.lovitura[1];
      let pas = dt * 1000 * G.iute * (drept ? 1 : G.tempo * (1 + G.rub * (0.62 * Math.sin(ceas * G.w1 + G.f1) + 0.38 * Math.sin(ceas * G.w2 + G.f2))));
      if (g.sosire && !linistita && G.t < g.sosire && G.t + pas >= g.sosire && (G.astept += dt) < SOSIRE && !mainileAjunse()) pas = 0; // contactul își așteaptă mâinile
      G.t += pas;
      while (G.k < g.k.length && g.k[G.k][0] <= G.t) ajunge(g.k[G.k++][1]);
      // Pirueta patinatorului: cu brațele strânse spre axă se rotește mai iute, cu ele desfăcute mai încet (momentul cinetic
      // rămâne același). Cât a mai rămas de rotit se potrivește din mers, ca să se oprească tot cu fața spre noi.
      g.rot?.forEach(([la0, axa, , cat], i) => {
        const R = G.rs[i], u = prins((G.t - la0) / cat), e = (x) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x));
        if (u <= R.u) return;
        if (u >= 1) { R.f = 1; R.u = 1; return; }
        const de = e(u) - e(R.u), I = axa === "ry" ? p.mx0 ** 2 + p.mz0 ** 2 + p.mx1 ** 2 + p.mz1 ** 2 : (p.my0 - 0.2) ** 2 + p.mz0 ** 2 + (p.my1 - 0.2) ** 2 + p.mz1 ** 2, m = (1 + 3.5 * 0.3) / (1 + 3.5 * I);
        R.f = Math.min(1, R.f + ((de * (1 - R.f)) / Math.max(1e-4, 1 - e(R.u))) * prins(m, 0.4, 2.5));
        R.u = u;
      });
      if (G.t >= g.ms) {
        if (g.bucla === undefined) { incepe(null); urmMic = ceas + (acum === "gandeste" || acum === "plictisit" ? la(1, 2.6) : la(3.5, 8)); }
        else if (++G.ture >= { dans: 2, panica: 3 }[acum]) incepe(alege(acum));
        else { G.t = g.bucla + ((G.t - g.ms) % Math.max(1, g.ms - g.bucla)); G.k = g.k.findIndex(([la0]) => la0 >= g.bucla); while (G.k < g.k.length && g.k[G.k][0] <= G.t) ajunge(g.k[G.k++][1]); }
      }
    } else if (ceas > urmMic && (LENESE.has(acum) || acum === "gata")) incepe(acum === "gandeste" || acum === "plictisit" ? alege(acum) : trageDin("marunte", MARUNTE));
    dispozitie += (0.15 - dispozitie) * Math.min(1, dt * 0.05);
    tintele(ms, dt);
    const trecut = ceas - cheia, vb = poz.v > 1 ? 1 + (poz.v - 1) * TP.smucit : poz.v, iute = vb > 1 ? 1 + (vb - 1) * Math.exp(-Math.max(0, trecut - 0.15 / tempo) / (0.5 / tempo)) : vb;
    if (FRANE.length) tine();
    trage(p, v, dt > 0 ? intarzie() : t, CAN, GR, ARC, dt, (G || trecut < 0.8 / tempo ? iute : 0.75) * tempo * (TP.arc || 1));
    if (FRANE.length && dt > 0 && !linistita) franeaza(dt);
    // Palmele care vin una spre alta se opresc lipite, cu o tresărire mică înapoi, ca la o bătaie adevărată; altfel
    // arcul le-ar duce puțin dincolo, una prin alta. Numai dacă erau desfăcute: brațele încrucișate rămân în pace.
    // Și încă o clipă după ce gestul a trecut mai departe: mâinile mai iau din avânt și abia apoi se întorc.
    if (lipite) lipiteInca = { l: [...lipite], pana: ceas + 0.3 / tempo };
    const lip = lipite || (lipiteInca && ceas < lipiteInca.pana ? lipiteInca.l : null);
    if (lip) {
      const tinta = lip[1] - lip[0];
      if (palmeDeparte && p.mx1 - p.mx0 < tinta) {
        const mij = (p.mx0 + p.mx1) / 2, vm = (v.mx0 + v.mx1) / 2, vr = v.mx1 - v.mx0;
        p.mx0 = mij - tinta / 2; p.mx1 = mij + tinta / 2;
        if (vr < 0) { v.mx0 = vm + 0.14 * vr / 2; v.mx1 = vm - 0.14 * vr / 2; v.my0 += 0.06 * vr; v.my1 += 0.06 * vr; } // lovitura le saltă puțin
      }
      palmeDeparte = p.mx1 - p.mx0 >= tinta - 1e-4;
    } else palmeDeparte = true;
    // Trupul răspunde mâinilor: când brațele se aruncă repede într-o parte, trunchiul se răsucește puțin invers; când
    // urcă ori coboară brusc, umerii merg o clipă după ele. Câte puțin, ca să se simtă greutatea, nu să tremure.
    if (dt > 0 && !linistita) {
      const ax = (v.mx0 + v.mx1 - mainiV[0]) / 2, ay0 = v.my0 - mainiV[1], ay1 = v.my1 - mainiV[2];
      v.ty -= prins(ax, -0.8, 0.8) * 0.16; v.us0 += prins(ay0, -0.8, 0.8) * 0.22; v.us1 += prins(ay1, -0.8, 0.8) * 0.22; v.tz += prins(ay1 - ay0, -0.8, 0.8) * 0.05;
      mainiV = [v.mx0 + v.mx1, v.my0, v.my1];
    }
    trage(f, vf, tf, CANF, GRF, ARCF, dt, Math.max(0.8, poz.v > 1 ? 1 + (poz.v - 1) * Math.exp(-Math.max(0, trecut - 0.15) / 0.5) : poz.v)); // fața, cu graba ei dintotdeauna
    // capul își trage antena după el
    const c = k.cap;
    if (capP && dt > 0) { const nv = [0, 1, 2].map((j) => prins((c[j] - capP[j]) / dt, -6, 6)); v.ax -= (nv[0] - capV[0]) * 0.55; v.az -= (nv[2] - capV[2]) * 0.55 - (nv[1] - capV[1]) * 0.2; capV = nv; }
    capP = c;
    // rucsacul, prins sus, rămâne o clipă în urma trunchiului, apoi se leagănă înapoi
    const R = punct(k.T, [0, 0.5, -0.155]);
    if (rucP && dt > 0) { const nv = [0, 1, 2].map((j) => prins((R[j] - rucP[j]) / dt, -6, 6)); v.rb += (nv[2] - rucV[2]) * 0.8; v.rr -= (nv[0] - rucV[0]) * 0.8; rucV = nv; }
    rucP = R;
    p.ax = prins(p.ax, -0.3, 0.3); p.az = prins(p.az, -0.3, 0.3); p.sq = prins(p.sq, -0.24, 0.24); p.rb = prins(p.rb, -0.28, 0.28); p.rr = prins(p.rr, -0.28, 0.28);
    // De după foaie, mâinile care au apucat muchia o țin, oricât s-ar ridica ori s-ar pitula trupul, cum stau tălpile pe
    // podea: ajung acolo pe drumul lor, apoi rămân fix pe muchie până când gestul le cere altceva.
    if (dupa && !linistita && dt > 0) {
      let T = null;
      for (let i = 0; i < 2; i++) {
        if (maini[i] !== "margine") { prinsa[i] = false; prinsSub[i] = null; continue; }
        T ||= schelet(cine, deasupra()).T;
        // locul ei pe muchie, cu abaterea ei (`mj`), ca mâna să nu aibă de sărit când o apucă; când abaterea se schimbă
        // (altă poză, alt gest), mâna alunecă lin pe muchie până la noul loc, nu sare
        const mj = poz.mj?.[i] || [0, 0, 0], a = prinsAbatere[i], ka = 1 - Math.exp(-dt * 8);
        for (let j = 0; j < 3; j++) a[j] = prinsa[i] ? a[j] + (mj[j] - a[j]) * ka : mj[j];
        const L = tintaMainii(cine, "margine", i, T, null, margine).loc.map((x, j) => x + a[j]), n = [`mx${i}`, `my${i}`, `mz${i}`];
        // o prinde când ajunge la înălțimea muchiei, chiar dacă vine încă din spate ori din lături, și chiar dacă, iute cum
        // e, trece de ea de la un cadru la altul (atunci o trage înapoi, lin, cât a trecut)
        const e0 = n.map((c, j) => p[c] - L[j]), trece = prinsSub[i] !== null && prinsSub[i] < 0 && e0[1] >= 0;
        if (!prinsa[i] && (Math.abs(e0[1]) < 0.05 || trece) && Math.hypot(e0[0], e0[2]) < 0.18) { prinsa[i] = 0.5; prinsDrum[i] = e0; }
        prinsSub[i] = prinsa[i] ? null : e0[1];
        if (prinsa[i]) { // o apucă: ce mai are până la muchie se stinge lin, în vreo 80 ms, oricât s-ar mișca trupul între timp
          const k = prinsa[i] === 1 ? 0 : Math.exp(-dt * 36), e = prinsDrum[i];
          n.forEach((c, j) => { e[j] *= k; p[c] = L[j] + e[j]; v[c] = 0; });
          if (Math.hypot(...e) < 0.002) prinsa[i] = 1;
        }
      }
    } else prinsa = [false, false];
    // clipitul
    if (clip >= 0) { clip += dt / clipCat; if (clip >= 1) { clip = -1; urmClip = clipDublu ? 0.09 : pauzaClip(); clipDublu = false; } }
    else if (clipLung && ceas > clipLung) { clipLung = 0; clipeste(true, 0.62); }
    else if ((urmClip -= dt) < 0) clipeste(acum === "plictisit");
  };

  // ——— desenul ———
  const inCutie = (P) => { const w = VP[3] * P[0] + VP[7] * P[1] + VP[11] * P[2] + VP[15], q = punct(VP, P); return [q[0] / w / 2 + 0.5, 0.5 - q[1] / w / 2]; };
  const peEcran = (P) => { const [x, y] = inCutie(P), r = locul(); return [r.left + x * r.width, r.top + y * r.height]; };
  const pePanza = (P) => { const [x, y] = inCutie(P); return [x * cutie.w, y * cutie.h]; };
  function locul() { const ms = performance.now(); if (!rect || ms - rectLa > 160) { rect = gl.getBoundingClientRect(); rectLa = ms; } return rect; }

  function deseneaza(dt) {
    if (!motor || motor.pierdut || !gata || !cutie.w) return;
    k = schelet(cine, deasupra());
    k.maini.forEach((h, i) => { h.peste = dupa && maini[i] === "margine" && (prinsa[i] || h.H[1] > margine - 0.05); }); // pe foaie numai cea ajunsă la muchie: cea de sub ea e încă după foaie
    const c = clip < 0 ? 0 : clip < 0.36 ? lin(clip / 0.36) : clip < 0.5 ? 1 : 1 - lin((clip - 0.5) / 0.5), x = { ...f };
    for (const i of [0, 1]) { x[`ps${i}`] = Math.max(0, f[`ps${i}`]) * (1 - c); x[`pi${i}`] = prins(f[`pi${i}`] + 0.12 * c); if (!S.ochi3d) x[`si${i}`] = f[`si${i}`] - 0.07 * c; }
    for (const n of ["desc", "ds", "dj", "cl", "li", "lc", "mus", "rosu", "pal", "lac", "nas", "stral", "mari", "ini"]) x[n] = Math.max(0, f[n]);
    x.cl = Math.min(1, x.cl); x.gx = prins(f.gx, -1, 1); x.gy = prins(f.gy, -1, 1);
    const fataPx = pxu * kg * S.loc[2] * 2 * MASURI[cine].capScara, F = fataPx > 340 ? 1024 : fataPx > 160 ? 512 : 256; // fața, cel puțin cât o vede ecranul
    if (fp.width !== F) { fp.width = fp.height = F; pictate = null; }
    if (!pictate || PICTATI.some((n) => Math.abs(pictate[n] - x[n]) > 0.006)) { picteaza(gs, F, S, x); poza.noua = true; pictate = x; }
    if (ir && (!ir.f || Math.abs(ir.f[0] - x.pup) > 0.01 || Math.abs(ir.f[1] - x.stral) > 0.01 || Math.abs(ir.f[2] - x.ini) > 0.01)) { if (ir.canvas.width !== 256) ir.canvas.width = ir.canvas.height = 256; picteazaIrisul(ir.canvas.getContext("2d"), 256, S, x); ir.ochi.forEach((o) => { o.noua = true; }); ir.f = [x.pup, x.stral, x.ini]; }
    if (mantie) { const A = punct(k.T, [-0.45, 0.4, -0.17]), B = punct(k.T, [0.42, 0.52, -0.17]); for (let i = linistita ? 70 : 1; i > 0; i--) mantie.pas(linistita ? 1 / 60 : Math.min(dt, 1 / 30), A, B, p.vant, k.T, 2.4 / pxu); }
    if (tintaLum) apropieLumina(dt);
    const bate = inima % 1, extra = { poza, antena: [p.ax, p.az], flacara: Math.max(0, p.flacara), inima: 1 + 0.4 * Math.exp(-9 * bate) + 0.22 * Math.exp(-9 * Math.abs(bate - 0.22)), bec: 0.35 + 0.65 * prins(Math.sin(ceas * (acum === "uimit" ? 14 : 2.4)) * 2), emotie: prins(p.emotie), t: ceas, vant: [p.ax * 3 - p.spre * parte * 0.5, 0], mantie, iris: ir, rucsac: [p.rb, p.rr] };
    // Întâi, din locul luminii: ce umbră aruncă nasul, părul și rama căștii pe față.
    if (fel.umbre && motor.umbre && calitate.treapta >= 2 && motor.incepeUmbra({ L: LUMINA, o: aduna(k.cap, [0, 0.02, 0.06]), r: 0.5, latime: kg >= 1.8 ? 1024 : 512 })) { fel.deseneaza(motor, k, x, extra); motor.gataUmbra(); }
    motor.incepe({ vp: VP, ochi: [0, CY, D], stil: fel.stil, contur: fel.contur / pxu, ...culori, gri: prins(p.gri), punct: 4 * kg, ao: k.cap, taie: dupa ? gl.height * (0.5 + (margine - CY) / HU) : null });
    fel.deseneaza(motor, k, x, extra);
    if (drum?.P) { // sforile, din tivul parașutei până în palme; cupola stă deasupra mâinilor și se clatină după trup
      const { P } = drum, w = el.clientWidth, eh = (w * 262) / 240, m = k.maini.map((h) => { const [x, y] = pePanza(h.H); return [x - 0.275 * w + P.dx, y - 0.315 * eh + P.dy]; });
      const ox = (m[0][0] + m[1][0]) / 2 - P.cx, oy = Math.min(m[0][1], m[1][1]) - w * 0.42 - P.jos, un = p.rz * 0.4, c = Math.cos(un), sn = Math.sin(un);
      P.g.setAttribute("transform", `translate(${ox.toFixed(1)} ${oy.toFixed(1)}) rotate(${((un * 180) / Math.PI).toFixed(2)} ${P.cx} ${P.jos})`);
      P.xs.forEach((x, i) => { const d = x - P.cx, l = P.sfori[i], M = m[i < 4 ? 0 : 1]; l.setAttribute("x1", (P.cx + ox + d * c).toFixed(1)); l.setAttribute("y1", (P.jos + oy + d * sn).toFixed(1)); l.setAttribute("x2", M[0].toFixed(1)); l.setAttribute("y2", M[1].toFixed(1)); });
    }
    const cap = pePanza(k.cap), sus = pePanza(aduna(k.cap, [0, 0.42, 0])), rCap = Math.abs(cap[1] - sus[1]);
    // scânteile din flăcările rucsacului: cu cât arde mai tare (șirul, gesturile), cu atât mai multe
    if (cine === "verb" && !linistita && dt > 0 && p.flacara > 0.45) {
      const S = rucsacul(k, [p.rb, p.rr]), l = 0.5 * p.flacara;
      semne.foc(dt, [-1, 1].map((q) => { const [o, j] = duza(S, q); return [...pePanza(o), ...pePanza(aduna(o, j, l))]; }), (p.flacara - 0.45) * (calitate.treapta >= 2 ? 1 : 0.5), rCap * 0.165);
    }
    semne.cadru(dt, { w: cutie.w, h: cutie.h, kk, cap, r: rCap, gura: pePanza(punct(k.H, fel.gura)), varf: pePanza(k.maini[tintit?.i ?? 1].varf), palme: k.maini.map((h) => pePanza(h.H)), jos: pePanza([p.x, 0, 0]), taie: dupa ? pePanza([0, margine, 0])[1] : 0 });
    const u = prins(1 - (Math.min(k.picioare[0].M[13], k.picioare[1].M[13]) - MASURI[cine].talpa) / 1.1); // cu cât sare mai sus, cu atât umbra e mai mică
    umbra.style.cssText = `opacity:${(0.35 + 0.65 * u).toFixed(2)};transform:translateX(${(p.x * 104).toFixed(1)}%) scale(${(0.5 + 0.5 * u).toFixed(3)})`;
    el.classList.add("msc--aici");
  }

  /* A atins pământul: praf și steluțe la tălpi, se lasă puțin în genunchi, iar parașuta se strânge și o ia vântul într-o parte, prin spatele lui. */
  function aterizeaza() {
    if (drum?.fel !== "intra" || !viata) return;
    const { P, apoi } = drum;
    drum = null;
    el.classList.remove("msc--sus");
    semne.da("praf"); semne.da("stelute"); v.sq -= 0.9; v.cp += 0.9;
    P.sfori.forEach((l) => l.remove());
    const sg = Math.random() < 0.5 ? -1 : 1;
    P.el.animate([{ opacity: 1, transform: "none" }, { opacity: 0.9, offset: 0.55 }, { opacity: 0, transform: `translate(${sg * 40}%, -4%) rotate(${sg * 30}deg) scale(0.8, 0.28)` }], { duration: 850, easing: "cubic-bezier(.4,0,.75,.6)", fill: "forwards" })
      .finished.then(() => P.el.remove(), () => P.el.remove());
    if (acum === "parasuta") pune(apoi);
  }

  /* Fără mișcare: direct în poziția-cheie a gestului. */
  function incremeneste() {
    for (let i = 0; i < 3; i++) { tintele(0); Object.assign(p, t); Object.assign(f, tf); k = schelet(cine, p); }
    semne.uita();
    deseneaza(0);
  }

  // ——— cadrele ———
  const cadru = (ms) => {
    ultim ||= ms - 33;
    const brut = Math.min(0.05, (ms - ultim) / 1000);
    if (!G && clip < 0 && !semne.vii && brut < 0.028) return; // când stă, ajung 30 de cadre pe secundă
    ultim = ms;
    const dt = brut * timp.k;
    traieste(dt, ms);
    deseneaza(dt);
  };
  const ruleaza = (ms) => { raf = requestAnimationFrame(ruleaza); if (el.isConnected && seVede) cadru(ms); };

  function masoara() {
    const w = el.clientWidth;
    if (!w || !motor) return;
    cutie = { w: w * 1.55, h: w * (262 / 240) * 1.466 }; pxu = cutie.h / HU; rect = null;
    // Semnele (2D) au densitatea ecranului; trupul se desenează mai fin și se micșorează (joc-calitate.js), cu o margine de puncte.
    kk = Math.min(calitate.dpr, 3); kg = kk * calitate.fin;
    const prea = (cutie.w * cutie.h * kg * kg) / 2.6e6; if (prea > 1) kg /= Math.sqrt(prea);
    motor.marime(Math.round(cutie.w * kg), Math.round(cutie.h * kg));
    dupa = getComputedStyle(el).getPropertyValue("--dupa").trim() === "1";
    el.classList.toggle("msc--dupa", dupa);
    if (dupa) { const r = gl.getBoundingClientRect(), m = el.parentNode.getBoundingClientRect(); margine = CY - ((m.top - r.top) / r.height - 0.5) * HU; }
    if (linistita && acum) incremeneste(); else deseneaza(0); // o pânză care și-a schimbat mărimea e goală
  }

  /* Orice mișcare o trezește. */
  const misca = (e) => {
    ultima = performance.now();
    const deget = e.pointerType === "touch";
    if (e.type !== "keydown" && (!deget || e.type === "pointerdown")) mouse = { x: e.clientX, y: e.clientY, t: ultima - (deget ? 900 : 0) };
    if (acum === "somn") pune("trezit", undefined, temelia); else if (acum === "plictisit" || acum === "gandeste") pune(temelia);
  };
  const CAND = ["pointermove", "pointerdown", "keydown"];
  CAND.forEach((x) => document.addEventListener(x, misca, { passive: true }));
  atinge.addEventListener("click", () => { // gâdilată de prea multe ori, amețește
    const ms = performance.now();
    apasari = [...apasari.filter((x) => ms - x < 2600), ms];
    pune("gadilat", undefined, temelia);
    if (apasari.length >= 5 && !linistita) { apasari = []; incepe("ametit"); pana = ms + (G?.g.nume === "ametit" ? G.g.ms / (G.iute * G.tempo) : GESTURI.ametit.ms / tempo); } // cât ține de fapt (astronautul, mai încet)
  });
  const oRes = new ResizeObserver(masoara), oVede = new IntersectionObserver((x) => { seVede = x.at(-1).isIntersecting; ultim = 0; }), scoate = calitate.asculta(() => masoara());

  loc.append(el);
  masoara();
  oRes.observe(el); oVede.observe(el);
  pune("bine");
  for (let i = 0; i < 2; i++) { tintele(0); Object.assign(p, t); k = schelet(cine, p); } // din prima clipă stă firesc
  pregatesteMascota(cine).then(() => { if (!viata) return; gata = true; if (linistita) incremeneste(); else deseneaza(0); });
  if (!linistita && !manual) raf = requestAnimationFrame(ruleaza);

  return {
    el,
    get acum() { return acum; },
    /** O stare din STARI; `ms`: cât să țină, dacă nu cât gestul ei; `apoi`: în ce trece. */
    stare(s, ms, apoi) { ultima = performance.now(); pune(s, ms, apoi); },
    /** Se redesenează ecranul: mascota trece în noul loc, aceeași. */
    muta(unde) { if (unde && el.parentNode !== unde) { unde.append(el); masoara(); } },
    /** La ce se uită: un element, ori null = pe unde vrea. */
    priveste(x) { tinta = x; Object.assign(privire, { la: "tinta", pana: ceas + 3, cuv: 0 }); },
    /** Pe ce treaptă e bucuria (după câte răspunsuri bune sunt la rând) și supărarea (după câte greșeli), 1–7;
     *  0 = nu se știe. Se spune înainte de stare: gesturile se aleg de pe treaptă și sunt tot mai ample. */
    trepte(bun = 0, rau = 0) { tBun = Math.min(7, Math.max(0, bun | 0)); tRau = Math.min(7, Math.max(0, rau | 0)); },
    /** Poate ațipi? Cu cronometru, nu. */
    poateDormi(da) { doarme = da; },
    /** 0–1: cât de tare îi merg motoarele, ori îi bate vântul în mantie. */
    foc(x) { foc = x; },
    /** Zboară de partea cealaltă a scenei (foaia jocului spune unde e: [data-parte="dr"]), apoi trece în starea `apoi`. */
    zboara(apoi) {
      parte = -parte;
      if (linistita) { el.dataset.parte = parte > 0 ? "dr" : "st"; if (apoi) pune(apoi); return; }
      Object.assign(privire, { inainte: [parte * 0.95, 0.08], inaintePana: ceas + 0.55 / tempo }); // întâi se uită încotro pleacă, apoi pornește
      zburat = ceas + 1.8 / tempo;
      pune("zbor", undefined, apoi, parte < 0); // gestul e scris pentru zborul spre dreapta ecranului; spre stânga, în oglindă
      // Deplasarea scrisă în gest (root motion): drumul pe scenă (tranziția din joc-verb.css) pornește când se desprinde, ține
      // cât scrie gestul și are curba lui, ca avântul, graba și frânarea de pe ecran să fie ale gestului.
      const D = GESTURI.zbor.drum, nr = ++zboruri, curat = () => { if (nr === zboruri) Object.assign(el.style, { transitionDuration: "", transitionTimingFunction: "", transitionDelay: "" }); };
      setTimeout(() => {
        if (!viata || nr !== zboruri) return;
        Object.assign(el.style, { transitionDuration: `${Math.round(D.cat / tempo)}ms`, transitionTimingFunction: `cubic-bezier(${D.curba})`, transitionDelay: "0s" });
        el.dataset.parte = parte > 0 ? "dr" : "st";
        setTimeout(curat, D.cat / tempo + 120);
      }, D.de / tempo);
    },
    /** Intră în scenă din cer, ținându-se de o parașută: coboară `sus` pixeli, aterizează, apoi trece în starea `apoi`. */
    intra(sus, apoi = "atent") {
      if (linistita || !motor || !(sus > 0) || drum) return;
      const P = faParasuta(el.clientWidth);
      el.append(P.el); el.classList.add("msc--sus");
      pune("parasuta", 60000, apoi);
      zburat = ceas + 2.8;
      const D = GESTURI.parasuta.drum; // coborârea ține cât scrie gestul, ca pozele lui (frânarea dinaintea pământului) să cadă la timp
      drum = { fel: "intra", P, apoi, anim: el.animate([{ transform: `translateY(${(-sus).toFixed(1)}px)` }, { transform: "translateY(0)" }], { duration: D.cat / tempo, easing: `cubic-bezier(${D.curba})` }) };
      drum.anim.finished.then(aterizeaza, () => {});
    },
    /** Pleacă în sus cu racheta, cu motoarele la maximum, până iese din scenă (`sus` pixeli). Rămâne acolo. */
    pleaca(sus) {
      const D = GESTURI.lansare.drum; // deplasarea scrisă în gest: când se desprinde, cât urcă până iese și cu ce curbă
      if (linistita || !motor || !(sus > 0) || drum?.fel === "pleaca") return;
      if (drum) { drum.anim?.cancel(); drum.P?.el.remove(); el.classList.remove("msc--sus"); drum = null; }
      pune("lansare", 60000, "lansare");
      zburat = ceas + 2.2;
      drum = { fel: "pleaca" };
      setTimeout(() => {
        if (!viata || drum?.fel !== "pleaca") return;
        semne.da("praf");
        drum.anim = el.animate([{ transform: "translateY(0)" }, { transform: `translateY(${(-sus).toFixed(1)}px)` }], { duration: D.cat / tempo, easing: `cubic-bezier(${D.curba})`, fill: "forwards" });
      }, D.de / tempo);
    },
    /** Lumina lumii în care stă: { sus, orizont, jos, rim1, rim2 } (culori). Trece încet în ea. */
    lumina(l) { if (!l || !culori.cer) return; tintaLum = lumineaza(l); if (linistita || !raf) { apropieLumina(0); deseneaza(0); } },
    /** Câteva vorbe, într-un balon; buzele se mișcă. `balon: false`: numai buzele (balonul îl face jocul). */
    spune(text, ms = 2600, { balon = true } = {}) {
      el.querySelector(".msc-balon")?.remove();
      if (!text) return;
      // Întâi trage aer, mai mult înaintea vorbelor multe; apoi vorbește, cât să încapă în cât stă balonul. Somnoros mormăie,
      // la multe răspunsuri bune la rând strigă cu gura mare; o întrebare se vede pe față la ultimul cuvânt.
      const l = rostire(text), tot = l.length ? l.at(-1).la + l.at(-1).cat : 0, inspir = linistita ? 0 : Math.min(380, 160 + tot * 0.05), k = Math.max(0.3, Math.min(1, (ms * 0.7 - inspir) / (tot || 1)));
      for (const x of l) x.la *= k;
      const somnoros = acum === "somn" || acum === "plictisit" || acum === "trezit", striga = (acum === "bucurie" || acum === "dans") && bucurieMare(4), tare = /!\s*$/.test(text), incet = acum === "trist" || acum === "frica";
      const ultim = l.findLastIndex((x) => x.v === "_" || x.v === ".");
      rostite = { de: performance.now() + inspir, l, i: 0, inspir, adanc: Math.min(1, 0.55 + tot / 2600), parte: Math.random() < 0.5 ? -1 : 1,
        ja: somnoros ? 0.5 : striga ? 1.4 : tare ? 1.15 : incet ? 0.75 : 1, li: somnoros ? 0.55 : striga ? 1.2 : tare ? 1.08 : incet ? 0.85 : 1,
        intreb: /\?\s*$/.test(text) && l.length ? (l[ultim + 1] || l[0]).la : undefined };
      vorba = rostite.de + tot * k;
      if (!balon) return;
      const b = Object.assign(document.createElement("span"), { className: "msc-balon", textContent: text });
      b.style.setProperty("--cat", `${ms}ms`);
      el.append(b);
      setTimeout(() => b.remove(), ms);
    },
    /** Unde e casca pe ecran: [x, y, raza], ca balonul jocului să-i iasă de lângă ea. Nevăzută: null. */
    capul() {
      const r = locul();
      if (!r.width || !r.height || !el.isConnected) return null;
      const [x, y] = peEcran(k.cap);
      return [x, y, r.width * 0.15];
    },
    /** Întinde brațul spre un punct de pe ecran; întoarce vârful degetului, de unde pleacă fulgerul. */
    tinteste([x, y]) {
      if (!motor) { const e = el.getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; }
      rect = null;
      const r = locul(), wx = ((x - r.left) / (r.width || 1) - 0.5) * LU, wy = CY - ((y - r.top) / (r.height || 1) - 0.5) * HU, i = wx > k.cap[0] ? 1 : 0;
      const U = aduna(punct(k.T, UMAR[i]), [0, dupa && !linistita ? RIDICA.tinteste - (RIDICA[acum] || 0) : 0, 0]), u = unu([wx - U[0], wy - U[1], 0.25]);
      tintit = { i, u, x, y, P: aduna(U, u, fel.intins) }; // P: unde va sta mâna, ca vârful degetului să fie chiar unde pleacă trăsnetul
      pune("tinteste", undefined, TEMELII.has(acum) ? acum : "bine", i === 1);
      return peEcran(aduna(U, u, fel.intins + fel.deget));
    },
    opreste() {
      viata = false;
      drum?.anim?.cancel(); drum?.P?.el.remove(); drum = null; el.classList.remove("msc--sus");
      cancelAnimationFrame(raf); oRes.disconnect(); oVede.disconnect(); scoate();
      CAND.forEach((x) => document.removeEventListener(x, misca));
      el.remove();
      if (!rezerva[cine]) rezerva[cine] = lucruri; else motor?.inchide();
    },
    /** Pentru probe: un gest anume, apoi cadre cerute cu mâna. */
    proba: { gata: () => pregatesteMascota(cine), joaca(nume, og = false) { acum = Object.keys(STARI).find((s) => [...STARI[s].gesturi, ...(STARI[s].tare || []), ...(STARI[s].trepte || []).flat()].includes(nume)) || "bine"; pana = 0; incepe(nume, og); }, pas(ms) { traieste(ms / 1000, performance.now()); deseneaza(ms / 1000); }, palme: () => k.maini.map((h) => [...h.H]), cum: () => ({ q: deasupra(), p: { ...p }, f: { ...f }, puls, pupLum, viteza, faza, gest: G?.g.nume }) },
  };
}
