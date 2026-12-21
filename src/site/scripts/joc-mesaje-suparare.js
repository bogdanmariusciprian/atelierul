// =========================================================
// SUBIECTELE SUPĂRĂRII: mici necazuri ale lucrurilor, blânde, fără să râdă de cine a greșit. Norul care
// plouă, vaza care se clatină și cade, oul, înghețata, balonul scăpat, becul ars, bateria goală, creionul
// rupt, trombonul trist, greierii, coaja de banană, turnul de cuburi, avionul de hârtie, bula de săpun;
// iar când a trecut timpul: clepsidra, deșteptătorul, trenul plecat. Cum se scrie un subiect:
// joc-mesaje-unelte.js.
// =========================================================
import { TUS, svg, unul, intre, la, POC, APARE, BRUSC, LEGANA, TREMUR, langa, deasupra, pe, ploua, cioburi, peCuvant, podea, balonul } from "./joc-mesaje-unelte.js";

// ---------- desenele ----------
const NOR = (c) => svg("0 0 160 100", `<path d="M40 88c-20 0-34-12-34-28 0-15 12-26 27-26 4-17 19-28 37-28 17 0 31 10 36 25 4-1 7-2 11-2 17 0 31 13 31 30 0 16-14 29-32 29z" fill="${c}"/><path d="M30 54c2-8 9-14 18-14" stroke="#fff" stroke-width="5" opacity=".55"/><circle cx="66" cy="58" r="4" fill="${TUS}" stroke="none"/><circle cx="96" cy="58" r="4" fill="${TUS}" stroke="none"/><path d="M59 51l11-5M103 51l-11-5" stroke-width="3"/><path d="M73 74q8-7 16 0" stroke-width="3.5"/>`);
const BALTA = svg("0 0 120 24", `<ellipse cx="60" cy="12" rx="56" ry="9" fill="#8fd0ff" stroke-width="3.5"/><path d="M30 10q10-4 22-2" stroke="#fff" stroke-width="3" opacity=".8"/>`);
const VAZA = (c, d) => svg("0 0 70 104", `<path d="M33 8c-3-4-1-8 3-8M38 8c3-5 8-6 11-3" stroke="#2a9c48" stroke-width="3"/><circle cx="50" cy="4" r="4" fill="#ff5a94" stroke-width="2"/><path d="M22 8h26l-4 12c14 8 20 22 18 40-2 22-12 36-27 36S10 82 8 60C6 42 12 28 26 20z" fill="${c}"/><path d="M12 54c10 7 36 7 46 0" stroke="${d}" stroke-width="5"/><path d="M18 72c8 5 26 5 34 0" stroke="${d}" stroke-width="4"/><path d="M17 42c1-8 5-14 11-17" stroke="#fff" stroke-width="4" opacity=".7"/>`);
const OU = svg("0 0 60 76", `<path d="M30 3C15 3 4 26 4 46c0 16 12 27 26 27s26-11 26-27C56 26 45 3 30 3z" fill="#fffaf0"/><path d="M15 32c2-8 7-14 12-16" stroke="#fff" stroke-width="5"/><path d="M40 56c4-3 7-8 7-13" stroke="#e9dcc4" stroke-width="4"/>`);
const OCHIURI = svg("0 0 130 84", `<path d="M20 46c-10-14 4-34 24-30 8-12 30-12 38 0 20-4 34 12 26 28 12 10 2 30-16 28-8 10-30 10-38 2-18 6-36-10-34-28z" fill="#fffdf6"/><circle cx="64" cy="42" r="17" fill="#ffc21a"/><path d="M56 35c3-4 7-6 11-6" stroke="#fff6c2" stroke-width="4"/>`);
const COAJA = svg("0 0 40 30", `<path d="M4 6c0 14 8 22 16 22s16-8 16-22l-6 6-5-8-5 8-5-8-5 8z" fill="#fffaf0"/>`);
const CORNET = svg("0 0 70 90", `<path d="M10 14l25 72 25-72z" fill="#e8a35c"/><path d="M17 28l28 28M14 20l36 36M52 24 24 52M56 16 20 52" stroke="#b8732f" stroke-width="3"/><path d="M6 14c0-8 6-12 14-10 4-6 26-6 30 0 8-2 14 2 14 10z" fill="#ff8fb3"/><path d="M6 14c6 6 10 0 16 5 6 5 12-1 18 3 6 4 12-2 18-3" stroke-width="4" fill="none"/>`);
const CUPA = (c) => svg("0 0 60 56", `<path d="M30 4C16 4 6 14 6 28c0 8 3 14 8 18 4 5 10 6 16 6s12-1 16-6c5-4 8-10 8-18C54 14 44 4 30 4z" fill="${c}"/><path d="M15 22c2-7 7-11 13-12" stroke="#fff" stroke-width="5" opacity=".7"/><circle cx="34" cy="6" r="6" fill="#ff4b4b" stroke-width="3"/>`);
const PATA = (c) => svg("0 0 110 40", `<path d="M10 30c-6-8 4-16 16-14 6-10 22-12 30-4 10-8 28-6 32 4 12-2 18 8 10 14 4 6-6 10-14 8-8 4-20 4-28 0-10 4-24 4-30-2-10 2-20-2-16-6z" fill="${c}"/><circle cx="20" cy="34" r="4" fill="${c}"/><circle cx="96" cy="8" r="4" fill="${c}"/>`);
const BALON = (c) => svg("0 0 60 160", `<path d="M30 70c-6 14 8 24 0 38s6 24 0 40" stroke-width="2.5"/><path d="M30 4C14 4 4 18 4 34c0 18 14 32 26 32s26-14 26-32C56 18 46 4 30 4z" fill="${c}"/><path d="M25 66h10l-3 6h-4z" fill="${c}"/><path d="M14 26c2-8 7-13 13-14" stroke="#fff" stroke-width="5" opacity=".7"/>`);
const BEC = svg("0 0 100 132", `<path class="sticla" d="M50 6C29 6 14 21 14 40c0 13 6 21 12 28 4 5 6 10 6 16h36c0-6 2-11 6-16 6-7 12-15 12-28C86 21 71 6 50 6z" fill="#fff6b0"/><path class="fir" d="m38 50 6 8 6-9 6 9 6-8M44 58v26m12-26v26" stroke-width="3.5"/><path d="M32 86h36v9H32zm2 9h32v9H34zm4 9h24l-5 9H43z" fill="#cfc9dd"/><path d="M27 36c1-9 8-16 17-18" stroke="#fff" stroke-width="5"/><path class="crapat" d="M60 14l-6 10 8 6-5 9" stroke-width="2.5" opacity="0"/>`);
const BATERIE = svg("0 0 124 60", `<rect x="6" y="8" width="100" height="44" rx="9" fill="#fffdf3"/><rect x="106" y="20" width="12" height="20" rx="3" fill="${TUS}"/>${[0, 1, 2, 3, 4].map((i) => `<rect class="b${i}" x="${13.5 + i * 18.4}" y="15" width="14.5" height="30" rx="3" fill="#3ccc5c" stroke="none"/>`).join("")}<path d="M14 12h40" stroke="#fff" stroke-width="3" opacity=".6"/>`);
const CREION = (c) => svg("0 0 160 36", `<path d="M30 6h104l12 12-12 12H30z" fill="${c}"/><path d="M30 13h104M30 23h104" stroke="#fff" stroke-width="2.5" opacity=".5"/><path class="lemn" d="M8 18 30 6v24z" fill="#f3d3a6"/><path class="mina" d="M8 18l9-5v10z" fill="${TUS}"/><rect x="134" y="6" width="20" height="24" rx="4" fill="#ff8fb3"/><path d="M134 6v24" stroke-width="4"/>`);
const MINA = svg("0 0 20 20", `<path d="M3 10l12-7v14z" fill="${TUS}"/>`);
const TROMBON = svg("0 0 190 84", `<path d="M150 30c10-2 20-10 26-24 6 20 6 52 0 72-6-14-16-22-26-24z" fill="#ffc21a"/><path d="M40 30h112M40 54h112" stroke="#ffc21a" stroke-width="9"/><path d="M40 30h112M40 54h112" stroke-width="2.5" stroke="#b8820a"/><path d="M28 42a12 12 0 0 1 12-12M28 42a12 12 0 0 0 12 12" stroke="#ffc21a" stroke-width="9"/><g class="culisa"><path d="M10 34h86M10 50h86M10 34a8 8 0 0 0 0 16" stroke="#ffd84d" stroke-width="7"/><path d="M10 34h86M10 50h86" stroke="#b8820a" stroke-width="2"/></g><path d="M112 22v40" stroke="#b8820a" stroke-width="5"/><path d="M158 26c4-1 8-5 11-10" stroke="#fff6c2" stroke-width="3"/>`);
const GREIER = svg("0 0 96 64", `<path d="M76 20 92 4M70 18 80 2" stroke-width="2.5"/><path d="M14 36c0-12 18-20 36-20s32 6 32 18-14 18-34 18S14 48 14 36z" fill="#3ccc5c"/><circle cx="76" cy="30" r="12" fill="#3ccc5c"/><circle cx="80" cy="27" r="3.4" fill="${TUS}" stroke="none"/><path class="aripa tb-dr" d="M20 30c12-10 30-12 46-6" stroke="#2a9c48" stroke-width="5"/><path d="M26 44 6 60M40 50l-6 12M58 50l6 12" stroke-width="3.5"/>`);
const ROSTOGOL = svg("0 0 80 80", `<circle cx="40" cy="40" r="34" fill="#d9b072" fill-opacity=".35" stroke="#b98a4a" stroke-width="3"/><path d="M12 30c18 6 38 2 56-6M10 46c20-6 44 0 60 8M20 16c10 18 30 30 46 44M24 66c8-16 22-30 42-40M40 6c-4 22 2 46 0 68" stroke="#b98a4a" stroke-width="3"/>`);
const BANANA = svg("0 0 100 60", `<path d="M50 30c-8 10-26 22-44 18 10-4 22-12 30-22z" fill="#ffe34d"/><path d="M50 30c10 8 28 18 46 12-12-4-24-10-32-18z" fill="#ffd23f"/><path d="M50 30c-2-12 0-22 8-28 2 10 0 20-4 28z" fill="#fff06b"/><path d="M50 26c-4 2-6 6-4 10 3 1 7 0 8-4z" fill="#8a5a2a"/>`);
const CUB = (c, l) => svg("0 0 40 40", `<rect x="3" y="3" width="34" height="34" rx="4" fill="${c}"/><text x="20" y="29" text-anchor="middle" font-family="Bangers, Arial Black, sans-serif" font-size="24" fill="#fff" stroke="${TUS}" stroke-width="1.8" paint-order="stroke">${l}</text>`);
const AVION = svg("0 0 100 50", `<path d="M4 24 96 6 40 30z" fill="#fffdf3"/><path d="M40 30 96 6 46 46z" fill="#e8e4f0"/><path d="M40 30 46 46 36 34z" fill="#cfc9dd"/>`);
const GHEMOTOC = svg("0 0 50 44", `<path d="M8 22c-4-10 6-18 14-16 6-6 18-4 20 4 8 2 8 14 2 18 2 8-8 14-16 10-8 4-18 0-18-8-6-2-6-6-2-8z" fill="#fffdf3"/><path d="M14 20l8 4 6-8 6 10 6-4M16 32l10-4 4 6 8-6" stroke-width="2.5"/>`);
const BULA = (g) => `<svg viewBox="0 0 100 100"><defs><radialGradient id="${g}" cx=".36" cy=".32" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="#e6f7ff" stop-opacity=".25"/><stop offset=".7" stop-color="#c9f" stop-opacity=".12"/><stop offset=".9" stop-color="#7fe0ff" stop-opacity=".45"/><stop offset="1" stop-color="#ff9fc2" stop-opacity=".7"/></radialGradient></defs><circle cx="50" cy="50" r="47" fill="url(#${g})" stroke="#9fd8f5" stroke-width="2.5" stroke-opacity=".95"/><path d="M84 66a38 38 0 0 1-30 22" stroke="#ff9fc2" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/><path d="M26 30c6-8 14-12 22-12" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/></svg>`;
const CLEPSIDRA = svg("0 0 70 110", `<path d="M8 6h54M8 104h54" stroke-width="7"/><path d="M14 10c0 26 18 34 18 45S14 74 14 100h42c0-26-18-34-18-45s18-19 18-45z" fill="#e9f6ff" fill-opacity=".9"/><path class="sus tb-jos" d="M19 16h32c-2 18-12 26-16 32-4-6-14-14-16-32z" fill="#ffc21a" stroke="none"/><path class="jos tb-jos" d="M20 98c2-12 8-18 15-20 7 2 13 8 15 20z" fill="#ffc21a" stroke="none"/><path class="fir" d="M35 52v44" stroke="#ffc21a" stroke-width="2.5" stroke-dasharray="3 4"/><path d="M14 10c0 26 18 34 18 45S14 74 14 100h42c0-26-18-34-18-45s18-19 18-45z" stroke-width="4"/>`);
const CEAS = svg("0 0 110 120", `<g class="clopote"><circle cx="22" cy="22" r="16" fill="#ffc21a"/><circle cx="88" cy="22" r="16" fill="#ffc21a"/><path d="M55 8v10" stroke-width="5"/></g><circle cx="55" cy="66" r="42" fill="#ff5a94"/><circle cx="55" cy="66" r="32" fill="#fffdf3"/><path d="M55 66V44M55 66l16 10" stroke-width="5"/><circle cx="55" cy="66" r="4" fill="${TUS}"/><path d="M24 102 14 116M86 102l10 14" stroke-width="6"/>`);
const TREN = (c) => svg("0 0 190 90", `<g class="vagon"><rect x="4" y="34" width="62" height="40" rx="6" fill="#2f9bff"/><rect x="14" y="42" width="16" height="14" rx="3" fill="#fffdf3"/><rect x="38" y="42" width="16" height="14" rx="3" fill="#fffdf3"/><circle cx="20" cy="78" r="8" fill="${TUS}"/><circle cx="50" cy="78" r="8" fill="${TUS}"/></g><path d="M66 60h12" stroke-width="5"/><rect x="78" y="40" width="62" height="34" rx="6" fill="${c}"/><rect x="126" y="18" width="40" height="56" rx="6" fill="${c}"/><rect x="134" y="26" width="24" height="18" rx="3" fill="#fffdf3"/><path d="M92 40V22h16v18" fill="#3a3550"/><path d="M88 22h24" stroke-width="6"/><path d="M166 70l16 6v-14l-16-4z" fill="#ffc21a"/><circle cx="96" cy="78" r="9" fill="${TUS}"/><circle cx="122" cy="78" r="9" fill="${TUS}"/><circle cx="152" cy="78" r="10" fill="${TUS}"/>`);

