// =========================================================
// SUBIECTELE IRONIEI: râd de întâmplare, nu de om. GPS-ul care recalculează, știrile de ultimă oră, eroarea
// 404, bara de încărcare oprită la 99%, prognoza meteo, VAR-ul, cartonașul, bara porții, jonglerul, joben
// cu rățușcă în loc de iepure, lupa, undița cu gheată, Edison la a treia încercare, discul zgâriat,
// sufleul, pâinea cu unt, pisica pe tastatură, dicționarul, robotul, semaforul, zen; iar când a trecut
// timpul: cucul și melcul. Cum se scrie un subiect: joc-mesaje-unelte.js.
// =========================================================
import { TUS, svg, unul, intre, la, id, POC, APARE, BRUSC, LEGANA, TREMUR, langa, deasupra, pe, peCuvant, podea, balonul, stea } from "./joc-mesaje-unelte.js";

/* Cuvântul ironiei e mic (ca al supărării): desenele din jur trebuie să se vadă bine. */
const MARE = 1.8;
/* Un text scris în SVG, cu litere de bandă desenată. */
const txt = (x, y, m, c, s, { a = "middle", gros = m / 9, cls = "" } = {}) => `<text${cls ? ` class="${cls}"` : ""} x="${x}" y="${y}" font-family="Bangers, Arial Black, sans-serif" font-size="${m}" text-anchor="${a}" fill="${c}" stroke="${TUS}" stroke-width="${gros.toFixed(1)}" paint-order="stroke">${s}</text>`;
/* Balonul ironiei: forme și culori mai jucăușe decât ale supărării. */
const ironic = (U, intra = "bland", litere = "", o = {}) => U.balon(unul(U.zar, ["bula", "nor", "hex", "romb"]), unul(U.zar, ["mov", "turcoaz", "albastru", "crem", "hartie"]), intra, litere, "cade", o);

