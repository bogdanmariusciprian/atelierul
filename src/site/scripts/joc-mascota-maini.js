// =========================================================
// MÂINILE mascotelor: toate pozițiile în care pot sta. Gesturile (joc-mascota-gesturi.js) le cheamă pe nume.
//
// `a` = locul de care ține (ANCORE), plus `m` = cât e mutată de acolo; `d` = încotro arată
// degetele, `n` = încotro e palma, `g` = cât e strâns arătătorul, mijlociul, inelarul, cum stă degetul mare
// (−1 peste palmă, 1 întins) și cât sunt de răsfirate; `c` = cotul ridicat în lături. Toate sunt scrise
// pentru mâna din dreapta ecranului; pentru cealaltă se oglindesc singure. `la`: în loc de `a`, mâna merge pe
// încheietura celeilalte mâini (vezi `tintaMainii`).
// =========================================================
import { aduna, inmulteste, inversa, punct, directie, unu, ori } from "./joc-mascota-corp.js";
import { MASURI } from "./joc-mascota-trup.js";

/** Locurile de care țin mâinile. `cap`: se mișcă odată cu capul (numărate din mijlocul lui). */
export const ANCORE = {
  verb: {
    jos: [0.315, -0.02, 0.05], sold: [0.205, 0.07, 0.1], piept: [0.085, 0.36, 0.25], fata: [0.22, 0.36, 0.3], departe: [0.27, 0.46, 0.4], lateral: [0.56, 0.42, 0.1], sus: [0.56, 0.9, 0.08], spate: [0.13, 0.1, -0.24], biceps: [0.46, 0.72, 0.06],
    cap: { crestet: [0.33, 0.3, 0.12], barbie: [0.06, -0.34, 0.31], obraz: [0.22, -0.2, 0.34], gura: [0.05, -0.15, 0.44], ochi: [0.11, 0.01, 0.46], ureche: [0.5, 0.0, 0.06], frunte: [0.11, 0.17, 0.42] },
  },
  flash: {
    jos: [0.74, 0.12, 0.14], sold: [0.42, 0.14, 0.2], piept: [0.16, 0.32, 0.36], fata: [0.42, 0.4, 0.46], departe: [0.5, 0.5, 0.62], lateral: [0.98, 0.5, 0.16], sus: [0.92, 1.1, 0.14], spate: [0.3, 0.1, -0.3], biceps: [0.8, 0.84, 0.12],
    cap: { crestet: [0.46, 0.6, 0.1], barbie: [0.02, -0.45, 0.36], obraz: [0.3, -0.26, 0.36], gura: [0.04, -0.22, 0.42], ochi: [0.13, 0.06, 0.42], ureche: [0.6, 0.1, 0.12], frunte: [0.16, 0.3, 0.4] },
  },
};
/* Fulgerul nu e la fel în stânga și în dreapta: umărul din stânga e mai jos. */
export const STANGA = { flash: { jos: [0.76, -0.06, 0.14], sold: [0.46, 0.1, 0.2], piept: [0.2, 0.3, 0.36], fata: [0.5, 0.3, 0.46], departe: [0.56, 0.4, 0.62], lateral: [1.04, 0.3, 0.16], sus: [1.0, 0.92, 0.14], biceps: [0.84, 0.64, 0.12],
  cap: { crestet: [0.52, 0.56, 0.1], barbie: [0.2, -0.45, 0.36], obraz: [0.42, -0.26, 0.36], gura: [0.16, -0.22, 0.42], ochi: [0.26, 0.06, 0.42], ureche: [0.66, 0.0, 0.12], frunte: [0.26, 0.3, 0.4] } } };

const pumn = [1, 1, 1, -1, 0], moale = [0.22, 0.27, 0.32, 0, 0.15], larg = [-0.06, -0.06, -0.06, 0.55, 1], intins = [0, 0, 0, 0.2, 0.1], arata = [0, 1, 1, -0.8, 0], mare = [1, 1, 1, 1, 0], victorie = [0, 0, 1, -1, 1];