/* Cât de mari sunt desenele: cuvântul supărării e mai mic decât al bucuriei, iar lucrurile din jurul lui
   trebuie să se vadă bine. */
const MARE = 1.45;

/* Un cuvânt care se înmoaie: literele cad puțin, balonul e cenușiu ori de ploaie. */
const trist = (U, forma = "bula", culori = "gri", intra = "bland", litere = "curg", o = {}) => U.balon(forma, culori, intra, litere, "cade", o);

// ---------- subiectele ----------
export const SUPARARE_S = {
  /* Un nor mic și trist vine deasupra cuvântului și plouă puțin pe el; dedesubt se face o băltoacă. */
  nor: {
    tarie: 2.43,
    cat: 1900,
    alege: (z) => ({ c: unul(z, ["#9aa6c4", "#8f98b8", "#a7b1cc"]), s: z() < 0.5 ? 1 : -1, tunet: z() < 0.4 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = Math.max(120 * f, S.a * 1.6), h = w * 0.62, l = deasupra(U, w, h, { gol: -h * 0.12 });
      trist(U, unul(U.zar, ["bula", "nor", "pata"]), "ploaie", "bland", "curg");
      U.desen(NOR(v.c), { x: l.x, y: l.y, px: w, cat: 520, usor: "cubic-bezier(.2,.8,.3,1)", cadre: [{ transform: `translateX(${v.s * U.W * 0.5}px)`, opacity: 0 }, { transform: `translateX(${-v.s * 10}px)`, opacity: 1, offset: 0.8 }, { transform: "none", opacity: 1 }] });
      if (l.jos) return; // sub cuvânt nu plouă pe el
      ploua(U, l.x, l.y + h * 0.32, w * 0.66, { t: 520, cat: 1150, des: 3, m: [4.5, 7] });
      U.desen(BALTA, { x: S.x, y: Math.min(U.H - 12, balonul(U).jos + 4 * f), px: Math.min(S.a * 2, 150 * f), t: 700, cat: 700, cadre: [{ transform: "scale(0,.2)", opacity: 0 }, { transform: "scale(.6,.7)", opacity: 1, offset: 0.3 }, { transform: "none", opacity: 1 }] });
      if (v.tunet) U.blit("#fff", 0.18, 120, 820);
    },
    sunet(F, { v }) { F.fasait(40, 900, 300, 500, 0.06, 0.6); F.fasait(520, 2600, 2400, 1150, 0.045, 0.4); F.stropi(560, 10, 0.06); F.stropi(1000, 10, 0.05); if (v.tunet) F.bubuit(820, 0.065, 900); F.nota(300, "voci", "A3", 600, 0.05); },
  },

  /* Vaza de pe cuvânt se clatină tot mai tare, cade și se sparge. */
  vaza: {
    tarie: 0.75,
    cat: 2000,
    alege: (z) => ({ c: unul(z, [["#2f9bff", "#ffe34d"], ["#ff5a94", "#fff"], ["#19c9c0", "#ff9d1f"], ["#8b5cff", "#ffe34d"]]), s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 62 * f, h = w * 104 / 70, l = peCuvant(U, w, h, { dx: v.s * S.a * 0.55, adanc: 0.06 }), jos = podea(U, l.y, h);
      trist(U, unul(U.zar, ["bula", "pata"]), unul(U.zar, ["gri", "roz", "crem"]), "bland", "");
      const d = U.desen(VAZA(...v.c), { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 });
      d.style.transformOrigin = "50% 100%";
      d.animate([0, 7, -6, 11, -9, 16, -12, 22].map((u, i) => ({ transform: `rotate(${u * v.s}deg)`, offset: i / 7 })), { duration: 620, delay: 260, fill: "forwards", easing: "ease-in-out" });
      U.drum(d, [[0, 0, 22 * v.s], [v.s * w * 0.5, -h * 0.1, 50 * v.s, 1, 0.25], [v.s * w * 1.1, jos * 0.5, 120 * v.s, 1, 0.6], [v.s * w * 1.3, jos, 170 * v.s, 1, 1]], { cat: 380, t: 880, usor: "ease-in", fill: "forwards" });
      d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: 1260, fill: "forwards" });
      cioburi(U, l.x + v.s * w * 1.3, l.y + jos, { n: 6, c: v.c, m: 22, t: 1260, sus: 0.8 });
      U.aici(l.x + v.s * w * 1.3, l.y + jos, w * 0.3, 6).fum(4, { t: 1260, m: [8, 14], c: ["#f3eee4", "#e0d8c8"] });
      U.zguduie(3, 1260, 260);
    },
    sunet(F, { v }) { [300, 430, 560, 690, 800].forEach((t, i) => F.lemn(t, 700 + i * 60, 0.12 + i * 0.04)); F.fasait(880, 2200, 600, 380, 0.12); F.sticla(1260, 0.34); F.toba(1262, 0.3); },
  },

  /* Un ou cade de sus pe cuvânt: pleosc! Rămâne un ochi de ou, iar cojile sar. */
  ou: {
    tarie: 1.38,
    cat: 1750,
    alege: (z) => ({ dx: intre(z, -0.5, 0.5), u: intre(z, -20, 20) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 40 * f, x = S.x + (v.dx < 0 ? -1 : 1) * S.a * (0.55 + 0.35 * Math.abs(v.dx)), y = balonul(U).sus + S.b * 0.5;
      trist(U, unul(U.zar, ["bula", "nor"]), unul(U.zar, ["galben", "crem", "gri"]), "bland", "");
      const ou = U.desen(OU, { x, y, px: w, cat: 520, usor: "cubic-bezier(.5,0,1,.6)", cadre: [{ transform: `translateY(${-y - w}px) rotate(${v.u}deg)`, opacity: 1 }, { transform: `rotate(${v.u * 0.3}deg)`, opacity: 1 }] });
      ou.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: 520, fill: "forwards" });
      U.desen(OCHIURI, { x, y, px: w * 2.4, t: 520, cat: 360, usor: "cubic-bezier(.2,1.4,.4,1)", cadre: [{ transform: `scale(.3,.15) rotate(${v.u}deg)`, opacity: 1 }, { transform: `scale(1.12,.9) rotate(${v.u}deg)`, opacity: 1, offset: 0.6 }, { transform: `rotate(${v.u}deg)`, opacity: 1 }] });
      for (const s of [-1, 1]) { const c = U.desen(COAJA, { x, y, px: w * 0.8, t: 520, cat: 1, cadre: BRUSC, pana: 1300 }); U.drum(c, U.aruncare(0, 0, s * 90 * f, 60 * f, 70 * f, { n: 12, rot: s * 540 }), { cat: 700, t: 520 }); }
      U.stropi(12, { x, y, t: 520, c: ["#ffc21a", "#fffdf6"], m: [3, 6], v: [160, 380] });
      U.drum(S.misca, [[0, 0], [0, 5 * f, 0, 1, 0.3], [0, 0, 0, 1, 1]], { cat: 260, t: 520, add: true });
    },
    sunet(F) { F.glis(0, 1800, 500, 500, 0.07, "sine"); F.toba(520, 0.25); F.fasait(522, 900, 3200, 240, 0.3, 0.6); F.stropi(560, 7, 0.12); F.clic(530, 0.2, 2200); },
  },

  /* Înghețata: cupa de sus alunecă de pe cornet și cade lângă cuvânt; rămâne o pată. */
  inghetata: {
    tarie: 1.6,
    cat: 1850,
    alege: (z) => ({ c: unul(z, ["#ff8fb3", "#a6f5e6", "#fff1a6", "#c3a6ff", "#8a5a2a"]), s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 60 * f, h = w * 90 / 70, l = langa(U, w, h * 1.5, { vrea: v.s, dy: S.b * 0.1 }), cx = l.x, cy = l.y + h * 0.25, sx = cx, sy = cy - h * 0.62;
      trist(U, unul(U.zar, ["bula", "pata"]), unul(U.zar, ["roz", "crem", "gheata"]), "bland", "curg");
      U.desen(CORNET, { x: cx, y: cy, px: w, cadre: POC, cat: 260 });
      const cupa = U.desen(CUPA(v.c), { x: sx, y: sy, px: w * 0.86, cadre: POC, cat: 260 });
      cupa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: 1220, fill: "forwards" });
      cupa.style.transformOrigin = "50% 100%";
      const jos = podea(U, sy, w * 0.6), dx = -l.s * w * 0.4;
      U.drum(cupa, [[0, 0, 0], [l.s * 4, -2, 8 * l.s, 1, 0.3], [-l.s * 3, 0, -6 * l.s, 1, 0.5], [l.s * 8, -3, 18 * l.s, 1, 0.75], [l.s * w * 0.5, h * 0.2, 60 * l.s, 1, 1]], { cat: 620, t: 300, usor: "ease-in-out", fill: "forwards" });
      U.drum(cupa, [[l.s * w * 0.5, h * 0.2, 60 * l.s], [l.s * w * 0.8 + dx * 0, jos, 140 * l.s, 1]], { cat: 300, t: 920, usor: "ease-in", fill: "forwards" });
      U.desen(PATA(v.c), { x: sx + l.s * w * 0.8, y: sy + jos + w * 0.1, px: w * 1.3, t: 1220, cat: 300, usor: "cubic-bezier(.2,1.4,.4,1)", cadre: [{ transform: "scale(.2,.1)", opacity: 1 }, { transform: "none", opacity: 1 }] });
      U.stropi(8, { x: sx + l.s * w * 0.8, y: sy + jos, t: 1220, c: [v.c, "#fff"], m: [3, 6], v: [120, 300] });
    },
    sunet(F) { F.scartait(320, 520, 0.05, 520); F.fasait(920, 1400, 500, 300, 0.1); F.toba(1220, 0.22); F.fasait(1222, 700, 2600, 260, 0.22, 0.6); F.nota(1300, "xilofon", "C4", 300, 0.12); },
  },

  /* Balonul legat de cuvânt scapă și pleacă în sus, legănându-se, până iese din ecran. */
  balon: {
    tarie: 1.93,
    cat: 2000,
    alege: (z) => ({ c: unul(z, ["#ff4b4b", "#ff5a94", "#2f9bff", "#ffc21a", "#8b5cff", "#3ccc5c"]), s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 50 * f, h = w * 160 / 60, x = S.x + v.s * S.a * 0.85, y = Math.max(h / 2 + 4, S.y - S.b - h * 0.42);
      trist(U, unul(U.zar, ["bula", "nor"]), unul(U.zar, ["gri", "roz", "albastru"]), "bland", "");
      const b = U.desen(BALON(v.c), { x, y, px: w, cadre: POC, cat: 280 });
      b.style.transformOrigin = "50% 40%";
      b.animate(LEGANA(6, 4, 0.8), { duration: 700, delay: 280 });
      const sus = y + h, puncte = Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [Math.sin(k * 7) * 26 * f * k, -sus * k * k * 0.9 - sus * k * 0.2, Math.sin(k * 7 + 1) * 12, 1]; });
      U.drum(b, puncte, { cat: 1150, t: 820, usor: "ease-in" });
    },
    sunet(F) { F.clic(800, 0.16, 1800); F.glis(820, 500, 900, 1000, 0.04, "sine"); F.sir(1000, "xilofon", "E5 C5 A4", 220, 600, 0.13); },
  },

  /* Becul pâlpâie, bâzâie și se arde: pff! Rămâne o dâră de fum. */
  becars: {
    tarie: 2.11,
    cat: 1750,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1, ori: 3 + Math.floor(z() * 2) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 58 * f, h = w * 1.32, l = deasupra(U, w, h, { dx: v.s * S.a * 0.3 });
      U.balon(unul(U.zar, ["bula", "nor"]), "gri", "palpaie", "", "cade");
      const d = U.desen(BEC, { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 }), sticla = d.querySelector(".sticla"), T = [];
      d.animate([{ filter: "drop-shadow(0 0 10px #ffe34d)" }, { filter: "drop-shadow(0 0 2px #ffe34d)" }], { duration: 120, delay: 260, iterations: v.ori, direction: "alternate" });
      for (let i = 0; i < v.ori; i++) T.push({ fill: "#fff6b0", offset: i / v.ori }, { fill: "#d8d2b0", offset: (i + 0.5) / v.ori });
      sticla.animate([...T, { fill: "#9c96ac" }].map((c) => ({ ...c, easing: "steps(1, end)" })), { duration: 120 * v.ori * 2, delay: 300, fill: "forwards" });
      const ars = 300 + 240 * v.ori;
      d.animate([{ filter: "none" }, { filter: "grayscale(.6) brightness(.8)" }], { duration: 200, delay: ars, fill: "forwards" });
      d.querySelector(".crapat").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: ars, fill: "forwards" });
      U.aici(l.x, l.y - h * 0.42, 3, 3).fum(4, { t: ars, c: ["#b8b2c8", "#d9d4e4"], m: [6, 11], v: [40, 110], u: [-2.2, -0.9] });
    },
    sunet(F, { v }) { const ars = 300 + 240 * v.ori; F.bazait(260, ars - 260, 0.05); for (let i = 0; i < v.ori; i++) F.clic(300 + i * 240, 0.12, 2600); F.fasait(ars, 3400, 600, 320, 0.14, 0.8); F.poc(ars, 0.12, 300); },
  },

  /* Bateria se golește liniuță cu liniuță, se face roșie și clipește. */
  baterie: {
    tarie: 4.79,
    cat: 2000,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 100 * f, h = w * 60 / 124, l = deasupra(U, w, h, { dx: v.s * S.a * 0.25 });
      U.balon(unul(U.zar, ["bula", "hex"]), unul(U.zar, ["gri", "rosu"]), "bland", "", "cade");
      const d = U.desen(BATERIE, { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 });
      for (let i = 4; i >= 1; i--) d.querySelector(`.b${i}`).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 80, delay: 300 + (4 - i) * 190, fill: "forwards" });
      const b0 = d.querySelector(".b0");
      b0.animate([{ fill: "#3ccc5c" }, { fill: "#ffc21a", offset: 0.4 }, { fill: "#ff4b4b" }], { duration: 760, delay: 300, fill: "forwards" });
      b0.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 260, delay: 1080, iterations: 3 });
      d.animate(TREMUR(2, 6), { duration: 260, delay: 1080 });
    },
    sunet(F) { [880, 740, 620, 520].forEach((f, i) => F.bip(300 + i * 190, f, 90, 0.06)); [0, 1, 2].forEach((i) => F.bip(1080 + i * 260, 220, 120, 0.08)); },
  },

  /* Creionul subliniază cuvântul și i se rupe mina: trosc! */
  creion: {
    tarie: 1.88,
    cat: 1750,
    alege: (z) => ({ c: unul(z, ["#ffc21a", "#2f9bff", "#ff5a94", "#3ccc5c"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 118 * f, y = S.y + S.b + 5 * f, x0 = S.x - S.a * 1.0, x1 = S.x + S.a * 0.7; // chiar sub litere, peste balon
      U.balon(unul(U.zar, ["bula", "nor"]), unul(U.zar, ["gri", "hartie"]), "bland", "", "cade");
      const lungime = x1 - x0, linie = U.desen(`<svg viewBox="0 0 ${lungime.toFixed(0)} 20"><path d="M2 10c${(lungime * 0.2).toFixed(0)}-8 ${(lungime * 0.4).toFixed(0)} 8 ${(lungime * 0.6).toFixed(0)} 0s${(lungime * 0.3).toFixed(0)}-6 ${(lungime * 0.38).toFixed(0)} 2" fill="none" stroke="${TUS}" stroke-width="5" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>`, { x: x0 + lungime / 2, y, px: lungime });
      linie.querySelector("path").animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 560, delay: 200, fill: "forwards" });
      const c = U.desen(CREION(v.c), { x: x0 + w / 2 - w * 0.05, y, px: w, cadre: APARE, cat: 180 });
      c.style.transformOrigin = "5% 50%"; // vârful minei stă pe linie
      U.drum(c, [[0, 0, -30], [lungime * 0.3, -6 * f, -26, 1, 0.25], [lungime * 0.6, 4 * f, -32, 1, 0.5], [lungime * 0.85, -4 * f, -27, 1, 0.75], [lungime, 0, -30, 1, 1]], { cat: 560, t: 200, fill: "forwards" });
      U.drum(c, [[lungime, 0, -30], [lungime + 14 * f, -8 * f, -42, 1, 0.3], [lungime + 6 * f, -4 * f, -34, 1, 1]], { cat: 300, t: 760, fill: "forwards" });
      c.querySelector(".mina").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: 760, fill: "forwards" });
      const m = U.desen(MINA, { x: x1, y, px: 12 * f, t: 760, cat: 1, cadre: BRUSC, pana: 1500 });
      U.drum(m, U.aruncare(0, 0, 60 * f, 40 * f, 50 * f, { n: 10, rot: 720 }), { cat: 600, t: 760 });
      U.aici(x1, y, 6, 6).arunca("linie", 6, { c: TUS, v: [120, 260], m: [2, 3], t: 760, viata: [0.25, 0.4] });
    },
    sunet(F) { F.hartie(200, 560, 0.1); F.lemn(760, 1500, 0.32); F.clic(760, 0.3, 4200); F.boing(800, 0.06, 300, 220); },
  },

  /* Trombonul trist: wah, wah, wah, waaah. La fiecare notă, culisa iese mai mult și cuvântul se lasă. */
  trombon: {
    tarie: 0.89,
    cat: 2100,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 150 * f, h = w * 84 / 190, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.2 });
      U.balon(unul(U.zar, ["bula", "nor", "pata"]), unul(U.zar, ["gri", "mov", "ploaie"]), "bland", "", "cade");
      const d = U.desen(TROMBON, { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 });
      const dr = !(l.s > 0 && !l.sus); // pâlnia spre cuvânt: la dreapta lui, desenul se întoarce
      if (!dr) d.firstChild.style.transform = "scaleX(-1)";
      const T = [300, 560, 820, 1080], cul = d.querySelector(".culisa");
      cul.animate([{ transform: "none" }, ...T.map((t, i) => ({ transform: `translateX(${-10 - i * 9}px)`, offset: (t - 300 + 120) / 1500 })), { transform: "translateX(-46px)" }], { duration: 1500, delay: 300, fill: "forwards", easing: "ease-out" });
      d.style.transformOrigin = dr ? "30% 50%" : "70% 50%"; // pâlnia se lasă în jos, notă cu notă
      const u = dr ? 1 : -1;
      d.animate([{ transform: "none" }, { transform: `rotate(${4 * u}deg)` }, { transform: `rotate(${9 * u}deg)` }, { transform: `rotate(${14 * u}deg)` }, { transform: `rotate(${18 * u}deg) translateY(4px)` }], { duration: 1500, delay: 300, fill: "forwards", easing: "steps(4, end)" });
      T.forEach((t) => U.drum(S.misca, [[0, 0], [0, 2.6 * f, 0, 1, 0.4], [0, 2 * f, 0, 1, 1]], { cat: 260, t, add: true, fill: "forwards" })); // se lasă câte puțin, la fiecare notă
      U.aici(l.x + (dr ? 1 : -1) * w * 0.45, l.y, 6, 6).note(4, { t: 360, c: ["#8b5cff", "#1a1033"], v: [60, 140] });
    },
    sunet(F) { F.nota(300, "alama", "A#3", 250, 0.2); F.nota(560, "alama", "A3", 250, 0.2); F.nota(820, "alama", "G#3", 250, 0.2); F.nota(1080, "alama", "G3", 900, 0.2); F.glis(1100, 196, 186, 800, 0.03, "sine"); },
  },

  /* Liniște: se întunecă puțin, un greiere cântă pe cuvânt, iar un ghemotoc de scaieți trece prin scenă. */
  greieri: {
    tarie: 6.76,
    cat: 2000,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 78 * f, l = peCuvant(U, w, w * 0.66, { dx: v.s * S.a * 0.4, adanc: 0.1 });
      U.umbra("#0c0626", 0.32, 1800, 0);
      U.balon(unul(U.zar, ["bula", "nor"]), "noapte", "bland", "", "cade");
      const g = U.desen(GREIER, { x: l.x, y: l.y, px: w, cadre: APARE, cat: 300, t: 200 });
      if (v.s < 0) g.firstChild.style.transform = "scaleX(-1)";
      g.querySelector(".aripa").animate([{ transform: "none" }, { transform: "rotate(-8deg)" }, { transform: "none" }], { duration: 120, delay: 420, iterations: 8 });
      [460, 1060].forEach((t) => U.scris("cri-cri", { x: l.x + v.s * w * 0.75, y: l.y - w * 0.5, m: 24, t, cat: 260, pana: t + 520, cadre: APARE }));
      const r = U.desen(ROSTOGOL, { x: U.W / 2, y: Math.min(U.H - 40 * f, balonul(U).jos + 26 * f), px: 62 * f });
      U.drum(r, [[-v.s * U.W * 0.6, 0, 0], [0, -14 * f, v.s * 360, 1, 0.5], [v.s * U.W * 0.6, 0, v.s * 720]], { cat: 1700, t: 200 });
    },
    sunet(F) { F.greier(420, 3, 0.06); F.greier(1020, 3, 0.05); F.vant(200, 1600, 0.06, 250, 700); },
  },

  /* O coajă de banană vine sub cuvânt, iar cuvântul alunecă pe ea. */
  banana: {
    tarie: 1.57,
    cat: 1700,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 76 * f, y = Math.min(U.H - 20 * f, balonul(U).jos - 4 * f);
      U.balon(unul(U.zar, ["bula", "nor"]), unul(U.zar, ["galben", "gri", "crem"]), "bland", "", "cade");
      const b = U.desen(BANANA, { x: S.x, y, px: w });
      U.drum(b, [[-v.s * (S.a + 160 * f), 0, -v.s * 300], [0, 0, 0, 1, 0.8], [0, 0, 0]], { cat: 420, t: 80, usor: "ease-out" });
      U.drum(S.misca, [[0, 0, 0], [v.s * 22 * f, -6 * f, v.s * 8, 1, 0.25], [v.s * 40 * f, -20 * f, -v.s * 16, 1, 0.5], [v.s * 30 * f, 8 * f, v.s * 9, 1, 0.75], [v.s * 24 * f, 4 * f, v.s * 6, 1, 1]], { cat: 600, t: 520, add: true, fill: "forwards", usor: "ease-out" });
      U.drum(b, [[0, 0, 0], [-v.s * 70 * f, 2 * f, -v.s * 200, 1]], { cat: 500, t: 520, usor: "ease-out", fill: "forwards" });
      U.stele(5, { t: 980, x: S.x + v.s * 24 * f, y: S.y - S.b, v: [80, 180], m: [6, 10] });
    },
    sunet(F) { F.fasait(100, 600, 1200, 300, 0.06); F.glis(520, 500, 1500, 240, 0.14); F.glis(760, 1500, 300, 220, 0.12); F.toba(980, 0.26); F.boing(990, 0.12, 140, 360); },
  },

  /* Un turn de cuburi pe cuvânt se clatină și se prăbușește, cub cu cub. */
  cuburi: {
    tarie: 1.46,
    cat: 1900,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1, n: 4 + Math.floor(z() * 2) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), m = 34 * f, n = v.n, l = peCuvant(U, m, m * n, { dx: v.s * S.a * 0.4, adanc: 0 }), litere = "ABCDEF", cul = ["#ff5a94", "#ffe34d", "#2f9bff", "#3ccc5c", "#ff9d1f", "#8b5cff"];
      U.balon(unul(U.zar, ["bula", "hex"]), unul(U.zar, ["gri", "crem", "albastru"]), "bland", "", "cade");
      const jos = l.y + (m * n) / 2;
      for (let i = 0; i < n; i++) {
        const y = jos - m * (i + 0.5), c = U.desen(CUB(cul[i % 6], litere[i]), { x: l.x + (i % 2 ? 1.5 : -1.5) * f, y, px: m, t: i * 70, cat: 220, cadre: [{ transform: `translateY(${-60 * f}px)`, opacity: 0 }, { transform: "none", opacity: 1 }] });
        const sus = i / (n - 1), dx = v.s * (20 + 70 * sus + 20 * U.zar()) * f, dy = podea(U, y, m) + m * 0.2;
        U.drum(c, [[0, 0, 0], [v.s * 3 * sus, 0, v.s * 6 * sus, 1, 0.4], [-v.s * 2 * sus, 0, -v.s * 4 * sus, 1, 0.7], [v.s * 5 * sus, 0, v.s * 10 * sus, 1, 1]], { cat: 420, t: 420, fill: "forwards" });
        U.drum(c, U.aruncare(v.s * 5 * sus, 0, dx, dy, 20 * f * sus, { n: 10, rot: v.s * (90 + 200 * sus) }), { cat: 420 + 60 * sus, t: 860 + (n - 1 - i) * 40, usor: "ease-in", fill: "forwards" });
      }
      U.zguduie(3, 1300, 240);
    },
    sunet(F, { v }) { for (let i = 0; i < v.n; i++) F.lemn(i * 70 + 200, 900 + i * 50, 0.15); F.scartait(440, 380, 0.04, 260); for (let i = 0; i < v.n; i++) F.lemn(1250 + i * 60, 400 + i * 80, 0.2); F.toba(1300, 0.22); },
  },

  /* Avionul de hârtie face o buclă, apoi se înfige în jos și se face ghemotoc. */
  hartie: {
    tarie: 2.16,
    cat: 1900,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 84 * f, x = S.x + v.s * S.a * 0.7, y = Math.min(U.H - 20 * f, balonul(U).jos);
      U.balon(unul(U.zar, ["bula", "nor"]), unul(U.zar, ["hartie", "gri"]), "bland", "", "cade");
      const a = U.desen(AVION, { x, y, px: w });
      a.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: 1240, fill: "forwards" });
      if (v.s < 0) a.firstChild.style.transform = "scaleX(-1)";
      const R = 50 * f, p = [[-v.s * U.W * 0.55, -140 * f, -v.s * 8], [-v.s * 180 * f, -120 * f, -v.s * 6, 1, 0.3]];
      for (let i = 0; i <= 6; i++) { const u = (i / 6) * Math.PI * 2; p.push([-v.s * 60 * f + v.s * Math.sin(u) * R, -120 * f - R + Math.cos(u) * R, -v.s * (u * 57), 1, 0.3 + (i / 6) * 0.4]); }
      p.push([0, -40 * f, v.s * 60, 1, 0.88, "ease-in"], [0, 0, v.s * 80, 0.9, 1]);
      U.drum(a, p, { cat: 1240 });
      U.desen(GHEMOTOC, { x, y: y - 6 * f, px: 44 * f, t: 1240, cat: 260, cadre: POC });
      U.aici(x, y, 6, 4).fum(3, { t: 1240 });
    },
    sunet(F) { F.fasait(0, 500, 1400, 700, 0.06, 0.8); F.fasait(700, 1400, 300, 540, 0.08, 0.8); F.hartie(1240, 380, 0.2); F.toba(1240, 0.18); },
  },

  /* O bulă de săpun crește în jurul cuvântului, tremură și se sparge în stropi. */
  bula: {
    tarie: 2.13,
    cat: 1600,
    alege: (z) => ({ ori: z() < 0.5 }),
    scena(U) {
      const { S } = U, f = U.m(MARE), R = Math.max(S.a, S.b) * 2.4 + 40 * f;
      U.balon(unul(U.zar, ["bula", "nor"]), unul(U.zar, ["gheata", "roz", "turcoaz"]), "bland", "plutesc", "cade", { d: 760 });
      const b = U.desen(BULA(`b${Math.random().toString(36).slice(2, 7)}`), { x: S.x, y: S.y, px: R, pana: 760, cat: 700, usor: "ease-out", cadre: [{ transform: "scale(.1)", opacity: 0 }, { transform: "scale(.7)", opacity: 1, offset: 0.4 }, { transform: "scale(.95,1.04)", opacity: 1, offset: 0.7 }, { transform: "scale(1.03,.97)", opacity: 1, offset: 0.85 }, { transform: "none", opacity: 1 }] });
      U.drum(S.misca, [[0, 0], [0, -6 * f, 0, 1, 0.5], [0, 0, 0, 1, 1]], { cat: 700, add: true });
      U.stropi(18, { x: S.x, y: S.y, t: 760, c: ["#bfeaff", "#fff", "#ff9fc2"], m: [3, 6], v: [220, 420], imp: 2.4 });
      U.cerc(1, { c: "#bfeaff", r: 0.5, gros: 4, t: 760 });
    },
    sunet(F) { F.glis(0, 300, 700, 700, 0.03, "sine"); F.poc(760, 0.3, 900); F.stropi(780, 8, 0.1); },
  },

  // ---------- când a trecut timpul ----------

  /* Clepsidra se întoarce, iar nisipul se scurge până la ultimul fir. */
  clepsidra: {
    tarie: 4.51,
    timp: true,
    cat: 2000,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 62 * f, h = w * 110 / 70, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.2 });
      U.balon(unul(U.zar, ["bula", "nor"]), unul(U.zar, ["gri", "auriu", "crem"]), "bland", "", "cade");
      const d = U.desen(CLEPSIDRA, { x: l.x, y: l.y, px: w, cat: 420, usor: "ease-in-out", cadre: [{ transform: "rotate(180deg) scale(.6)", opacity: 0 }, { transform: "rotate(180deg)", opacity: 1, offset: 0.3 }, { transform: "rotate(0deg)", opacity: 1 }] });
      d.querySelector(".sus").animate([{ transform: "scaleY(.35)" }, { transform: "scaleY(0)" }], { duration: 900, delay: 420, fill: "both", easing: "ease-in" });
      d.querySelector(".jos").animate([{ transform: "scaleY(.75)" }, { transform: "none" }], { duration: 900, delay: 420, fill: "both", easing: "ease-in" });
      d.querySelector(".fir").animate([{ opacity: 1, strokeDashoffset: 0 }, { opacity: 1, strokeDashoffset: -14 }], { duration: 300, delay: 420, iterations: 3, fill: "both" });
      d.querySelector(".fir").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, delay: 1320, fill: "forwards" });
      d.animate(TREMUR(1.5, 5), { duration: 200, delay: 1340 });
    },
    sunet(F) { F.fasait(0, 600, 1400, 400, 0.06); F.fasait(420, 5200, 5200, 900, 0.035, 2); F.tic(1330, 1500, 0.14); F.nota(1380, "clopotel", "C6", 400, 0.06); },
  },

  /* Deșteptătorul sună, tremură și țopăie: timpul s-a terminat. */
  desteptator: {
    tarie: 2.17,
    timp: true,
    cat: 1800,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 82 * f, h = w * 120 / 110, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.1 });
      U.balon(unul(U.zar, ["zimti", "bula"]), unul(U.zar, ["rosu", "roz", "gri"]), "brusc", "tremura", "cade", { d: 160 });
      const d = U.desen(CEAS, { x: l.x, y: l.y, px: w, cadre: POC, cat: 200 });
      d.animate(Array.from({ length: 16 }, (_, i) => ({ transform: i === 15 ? "none" : `translate(${(i % 2 ? 3 : -3) * f}px,${(i % 4 < 2 ? -6 : 0) * f}px) rotate(${i % 2 ? 6 : -6}deg)` })), { duration: 1000, delay: 200 });
      U.aici(l.x, l.y - h * 0.3, w * 0.5, 6).arunca("linie", 10, { c: TUS, v: [140, 260], m: [2, 3.5], t: 220, u: [-2.8, -0.3], viata: [0.25, 0.4] });
    },
    sunet(F) { F.alarma(200, 1000, 0.16); F.toba(1220, 0.15); },
  },

  /* Trenul pleacă din gară fără cuvânt; scoate fum și fluieră, din ce în ce mai departe. */
  tren: {
    tarie: 0.95,
    timp: true,
    cat: 2100,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1, c: unul(z, ["#ff4b4b", "#3ccc5c", "#8b5cff"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 170 * f, h = w * 90 / 190, y = Math.min(U.H - h / 2 - 6, balonul(U).jos + h * 0.3), x = S.x + v.s * S.a * 0.4;
      U.balon(unul(U.zar, ["bula", "nor"]), unul(U.zar, ["gri", "albastru", "crem"]), "bland", "", "cade");
      const t = U.desen(TREN(v.c), { x, y, px: w, cadre: APARE, cat: 200 });
      if (v.s < 0) t.firstChild.style.transform = "scaleX(-1)";
      U.drum(t, [[0, 0], [-v.s * 4 * f, 0, 0, 1, 0.12], [v.s * U.W * 0.25, 0, 0, 1, 0.55, "ease-in"], [v.s * U.W * 0.9, 0, 0, 1, 1]], { cat: 1600, t: 260, usor: "ease-in" });
      for (let i = 0; i < 6; i++) U.cand(300 + i * 160, () => { const r = t.getBoundingClientRect(); U.aici(r.left + r.width * (v.s > 0 ? 0.53 : 0.47), r.top + r.height * 0.1, 4, 4).fum(2, { c: ["#fffdf3", "#e8e4f0"], m: [9, 16], v: [50, 120], u: [-2.4, -0.7] }); });
    },
    sunet(F) { F.nota(200, "fluier", "E6", 360, 0.1); F.nota(560, "fluier", "C6", 500, 0.1); for (let i = 0; i < 8; i++) F.toba(300 + i * (180 - i * 12), 0.08); F.motor(300, 40, 120, 1400, 0.06); },
  },
};