// ---------- desenele ----------
const GPS = svg("0 0 120 156", `<rect x="4" y="4" width="112" height="148" rx="16" fill="#2b2440"/><rect x="12" y="18" width="96" height="112" rx="6" fill="#dff5d0" stroke-width="3"/><path d="M12 52h96M12 92h96M40 18v112M78 18v112" stroke="#fff" stroke-width="8"/><path class="drum" d="M40 124V92h38V52" stroke="#2f9bff" stroke-width="6" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path class="intors" d="M78 52V36a10 10 0 0 0-20 0v18" stroke="#ff4b4b" stroke-width="5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path class="sageata" d="M51 47l7 10 7-10" stroke="#ff4b4b" stroke-width="5" opacity="0"/><circle cx="40" cy="124" r="6" fill="#2f9bff" stroke-width="3"/><circle cx="60" cy="141" r="5" fill="#4a4262" stroke="none"/>`);
const STIRI = (g, t) => svg("0 0 380 64", `<rect x="4" y="14" width="372" height="40" rx="6" fill="#fffdf3"/><g clip-path="url(#${g})"><g class="rul">${txt(0, 42, 22, "#1a1033", t, { a: "start", gros: 0 })}</g></g><rect x="4" y="8" width="120" height="52" rx="6" fill="#e0303c"/>${txt(64, 43, 24, "#fff", "ULTIMA ORĂ")}<circle class="live" cx="116" cy="16" r="7" fill="#fff" stroke-width="3"/>`, `<clipPath id="${g}"><rect x="126" y="14" width="248" height="40"/></clipPath>`);
const EROARE = svg("0 0 160 120", `<rect x="4" y="4" width="152" height="112" rx="10" fill="#fffdf3"/><path d="M4 26h152" stroke-width="4"/><path d="M4 26V14a10 10 0 0 1 10-10h132a10 10 0 0 1 10 10v12z" fill="#cfc9dd"/><circle cx="18" cy="15" r="4.5" fill="#ff5f57" stroke-width="2"/><circle cx="32" cy="15" r="4.5" fill="#febc2e" stroke-width="2"/><circle cx="46" cy="15" r="4.5" fill="#28c840" stroke-width="2"/>${txt(80, 76, 44, "#ff4b4b", "404")}<path d="M22 100h30" stroke-width="4"/><rect x="50" y="92" width="16" height="16" rx="3" fill="#cfc9dd" stroke-width="3"/><path d="M66 96h6M66 104h6" stroke-width="3"/><rect class="priza" x="92" y="90" width="20" height="20" rx="4" fill="#cfc9dd" stroke-width="3"/><path d="M98 97v6M106 97v6" stroke-width="3"/><path d="M112 100h26" stroke-width="4"/><path class="scanteie" d="M78 92l4 6-5 2 4 7" stroke="#ffc21a" stroke-width="3" opacity="0"/>`);
const INCARCA = svg("0 0 220 44", `<rect x="4" y="6" width="212" height="32" rx="16" fill="#2b2440"/><rect class="plin tb-st" x="10" y="12" width="200" height="20" rx="10" fill="#3ccc5c" stroke="none"/><path d="M18 16h60" stroke="#fff" stroke-width="3" opacity=".45"/>`);
const SOARE = svg("0 0 100 100", `<g class="raze tb">${Array.from({ length: 10 }, (_, i) => { const u = (i * 36 * Math.PI) / 180; return `<path d="M${(50 + Math.cos(u) * 34).toFixed(1)} ${(50 + Math.sin(u) * 34).toFixed(1)}L${(50 + Math.cos(u) * 47).toFixed(1)} ${(50 + Math.sin(u) * 47).toFixed(1)}" stroke="#ffb800" stroke-width="6"/>`; }).join("")}</g><circle cx="50" cy="50" r="26" fill="#ffe34d"/><path d="M38 52q12 10 24 0" stroke-width="3.5"/><circle cx="41" cy="44" r="3" fill="${TUS}" stroke="none"/><circle cx="59" cy="44" r="3" fill="${TUS}" stroke="none"/>`);
const NORISOR = svg("0 0 130 80", `<path d="M30 72c-15 0-26-9-26-22 0-12 9-21 21-21 3-14 15-23 30-23 13 0 24 8 28 19 3-1 6-1 9-1 14 0 25 11 25 24S106 72 92 72z" fill="#fffdf3"/><path d="M24 44c2-7 7-11 14-12" stroke="#d9e8f5" stroke-width="4"/>`);
const TV = svg("0 0 120 96", `<path d="M44 6l16 14 16-14" stroke-width="4"/><rect x="4" y="20" width="112" height="70" rx="10" fill="#2b2440"/><rect x="12" y="28" width="96" height="54" rx="5" fill="#1d6fd6" stroke-width="3"/>${txt(60, 66, 30, "#fff", "VAR")}<circle class="rec" cx="96" cy="38" r="5" fill="#ff4b4b" stroke="none"/>`);
const CARTONAS = (c) => svg("0 0 90 130", `<rect x="18" y="4" width="56" height="78" rx="6" fill="${c}" transform="rotate(8 46 43)"/><path d="M28 18c4-4 10-6 16-6" stroke="#fff" stroke-width="4" opacity=".6" transform="rotate(8 46 43)"/><path d="M34 84c-6-10-2-22 8-24l20-2c8 0 12 6 10 12l-2 16c-2 10-8 16-18 16H48c-8 0-12-6-14-18z" fill="#fff"/><path d="M42 62v-8a5 5 0 0 1 10 0v6M52 60v-10a5 5 0 0 1 10 0v10" fill="#fff"/><path d="M40 102h32v24H40z" fill="#ff5a94"/>`);
const STALP = svg("0 0 60 170", `<path d="M14 166V20h46" stroke-width="16"/><path d="M14 166V20h46" stroke="#fff" stroke-width="9"/><path d="M60 20v40M44 20l16 16" stroke="#cfd8e8" stroke-width="2.5"/>`);
const MINGE = svg("0 0 60 60", `<circle cx="30" cy="30" r="26" fill="#fff"/><path d="M30 18l10 7-4 12H24l-4-12z" fill="${TUS}" stroke-width="2"/><path d="M30 18V5M40 25l12-4M36 37l7 11M24 37l-7 11M20 25 8 21" stroke-width="2.5"/>`);
const JOBEN = svg("0 0 110 100", `<ellipse cx="55" cy="88" rx="50" ry="9" fill="#2b2440"/><path d="M22 86V22c0-8 66-8 66 0v64z" fill="#2b2440"/><path d="M22 60c10 4 56 4 66 0v12c-10 4-56 4-66 0z" fill="#e0303c"/><ellipse cx="55" cy="22" rx="33" ry="7" fill="#3d3456"/><path d="M30 30v40" stroke="#4a4262" stroke-width="4"/>`);
const BAGHETA = svg("0 0 100 20", `<rect x="4" y="6" width="92" height="9" rx="4" fill="#2b2440"/><rect x="74" y="6" width="22" height="9" rx="4" fill="#fff"/>`);
const RATA = svg("0 0 80 70", `<path d="M14 44c0-14 14-20 28-16 0-14 10-22 20-20 10 2 12 14 6 22 10 2 10 18-2 24-10 6-30 8-40 4S14 52 14 44z" fill="#ffd23f"/><path d="M68 26l10 2-8 6z" fill="#ff9d1f" stroke-width="3"/><circle cx="58" cy="20" r="3.5" fill="${TUS}" stroke="none"/><path d="M24 44c6 6 18 6 24 0" stroke-width="3"/>`);
const LUPA = svg("0 0 120 120", `<path d="M78 78l32 32" stroke-width="16"/><path d="M78 78l32 32" stroke="#8a5a2a" stroke-width="9"/><circle cx="48" cy="48" r="38" fill="#e6f7ff" fill-opacity=".35" stroke-width="9"/><circle cx="48" cy="48" r="38" stroke="#cfc9dd" stroke-width="4"/><path d="M28 34c4-8 12-13 21-13" stroke="#fff" stroke-width="5"/><g class="semn" opacity="0">${txt(48, 66, 50, "#ff5a94", "?")}</g>`);
const GHEATA = svg("0 0 70 64", `<path d="M14 4h26v30l22 8c6 2 6 14 0 16H8c-4 0-6-4-6-8V12c0-4 4-8 12-8z" fill="#8a5a2a"/><path d="M2 50h60" stroke-width="4"/><path d="M20 12h14M20 20h14" stroke="#e8c79a" stroke-width="3"/><path d="M58 42c4-6 10-6 10 0" stroke="#8fd0ff" stroke-width="3"/>`);
const PLUTA = svg("0 0 30 40", `<path d="M15 2v8" stroke-width="3"/><path d="M15 10c7 0 11 5 11 11H4c0-6 4-11 11-11z" fill="#ff4b4b"/><path d="M4 21c0 7 5 12 11 12s11-5 11-12z" fill="#fff"/>`);
const BEC = svg("0 0 100 132", `<g class="lumina" opacity="0">${Array.from({ length: 8 }, (_, i) => { const u = ((i * 45 - 90) * Math.PI) / 180; return `<path d="M${(50 + Math.cos(u) * 52).toFixed(1)} ${(42 + Math.sin(u) * 52).toFixed(1)}L${(50 + Math.cos(u) * 64).toFixed(1)} ${(42 + Math.sin(u) * 64).toFixed(1)}" stroke="#ffc21a" stroke-width="6"/>`; }).join("")}</g><path class="sticla" d="M50 6C29 6 14 21 14 40c0 13 6 21 12 28 4 5 6 10 6 16h36c0-6 2-11 6-16 6-7 12-15 12-28C86 21 71 6 50 6z" fill="#e8e4f0"/><path d="M40 60c0-12 20-12 20 0-1 6-6 6-6 0s4-6 6 0M44 62v22M56 62v22" stroke-width="3"/><path d="M32 86h36v9H32zm2 9h32v9H34zm4 9h24l-5 9H43z" fill="#cfc9dd"/><path d="M27 36c1-9 8-16 17-18" stroke="#fff" stroke-width="5"/>`);
const CUC = svg("0 0 110 150", `<path d="M6 50 55 6l49 44z" fill="#8a5a2a"/><rect x="16" y="46" width="78" height="76" rx="4" fill="#c98b4a"/><path class="usa tb-st" d="M44 14h22v22H44z" fill="#6b4220" stroke-width="3"/><circle cx="55" cy="84" r="24" fill="#fffdf3"/><path d="M55 84V68M55 84l11 7" stroke-width="4"/><path d="M40 122v18M70 122v14" stroke-width="2.5"/><path d="M36 140l4 8 4-8zM66 136l4 8 4-8z" fill="#ffc21a" stroke-width="2"/>`);
const PASARE = svg("0 0 50 34", `<path d="M10 20c0-9 8-14 18-12 8-6 18-2 18 8 0 10-10 16-22 16-8 0-14-4-14-12z" fill="#ffe34d"/><path d="M44 12l6 3-6 3z" fill="#ff9d1f" stroke-width="2.5"/><circle cx="38" cy="12" r="2.5" fill="${TUS}" stroke="none"/><path d="M14 18 2 10l4 12z" fill="#ffd23f" stroke-width="2.5"/>`);
const DISC = svg("0 0 140 140", `<g class="disc tb"><circle cx="70" cy="70" r="64" fill="#1f1a2e"/><circle cx="70" cy="70" r="52" stroke="#3a3350" stroke-width="2"/><circle cx="70" cy="70" r="42" stroke="#3a3350" stroke-width="2"/><circle cx="70" cy="70" r="20" fill="#ff5a94" stroke-width="3"/><circle cx="70" cy="70" r="3.5" fill="${TUS}"/><path d="M24 50a50 50 0 0 1 22-24" stroke="#5a5274" stroke-width="4"/></g><path class="brat tb-sus" d="M128 10l-8 60-24 20" stroke="#cfc9dd" stroke-width="7"/><path d="M128 10l-8 60-24 20" stroke-width="2"/><circle cx="128" cy="10" r="7" fill="#cfc9dd" stroke-width="3"/>`);
const SUFLEU = svg("0 0 100 100", `<path class="cupa tb-jos" d="M18 60c0-26 14-44 32-44s32 18 32 44z" fill="#f0b45a"/><path d="M30 40c4-8 10-14 18-15" stroke="#ffe0a0" stroke-width="5"/><path d="M12 58h76l-6 36H18z" fill="#fffdf3"/><path d="M26 62v28M40 62v28M54 62v28M68 62v28" stroke="#e0d8c8" stroke-width="3"/>`);
const PAINE = svg("0 0 80 76", `<path d="M10 70V30C2 26 2 6 20 6h40c18 0 18 20 10 24v40z" fill="#e8a35c"/><path d="M18 64V32c-6-3-6-18 6-18h32c12 0 12 15 6 18v32z" fill="#ffe0a8" stroke="none"/><path class="unt" d="M26 30h28v20H26z" fill="#fff06b" stroke-width="3"/>`);
const LABA = svg("0 0 40 40", `<ellipse cx="20" cy="26" rx="10" ry="9" fill="#ff9fc2"/><circle cx="8" cy="14" r="4.5" fill="#ff9fc2"/><circle cx="16" cy="7" r="4.5" fill="#ff9fc2"/><circle cx="25" cy="7" r="4.5" fill="#ff9fc2"/><circle cx="33" cy="14" r="4.5" fill="#ff9fc2"/>`);
const CARTE = svg("0 0 150 110", `<path d="M75 14c-18-10-46-10-68-2v88c22-8 50-8 68 2z" fill="#fffdf3"/><path d="M75 14c18-10 46-10 68-2v88c-22-8-50-8-68 2z" fill="#fffdf3"/><path d="M75 14v88" stroke-width="4"/><path d="M18 30h44M18 42h40M18 54h46M18 66h36M88 30h44M88 42h40M88 54h46M88 66h38" stroke="#cfc9dd" stroke-width="4"/><path class="foaie tb-st" d="M75 14c18-10 46-10 68-2v88c-22-8-50-8-68 2z" fill="#fff6d8"/>`);
const ROBOT = svg("0 0 100 110", `<path d="M50 20V6" stroke-width="4"/><circle class="antena" cx="50" cy="6" r="6" fill="#ff4b4b" stroke-width="3"/><rect x="12" y="20" width="76" height="62" rx="14" fill="#cfd8e8"/><rect x="22" y="32" width="56" height="30" rx="8" fill="#2b2440" stroke-width="3"/><g class="ochi"><circle cx="38" cy="47" r="6" fill="#19c9c0" stroke="none"/><circle cx="62" cy="47" r="6" fill="#19c9c0" stroke="none"/></g><g class="intreb" opacity="0">${txt(38, 56, 22, "#ffe34d", "?")}${txt(62, 56, 22, "#ffe34d", "?")}</g><path d="M36 72h28" stroke-width="4"/><path d="M4 44v18M96 44v18" stroke-width="7"/><rect x="34" y="82" width="32" height="20" rx="4" fill="#9aa6c4"/>`);
const SEMAFOR = svg("0 0 60 150", `<rect x="8" y="4" width="44" height="122" rx="12" fill="#2b2440"/><circle class="r" cx="30" cy="26" r="13" fill="#4a2030" stroke-width="3"/><circle class="g" cx="30" cy="64" r="13" fill="#4a4020" stroke-width="3"/><circle class="v" cx="30" cy="102" r="13" fill="#3ccc5c" stroke-width="3"/><path d="M30 126v20" stroke-width="8"/>`);
const ENSO = (L) => `<svg viewBox="0 0 ${L.w.toFixed(0)} ${L.h.toFixed(0)}"><ellipse cx="${(L.w / 2).toFixed(0)}" cy="${(L.h / 2).toFixed(0)}" rx="${(L.w / 2 - 8).toFixed(0)}" ry="${(L.h / 2 - 8).toFixed(0)}" fill="none" stroke="#1a1033" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray=".93 1" stroke-dashoffset=".93"/></svg>`;
const LOTUS = svg("0 0 100 60", `<path d="M50 56C38 40 40 18 50 6c10 12 12 34 0 50z" fill="#ff9fc2"/><path d="M48 56C30 50 22 34 24 20c14 4 26 18 24 36zM52 56c18-6 26-22 24-36-14 4-26 18-24 36z" fill="#ffc2d8"/><path d="M46 56C28 58 12 50 6 38c14-4 30 4 40 18zM54 56c18 2 34-6 40-18-14-4-30 4-40 18z" fill="#ffe3ee"/>`);
const MELC = svg("0 0 100 70", `<path d="M6 62c10-6 20-8 34-8h50c6 0 8 8 2 8z" fill="#c3d9a0"/><circle cx="46" cy="34" r="24" fill="#ff9d1f"/><path d="M46 34m-14 0a14 14 0 1 1 14 14 8 8 0 1 1-8-8" stroke-width="4"/><path d="M76 56c0-14 4-22 10-26M86 30l-2-14M86 30l8-12" stroke-width="4"/><circle cx="84" cy="15" r="4" fill="${TUS}" stroke="none"/><circle cx="95" cy="16" r="4" fill="${TUS}" stroke="none"/>`);