export const MAINI = {
  jos: { a: "jos", d: [0.16, -1, 0.2], n: [-1, 0, 0.1], g: moale },
  josStrans: { a: "jos", m: [-0.04, 0, 0], d: [0.1, -1, 0.15], n: [-1, 0, 0.1], g: pumn },
  josMoale: { a: "jos", m: [-0.1, -0.05, 0.06], d: [0.02, -1, 0.12], n: [-0.6, 0, -0.8], g: [0.3, 0.36, 0.42, -0.1, 0] },
  usor: { a: "jos", m: [0.08, 0.06, 0.06], d: [0.5, -0.8, 0.35], n: [-0.75, -0.35, 0.3], g: [0.1, 0.18, 0.28, 0.2, 0.4] },
  sold: { a: "sold", d: [-0.55, -0.35, 0.75], n: [-0.8, 0.1, -0.6], g: [0.5, 0.55, 0.6, 0.1, 0], c: 0.95 },
  soldPumn: { a: "sold", d: [-0.6, -0.2, 0.7], n: [-0.3, -0.95, 0], g: pumn, c: 1 },
  pumnSus: { a: "sus", d: [0.02, 1, 0.12], n: [-0.35, 0, 1], g: pumn, c: 0.35 },
  pumnGata: { a: "fata", m: [0.1, 0.02, -0.06], d: [0.05, 0.9, 0.35], n: [-0.95, 0.1, 0], g: pumn, c: 0.1 },
  pumnJos: { a: "fata", m: [0.12, -0.18, -0.12], d: [-0.1, 0.35, 0.9], n: [-0.9, 0.35, 0], g: pumn, c: 0.15 },
  palmeSus: { a: "sus", d: [0.22, 1, 0.05], n: [-0.1, 0, 1], g: larg, c: 0.4 },
  flutura: { a: "sus", m: [-0.04, -0.08, 0.1], d: [0.1, 1, 0.05], n: [0, 0, 1], g: [0, 0, 0, 0.5, 0.75], c: 0.3 },
  fluturaMic: { a: "lateral", m: [-0.02, 0.2, 0.2], d: [0.1, 1, 0.05], n: [0, 0, 1], g: [0.05, 0.08, 0.1, 0.4, 0.6], c: 0 },
  degetMare: { a: "departe", m: [-0.02, 0.06, 0], d: [-0.72, 0.02, 0.62], n: [-0.6, 0.05, -0.78], g: mare, c: 0.35 },
  arata: { a: "departe", d: [0.2, 0.1, 1], n: [-0.3, -0.95, 0.1], g: arata, c: 0.2 },
  tuEsti: { a: "departe", m: [0.12, 0, -0.06], d: [0.6, 0.34, 0.72], n: [-0.75, 0.1, 0.6], g: [0, 1, 1, 1, 0], c: 0.1 },
  arataSus: { a: "sus", m: [-0.22, -0.06, 0.14], d: [0, 1, 0.05], n: [-0.4, 0, 1], g: [0, 1, 1, 0.5, 0], c: 0.1 },
  victorie: { a: "lateral", m: [-0.08, 0.28, 0.26], d: [0.12, 1, 0.05], n: [0, 0, 1], g: victorie, c: 0.1 },
  ok: { a: "lateral", m: [-0.08, 0.26, 0.27], d: [0.14, 1, 0.08], n: [-0.55, 0, 0.83], g: [0.52, 0.02, 0.08, -0.3, 0.95], c: 0.12 }, // „perfect”: cerc din arătător și degetul mare, celelalte răsfirate
  stop: { a: "departe", d: [0.05, 1, -0.1], n: [0, 0.1, 1], g: intins, c: 0.2 },
  oferta: { a: "fata", m: [0.2, 0.0, 0.1], d: [0.75, 0.15, 0.75], n: [-0.1, 1, 0.2], g: [0.06, 0.12, 0.2, 0.5, 0.5], c: -0.1 },
  ridic: { a: "lateral", m: [-0.06, 0.02, 0.18], d: [0.85, 0.3, 0.4], n: [-0.2, 1, 0.25], g: [0.02, 0.08, 0.16, 0.6, 0.7], c: -0.35 },
  barbie: { a: "barbie", d: [-0.55, 0.75, -0.1], n: [-0.4, 0.3, -0.9], g: [0.12, 0.85, 0.95, 0.5, 0], c: -0.15 },
  barbiePumn: { a: "barbie", m: [0.06, -0.02, 0], d: [-0.2, 0.95, -0.2], n: [-0.5, 0.1, -0.85], g: pumn, c: -0.1 },
  subCot: { a: "piept", m: [0.02, -0.19, -0.04], d: [-1, 0.05, 0.1], n: [0, 0.6, -0.8], g: moale, c: 0.1 },
  obraz: { a: "obraz", d: [-0.25, 0.95, -0.1], n: [-0.75, 0, -0.65], g: [0.2, 0.3, 0.4, 0.2, 0.1], c: 0 },
  obrajii: { a: "obraz", m: [0.03, 0.06, -0.04], d: [-0.12, 1, 0.02], n: [-0.85, 0, -0.5], g: [0.05, 0.08, 0.14, 0.3, 0.35], c: 0.1 },
  strans: { a: "barbie", m: [0.2, 0.02, -0.04], d: [-0.15, 0.95, -0.15], n: [-0.6, 0.1, -0.8], g: pumn, c: -0.25 },
  gura: { a: "gura", m: [0, -0.07, 0], d: [-0.85, 0.5, 0], n: [0, 0.1, -1], g: [0.1, 0.12, 0.16, 0.1, 0.05], c: 0.15 },
  cascat: { a: "gura", m: [0.17, -0.15, -0.02], d: [-0.6, 0.75, 0], n: [-0.3, 0.2, -0.95], g: [0.12, 0.16, 0.2, 0.2, 0.15], c: 0.1 },
  unghii: { a: "gura", m: [0.05, 0.0, -0.06], d: [-0.35, 0.9, -0.3], n: [-0.2, 0.25, -1], g: [0.62, 0.66, 0.7, -0.4, 0], c: -0.2 },
  palmeGura: { a: "gura", m: [0.055, -0.1, 0.05], d: [-0.2, 0.85, 0.5], n: [-0.95, 0.05, -0.3], g: [0.3, 0.32, 0.36, 0.3, 0.05], c: 0.15 }, // amândouă palmele căuș în fața gurii: suflă în ele, de frig
  ochi: { a: "ochi", d: [-0.3, 0.95, 0], n: [0, 0, -1], g: [0, 0, 0, -0.2, 0.2], c: 0.25 },
  ochiPrintre: { a: "ochi", m: [0.05, 0, 0], d: [-0.25, 0.97, 0], n: [0, 0, -1], g: [0, 0, 0, 0.2, 1], c: 0.25 },
  frecOchi: { a: "ochi", m: [0.02, 0, -0.03], d: [-0.5, 0.7, -0.3], n: [-0.4, 0, -0.9], g: pumn, c: 0.2 },
  ceafa: { a: "crestet", m: [0.02, 0.0, -0.06], d: [-0.75, 0.5, -0.2], n: [-0.55, -0.75, -0.1], g: [0.45, 0.5, 0.55, 0.3, 0.3], c: 0.75 },
  ureche: { a: "ureche", d: [0.05, 1, 0.1], n: [0.15, 0, 1], g: [0.22, 0.2, 0.22, 0.4, 0], c: 0.3 },
  frunte: { a: "frunte", d: [-0.95, 0.15, 0.05], n: [0.05, -0.55, -0.85], g: [0.06, 0.08, 0.12, -0.1, 0], c: 0.6 },
  salutOstas: { a: "frunte", m: [0.22, 0.06, -0.1], d: [-0.85, 0.5, 0.1], n: [0.1, -0.6, 0.7], g: [0, 0, 0, -0.4, 0], c: 0.7 },
  ceas: { a: "piept", m: [-0.055, 0.0, 0.13], d: [-1, 0.12, 0.05], n: [0, -0.5, -0.86], g: moale, c: 0.65 }, // antebrațul de-a curmezișul pieptului, ceasul în sus, spre ochi
  casca: { a: "ureche", m: [-0.03, -0.04, 0.04], d: [-0.1, 0.75, 0.65], n: [-1, 0, 0.1], g: [0.35, 0.35, 0.4, 0.3, 0.1], c: 0.55 }, // palmele pe marginile căștii
  inima: { a: "piept", m: [-0.1, 0.03, 0], d: [-0.8, 0.45, -0.05], n: [0, 0.1, -1], g: [0.08, 0.12, 0.18, 0.1, 0.1], c: 0.1 },
  impreunate: { a: "piept", m: [-0.1, 0.02, 0.02], d: [-0.35, 0.9, 0.1], n: [-1, -0.1, 0], g: [0.1, 0.1, 0.1, 0.1, 0], c: 0.1 },
  palmaPalma: { a: "piept", m: [-0.07, 0.1, 0.08], d: [-0.1, 0.9, 0.4], n: [-1, 0, 0.1], g: [0, 0.02, 0.05, 0.3, 0.2], c: 0.3 },
  palmaLarg: { a: "piept", m: [0.22, 0.12, 0.06], d: [0.1, 0.9, 0.4], n: [-1, 0, 0.1], g: [0, 0.02, 0.05, 0.3, 0.2], c: 0.4 },
  // aplauzele mai dese: palmele se depărtează mai puțin; când se aprinde, bate mai sus, spre bărbie
  palmaMijloc: { a: "piept", m: [0.12, 0.115, 0.075], d: [0.04, 0.9, 0.42], n: [-1, 0, 0.12], g: [0, 0.03, 0.06, 0.3, 0.18], c: 0.36 },
  palmaPalmaSus: { a: "piept", m: [-0.07, 0.13, 0.15], d: [-0.1, 0.78, 0.62], n: [-1, 0, 0.1], g: [0, 0.02, 0.05, 0.3, 0.22], c: 0.3 },
  palmaMijlocSus: { a: "piept", m: [0.11, 0.14, 0.14], d: [0.02, 0.78, 0.62], n: [-1, 0, 0.12], g: [0, 0.03, 0.06, 0.3, 0.2], c: 0.34 },
  incrucisate: { a: "piept", m: [0.02, -0.12, -0.04], d: [-0.95, 0.25, 0.15], n: [0.1, 0.4, -0.9], g: [0.3, 0.35, 0.4, 0, 0], c: 0.15 },
  biceps: { a: "biceps", d: [-0.55, 0.8, 0], n: [-0.8, -0.55, 0.1], g: pumn, c: 0.75 },
  scutur: { a: "lateral", m: [0, -0.05, 0.1], d: [0.7, -0.5, 0.4], n: [-0.3, -0.8, 0.4], g: [0.15, 0.2, 0.25, 0.4, 0.6], c: 0.2 },
  inauntru: { a: "spate", d: [-0.9, -0.2, -0.2], n: [0.2, 0.3, -0.9], g: moale, c: 0.45 },
  margine: { a: "margine", d: [0, -0.75, 0.65], n: [0, -0.6, -0.8], g: [0.42, 0.42, 0.42, -0.1, 0.15], c: 0.3 },
  plutesc: { a: "lateral", m: [-0.04, -0.06, 0.12], d: [0.8, -0.1, 0.5], n: [-0.2, -0.9, 0.3], g: [0.12, 0.2, 0.28, 0.35, 0.4], c: 0.25 },
  zbor: { a: "sus", m: [-0.06, 0.2, 0.06], d: [0, 1, 0.1], n: [-0.2, 0, 1], g: pumn, c: 0 },
  intinsSus: { a: "sus", m: [0.14, -0.12, 0.02], d: [0.75, 0.65, 0.05], n: [-0.3, 0.2, 0.95], g: intins, c: -0.1 },
  dab: { a: "gura", m: [-0.1, -0.02, 0.0], d: [-0.8, 0.6, 0.1], n: [0.1, 0.1, -1], g: intins, c: 1 },
  // „ridică tavanul”: palmele în sus, cu brațele întinse (tavan); ori întoarse la umeri, cu coatele în lături (tavanJos)
  tavan: { a: "sus", m: [-0.02, 0.04, 0.08], d: [0.6, 0.05, 0.6], n: [0, 1, 0.1], g: [0, 0.02, 0.05, 0.6, 0.5], c: 0.5 },
  tavanJos: { a: "lateral", m: [-0.14, 0.1, 0.06], d: [0.7, 0.05, 0.45], n: [0, 1, 0.15], g: [0.04, 0.06, 0.1, 0.55, 0.45], c: 0.5 },
  // discoul: arătătorul sus, în lături; prin fața pieptului; jos, de-a curmezișul, spre șoldul celălalt
  disco: { a: "sus", m: [0.03, 0.03, 0.06], d: [0.6, 0.78, 0.12], n: [-0.35, 0.15, 0.92], g: arata, c: 0 },
  discoTrece: { a: "piept", m: [0.16, 0.16, 0.08], d: [0.15, 0.97, 0.15], n: [-0.6, 0.1, 0.8], g: arata, c: 0.45 },
  discoJos: { a: "jos", m: [-0.52, 0.18, 0.17], d: [-0.62, -0.7, 0.33], n: [0.35, -0.45, -0.82], g: arata, c: 0.2 },
  // floss-ul: pumnul lângă șoldul celălalt, în fața trupului ori în spatele lui, ori departe, de partea lui; pe unde trece de
  // partea cealaltă (prin fața trupului ori pe la spate), ca brațele să nu treacă unul prin altul
  flossFata: { a: "jos", m: [-0.42, 0.06, 0.17], d: [-0.4, -0.88, 0.25], n: [-0.3, 0, -0.95], g: pumn, c: -0.2 },
  flossSpate: { a: "jos", m: [-0.4, 0.08, -0.29], d: [-0.35, -0.9, -0.2], n: [-0.25, 0, 0.97], g: pumn, c: -0.1 },
  flossDeparte: { a: "jos", m: [0.15, 0.05, -0.03], d: [0.45, -0.89, 0], n: [-0.9, -0.3, 0.2], g: pumn, c: -0.1 },
  flossTreceFata: { a: "jos", m: [-0.2, 0.06, 0.2], d: [-0.1, -0.95, 0.28], n: [-0.5, 0, -0.87], g: pumn, c: -0.15 },
  flossTreceSpate: { a: "jos", m: [-0.2, 0.07, -0.3], d: [-0.1, -0.95, -0.28], n: [-0.4, 0, 0.92], g: pumn, c: -0.1 },
  // parașuta: pumnii strânși pe sfori, deasupra umerilor, în afara căștii (și trași puțin, cu coatele mai în lături, la frânare);
  // scutul: palma ridicată în fața feței; zborul: pumnul întins înainte și în sus, în lungul drumului
  sfori: { a: "sus", m: [-0.03, 0.08, 0.13], d: [-0.1, 1, 0.05], n: [-0.95, 0, 0.25], g: [0.85, 0.9, 0.95, -0.4, 0], c: 0.6 },
  sforiTrase: { a: "sus", m: [0.01, -0.03, 0.16], d: [0.05, 1, 0.2], n: [-0.95, 0, 0.25], g: [0.9, 0.95, 1, -0.5, 0], c: 0.85 },
  scut: { a: "fata", m: [0.08, 0.16, 0.18], d: [0.12, 1, 0.1], n: [0.05, 0.1, 1], g: [0, 0.02, 0.04, 0.3, 0.6], c: 0.35 },
  // tresăritul dinaintea scutului: mâna sare în fața pieptului, mai aproape de trup, cu degetele strânse pe jumătate; de aici
  // palma se întinde în scut și abia acolo își desface degetele
  scutGata: { a: "fata", m: [0.06, 0.08, 0.04], d: [0.1, 1, 0.2], n: [0.05, 0.2, 1], g: [0.22, 0.28, 0.34, 0.1, 0.25], c: 0.2 },
  zborInainte: { a: "lateral", m: [0.06, 0.2, 0.16], d: [0.75, 0.45, 0.45], n: [-0.1, -0.95, 0.3], g: pumn, c: 0.3 },
  crestetAmandoua: { a: "crestet", m: [0.04, -0.04, 0.02], d: [-0.55, 0.8, 0], n: [-0.8, -0.5, -0.1], g: [0.1, 0.14, 0.2, 0.4, 0.6], c: 0.75 },
  crestetLa: { a: "ureche", m: [0, 0.1, 0.06], d: [-0.2, 1, 0], n: [-0.9, 0, -0.2], g: moale, c: 0.5 },
  incrucisateSus: { a: "piept", m: [0.06, -0.04, 0.05], d: [-0.95, 0.2, 0.05], n: [0.05, -0.2, -1], g: [0.12, 0.16, 0.2, 0.1, 0.1], c: 0.2 },
  pocneste: { a: "lateral", m: [-0.12, 0.1, 0.2], d: [-0.3, 0.9, 0.3], n: [-0.9, 0, 0.3], g: [0.35, 0.8, 1, 0.2, 0], c: 0.1 },
  pocnesteSus: { a: "lateral", m: [-0.1, 0.2, 0.2], d: [-0.2, 0.95, 0.2], n: [-0.9, 0, 0.3], g: [0.15, 0.6, 1, -0.3, 0], c: 0.1 },
  antena: { a: "ureche", m: [0.06, 0.26, 0.02], d: [-0.6, 0.75, 0], n: [-0.7, -0.4, -0.3], g: [0.1, 0.7, 0.85, 0.1, 0], c: 0.5 },
  lesinate: { a: "lateral", m: [-0.04, -0.14, 0.04], d: [0.75, -0.6, 0.1], n: [0, -0.3, 1], g: [0.3, 0.36, 0.42, 0.1, 0.2], c: -0.1 },
  tinta: { a: "tinta", d: [0, 0, 1], n: [0, -1, 0], g: arata, c: 0 },
  inapoi: { a: "jos", m: [0.02, 0, -0.26], d: [0.1, -0.9, -0.4], n: [-1, 0, 0.1], g: pumn, c: 0.2 },
  // Își aranjează mănușa: o ține în față, cu palma spre el (apoi o întoarce, să-și vadă și dosul), iar cealaltă îi prinde manșeta
  // între degetul mare și arătător și o trage spre cot (`la`: vezi `tintaMainii`).
  manusa: { a: "piept", m: [0.035, 0.06, 0.08], d: [-0.15, 0.9, 0.35], n: [-0.45, 0, -0.9], g: [0.06, 0.08, 0.12, 0.3, 0.4], c: 0.25 },
  manusaDos: { a: "piept", m: [0.02, 0.07, 0.1], d: [-0.2, 0.9, 0.35], n: [0.35, -0.05, 0.95], g: [0.12, 0.16, 0.2, 0.4, 0.5], c: 0.15 },
  manusaPumn: { a: "piept", m: [0.035, 0.05, 0.08], d: [-0.15, 0.9, 0.35], n: [-0.45, 0, -0.9], g: pumn, c: 0.25 },
  manseta: { la: ["manusa", 0.012, 1.05], d: [-0.8, -0.15, -0.45], n: [-0.1, -1, 0.1], g: [0.45, 0.85, 0.95, 0.4, 0], c: -0.15 },
  // Poza de trecere spre manșetă: mâna vine pe lângă talie, puțin în față, cu palma în jos și degetele spre cealaltă mână, gata
  // s-o prindă; așa nu pleacă întâi în lături și nici nu trece prin trup când pornește de la spate.
  mansetaGata: { a: "jos", m: [0, 0.16, 0.14], d: [-0.85, -0.2, 0.3], n: [-0.15, -0.95, 0.2], g: [0.25, 0.4, 0.5, 0.3, 0.2], c: 0.1 },
  mansetaTrasa: { la: ["manusa", 0.065, 1.05], d: [-0.8, -0.25, -0.4], n: [-0.1, -1, 0.1], g: [0.5, 0.9, 1, 0.45, 0], c: -0.2 },
  // Bate cu arătătorul în ceasul de la cealaltă mână (pe dosul încheieturii, chiar deasupra manșetei, ca în joc-mascota-trup.js),
  // apoi îl ridică puțin.
  bateCeas: { la: ["ceas", 0.05, 2, 0.05], d: [-0.8, -0.5, 0.3], n: [-0.2, -0.95, 0.2], g: arata, c: 0.1 },
  bateCeasSus: { la: ["ceas", 0.05, 2, 0.12], d: [-0.8, -0.4, 0.35], n: [-0.2, -0.95, 0.25], g: arata, c: 0.1 },
  // Antena: arătătorul încovoiat sub degetul mare, gata să-i dea un bobârnac; după bobârnac, întins (`antena`).
  antenaGata: { a: "ureche", m: [0.03, 0.21, 0.05], d: [-0.55, 0.8, 0.05], n: [-0.75, -0.35, -0.3], g: [0.95, 0.75, 0.85, -0.55, 0], c: 0.45 },
  // Casca: o mână bate de două ori pe creștet, cu palma culcată pe rotunjimea căștii (spre ea), puțin în spatele vizierei, ca să nu
  // treacă peste geam; până acolo urcă pe lângă cască (`langaCasca`: palma spre ea, degetele în sus, în afara conturului ei și
  // în fața antenei, care iese din partea dreaptă a căștii, puțin spre spate).
  bateCasca: { a: "crestet", m: [-0.14, 0.166, -0.084], d: [-0.72, 0.22, 0.66], n: [-0.42, -0.9, -0.11], g: [0.03, 0.05, 0.08, 0.3, 0.2], c: 0.6 },
  bateCascaSus: { a: "crestet", m: [-0.115, 0.22, -0.079], d: [-0.7, 0.32, 0.64], n: [-0.4, -0.9, -0.05], g: [0.02, 0.04, 0.06, 0.35, 0.25], c: 0.62 },
  langaCasca: { a: "ureche", m: [-0.05, 0.28, 0.04], d: [-0.15, 1, 0], n: [-1, 0, 0.05], g: [0.15, 0.18, 0.22, 0.3, 0.15], c: 0.7 },
  // Pistolul din degete (arătătorul întins, degetul mare în sus): țintește, sare în sus la „împușcătură”, apoi vine la gură.
  pistol: { a: "departe", m: [0.06, 0.02, -0.06], d: [0.72, 0.1, 0.68], n: [-0.68, 0, 0.72], g: [0, 1, 1, 0.85, 0], c: 0.2 },
  pistolSus: { a: "fata", m: [0.1, 0.3, -0.04], d: [0.35, 0.93, 0.1], n: [-0.93, 0.35, 0.05], g: [0, 1, 1, 0.85, 0], c: 0.35 },
  pistolGura: { a: "gura", m: [0.16, -0.24, 0.03], d: [-0.45, 0.85, 0.1], n: [-0.85, -0.45, 0.15], g: [0, 1, 1, 0.8, 0], c: 0.25 }, // lângă colțul gurii, aplecat spre ea: nu „șșt!”
  // Mantia, prinsă în pumn și ținută sus, în lături, puțin în urma umărului.
  mantieSus: { a: "lateral", m: [0, 0.1, -0.04], d: [0.7, 0.6, -0.3], n: [0, -0.25, 1], g: pumn, c: -0.3 },
  // Bate ritmul cu palma pe coapsă (pe fulger, pe marginea trupului).
  bateCoapsa: { a: "jos", m: [-0.1, -0.02, 0.1], d: [0.05, -0.6, 0.8], n: [0, -0.8, -0.6], g: [0.08, 0.1, 0.14, 0.3, 0.2], c: 0.2 },
  bateCoapsaSus: { a: "jos", m: [-0.08, 0.05, 0.12], d: [0.08, -0.4, 0.9], n: [0, -0.9, -0.4], g: [0.04, 0.06, 0.1, 0.35, 0.3], c: 0.25 },
};

