// =========================================================
// UNELTELE SUBIECTELOR (joc-mesaje-bucurie.js, -suparare.js, -ironie.js): desenul, alegerile, cadrele.
//
// UN SUBIECT = { alege(zar, p), scena(U, p), sunet(F, p), cat, tarie, timp, luni }.
//   alege: varianta, din zarul mesajului (culori, de unde vine, câte ori sună); se păstrează în p.v,
//          ca scena și sunetul să vadă aceleași alegeri.
//   scena: desenele și mișcarea (U din joc-strigate.js: desen, scris, drum, aruncare, cand, aici…).
//   sunet: pe același ceas, în milisecunde (F din joc-fanfare.js).
//   cat:   cât ține, dacă e mai lung decât un strigăt obișnuit (suspansul: numărătoarea, fitilul).
//   timp:  e despre timp (clepsidra, melcul): vine și când expiră ceasul.
//   luni:  numai în lunile acestea (0 = ianuarie).
// p = { fel, k, rau, cuvant, v }: felul din cheie („cos.dunk” → „dunk”), treapta, varianta.
// =========================================================

export const TUS = "#1a1033";
export const VESELE = ["#ff5a94", "#ffe34d", "#2f9bff", "#3ccc5c", "#8b5cff", "#ff9d1f", "#19c9c0"];
export const AUR = ["#ffb800", "#ffe34d", "#fff1a6"];

/** Un desen: conturul gros și închis, colțurile rotunde, ca la toate obiectele strigătelor. */
export const svg = (cutie, miez, defs = "") => `<svg viewBox="${cutie}">${defs ? `<defs>${defs}</defs>` : ""}<g fill="none" stroke="${TUS}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${miez}</g></svg>`;

export const unul = (zar, l) => l[Math.floor(zar() * l.length)];
export const intre = (zar, a, b) => a + zar() * (b - a);
export const la = (v, a, b) => Math.min(b, Math.max(a, v));

/** De ce parte a cuvântului e mai mult loc pentru ceva lat de `w` px: 1 (dreapta) ori −1 (stânga). */
export const latura = (U, w, vrea = 1) => {
  const { S, W } = U, dr = W - (S.x + S.a), st = S.x - S.a;
  return (vrea > 0 ? dr >= w || dr >= st : !(st >= w || st >= dr)) ? 1 : -1;
};

/** Cuvântul nu se vede (când îl spune altcineva: tabela, ecranul jocului vechi); rămâne doar „4 la rând”. */
export const ascunde = (S) => { S.text.style.visibility = S.contur.style.visibility = "hidden"; };

/** Un id unic, pentru gradienții și măștile dintr-un desen. */
export const id = () => `m${Math.random().toString(36).slice(2, 8)}`;

// ---------- cadre ----------
export const POC = [{ transform: "scale(0) rotate(-24deg)", opacity: 0 }, { transform: "scale(1.22) rotate(7deg)", opacity: 1, offset: 0.6 }, { transform: "scale(.96)", opacity: 1, offset: 0.8 }, { transform: "none", opacity: 1 }];
export const APARE = [{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "none" }];
export const BRUSC = [{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }];
export const DIN = (dx, dy, r = 0) => [{ transform: `translate(${dx}px,${dy}px) rotate(${r}deg)`, opacity: 0 }, { transform: `translate(${dx * 0.9}px,${dy * 0.9}px) rotate(${r * 0.9}deg)`, opacity: 1, offset: 0.1 }, { transform: `translate(${-dx * 0.03}px,${-dy * 0.03}px)`, opacity: 1, offset: 0.78 }, { transform: "none", opacity: 1 }];
export const CRESTE = [{ transform: "scale(.4,0)", opacity: 1 }, { transform: "scale(.94,1.14)", opacity: 1, offset: 0.65 }, { transform: "none", opacity: 1 }];
/** Leagănul: unghiurile (în grade) prin care trece, la timpi egali; se domolește singur. */
export const LEGANA = (u, n = 6, d = 0.55) => Array.from({ length: n + 1 }, (_, i) => ({ transform: `rotate(${i === n ? 0 : u * (i % 2 ? -1 : 1) * d ** i}deg)` }));
/** Tremurul: `n` poziții mici, la întâmplare. */
export const TREMUR = (m = 3, n = 8) => Array.from({ length: n }, (_, i) => ({ transform: i === n - 1 ? "none" : `translate(${(Math.random() * 2 - 1) * m}px,${(Math.random() * 2 - 1) * m}px) rotate(${(Math.random() * 2 - 1) * m * 0.6}deg)` }));

// ---------- unde stă ----------
/** Unde încape lângă cuvânt ceva de w × h px: întâi de partea cerută (1 dreapta, −1 stânga), apoi de
 *  cealaltă, apoi deasupra ori dedesubt. `s`: partea; `sus`: e deasupra ori dedesubt. */