// ---------- subiectele ----------
export const IRONIE_S = {
  /* GPS-ul: traseul albastru merge, apoi face o întoarcere în U; dedesubt clipește „Recalculez…”. */
  gps: {
    tarie: 2.43,
    cat: 2100,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 70 * f, h = w * 156 / 120, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.3 });
      ironic(U);
      const d = U.desen(GPS, { x: l.x, y: l.y, px: w, cadre: POC, cat: 280 });
      d.querySelector(".drum").animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 600, delay: 260, fill: "forwards", easing: "ease-in-out" });
      d.querySelector(".intors").animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 380, delay: 900, fill: "forwards", easing: "ease-in-out" });
      d.querySelector(".sageata").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: 1280, fill: "forwards" });
      d.animate(TREMUR(2.5, 6), { duration: 260, delay: 1280 });
      const r = U.scris("Recalculez…", { x: l.x, y: l.y + h / 2 + 16 * f, m: 28, cls: "stg-scris--ecran", t: 1000, cat: 200, cadre: APARE });
      r.style.setProperty("--c", "#2f9bff");
      r.animate([{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], { duration: 360, delay: 1200, iterations: 2 });
    },
    sunet(F) { F.bip(240, 1320, 70, 0.07); F.bip(380, 1320, 70, 0.07); F.glis(900, 700, 420, 380, 0.05, "triangle"); F.sir(1280, "biti", "E5 C5 G4", 110, 260, 0.09); },
  },

  /* Știrile: o bandă de televizor intră sub balon, iar textul ei curge. */
  stiri: {
    tarie: 1.05,
    cat: 2300,
    alege: (z) => ({ t: unul(z, ["Răspunsul bun a ieșit la plimbare. Revine imediat!", "Surse sigure: următorul răspuns iese bine!", "Experții analizează. Publicul rămâne optimist.", "S-a dat alarma: răspunsul bun e căutat peste tot."]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = Math.min(U.W - 16, 300 * f), y = Math.min(U.H - 30 * f, balonul(U).jos + 22 * f), x = la(S.x, w / 2 + 8, U.W - w / 2 - 8);
      ironic(U);
      const d = U.desen(STIRI(id(), v.t), { x, y, px: w, cat: 360, usor: "cubic-bezier(.2,.9,.3,1)", cadre: [{ transform: `translateX(${-U.W}px)`, opacity: 1 }, { transform: "none", opacity: 1 }] });
      d.querySelector(".rul").animate([{ transform: "translateX(132px)" }, { transform: `translateX(${Math.min(132, 368 - v.t.length * 10.2)}px)` }], { duration: 1600, delay: 550, fill: "both", easing: "ease-in-out" }); // curge numai cât nu încape
      d.querySelector(".live").animate([{ opacity: 1 }, { opacity: 0.2 }], { duration: 300, iterations: 6, direction: "alternate" });
    },
    sunet(F) { F.timpan(0, "D2", 0.3); F.sir(0, "sint", "D5 A4 D5 F#5 A5", 85, 380, 0.12); F.bip(620, 1760, 60, 0.04); },
  },

  /* Eroarea 404: o fereastră de browser cu „404”, ștecherul scos din priză, o scânteie. */
  eroare: {
    tarie: 3.98,
    cat: 1900,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 110 * f, h = w * 120 / 160, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.2 });
      ironic(U, "bland", "stricate");
      const d = U.desen(EROARE, { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 });
      d.animate([{ filter: "none", transform: "none" }, { filter: "hue-rotate(90deg) saturate(2)", transform: "translateX(-4px) skewX(-6deg)" }, { filter: "none", transform: "translateX(3px)" }, { filter: "hue-rotate(-60deg)", transform: "translateX(-2px) skewX(4deg)" }, { filter: "none", transform: "none" }], { duration: 300, delay: 600 });
      d.querySelector(".scanteie").animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 900 });
      d.querySelector(".priza").animate([{ transform: "none" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 160, delay: 900, iterations: 2 });
    },
    sunet(F) { F.bip(260, 440, 110, 0.08); F.bip(400, 330, 220, 0.08); F.zgariat(600, 0.1); F.clic(900, 0.16, 3800); F.clic(1100, 0.12, 3200); },
  },

  /* Bara de încărcare: urcă repede până la 99% și se oprește acolo, clipind. */
  incarcare: {
    tarie: 2.43,
    cat: 2200,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = Math.min(U.W - 20, 170 * f), h = w * 44 / 220, l = deasupra(U, w, h + 30 * f, { dx: v.s * S.a * 0.2 });
      ironic(U);
      const d = U.desen(INCARCA, { x: l.x, y: l.y + 12 * f, px: w, cadre: APARE, cat: 200 }), plin = d.querySelector(".plin");
      plin.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(.6)", offset: 0.35 }, { transform: "scaleX(.93)", offset: 0.7 }, { transform: "scaleX(.99)" }], { duration: 900, delay: 200, fill: "both", easing: "ease-out" });
      plin.animate([{ fill: "#3ccc5c" }, { fill: "#ffc21a" }], { duration: 300, delay: 1150, fill: "forwards" });
      plin.animate([{ opacity: 1 }, { opacity: 0.35 }], { duration: 220, delay: 1450, iterations: 4, direction: "alternate" });
      const n = U.scris("0%", { x: l.x, y: l.y - h / 2 - 6 * f, m: 30, cls: "stg-scris--ecran", cadre: APARE, cat: 200 });
      [[260, 12], [380, 37], [520, 64], [680, 85], [820, 93], [940, 97], [1040, 98], [1120, 99]].forEach(([t, p]) => U.cand(t, () => { n.textContent = `${p}%`; }));
      U.cand(1150, () => n.style.setProperty("--c", "#ffc21a"));
    },
    sunet(F) { [260, 380, 520, 680, 820, 940, 1040, 1120].forEach((t, i) => F.tic(t, 1400 + i * 120, 0.08)); F.lemn(1500, 300, 0.3); F.bip(1700, 220, 160, 0.05); },
  },

  /* Prognoza meteo: un nor acoperă soarele, apoi trece, iar soarele zâmbește. */
  meteo: {
    tarie: 0.9,
    cat: 2100,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1, grade: Math.round(intre(z, 18, 27)) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 78 * f, l = langa(U, w * 1.3, w, { vrea: v.s, dy: -S.b * 0.4 });
      ironic(U);
      const s = U.desen(SOARE, { x: l.x, y: l.y, px: w, cadre: POC, cat: 300 });
      s.querySelector(".raze").animate([{ transform: "rotate(0)" }, { transform: "rotate(90deg)" }], { duration: 2000, delay: 0 });
      s.animate([{ filter: "grayscale(.7) brightness(.85)" }, { filter: "grayscale(.7) brightness(.85)", offset: 0.4 }, { filter: "none" }], { duration: 1100, fill: "both" });
      const n = U.desen(NORISOR, { x: l.x - 8 * f, y: l.y + 8 * f, px: w * 1.05, cat: 380, t: 100, cadre: [{ transform: `translateX(${-l.s * 90 * f}px)`, opacity: 0 }, { transform: "none", opacity: 1 }] });
      U.drum(n, [[0, 0], [l.s * 70 * f, 6 * f, 0, 0.9]], { cat: 600, t: 900, usor: "ease-in-out", fill: "forwards" });
      U.scris(`${v.grade}°`, { x: l.x + w * 0.55, y: l.y - w * 0.45, m: 30, t: 1150, cadre: POC, cat: 260 });
      U.aici(l.x, l.y, w * 0.3, w * 0.3).sclipiri(6, { t: 1200, v: 0.7 });
    },
    sunet(F) { F.vant(0, 900, 0.07, 300, 900); F.harpa(1050, "C5", 10, 40, 0.1); F.nota(1350, "clopotel", "E7", 500, 0.06); },
  },

  /* VAR: un televizor cu „VAR”, iar în jurul balonului se trage un dreptunghi, ca arbitrul. */
  var: {
    tarie: 0.42,
    cat: 2100,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), b = balonul(U), L = { w: b.dr - b.st + 24 * f, h: b.jos - b.sus + 20 * f };
      ironic(U, "bland", "", { d: 200 });
      const dr = `<svg viewBox="0 0 ${L.w.toFixed(0)} ${L.h.toFixed(0)}"><rect x="6" y="6" width="${(L.w - 12).toFixed(0)}" height="${(L.h - 12).toFixed(0)}" rx="10" fill="none" stroke="#1a1033" stroke-width="11" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><rect x="6" y="6" width="${(L.w - 12).toFixed(0)}" height="${(L.h - 12).toFixed(0)}" rx="10" fill="none" stroke="#fff" stroke-width="5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>`;
      const r = U.desen(dr, { x: S.x, y: S.y, px: L.w });
      r.querySelectorAll("rect").forEach((x) => x.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 700, delay: 300, fill: "forwards", easing: "ease-in-out" }));
      const w = 66 * f, l = langa(U, w, w * 0.8, { vrea: v.s, dy: -S.b, gol: 30 * f });
      const tv = U.desen(TV, { x: l.x, y: l.y, px: w, cadre: POC, cat: 260, t: 900 });
      tv.querySelector(".rec").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 1100, iterations: 4, direction: "alternate" });
    },
    sunet(F) { F.arbitru(80, 260, 0.14); F.arbitru(420, 420, 0.14); F.multime(500, 1300, 0.1); F.bip(900, 880, 80, 0.05); F.bip(1050, 880, 80, 0.05); },
  },

  /* Cartonașul: o mână ridică un cartonaș galben (ori verde, pentru curaj), iar fluierul sună. */
  cartonas: {
    tarie: 0.34,
    cat: 1900,
    alege: (z, p) => ({ s: z() < 0.5 ? 1 : -1, c: p.fel === "verde" ? "#3ccc5c" : "#ffd23f" }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 64 * f, h = w * 130 / 90, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.2 });
      ironic(U);
      const d = U.desen(CARTONAS(v.c), { x: l.x, y: l.y, px: w, cat: 380, usor: "cubic-bezier(.2,1.3,.4,1)", cadre: [{ transform: `translateY(${U.H - l.y + h}px) rotate(${-l.s * 30}deg)`, opacity: 1 }, { transform: `rotate(${l.s * 6}deg)`, opacity: 1 }] });
      d.style.transformOrigin = "50% 90%";
      d.animate([{ transform: `rotate(${l.s * 6}deg)` }, { transform: `rotate(${-l.s * 6}deg)` }, { transform: `rotate(${l.s * 4}deg)` }, { transform: `rotate(${l.s * 6}deg)` }], { duration: 600, delay: 600, composite: "replace" });
    },
    sunet(F) { F.arbitru(250, 200, 0.16); F.arbitru(500, 600, 0.16); F.fasait(0, 400, 1800, 380, 0.08); },
  },

  /* Bara: mingea zboară spre poartă și lovește bara, dang!, apoi sare înapoi. */
  bara: {
    tarie: 0.7,
    cat: 1900,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 40 * f, h = w * 170 / 60, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.2 }), s = l.s;
      ironic(U);
      const st = U.desen(STALP, { x: l.x, y: l.y, px: w, cadre: APARE, cat: 200 });
      if (s < 0) st.firstChild.style.transform = "scaleX(-1)";
      const m = 34 * f, bx = l.x - s * w * 0.25, by = l.y - h * 0.15, x0 = S.x - s * (S.a + 60 * f);
      const b = U.desen(MINGE, { x: bx, y: by, px: m });
      U.drum(b, [...U.aruncare(x0 - bx, S.y - by, 0, 0, 40 * f, { n: 10, rot: s * 540 }).map((p, i) => [p[0], p[1], p[2], 1, (i / 10) * 0.42]), ...U.aruncare(0, 0, -s * 170 * f, podea(U, by, m), 70 * f, { n: 10, rot: -s * 400 }).slice(1).map((p, i) => [p[0], p[1], s * 540 + p[2], 1, 0.42 + ((i + 1) / 10) * 0.58])], { cat: 1250, t: 120 });
      st.animate(TREMUR(3, 8), { duration: 360, delay: 120 + 1250 * 0.42 });
      U.aici(bx + s * m * 0.4, by, 4, 4).scantei(8, { t: 120 + 1250 * 0.42, v: [200, 380] });
    },
    sunet(F) { F.fasait(120, 500, 2600, 480, 0.12); F.nota(645, "clopot", "E5", 900, 0.22); F.nota(645, "clopot", "B5", 700, 0.12); F.timpan(645, "E2", 0.2); F.multime(700, 900, 0.1); },
  },

  /* Jonglerul: trei mingi în aer, peste balon; la a treia aruncare, una scapă și se rostogolește. */
  jongler: {
    tarie: 3.15,
    cat: 2100,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1, c: unul(z, [["#ff5a94", "#2f9bff", "#ffe34d"], ["#3ccc5c", "#ff9d1f", "#8b5cff"]]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), m = 24 * f, b = balonul(U), y0 = b.sus + 8 * f, d = Math.min(S.a * 0.8, 90 * f), H = 70 * f;
      ironic(U);
      v.c.forEach((c, i) => {
        const el = U.desen(svg("0 0 30 30", `<circle cx="15" cy="15" r="12" fill="${c}"/><path d="M9 11c2-3 5-4 8-4" stroke="#fff" stroke-width="3"/>`), { x: S.x - d, y: y0, px: m, t: i * 150, cat: 120, cadre: APARE });
        const p = [];
        for (let j = 0; j < 4; j++) { const a = j % 2 ? -1 : 1; p.push(...U.aruncare(-a * d + d, 0, a * d + d, 0, H * (0.85 + 0.15 * ((i + j) % 2)), { n: 6 }).map(([x, y]) => [x, y])); }
        const scapa = i === 1, n = p.length;
        const pts = p.map(([x, y], k) => [x, y, 0, 1, (k / (n - 1)) * (scapa ? 0.62 : 1)]);
        if (scapa) { const [x1] = pts.at(-1); pts.push(...U.aruncare(x1, 0, x1 + v.s * 120 * f, podea(U, y0, m), 30 * f, { n: 8 }).slice(1).map(([x, y], k) => [x, y, v.s * (k + 1) * 50, 1, 0.62 + ((k + 1) / 8) * 0.38])); }
        U.drum(el, pts, { cat: scapa ? 1500 : 1000, t: 200 + i * 150 });
        if (!scapa) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 200 + i * 150 + 1000, fill: "forwards" });
      });
    },
    sunet(F) { for (let i = 0; i < 9; i++) F.lemn(200 + i * 150, 1500 + (i % 3) * 200, 0.1); F.glis(1130, 900, 300, 300, 0.08, "triangle"); F.boing(1600, 0.12, 160, 360); F.rostogol(1700, 400, 0.12); },
  },

  /* Jobenul: bagheta lovește de trei ori, poc!, iar din joben iese... o rățușcă. */
  magie: {
    tarie: 1,
    cat: 2200,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 80 * f, h = w * 100 / 110, l = langa(U, w, h * 1.6, { vrea: v.s, dy: S.b * 0.3 }), jy = l.y + h * 0.3;
      ironic(U, "bland", "", { d: 300 });
      U.desen(JOBEN, { x: l.x, y: jy, px: w, cadre: POC, cat: 280 });
      const bg = U.desen(BAGHETA, { x: l.x - l.s * w * 0.55, y: jy - h * 0.55, px: w * 0.8, cadre: APARE, cat: 200, t: 200, pana: 1300 });
      bg.style.transformOrigin = l.s > 0 ? "0 50%" : "100% 50%";
      if (l.s < 0) bg.firstChild.style.transform = "scaleX(-1)";
      bg.animate([0, 1, 2, 3].flatMap((i) => [{ transform: `rotate(${l.s * 10}deg)`, offset: i / 3.2 }, { transform: `rotate(${l.s * 30}deg)`, offset: Math.min(1, i / 3.2 + 0.12) }]), { duration: 900, delay: 300, fill: "both" });
      [460, 740, 1020].forEach((t) => U.aici(l.x, jy - h * 0.45, 6, 6).sclipiri(4, { t, v: 0.6 }));
      U.aici(l.x, jy - h * 0.4, w * 0.3, 8).fum(6, { t: 1200, m: [12, 20] });
      const r = U.desen(RATA, { x: l.x, y: jy - h * 0.75, px: w * 0.62, t: 1250, cat: 420, usor: "cubic-bezier(.2,1.5,.4,1)", cadre: [{ transform: `translateY(${h * 0.4}px) scale(.3)`, opacity: 0 }, { transform: "none", opacity: 1 }] });
      if (l.s < 0) r.firstChild.style.transform = "scaleX(-1)";
      r.animate(LEGANA(8, 4, 0.6), { duration: 500, delay: 1700 });
    },
    sunet(F) { F.harpa(250, "C5", 8, 40, 0.1); [460, 740, 1020].forEach((t, i) => { F.lemn(t, 1600 + i * 200, 0.14); F.sclipici(t, 3, 0.05, 200); }); F.poc(1200, 0.3, 500); F.vant(1200, 300, 0.1, 600, 2400); F.glis(1500, 1400, 1900, 110, 0.07, "square"); F.glis(1630, 1900, 1200, 160, 0.07, "square"); },
  },

  /* Lupa: trece peste cuvânt, de la un capăt la altul, și se oprește cu un semn de întrebare. */
  lupa: {
    tarie: 1.86,
    cat: 2000,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 78 * f, s = v.s, x0 = S.x - s * S.a * 0.9, x1 = S.x + s * S.a * 0.9;
      ironic(U);
      const d = U.desen(LUPA, { x: x0, y: S.y + w * 0.12, px: w, cadre: APARE, cat: 200 });
      const dx = x1 - x0, pts = Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [dx * k, -Math.sin(k * Math.PI * 3) * 10 * f, Math.sin(k * 9) * 6, 1]; });
      U.drum(d, [...pts, [dx * 1.05, -14 * f, 0, 1.15]], { cat: 1100, t: 200, usor: "ease-in-out", fill: "forwards" });
      d.querySelector(".semn").animate([{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 1320, fill: "forwards", easing: "cubic-bezier(.2,1.5,.4,1)" });
      d.querySelector(".semn").classList.add("tb");
    },
    sunet(F) { F.fasait(200, 900, 1400, 1100, 0.05, 0.8); [420, 700, 980].forEach((t) => F.tic(t, 1800, 0.08)); F.nota(1320, "xilofon", "G5", 300, 0.14); F.nota(1420, "xilofon", "C6", 400, 0.12); },
  },

  /* Undița: cârligul coboară, pluta tresare de două ori, se trage... și vine o gheată veche. */
  undita: {
    tarie: 2.51,
    cat: 2300,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), x = S.x + v.s * (S.a + 40 * f) > U.W - 30 * f || S.x + v.s * (S.a + 40 * f) < 30 * f ? S.x - v.s * (S.a + 40 * f) : S.x + v.s * (S.a + 40 * f), L = S.y + S.b;
      ironic(U);
      const fir = U.desen(`<svg viewBox="0 0 20 ${L.toFixed(0)}"><path d="M10 0V${(L - 14).toFixed(0)}" stroke="#1a1033" stroke-width="2.5"/><path d="M10 ${(L - 14).toFixed(0)}v6a5 5 0 0 1-9 2" fill="none" stroke="#5a5274" stroke-width="3" stroke-linecap="round"/></svg>`, { x, y: L / 2, px: 20, cat: 520, usor: "ease-out", cadre: [{ transform: `translateY(${-L}px)` }, { transform: "none" }] });
      const pl = U.desen(PLUTA, { x, y: L - 60 * f, px: 20 * f, cat: 520, usor: "ease-out", cadre: [{ transform: `translateY(${-L}px)` }, { transform: "none" }] });
      for (const [t, a] of [[700, 10], [950, 16]]) { U.drum(pl, [[0, 0], [0, a * f, 0, 1, 0.4], [0, 0, 0, 1, 1]], { cat: 200, t, add: true }); U.drum(fir, [[0, 0], [0, a * f, 0, 1, 0.4], [0, 0, 0, 1, 1]], { cat: 200, t, add: true }); }
      const sus = -(L - 60 * f) * 0.55;
      U.drum(fir, [[0, 0], [0, sus]], { cat: 420, t: 1250, usor: "ease-in", fill: "forwards", add: true });
      U.drum(pl, [[0, 0], [0, sus]], { cat: 420, t: 1250, usor: "ease-in", fill: "forwards", add: true });
      const g = U.desen(GHEATA, { x: x + 10 * f, y: L + 14 * f, px: 44 * f, t: 1250, cat: 1, cadre: BRUSC });
      g.style.transformOrigin = "30% 0";
      U.drum(g, [[0, 0], [0, sus]], { cat: 420, t: 1250, usor: "ease-in", fill: "forwards" });
      g.animate(LEGANA(14, 5, 0.6), { duration: 700, delay: 1680, composite: "add" });
      U.aici(x, L, 10, 4).stropi(10, { t: 1250, c: ["#8fd0ff", "#fff"], v: [150, 320], u: [-2.6, -0.5] });
    },
    sunet(F) { F.sir(0, "ciupit", "C6 C6 C6 C6 C6", 70, 60, 0.04); F.stropi(700, 4, 0.08); F.stropi(950, 5, 0.1); F.fasait(1250, 600, 2000, 300, 0.1); F.stropi(1260, 8, 0.12); F.boing(1700, 0.1, 120, 380); },
  },

  /* Edison: becul nu se aprinde o dată, nici a doua oară; a treia oară, da! */
  edison: {
    tarie: 1.16,
    cat: 2000,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 56 * f, h = w * 1.32, l = deasupra(U, w * 1.5, h * 1.3, { dx: v.s * S.a * 0.3 });
      ironic(U);
      const d = U.desen(BEC, { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 }), st = d.querySelector(".sticla");
      st.animate([{ fill: "#e8e4f0" }, { fill: "#f4efc4", offset: 0.1 }, { fill: "#e8e4f0", offset: 0.2 }, { fill: "#e8e4f0", offset: 0.4 }, { fill: "#f8f0b0", offset: 0.48 }, { fill: "#e8e4f0", offset: 0.56 }, { fill: "#e8e4f0", offset: 0.79 }, { fill: "#fff27a", offset: 0.8 }, { fill: "#fff27a" }], { duration: 1000, delay: 360, fill: "forwards" });
      d.querySelector(".lumina").animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: 1160, fill: "forwards", easing: "cubic-bezier(.2,1.5,.4,1)" });
      d.querySelector(".lumina").classList.add("tb");
      d.animate([{ filter: "none" }, { filter: "drop-shadow(0 0 16px #ffe34d)" }], { duration: 240, delay: 1160, fill: "forwards" });
      U.aici(l.x, l.y - h * 0.1, w * 0.4, w * 0.4).sclipiri(8, { t: 1180, v: 0.8 });
    },
    sunet(F) { F.clic(360, 0.2, 2400); F.clic(760, 0.2, 2400); F.clic(1160, 0.24, 2400); F.nota(1180, "clopotel", "C7", 500, 0.09); F.nota(1260, "clopotel", "G7", 600, 0.07); F.sclipici(1200, 8, 0.05, 500); },
  },

  /* Discul zgâriat: se învârte, acul sare, scârț, iar discul se dă înapoi. */
  disc: {
    tarie: 0.63,
    cat: 1900,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 84 * f, l = langa(U, w, w, { vrea: v.s, dy: -S.b * 0.2 });
      ironic(U, "bland", "stricate");
      const d = U.desen(DISC, { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 }), disc = d.querySelector(".disc");
      disc.animate([{ transform: "rotate(0)" }, { transform: "rotate(540deg)", offset: 0.4 }, { transform: "rotate(500deg)", offset: 0.48 }, { transform: "rotate(560deg)", offset: 0.55 }, { transform: "rotate(-200deg)" }], { duration: 1600, delay: 100, fill: "forwards" });
      d.querySelector(".brat").animate([{ transform: "none" }, { transform: "rotate(-14deg)", offset: 0.2 }, { transform: "rotate(6deg)", offset: 0.4 }, { transform: "none" }], { duration: 300, delay: 740 });
      U.scris("⏪", { x: l.x, y: l.y - w * 0.64, m: 34, t: 1000, cat: 200, cadre: APARE, pana: 1700 });
    },
    sunet(F) { F.sir(100, "bas", "C2 G2 C2 G2", 160, 160, 0.1); F.zgariat(740, 0.2); F.fasait(1000, 4000, 600, 600, 0.1, 2); },
  },

  /* Sufleul: crește frumos în cuptor... și se lasă, pfff. */
  sufleu: {
    tarie: 2.6,
    cat: 1900,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 70 * f, l = langa(U, w, w * 1.3, { vrea: v.s, dy: S.b * 0.2 });
      ironic(U);
      const d = U.desen(SUFLEU, { x: l.x, y: l.y, px: w, cadre: APARE, cat: 200 });
      d.querySelector(".cupa").animate([{ transform: "scale(.9,.4)" }, { transform: "scale(1.05,1.25)", offset: 0.45 }, { transform: "scale(1.08,1.3)", offset: 0.6 }, { transform: "scale(1.15,.55)", offset: 0.8 }, { transform: "scale(1.12,.5)" }], { duration: 1300, delay: 150, fill: "both", easing: "ease-in-out" });
      U.aici(l.x, l.y - w * 0.25, w * 0.3, 4).fum(4, { t: 1050, m: [8, 14], v: [40, 120] });
    },
    sunet(F) { F.urca(150, 600, 0.08); F.sir(250, "xilofon", "C5 E5 G5", 140, 200, 0.08); F.glis(1000, 700, 140, 500, 0.12, "triangle"); F.fasait(1050, 2400, 600, 400, 0.08); },
  },

  /* Pâinea cu unt: cade, se dă peste cap... și aterizează, firește, pe partea cu unt. */
  paine: {
    tarie: 1.51,
    cat: 1800,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 56 * f, x = S.x + v.s * S.a * 0.55, y0 = balonul(U).sus - w, jos = podea(U, y0, w * 0.4);
      ironic(U);
      const d = U.desen(PAINE, { x, y: y0, px: w });
      d.animate([{ transform: `translateY(${-y0 - w}px) rotate(0) scaleY(1)` }, { transform: `translateY(${-y0 * 0.4}px) rotate(${v.s * 120}deg) scaleY(-1)`, offset: 0.35 }, { transform: `translateY(${jos * 0.5}px) rotate(${v.s * 250}deg) scaleY(1)`, offset: 0.7 }, { transform: `translateY(${jos}px) rotate(${v.s * 360}deg) scaleY(-.35)` }], { duration: 900, easing: "ease-in", fill: "forwards" });
      U.aici(x, y0 + jos + w * 0.2, w * 0.4, 4).stropi(8, { t: 900, c: ["#fff06b", "#ffe0a8"], m: [3, 6], v: [100, 260], u: [-2.8, -0.3] });
      U.drum(d, [[0, 0], [0, 3, 0, 1, 0.4], [0, 0]], { cat: 200, t: 900, add: true });
    },
    sunet(F) { F.fasait(0, 600, 1800, 800, 0.08, 0.7); F.toba(900, 0.24); F.fasait(902, 600, 2200, 200, 0.18, 0.6); F.nota(1150, "alama", "F3", 400, 0.1); },
  },

  /* Pisica pe tastatură: urme de lăbuțe trec peste cuvânt, iar pe ecran apar litere fără rost. */
  pisica: {
    tarie: 5.13,
    cat: 2000,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1, t: unul(z, ["asdfghjkl;", "qwertyyyy", "zxcvbnm,,,", "jjjjjkkkl"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), m = 22 * f, n = 6, s = v.s, x0 = S.x - s * (S.a + 30 * f), dx = (2 * (S.a + 30 * f)) / (n - 1);
      ironic(U);
      for (let i = 0; i < n; i++) U.desen(LABA, { x: x0 + s * i * dx, y: S.y + (i % 2 ? -1 : 1) * S.b * 0.7, px: m, t: 150 + i * 140, cat: 160, cadre: POC, pana: 150 + i * 140 + 900 });
      const r = U.scris("", { x: S.x, y: Math.min(U.H - 20 * f, balonul(U).jos + 18 * f), m: 28, cls: "stg-scris--ecran", t: 300, cat: 100, cadre: APARE });
      [...v.t].forEach((c, i) => U.cand(320 + i * 90, () => { r.textContent += c; }));
    },
    sunet(F, { v }) { for (let i = 0; i < 6; i++) F.lemn(150 + i * 140, 500, 0.04); [...v.t].forEach((_, i) => F.tic(320 + i * 90, 2600 + (i % 3) * 300, 0.07)); F.vocal(1300, 560, 420, 0.14); },
  },

  /* Dicționarul: se deschide, foile zboară, iar din el sare un semn de întrebare. */
  dictionar: {
    tarie: 2.52,
    cat: 1900,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 100 * f, h = w * 110 / 150, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.2 });
      ironic(U);
      const d = U.desen(CARTE, { x: l.x, y: l.y, px: w, cat: 300, cadre: [{ transform: "scaleX(.1)", opacity: 0 }, { transform: "none", opacity: 1 }] });
      const foaie = d.querySelector(".foaie");
      foaie.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(-1)" }], { duration: 260, delay: 350, iterations: 3, fill: "forwards", easing: "ease-in-out" });
      U.scris("?", { x: l.x, y: l.y - h * 0.6, m: 64, t: 1180, cat: 380, usor: "cubic-bezier(.2,1.5,.4,1)", cadre: [{ transform: `translateY(${h * 0.4}px) scale(.2)`, opacity: 0 }, { transform: "none", opacity: 1 }] });
    },
    sunet(F) { F.hartie(350, 200, 0.14); F.hartie(610, 200, 0.14); F.hartie(870, 200, 0.14); F.boing(1180, 0.1, 300, 320); F.nota(1250, "xilofon", "E6", 300, 0.1); },
  },

  /* Robotul: bip-bop, ochii se fac semne de întrebare, antena scânteiază. */
  robot: {
    tarie: 1.82,
    cat: 1900,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 72 * f, h = w * 1.1, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.1 });
      ironic(U, "bland", "blocuri");
      const d = U.desen(ROBOT, { x: l.x, y: l.y, px: w, cat: 360, usor: "cubic-bezier(.2,1.4,.4,1)", cadre: [{ transform: `translateY(${60 * f}px)`, opacity: 0 }, { transform: "none", opacity: 1 }] });
      d.querySelector(".ochi").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: 800, fill: "forwards" });
      d.querySelector(".intreb").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: 800, fill: "forwards" });
      d.querySelector(".antena").animate([{ fill: "#ff4b4b" }, { fill: "#fff27a" }, { fill: "#ff4b4b" }], { duration: 200, delay: 900, iterations: 3 });
      U.aici(l.x, l.y - h * 0.47, 4, 4).scantei(10, { t: 900, v: [160, 320] });
      d.animate(TREMUR(2, 8), { duration: 400, delay: 1000 });
    },
    sunet(F) { F.sir(300, "biti", "C6 G5 E5 C5", 80, 120, 0.09); F.bazait(800, 260, 0.08); F.clic(900, 0.16, 4200); F.clic(1100, 0.14, 4200); F.sir(1300, "biti", "C5 C6", 90, 160, 0.08); },
  },

  /* Semaforul: verde, galben, roșu. Stop: ne gândim puțin. */
  semafor: {
    tarie: 2.66,
    cat: 1900,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 40 * f, h = w * 150 / 60, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.2 });
      ironic(U);
      const d = U.desen(SEMAFOR, { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 });
      const c = (k, de, spre, t) => d.querySelector(`.${k}`).animate([{ fill: de }, { fill: spre }], { duration: 1, delay: t, fill: "forwards" });
      c("v", "#3ccc5c", "#1e3a24", 600); c("g", "#4a4020", "#ffc21a", 600); c("g", "#ffc21a", "#4a4020", 1000); c("r", "#4a2030", "#ff4b4b", 1000);
      d.animate([{ filter: "none" }, { filter: "drop-shadow(0 0 12px #ff4b4b)" }], { duration: 200, delay: 1000, fill: "forwards" });
      U.scris("STOP", { x: l.x, y: l.y + h * 0.62, m: 30, t: 1050, cat: 260, cadre: POC });
    },
    sunet(F) { F.bip(600, 660, 120, 0.06); F.bip(1000, 440, 260, 0.07); F.nota(1050, "alama", "C4", 300, 0.08); },
  },

  /* Zen: un cerc tras cu pensula în jurul cuvântului, un lotus care înflorește, un gong. */
  zen: {
    tarie: 1.05,
    cat: 2200,
    alege: () => ({}),
    scena(U) {
      const { S } = U, f = U.m(MARE), b = balonul(U), L = { w: b.dr - b.st + 40 * f, h: b.jos - b.sus + 34 * f };
      ironic(U, "bland", "plutesc", { d: 300 });
      U.umbra("#f6f0e0", 0.35, 2000, 0);
      const e = U.desen(ENSO(L), { x: S.x, y: S.y, px: L.w, cls: "stg-desen--cerneala" }); // tras cu pensula
      e.querySelector("ellipse").animate([{ strokeDashoffset: 0.93 }, { strokeDashoffset: 0 }], { duration: 900, delay: 150, fill: "forwards", easing: "ease-in-out" });
      U.desen(LOTUS, { x: S.x, y: Math.min(U.H - 20 * f, b.jos + 22 * f), px: 70 * f, t: 900, cat: 500, cadre: [{ transform: "scale(.2,0)", opacity: 0 }, { transform: "none", opacity: 1 }], usor: "cubic-bezier(.2,1.2,.4,1)" });
      U.scris("Respiră…", { x: S.x, y: b.sus - 20 * f, m: 32, cls: "stg-scris--mana", t: 1200, cat: 400, cadre: APARE });
    },
    sunet(F) { F.gong(100, 0.2, 110); F.harpa(900, "D4", 7, 80, 0.08, [0, 2, 4, 7, 9]); },
  },

  // ---------- când a trecut timpul ----------

  /* Cucul: ușița ceasului se deschide și cucul iese de două ori. */
  cuc: {
    tarie: 2.63,
    timp: true,
    cat: 2000,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 76 * f, h = w * 150 / 110, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.2 });
      ironic(U);
      const d = U.desen(CUC, { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 }), usa = d.querySelector(".usa");
      usa.animate([{ transform: "none" }, { transform: "scaleX(-.2)", offset: 0.15 }, { transform: "scaleX(-.2)", offset: 0.85 }, { transform: "none" }], { duration: 1200, delay: 320, fill: "both" });
      const [px, py] = pe([110, 150], l.x, l.y, w, 55, 25);
      const p = U.desen(PASARE, { x: px + l.s * 4 * f, y: py, px: w * 0.42, t: 380, cat: 1, cadre: BRUSC, pana: 1500 });
      if (l.s < 0) p.firstChild.style.transform = "scaleX(-1)";
      U.drum(p, [[0, 0, 0, 0.3], [l.s * 14 * f, 0, 0, 1, 0.12], [l.s * 4 * f, 0, 0, 0.6, 0.3], [l.s * 14 * f, 0, 0, 1, 0.55], [l.s * 14 * f, 0, 0, 1, 0.8], [0, 0, 0, 0.3, 1]], { cat: 1100, t: 380, fill: "forwards" });
    },
    sunet(F) { F.tic(0, 900, 0.06); F.tic(300, 1100, 0.06); F.cuc(420, 0.18, 2); },
  },

  /* Melcul: trece încet pe sub cuvânt, cu o dâră lucioasă în urmă. */
  melc: {
    tarie: 3.63,
    timp: true,
    cat: 2100,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 70 * f, y = Math.min(U.H - 26 * f, balonul(U).jos + 12 * f), s = v.s, x0 = S.x - s * (S.a + 40 * f), dx = s * 2 * (S.a + 40 * f) * 0.6;
      ironic(U);
      const m = U.desen(MELC, { x: x0, y, px: w, cadre: APARE, cat: 300 });
      if (s < 0) m.firstChild.style.transform = "scaleX(-1)";
      U.drum(m, Array.from({ length: 11 }, (_, i) => [dx * (i / 10), (i % 2 ? -1.5 : 0) * f, 0, 1]), { cat: 1700, t: 200, fill: "forwards" });
      const urma = U.desen(`<svg viewBox="0 0 ${Math.abs(dx).toFixed(0)} 10"><path d="M0 5H${Math.abs(dx).toFixed(0)}" stroke="#bfeaff" stroke-width="5" stroke-linecap="round" opacity=".8"/></svg>`, { x: x0 + dx / 2, y: y + w * 0.3, px: Math.abs(dx), spate: true });
      urma.animate([{ clipPath: s > 0 ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 1700, delay: 200, fill: "both" });
    },
    sunet(F) { for (let i = 0; i < 6; i++) F.glis(250 + i * 280, 300, 360, 120, 0.04, "sine"); F.sir(1700, "xilofon", "C5 . C6", 90, 300, 0.08); },
  },
};