/* Unele poziții stau altfel pe fulger: fața lui coboară până la jumătatea trupului, așa că din palme bate mai jos,
   sub gură, ca să nu și-o acopere. Se schimbă numai cât e scris aici; restul vine din MAINI. */
const PROPRII = {
  flash: {
    palmaPalma: { m: [-0.07, -0.08, 0.14] }, palmaLarg: { m: [0.22, -0.06, 0.1] }, palmaMijloc: { m: [0.12, -0.07, 0.12] },
    palmaPalmaSus: { m: [-0.07, -0.01, 0.17] }, palmaMijlocSus: { m: [0.11, 0, 0.15] },
    inima: { m: [-0.08, -0.15, 0.03], d: [-0.85, 0.3, -0.05] }, // pe piept, sub gură: altfel pare că și-o acoperă
    manusa: { m: [0.12, -0.18, 0.06] }, manusaDos: { m: [0.1, -0.17, 0.08] }, manusaPumn: { m: [0.12, -0.19, 0.06] }, // mănușa, ținută lângă trup, sub gură
    mansetaGata: { m: [-0.52, 0.02, 0.3] }, // mâinile lui lăsate stau departe, în lături: trecerea spre manșetă e în fața trupului, la jumătatea drumului
    bateCoapsa: { m: [-0.2, 0, 0.12] }, bateCoapsaSus: { m: [-0.18, 0.08, 0.14] }, // pe marginea trupului: coapsele lui sunt după fulger
    disco: { m: [-0.1, -0.16, 0.08] }, discoJos: { m: [-0.64, -0.07, 0.26], d: [-0.55, -0.78, 0.3] }, // discoul: sus pornește de lângă cap, jos ajunge la șoldul celălalt, pe lângă trupul lui lat
    flossFata: { m: [-0.66, -0.07, 0.26] }, flossSpate: { m: [-0.6, -0.02, -0.36] }, flossTreceFata: { m: [-0.39, -0.07, 0.26] }, flossTreceSpate: { m: [-0.39, -0.04, -0.4] }, // floss-ul, pe lângă trupul lui lat
    tavanJos: { m: [-0.26, 0.2, 0.02], c: -0.1 }, // palmele la umeri: brațele lui lungi stau cu coatele în jos, nu întinse în lături
  },
};