export function langa(U, w, h, { vrea = 1, dy = 0, gol = 16 } = {}) {
  const { S, W, H } = U, dr = W - (S.x + S.a) - gol, st = S.x - S.a - gol;
  for (const s of vrea > 0 ? [1, -1] : [-1, 1]) if ((s > 0 ? dr : st) >= w) return { x: S.x + s * (S.a + gol + w / 2), y: la(S.y + dy, h / 2 + 6, H - h / 2 - 6), s };
  return deasupra(U, w, h, { gol });
}
/** Deasupra cuvântului, dacă încape; altfel dedesubt. */
export function deasupra(U, w, h, { gol = 14, dx = 0 } = {}) {
  const { S, W, H } = U, x = la(S.x + dx, w / 2 + 6, W - w / 2 - 6), sus = S.y - S.b - gol - h / 2;
  return sus - h / 2 >= 4 ? { x, y: sus, s: 1, sus: true } : { x, y: Math.min(H - h / 2 - 4, S.y + S.b + gol + h / 2), s: 1, sus: true, jos: true };
}
/** Un punct din desen, pe ecran: desenul are cutia `vb` = [lățime, înălțime], centrul în (cx, cy) și
 *  lățimea de `px` pe ecran. */
export const pe = ([vw, vh], cx, cy, px, ux, uy) => [cx + (ux / vw - 0.5) * px, cy + (uy / vw - (0.5 * vh) / vw) * px];
/** O stea cu `n` colțuri, ca drum SVG. */
export const stea = (cx, cy, R, r, n = 5, u0 = -90) => `M${Array.from({ length: n * 2 }, (_, i) => { const u = ((u0 + (i * 180) / n) * Math.PI) / 180, q = i % 2 ? r : R; return `${(cx + Math.cos(u) * q).toFixed(1)} ${(cy + Math.sin(u) * q).toFixed(1)}`; }).join("L")}Z`;

// ---------- întâmplări care se repetă ----------
/** Ploaie sub un nor: picături din (x, y), pe lățimea `w`, de la `t`, cât `cat`; `des`: câte pe zecime de secundă. */
export const ploua = (U, x, y, w, { t = 0, cat = 900, des = 0.9, c = ["#8fd0ff", "#5aa7e6", "#cfeaff"], m = [3.5, 5.5] } = {}) => {
  const n = Math.max(4, Math.round((cat / 100) * des));
  for (let i = 0; i < n; i++) { const q = (i * 0.618034) % 1; U.aici(x + (q - 0.5) * w, y, 1, 1).arunca("picatura", 1, { u: [1.53, 1.61], v: [380, 520], gr: 1300, t: t + (i / n) * cat, c, m, viata: [0.42, 0.62], imp: 0, vr: 0 }); }
};
/** Cioburi: bucăți dintr-un lucru spart, care sar și cad, fiecare cu rotirea ei. */
export const cioburi = (U, x, y, { n = 6, c = ["#ff8fb3"], m = 24, t = 0, sus = 1, lat = 1 } = {}) => {
  const F = ["M4 6 30 2 22 30z", "M2 10 34 4 26 26 8 34z", "M6 2h24l6 20-20 14z", "M2 18 18 2l18 14-12 20z", "M10 2 34 14 4 34z", "M4 4h30v12L18 34z"];
  for (let i = 0; i < n; i++) {
    const d = U.desen(svg("0 0 40 40", `<path d="${F[i % F.length]}" fill="${[].concat(c)[i % [].concat(c).length]}" stroke-width="3"/>`), { x, y, px: U.m(m) * (0.7 + 0.6 * U.zar()), t, cat: 1, cadre: BRUSC, pana: t + 1050 });
    const dx = ((i / Math.max(1, n - 1) - 0.5) * 2 * U.m(110) + (U.zar() - 0.5) * U.m(40)) * lat, h = U.m(50 + 70 * U.zar()) * sus;
    U.drum(d, U.aruncare(0, 0, dx, U.m(70 + 70 * U.zar()), h, { n: 12, rot: (U.zar() - 0.5) * 900 }), { cat: 850, t });
  }
};
/** Un lucru care stă pe cuvânt: centrul lui, ori lângă cuvânt (jos), dacă deasupra nu e loc. */
export const peCuvant = (U, w, h, { dx = 0, adanc = 0.12 } = {}) => {
  const { S, W } = U, sus = S.y - S.b - h / 2 + h * adanc;
  if (sus - h / 2 > 6) return { x: la(S.x + dx, w / 2 + 6, W - w / 2 - 6), y: sus, sus: true };
  const l = langa(U, w, h, { vrea: dx >= 0 ? 1 : -1, dy: S.b - h / 2 });
  return { x: l.x, y: l.y, sus: false };
};
/** Marginile balonului din jurul cuvântului (cam cât iese balonul cel mai mare dincolo de litere). */
export const balonul = (U) => { const { S } = U; return { sus: S.y - S.b * 1.9 - 6, jos: S.y + S.b * 1.9 + 6, st: S.x - S.a * 1.2 - 8, dr: S.x + S.a * 1.2 + 8 }; };
/** Până jos: cât mai are de căzut un lucru din (x, y), înalt de `h`, ca să ajungă pe „podea”, sub balon. */
export const podea = (U, y, h = 0) => Math.min(U.H - 10, balonul(U).jos + U.m(10)) - y - h / 2;