/** Unde și cum trebuie să fie mâna `i` pentru poziția `nume`, față de trunchi. `T`, `H`: matricele trunchiului și capului;
 *  `margine`: înălțimea muchiei de care se ține, când se uită de după foaie. */
export function tintaMainii(cine, nume, i, T, H, margine = 1) { // `H` fără scara capului
  const h = PROPRII[cine]?.[nume] ? { ...MAINI[nume], ...PROPRII[cine][nume] } : MAINI[nume], sg = i ? 1 : -1, A = ANCORE[cine], S = (!i && STANGA[cine]) || null, o = (v) => [v[0] * sg, v[1], v[2]];
  let loc = S?.[h.a] || A[h.a], d = o(h.d), n = o(h.n);
  if (h.la) {
    // Mișcarea îndoită spre țintă (motion warping): mâna nu are un loc al ei, ci merge pe încheietura celeilalte mâini, ținută
    // în poza `la[0]`, cu mărimile fiecărei mascote (încheietura e la 0,95 palme îndărătul palmei, ca în joc-mascota-trup.js).
    // De acolo se mută `la[1]` spre cot și `la[3]` spre dosul palmei (unde e ceasul); `la[2]`: cât e de la palma ei până la
    // degetele care apucă ori ating, în palme. Scrisă o dată, ajunge exact pe manșetă ori pe ceas, și la astronaut, și la fulger.
    const [alta, spreCot = 0, varf = 1, peste = 0] = h.la, q = tintaMainii(cine, alta, 1 - i, T, H, margine), a = MASURI[cine].palma, Y = unu(q.d), palma = unu(aduna(q.n, Y, -ori(q.n, Y)));
    const P = aduna(aduna(q.loc, Y, -a * 0.95 - spreCot), palma, -peste);
    return { loc: aduna(aduna(P, unu(d), -a * varf), o(h.m || [0, 0, 0])), d, n, g: h.g, c: h.c || 0 };
  }
  if (h.a === "margine") loc = punct(inversa(T), [sg * (cine === "flash" ? 0.56 : 0.5), margine + 0.02, 0.3]);
  else if (loc) loc = o(aduna(loc, h.m || [0, 0, 0]));
  else {
    const C = inmulteste(inversa(T), H);
    loc = punct(C, o(aduna(S?.cap?.[h.a] || A.cap[h.a], h.m || [0, 0, 0]))); d = directie(C, d); n = directie(C, n);
  }
  return { loc, d, n, g: h.g, c: h.c || 0 };
}
