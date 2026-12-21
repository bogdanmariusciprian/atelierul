// =========================================================
// SUBIECTELE BUCURIEI (2): bucurii mici, pentru primul răspuns bun (bifa, like-ul, pușculița, inimioarele,
// broasca, floricelele, baloanele de săpun, floarea, pana, soarele) și sporturi pentru al doilea și al
// treilea (tenisul, voleiul, golful, skateboardul, ping-pongul, șahul, cubul, zmeul, pianul, toba, yo-yo-ul).
// Cum se scrie un subiect: joc-mesaje-unelte.js.
// =========================================================
import { TUS, VESELE, svg, unul, intre, la, id, POC, APARE, BRUSC, LEGANA, TREMUR, CRESTE, langa, deasupra, pe, stea, peCuvant, podea, balonul } from "./joc-mesaje-unelte.js";

const txt = (x, y, m, c, s, { a = "middle", gros = m / 9 } = {}) => `<text x="${x}" y="${y}" font-family="Bangers, Arial Black, sans-serif" font-size="${m}" text-anchor="${a}" fill="${c}" stroke="${TUS}" stroke-width="${gros.toFixed(1)}" paint-order="stroke">${s}</text>`;
const vesel = (U, forme, culori, intra = "sare", litere = "", o = {}) => U.balon(unul(U.zar, forme), unul(U.zar, culori), intra, litere, "topeste", o);
const parte = (z) => (z() < 0.5 ? 1 : -1);

// ---------- desenele ----------
const BIFA = (c, doua) => svg("0 0 140 100", [0, doua ? 30 : null].filter((d) => d !== null).map((d, i) => `<g class="b${i}" transform="translate(${d} 0)"><path d="M10 54l28 28 54-66" stroke="${TUS}" stroke-width="24" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path d="M10 54l28 28 54-66" stroke="${c}" stroke-width="13" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></g>`).join(""));
const LIKE = svg("0 0 100 100", `<rect x="6" y="10" width="84" height="84" rx="18" fill="#2f9bff"/><path d="M26 48h12v32H26z" fill="#fff" stroke-width="4"/><path d="M42 80h24c5 0 8-3 9-7l5-17c1-5-2-9-7-9H60l3-12c1-6-3-10-8-10L42 48z" fill="#fff" stroke-width="4"/><path d="M16 20c4-4 10-6 16-6" stroke="#8fd0ff" stroke-width="4"/><g class="insigna tb"><circle cx="86" cy="16" r="14" fill="#ff4b4b" stroke-width="4"/></g>`);
const PORC = svg("0 0 130 104", `<path d="M14 50c-12-6-12 10-2 8" stroke-width="4"/><ellipse cx="62" cy="56" rx="46" ry="34" fill="#ff9fc2"/><path d="M80 26l8-16 12 20z" fill="#ff8fb3"/><ellipse cx="110" cy="58" rx="11" ry="13" fill="#ff8fb3"/><circle cx="107" cy="54" r="2.6" fill="${TUS}" stroke="none"/><circle cx="113" cy="62" r="2.6" fill="${TUS}" stroke="none"/><circle cx="92" cy="44" r="4" fill="${TUS}" stroke="none"/><path d="M50 24h22" stroke-width="7"/><rect x="30" y="80" width="14" height="18" rx="5" fill="#ff8fb3"/><rect x="74" y="80" width="14" height="18" rx="5" fill="#ff8fb3"/><path d="M30 44c4-8 12-14 22-16" stroke="#fff" stroke-width="5" opacity=".6"/><circle cx="96" cy="70" r="6" fill="#ff5a94" stroke="none" opacity=".5"/>`);
const BAN = svg("0 0 40 40", `<circle cx="20" cy="20" r="17" fill="#ffc21a"/><circle cx="20" cy="20" r="11" stroke="#fff1a6" stroke-width="3"/><path d="M12 12c3-3 7-4 10-4" stroke="#fff" stroke-width="3"/>`);
const INIMA = (c) => svg("0 0 100 92", `<path d="M50 86C18 64 8 46 12 30c4-16 24-22 38-6 14-16 34-10 38 6 4 16-6 34-38 56z" fill="${c}"/><path d="M26 32c2-6 8-9 13-8" stroke="#fff" stroke-width="6"/>`);
const BROASCA = svg("0 0 110 90", `<path d="M14 80c-8 2-12-4-6-8M96 80c8 2 12-4 6-8" stroke-width="5"/><ellipse class="gusa tb-sus" cx="55" cy="66" rx="16" ry="10" fill="#fff6b0"/><ellipse cx="55" cy="56" rx="42" ry="28" fill="#3ccc5c"/><ellipse cx="55" cy="64" rx="24" ry="14" fill="#b9f56b" stroke="none"/><circle cx="33" cy="30" r="14" fill="#3ccc5c"/><circle cx="77" cy="30" r="14" fill="#3ccc5c"/><circle cx="33" cy="29" r="8" fill="#fff" stroke-width="3"/><circle cx="77" cy="29" r="8" fill="#fff" stroke-width="3"/><circle cx="35" cy="30" r="4" fill="${TUS}" stroke="none"/><circle cx="75" cy="30" r="4" fill="${TUS}" stroke="none"/><path d="M36 52q19 12 38 0" stroke-width="4"/><circle cx="26" cy="54" r="5" fill="#ff8fb3" stroke="none" opacity=".7"/><circle cx="84" cy="54" r="5" fill="#ff8fb3" stroke="none" opacity=".7"/>`);
const PUNGA = svg("0 0 110 120", `<path d="M22 40c-6-14 8-24 18-16 4-14 22-14 26-2 8-10 24-4 22 10 12 0 14 14 4 18z" fill="#fffdf3"/><circle cx="40" cy="34" r="4" fill="#ffd23f" stroke="none"/><circle cx="68" cy="30" r="4" fill="#ffd23f" stroke="none"/><path d="M16 44h78l-10 72H26z" fill="#fff"/><path d="M30 44l6 72M55 44v72M80 44l-6 72" stroke="#ff4b4b" stroke-width="11"/><path d="M16 44h78l-10 72H26z" stroke-width="5"/>${txt(55, 86, 22, "#ffe34d", "POP")}`);
const FLORICEA = svg("0 0 30 28", `<path d="M6 16c-5-4 0-12 6-9 2-6 11-6 12 0 6-1 8 8 2 10 2 6-6 10-10 6-4 4-12 0-10-7z" fill="#fffdf3" stroke-width="3"/><circle cx="15" cy="14" r="3" fill="#ffd23f" stroke="none"/>`);
const SAPUN = svg("0 0 60 120", `<path d="M30 48v68" stroke-width="9"/><path d="M30 48v68" stroke="#ff5a94" stroke-width="4"/><circle cx="30" cy="26" r="20" stroke-width="9"/><circle cx="30" cy="26" r="20" stroke="#ff5a94" stroke-width="4"/><circle cx="30" cy="26" r="15" fill="#e6f7ff" fill-opacity=".5" stroke="none"/>`);
const BULA = (g) => `<svg viewBox="0 0 100 100"><defs><radialGradient id="${g}" cx=".36" cy=".32" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#e6f7ff" stop-opacity=".2"/><stop offset=".72" stop-color="#d8b4ff" stop-opacity=".18"/><stop offset=".9" stop-color="#7fe0ff" stop-opacity=".55"/><stop offset="1" stop-color="#ff9fc2" stop-opacity=".8"/></radialGradient></defs><circle cx="50" cy="50" r="46" fill="url(#${g})" stroke="#9fd8f5" stroke-width="2.5"/><path d="M28 30c5-7 12-11 20-11" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/></svg>`;
const FLOARE = (c) => svg("0 0 100 170", `<path class="tulpina tb-jos" d="M50 136V66" stroke="#2a9c48" stroke-width="7"/><path class="frunza1 tb-dr" d="M50 112c-14 0-24-8-26-18 12-2 24 4 26 18z" fill="#3ccc5c" stroke-width="4"/><path class="frunza2 tb-st" d="M50 98c14 0 24-8 26-18-12-2-24 4-26 18z" fill="#3ccc5c" stroke-width="4"/><g class="cap tb">${[0, 60, 120, 180, 240, 300].map((u) => `<ellipse cx="50" cy="40" rx="11" ry="19" fill="${c}" transform="rotate(${u} 50 58)" stroke-width="4"/>`).join("")}<circle cx="50" cy="58" r="12" fill="#ffd23f" stroke-width="4"/><circle cx="46" cy="55" r="2.4" fill="${TUS}" stroke="none"/><circle cx="54" cy="55" r="2.4" fill="${TUS}" stroke="none"/><path d="M45 61q5 4 10 0" stroke-width="2.5"/></g><path d="M22 132h56l-7 34H29z" fill="#e07a4a"/><path d="M18 128h64v10H18z" fill="#c8643a"/>`);
const PANA = svg("0 0 60 140", `<path d="M30 132 26 112c-16-26-20-62-4-104 22 30 26 66 14 104z" fill="#fffdf3"/><path d="M30 130V20" stroke="#cfc9dd" stroke-width="3"/><path d="M30 60l-12-10M30 76l-14-10M30 92l-12-8M30 52l10-12M30 70l12-12M30 88l10-10" stroke="#e0d8c8" stroke-width="3"/><path d="M27 112h7l-3 26z" fill="#2b2440"/>`);
const SOARE = svg("0 0 200 200", `<g class="raze tb">${Array.from({ length: 16 }, (_, i) => { const u = (i * 22.5 * Math.PI) / 180, r1 = 60, r2 = i % 2 ? 88 : 98; return `<path d="M${(100 + Math.cos(u) * r1).toFixed(1)} ${(100 + Math.sin(u) * r1).toFixed(1)}L${(100 + Math.cos(u) * r2).toFixed(1)} ${(100 + Math.sin(u) * r2).toFixed(1)}" stroke="#ffb800" stroke-width="10"/>`; }).join("")}</g><circle cx="100" cy="100" r="52" fill="#ffe34d"/><path d="M70 82c4-12 14-20 26-22" stroke="#fffbe0" stroke-width="7"/><circle cx="82" cy="96" r="6" fill="${TUS}" stroke="none"/><circle cx="118" cy="96" r="6" fill="${TUS}" stroke="none"/><path d="M78 112q22 20 44 0" stroke-width="6"/><circle cx="70" cy="114" r="8" fill="#ff8f6b" stroke="none" opacity=".6"/><circle cx="130" cy="114" r="8" fill="#ff8f6b" stroke="none" opacity=".6"/>`);

const RACHETA = svg("0 0 60 160", `<path d="M30 96v58" stroke-width="10"/><path d="M30 96v58" stroke="#8a5a2a" stroke-width="5"/><ellipse cx="30" cy="50" rx="26" ry="44" fill="#ff5a94"/><ellipse cx="30" cy="50" rx="18" ry="34" fill="#fffdf3" fill-opacity=".75" stroke-width="2.5"/><path d="M14 28l32 44M10 50l40 0M14 72l32-44" stroke="#cfc9dd" stroke-width="2"/>`);
const TENIS = svg("0 0 30 30", `<circle cx="15" cy="15" r="12" fill="#d8f23f" stroke-width="2.5"/><path d="M5 8c6 4 6 10 0 14M25 8c-6 4-6 10 0 14" stroke="#fff" stroke-width="2.2"/>`);
const VOLEI = svg("0 0 40 40", `<circle cx="20" cy="20" r="17" fill="#fffdf3" stroke-width="3"/><path d="M20 3c-4 8-4 18 0 26M6 12c8 2 16 8 20 16M34 12c-8 2-12 8-14 17" stroke="#2f9bff" stroke-width="4"/><path d="M20 3c-4 8-4 18 0 26M6 12c8 2 16 8 20 16M34 12c-8 2-12 8-14 17" stroke-width="1.6"/>`);
const GAURA = (c) => svg("0 0 80 100", `<ellipse cx="30" cy="88" rx="22" ry="7" fill="#2b2440"/><path class="steag tb-st" d="M30 10l40 12-40 12z" fill="${c}"/><path d="M30 6v82" stroke-width="5"/>`);
const GOLF = svg("0 0 20 20", `<circle cx="10" cy="10" r="8" fill="#fff" stroke-width="2.5"/><circle cx="8" cy="8" r="1.2" fill="#cfc9dd" stroke="none"/><circle cx="12" cy="9" r="1.2" fill="#cfc9dd" stroke="none"/><circle cx="10" cy="12" r="1.2" fill="#cfc9dd" stroke="none"/>`);
const SKATE = (c) => svg("0 0 140 50", `<path d="M10 18c-4 0-6-6-2-8l10-2h104l10 2c4 2 2 8-2 8z" fill="${c}"/><path d="M28 12h84" stroke="#fff" stroke-width="3" opacity=".5"/><path d="M30 20l6 8M110 20l-6 8" stroke-width="5"/><circle cx="34" cy="36" r="9" fill="#ffe34d"/><circle cx="106" cy="36" r="9" fill="#ffe34d"/>`);
const MASA = svg("0 0 200 70", `<path d="M10 24h180l-12 18H22z" fill="#2a9c48"/><path d="M100 24v18M14 24h172" stroke="#fff" stroke-width="3"/><path d="M100 4v20" stroke-width="4"/><path d="M100 6h0" stroke-width="2"/><path d="M96 8h8v16h-8z" fill="#fff" fill-opacity=".7" stroke-width="2"/><path d="M34 42v24M166 42v24" stroke-width="6"/>`);
const PINGPONG = svg("0 0 20 20", `<circle cx="10" cy="10" r="7" fill="#ff9d1f" stroke-width="2.5"/>`);
const TABLA = (n) => svg(`0 0 ${n * 30} 60`, Array.from({ length: n * 2 }, (_, i) => `<rect x="${(i % n) * 30}" y="${Math.floor(i / n) * 30}" width="30" height="30" fill="${(i % n) + Math.floor(i / n) & 1 ? "#8a5a2a" : "#f3d3a6"}" stroke="none"/>`).join("") + `<rect x="0" y="0" width="${n * 30}" height="60" stroke-width="4"/>`);
const CAL = svg("0 0 40 50", `<path d="M8 46h26l-3-10H11z" fill="#fffdf3"/><path d="M12 36c-2-10 2-18 10-22l-6-8c10-2 18 6 18 16 0 6-2 10-2 14z" fill="#fffdf3"/><circle cx="24" cy="18" r="2.2" fill="${TUS}" stroke="none"/>`);
const REGE = svg("0 0 40 60", `<path d="M20 2v12M14 8h12" stroke-width="4"/><path d="M8 56h24l-3-10H11z" fill="#2b2440"/><path d="M12 46c-4-16 2-28 8-30 6 2 12 14 8 30z" fill="#2b2440"/>`);
const CUB = (fete) => svg("0 0 120 120", fete.map((c, i) => `<rect class="p${i}" x="${8 + (i % 3) * 36}" y="${8 + Math.floor(i / 3) * 36}" width="32" height="32" rx="6" fill="${c}" stroke-width="4"/>`).join(""));
const ZMEU = (c) => svg("0 0 80 180", `<path class="coada" d="M40 96c-10 14 10 24 0 38s10 24 0 40" stroke-width="3"/>${[112, 130, 150].map((y, i) => `<path d="M${i % 2 ? 44 : 34} ${y}l8 4-8 4z" fill="${VESELE[i]}" stroke-width="2"/>`).join("")}<path d="M40 4 74 44 40 98 6 44z" fill="${c}"/><path d="M40 4v94M6 44h68" stroke-width="3"/><path d="M40 4 74 44H40z" fill="#fff" fill-opacity=".35" stroke="none"/>`);
const PIAN = (n) => svg(`0 0 ${n * 20 + 8} 70`, `<rect x="2" y="2" width="${n * 20 + 4}" height="66" rx="6" fill="#2b2440"/>${Array.from({ length: n }, (_, i) => `<rect class="c${i}" x="${6 + i * 20}" y="8" width="18" height="56" rx="3" fill="#fffdf3" stroke-width="2.5"/>`).join("")}${Array.from({ length: n - 1 }, (_, i) => (i % 7 === 2 || i % 7 === 6 ? "" : `<rect x="${18 + i * 20}" y="8" width="12" height="32" rx="2" fill="#1a1033" stroke="none"/>`)).join("")}`);
const TOBA = svg("0 0 160 130", `<path class="talger tb" d="M98 26h56" stroke-width="7"/><path class="talger2 tb" d="M98 26h56" stroke="#ffc21a" stroke-width="3"/><path d="M126 28v80" stroke-width="4"/><ellipse cx="62" cy="62" rx="44" ry="12" fill="#fffdf3"/><path d="M18 62v34c0 7 20 12 44 12s44-5 44-12V62" fill="#ff4b4b"/><path d="M18 62c0 7 20 12 44 12s44-5 44-12" stroke-width="5"/><path d="M28 72v28M48 76v28M76 76v28M96 72v28" stroke="#ffd23f" stroke-width="3"/><path d="M30 108l-10 18M94 108l10 18" stroke-width="4"/>`);
const BAT = svg("0 0 80 12", `<rect x="2" y="3" width="76" height="6" rx="3" fill="#e8c79a" stroke-width="2.5"/><circle cx="76" cy="6" r="4" fill="#e8c79a" stroke-width="2.5"/>`);
const YOYO = (c) => svg("0 0 50 50", `<circle cx="25" cy="25" r="21" fill="${c}"/><circle cx="25" cy="25" r="9" fill="#fffdf3" stroke-width="3"/><path class="spita" d="M25 8v8M25 34v8M8 25h8M34 25h8" stroke="#fff" stroke-width="3"/>`);

// ---------- subiectele ----------
export const BUCURIE2_S = {
  // ---------- treapta 1: bucurii mici ----------

  /* Bifa: un marker verde trage o bifă mare lângă cuvânt (ori două, ca la un mesaj citit). */
  bifa: {
    tarie: 2,
    cat: 1350,
    alege: (z, p) => ({ c: unul(z, ["#3ccc5c", "#2f9bff", "#19c9c0"]), s: parte(z), doua: p.fel === "doua" }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = (v.doua ? 104 : 84) * f, h = w * 100 / 140, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.3 });
      vesel(U, ["bula", "nor", "hex"], ["verde", "turcoaz", "albastru"], "sare");
      const d = U.desen(BIFA(v.c, v.doua), { x: l.x, y: l.y, px: w });
      d.querySelectorAll("g").forEach((g, i) => g.querySelectorAll("path").forEach((p) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 300, delay: 120 + i * 260, fill: "both", easing: "cubic-bezier(.5,0,.2,1)" })));
      const [ex, ey] = pe([140, 100], l.x, l.y, w, v.doua ? 122 : 92, 16);
      U.aici(ex, ey, 4, 4).sclipiri(5, { t: v.doua ? 680 : 420, v: 0.6 });
    },
    sunet(F, { v }) { [0, v.doua ? 260 : null].filter((x) => x !== null).forEach((t) => { F.scartait(120 + t, 140, 0.05, 1300); F.scartait(220 + t, 200, 0.05, 1700); }); F.nota(v.doua ? 700 : 440, "xilofon", "E6", 300, 0.16); F.nota(v.doua ? 780 : 520, "xilofon", "A6", 400, 0.12); },
  },

  /* Like: pătratul albastru cu degetul mare sare lângă cuvânt; insigna roșie numără repede 1, 2, 3… */
  like: {
    tarie: 2.24,
    cat: 1500,
    alege: (z) => ({ s: parte(z), pana: 3 + Math.floor(z() * 4) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 70 * f, l = langa(U, w, w, { vrea: v.s, dy: -S.b * 0.3 });
      vesel(U, ["bula", "nor"], ["albastru", "turcoaz", "roz"], "sare");
      const d = U.desen(LIKE, { x: l.x, y: l.y, px: w, cadre: POC, cat: 320 });
      d.style.transformOrigin = "50% 100%";
      d.animate([{ transform: "rotate(0)" }, { transform: "rotate(-14deg)" }, { transform: "rotate(6deg)" }, { transform: "rotate(0)" }], { duration: 360, delay: 330 });
      const [bx, by] = pe([100, 100], l.x, l.y, w, 86, 16);
      const n = U.scris("1", { x: bx, y: by, m: 22, t: 360, cat: 200, cadre: POC });
      for (let i = 2; i <= v.pana; i++) U.cand(360 + (i - 1) * 140, () => { n.textContent = String(i); n.animate([{ scale: 1.5 }, { scale: 1 }], { duration: 140 }); });
      U.aici(l.x, l.y - w * 0.3, w * 0.3, 6).inimi(5, { t: 400, v: [80, 180] });
    },
    sunet(F, { v }) { F.poc(0, 0.22, 600); for (let i = 1; i <= v.pana; i++) F.nota(360 + (i - 1) * 140, "xilofon", ["C6", "D6", "E6", "G6", "A6", "C7"][i - 1], 160, 0.1); },
  },

  /* Pușculița: un bănuț sare din cuvânt, se rotește în aer și cade în pușculiță; ea țopăie. */
  pusculita: {
    tarie: 2.6,
    cat: 1600,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 92 * f, h = w * 104 / 130, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.2 });
      vesel(U, ["bula", "nor", "soare"], ["roz", "auriu", "galben"], "sare");
      const p = U.desen(PORC, { x: l.x, y: l.y, px: w, cadre: POC, cat: 300 });
      if (l.s < 0) p.firstChild.style.transform = "scaleX(-1)";
      const [fx, fy] = pe([130, 104], l.x, l.y, w, l.s < 0 ? 69 : 61, 24), m = 30 * f;
      const b = U.desen(BAN, { x: fx, y: fy - m * 0.4, px: m, t: 260, cat: 1, cadre: BRUSC, pana: 1060 });
      const A = U.aruncare(S.x + l.s * S.a * 0.4 - fx, S.y - S.b - (fy - m * 0.4), 0, 0, 90 * f, { n: 14 });
      b.animate(A.map(([x, y], i) => ({ transform: `translate(${x}px,${y}px) scaleX(${Math.cos(i * 1.3).toFixed(2)})` })), { duration: 760, delay: 280, fill: "both" });
      b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 60, delay: 1030, fill: "forwards" });
      U.drum(p, [[0, 0], [0, -14 * f, 0, 1, 0.35], [0, 0, 0, 1, 0.7], [0, -4 * f, 0, 1, 0.85], [0, 0]], { cat: 420, t: 1050 });
      U.aici(fx, fy, 6, 6).sclipiri(5, { t: 1060, v: 0.6 });
    },
    sunet(F) { F.glis(280, 500, 1400, 380, 0.06, "sine"); F.moneda(1040, 0.22); F.lemn(1060, 600, 0.1); F.boing(1080, 0.08, 220, 300); },
  },

  /* Inimioarele: urcă din cuvânt, legănându-se, de mărimi și culori felurite; sus se fac sclipiri. */
  inimioare: {
    tarie: 2.41,
    cat: 1500,
    alege: (z) => ({ n: 5 + Math.floor(z() * 3), c: unul(z, [["#ff5a94", "#ff9fc2", "#ff4b4b"], ["#ff5a94", "#8b5cff", "#ffb800"]]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25);
      vesel(U, ["bula", "nor"], ["roz", "crem"], "umfla");
      for (let i = 0; i < v.n; i++) {
        const q = (i + 0.5) / v.n, m = (26 + 18 * ((i * 7) % 3) / 2) * f, x = S.x + (q - 0.5) * S.a * 2, y = S.y - S.b * 0.2, t = 80 + i * 110;
        const d = U.desen(INIMA(v.c[i % v.c.length]), { x, y, px: m, t, cat: 200, cadre: APARE, pana: t + 1000 });
        const sus = 90 + 70 * ((i * 5) % 4) / 3;
        U.drum(d, Array.from({ length: 8 }, (_, j) => { const k = j / 7; return [Math.sin(k * Math.PI * 2 + i) * 14 * f, -sus * f * k, Math.sin(k * 6 + i) * 12, 1 - 0.2 * k]; }), { cat: 1000, t, usor: "ease-out" });
        U.aici(x, y - sus * f, 4, 4).sclipiri(2, { t: t + 950, v: 0.5 });
      }
    },
    sunet(F, { v }) { for (let i = 0; i < v.n; i++) F.nota(80 + i * 110, "harpa", ["C6", "E6", "G6", "A6", "C7", "E7", "G7"][i], 300, 0.08); F.sclipici(1000, 6, 0.04, 400); },
  },

  /* Broasca: sare din afara ecranului și se așază pe balon; gușa i se umflă: „oac!”. */
  broasca: {
    tarie: 4.52,
    cat: 1600,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 70 * f, h = w * 90 / 110, l = peCuvant(U, w, h, { dx: v.s * S.a * 0.5, adanc: 0.22 });
      vesel(U, ["nor", "bula", "pata"], ["verde", "turcoaz", "galben"], "sare", "", { d: 520 });
      const b = U.desen(BROASCA, { x: l.x, y: l.y, px: w });
      b.style.transformOrigin = "50% 100%";
      const x0 = (v.s > 0 ? U.W + w : -w) - l.x;
      U.drum(b, [...U.aruncare(x0, 40 * f, 0, 0, 160 * f, { n: 12, rot: -v.s * 30 }).map(([x, y, r], i) => [x, y, r * (1 - i / 12), 1, (i / 12) * 0.78]), [0, 0, 0, 1, 0.86], [0, 0, 0, 1, 1]], { cat: 620 });
      b.animate([{ transform: "scale(1)" }, { transform: "scale(1.2,.75)" }, { transform: "scale(.94,1.06)" }, { transform: "scale(1)" }], { duration: 280, delay: 520, composite: "add" });
      b.querySelector(".gusa").animate([{ transform: "scale(1)" }, { transform: "scale(1.8)" }, { transform: "scale(1)" }, { transform: "scale(1.9)" }, { transform: "scale(1)" }], { duration: 560, delay: 820 });
      U.scris("oac!", { x: l.x + v.s * w * 0.62, y: l.y - h * 0.5, m: 22, cls: "stg-scris--mana", t: 840, cat: 220, cadre: POC });
    },
    sunet(F) { F.fasait(0, 500, 1600, 500, 0.06); F.boing(520, 0.12, 180, 300); [840, 1120].forEach((t) => { F.glis(t, 220, 140, 130, 0.12, "sawtooth"); F.glis(t + 10, 330, 200, 120, 0.06, "square"); }); },
  },

  /* Floricelele: punga roșie cu alb sare lângă cuvânt și din ea pocnesc floricele, una după alta. */
  floricele: {
    tarie: 3.47,
    cat: 1600,
    alege: (z) => ({ s: parte(z), n: 9 + Math.floor(z() * 4) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 74 * f, h = w * 120 / 110, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.2 });
      vesel(U, ["zimti", "bula", "nor"], ["galben", "rosu", "crem"], "sare");
      const p = U.desen(PUNGA, { x: l.x, y: l.y, px: w, cadre: POC, cat: 280 });
      p.style.transformOrigin = "50% 100%";
      const [gx, gy] = pe([110, 120], l.x, l.y, w, 55, 34), m = 22 * f;
      for (let i = 0; i < v.n; i++) {
        const t = 260 + i * 90 + ((i * 37) % 50), el = U.desen(FLORICEA, { x: gx, y: gy, px: m, t, cat: 1, cadre: BRUSC, pana: t + 760 });
        const dx = (((i * 0.618) % 1) - 0.5) * 220 * f, sus = (60 + ((i * 41) % 60)) * f;
        U.drum(el, U.aruncare(0, 0, dx, podea(U, gy, m) + 10 * f, sus, { n: 10, rot: dx > 0 ? 300 : -300 }), { cat: 760, t });
        p.animate([{ transform: "scale(1)" }, { transform: "scale(1.06,.94)" }, { transform: "scale(1)" }], { duration: 90, delay: t });
      }
    },
    sunet(F, { v }) { for (let i = 0; i < v.n; i++) F.poc(260 + i * 90 + ((i * 37) % 50), 0.16, 380 + ((i * 53) % 300)); },
  },

  /* Baloanele de săpun: bagheta suflă, iar bulele irizate urcă și plutesc; ultima se sparge într-o stea. */
  bule: {
    tarie: 2.19,
    cat: 1700,
    alege: (z) => ({ s: parte(z), n: 5 + Math.floor(z() * 2) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 34 * f, h = w * 2, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.5 });
      vesel(U, ["bula", "nor"], ["gheata", "turcoaz", "roz"], "umfla", "plutesc");
      const b = U.desen(SAPUN, { x: l.x, y: l.y, px: w, cadre: APARE, cat: 200 });
      b.style.transformOrigin = "50% 90%";
      b.animate(LEGANA(-l.s * 10, 4, 0.7), { duration: 600, delay: 200 });
      const [cx, cy] = pe([60, 120], l.x, l.y, w, 30, 26);
      for (let i = 0; i < v.n; i++) {
        const m = (20 + ((i * 13) % 4) * 6) * f, t = 220 + i * 130, d = U.desen(BULA(id()), { x: cx, y: cy, px: m, t, cat: 200, cadre: [{ transform: "scale(.2)", opacity: 0 }, { transform: "none", opacity: 1 }], pana: t + 1100 });
        const dx = -l.s * (40 + i * 26) * f, sus = (50 + ((i * 29) % 5) * 22) * f;
        U.drum(d, Array.from({ length: 8 }, (_, j) => { const k = j / 7; return [dx * k + Math.sin(k * 5 + i) * 8 * f, -sus * k, 0, 1]; }), { cat: 1100, t, usor: "ease-out" });
        if (i === v.n - 1) { d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: t + 900, fill: "forwards" }); U.aici(cx + dx * 0.82, cy - sus * 0.82, 4, 4).stele(6, { t: t + 900, v: [80, 200], m: [5, 9] }); }
      }
    },
    sunet(F, { v }) { F.vant(200, 500, 0.05, 600, 1600); for (let i = 0; i < v.n; i++) F.glis(220 + i * 130, 600 + i * 90, 900 + i * 90, 160, 0.03, "sine"); F.poc(220 + (v.n - 1) * 130 + 900, 0.18, 900); F.sclipici(220 + (v.n - 1) * 130 + 920, 5, 0.05, 300); },
  },

  /* Floarea: din ghiveci crește tulpina, se desfac frunzele, apoi floarea, care zâmbește. */
  floare: {
    tarie: 1.72,
    cat: 1700,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#ff5a94", "#8b5cff", "#ff9d1f", "#2f9bff"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 60 * f, h = w * 170 / 100, l = langa(U, w, h, { vrea: v.s, dy: -S.b * 0.4 });
      vesel(U, ["nor", "bula", "soare"], ["verde", "roz", "crem"], "creste");
      const d = U.desen(FLOARE(v.c), { x: l.x, y: l.y, px: w, cadre: APARE, cat: 200 });
      d.querySelector(".tulpina").animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 500, delay: 200, fill: "both", easing: "ease-out" });
      d.querySelector(".frunza1").animate([{ transform: "scale(0)" }, { transform: "scale(1.15)" }, { transform: "none" }], { duration: 300, delay: 420, fill: "both" });
      d.querySelector(".frunza2").animate([{ transform: "scale(0)" }, { transform: "scale(1.15)" }, { transform: "none" }], { duration: 300, delay: 520, fill: "both" });
      const cap = d.querySelector(".cap");
      cap.animate([{ transform: "translateY(70px) scale(0) rotate(-90deg)" }, { transform: "translateY(0) scale(1.2) rotate(10deg)", offset: 0.7 }, { transform: "none" }], { duration: 520, delay: 640, fill: "both", easing: "cubic-bezier(.2,1.3,.4,1)" });
      cap.animate(LEGANA(8, 4, 0.6), { duration: 600, delay: 1160, composite: "add" });
      const [cx, cy] = pe([100, 170], l.x, l.y, w, 50, 58);
      U.aici(cx, cy, w * 0.5, w * 0.5).sclipiri(6, { t: 1000, v: 0.7 });
    },
    sunet(F) { F.urca(200, 500, 0.06); F.harpa(400, "C5", 10, 50, 0.08); F.nota(1000, "clopotel", "G6", 400, 0.08); F.nota(1080, "clopotel", "C7", 500, 0.07); },
  },

  /* Pana: scrie sub cuvânt un înflorit de caligrafie, cu cerneală, și pune un punct. */
  pana: {
    tarie: 4.32,
    cat: 1700,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#2f2a6b", "#8b1a4a", "#1d6fd6"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), L = Math.min(U.W - 30, S.a * 2.3 + 40 * f), H = 40 * f, x = S.x, y = Math.min(U.H - H, balonul(U).jos + H * 0.3);
      vesel(U, ["carte", "bula", "panglica"], ["hartie", "crem"], "pagina");
      const d = `M4 ${H * 0.6}C${L * 0.15} ${H * 0.95} ${L * 0.25} ${-H * 0.2} ${L * 0.36} ${H * 0.45}S${L * 0.42} ${H * 0.95} ${L * 0.5} ${H * 0.5}${L * 0.62} ${-H * 0.1} ${L * 0.72} ${H * 0.5}${L * 0.9} ${H * 0.9} ${L - 4} ${H * 0.3}`;
      const s = U.desen(`<svg viewBox="0 0 ${L.toFixed(0)} ${H.toFixed(0)}"><path d="${d}" fill="none" stroke="${v.c}" stroke-width="${(4 * f).toFixed(1)}" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>`, { x, y, px: L });
      const cale = s.querySelector("path");
      cale.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 760, delay: 200, fill: "both", easing: "ease-in-out" });
      // pana: vârful ei (jos, la mijloc) stă în colțul de sus al scrisului, apoi urmează drumul cernelii
      const w = 30 * f, p = U.desen(PANA, { x: x - L / 2, y: y - H / 2 - (w * 140) / 120, px: w, cadre: APARE, cat: 160, pana: 1300 });
      p.style.transformOrigin = "50% 100%";
      const tot = cale.getTotalLength(), pts = Array.from({ length: 16 }, (_, i) => { const q = cale.getPointAtLength((tot * i) / 15); return [q.x, q.y, 18 + Math.sin(i) * 6, 1]; });
      U.drum(p, pts, { cat: 760, t: 200, usor: "ease-in-out", fill: "forwards" });
      U.scris(".", { x: x + L / 2 + 6 * f, y: y + H * 0.1, m: 40, cls: "stg-scris--cerneala", t: 1000, cat: 80, cadre: BRUSC }).style.setProperty("--cer", v.c);
    },
    sunet(F) { F.hartie(200, 760, 0.06); F.lemn(1000, 1800, 0.12); F.nota(1050, "harpa", "E6", 400, 0.08); },
  },

  /* Soarele: răsare din spatele balonului, cu razele învârtindu-se, și zâmbește. */
  soare: {
    tarie: 1.4,
    cat: 1700,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = Math.max(130 * f, S.a * 1.3), b = balonul(U), x = S.x + v.s * S.a * 0.5, y = b.sus + w * 0.12;
      vesel(U, ["nor", "bula", "soare"], ["galben", "portocaliu", "crem"], "sare", "", { d: 200 });
      const d = U.desen(SOARE, { x, y, px: w, spate: true, cat: 700, usor: "cubic-bezier(.2,.9,.3,1)", cadre: [{ transform: `translateY(${w * 0.5}px) scale(.6)`, opacity: 0 }, { transform: "none", opacity: 1 }] });
      d.querySelector(".raze").animate([{ transform: "rotate(0)" }, { transform: "rotate(60deg)" }], { duration: 1700, fill: "both" });
      U.aici(x, y, w * 0.4, w * 0.4).raze({ n: 12, c: ["#fff27a", "#ffe34d"], t: 400, v: 0.8, r: 0.4, a: 0.22 });
    },
    sunet(F) { F.harpa(0, "G4", 12, 45, 0.08, [0, 4, 7]); F.nota(560, "coarde", "C4+E4+G4", 900, 0.08); F.nota(700, "clopotel", "E7", 600, 0.06); },
  },

  // ---------- treptele 2–3: sporturi ----------

  /* Tenisul: racheta lovește, mingea fulgeră spre cuvânt și lasă un nor de cretă: as! */
  tenis: {
    tarie: 1.46,
    cat: 1600,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 46 * f, h = w * 160 / 60, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.4, gol: 30 * f });
      vesel(U, ["zimti", "stea", "bula"], ["verde", "galben", "turcoaz"], "pocneste", "", { d: 460 });
      const r = U.desen(RACHETA, { x: l.x, y: l.y, px: w, cadre: APARE, cat: 160, pana: 900 });
      r.style.transformOrigin = "50% 95%";
      // se trage înapoi, departe de cuvânt, apoi lovește până aproape de verticală
      r.animate([{ transform: `rotate(${l.s * 40}deg)` }, { transform: `rotate(${l.s * 55}deg)`, offset: 0.5 }, { transform: `rotate(${-l.s * 8}deg)`, offset: 0.75 }, { transform: `rotate(${-l.s * 4}deg)` }], { duration: 520, fill: "both", easing: "ease-in" });
      const m = 22 * f, [bx, by] = pe([60, 160], l.x, l.y, w, 30, 50), b = U.desen(TENIS, { x: bx, y: by, px: m, t: 0, cat: 1, cadre: APARE });
      U.drum(b, [[0, 0], [0, -30 * f, 0, 1, 0.5], [0, -6 * f, 0, 1, 0.72], [S.x + l.s * S.a * 0.6 - bx, S.y - by, -l.s * 720, 1, 1]], { cat: 470, usor: "linear", fill: "forwards" });
      b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 60, delay: 460, fill: "forwards" });
      U.aici(S.x + l.s * S.a * 0.6, S.y, 6, 6).fum(6, { t: 460, c: ["#fffdf3", "#e8f6c8"], m: [10, 18], v: [80, 220], gr: 0 });
      U.aici(S.x + l.s * S.a * 0.6, S.y, 6, 6).scantei(12, { t: 460, c: ["#d8f23f", "#fff", "#fff27a"] });
      U.zguduie(4, 460, 220);
    },
    sunet(F) { F.fasait(100, 600, 1200, 220, 0.06); F.lemn(360, 700, 0.42); F.toba(362, 0.18); F.fasait(370, 2400, 4800, 120, 0.12); F.toba(460, 0.34); F.aplauze(560, 900, 0.18); },
  },

  /* Voleiul: mingea e ridicată sus, deasupra balonului, apoi lovită în jos, cu putere. */
  volei: {
    tarie: 0.91,
    cat: 1650,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), m = 34 * f, b = balonul(U), x0 = S.x - v.s * (S.a + 80 * f), xs = S.x + v.s * S.a * 0.2, ys = b.sus - 90 * f, xj = S.x + v.s * (S.a + 60 * f), yj = Math.min(U.H - 14, b.jos + 20 * f);
      vesel(U, ["zimti", "stea"], ["albastru", "galben", "turcoaz"], "pocneste", "", { d: 820 });
      const d = U.desen(VOLEI, { x: x0, y: S.y, px: m, cat: 120, cadre: APARE });
      U.drum(d, [...U.aruncare(0, 0, xs - x0, ys - S.y, 60 * f, { n: 10, rot: v.s * 300 }).map(([x, y, r], i) => [x, y, r, 1, (i / 10) * 0.62]), [xs - x0, ys - S.y - 8 * f, v.s * 320, 1, 0.7], [xj - x0, yj - S.y, v.s * 720, 1, 0.86], [xj - x0 + v.s * 40 * f, yj - S.y - 50 * f, v.s * 820, 1, 1]], { cat: 1100, fill: "forwards" });
      U.aici(xs, ys, 6, 6).scantei(10, { t: 760 });
      U.aici(xj, yj, 10, 4).fum(5, { t: 950, m: [10, 18], c: ["#f3e4c8", "#fffdf3"], gr: 0 });
      U.zguduie(6, 950, 260);
    },
    sunet(F) { F.lemn(0, 500, 0.3); F.glis(40, 400, 900, 600, 0.04, "sine"); F.toba(760, 0.3); F.lemn(762, 700, 0.4); F.fasait(770, 3000, 500, 180, 0.14); F.timpan(950, "D2", 0.4); F.multime(1000, 900, 0.18); },
  },

  /* Golful: mingea se rostogolește pe sub balon și cade în gaură, lângă steguleț: clinc! */
  golf: {
    tarie: 2.25,
    cat: 1800,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#ff4b4b", "#ffe34d", "#2f9bff"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 54 * f, h = w * 100 / 80, b = balonul(U), y = Math.min(U.H - h / 2 - 4, b.jos + h * 0.1), xg = la(S.x + v.s * (S.a + 50 * f), w, U.W - w);
      vesel(U, ["bula", "nor", "panglica"], ["verde", "albastru", "crem"], "sare", "", { d: 900 });
      const g = U.desen(GAURA(v.c), { x: xg, y, px: w, cadre: APARE, cat: 200 });
      g.querySelector(".steag").animate([{ transform: "scaleX(1)" }, { transform: "scaleX(.8) skewY(4deg)" }, { transform: "scaleX(1)" }], { duration: 300, iterations: 5 });
      const [hx, hy] = pe([80, 100], xg, y, w, 30, 88), m = 14 * f, x0 = S.x - v.s * (S.a + 40 * f);
      const mi = U.desen(GOLF, { x: x0, y: hy - m * 0.4, px: m, cadre: APARE, cat: 120 });
      U.drum(mi, [[0, 0, 0], [(hx - x0) * 0.7, 0, v.s * 540, 1, 0.55], [(hx - x0) * 0.93, -2 * f, v.s * 700, 1, 0.8], [hx - x0, 0, v.s * 760, 1, 0.88], [hx - x0, 8 * f, v.s * 760, 0.4, 1]], { cat: 1000, t: 100, usor: "ease-out", fill: "forwards" });
      mi.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 80, delay: 1080, fill: "forwards" });
      U.aici(hx, hy - 6 * f, 6, 6).sclipiri(5, { t: 1080, v: 0.6 });
    },
    sunet(F) { F.lemn(80, 1500, 0.3); F.rostogol(100, 900, 0.1); F.lemn(1000, 2400, 0.18); F.lemn(1060, 1900, 0.16); F.nota(1100, "xilofon", "G6", 300, 0.12); F.aplauze(1150, 900, 0.18); },
  },

  /* Skateboardul: vine pe roți, sare peste cuvânt cu o întoarcere (kickflip) și aterizează. */
  skate: {
    tarie: 1.73,
    cat: 1700,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#ff5a94", "#8b5cff", "#19c9c0", "#ff9d1f"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 110 * f, b = balonul(U), y = Math.min(U.H - 20 * f, b.jos + 8 * f), x0 = -v.s * (U.W / 2 + w), x1 = v.s * (U.W / 2 + w);
      vesel(U, ["zimti", "stea", "bula"], ["roz", "mov", "turcoaz"], "pocneste", "", { d: 600 });
      const s = U.desen(SKATE(v.c), { x: S.x, y, px: w });
      const sus = (b.jos - b.sus) * 0.9 + 30 * f;
      s.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${-v.s * S.a * 1.4}px) rotate(0)`, offset: 0.3 }, { transform: `translateX(${-v.s * S.a * 0.7}px) translateY(${-sus * 0.85}px) rotate(${-v.s * 12}deg) scaleY(-1)`, offset: 0.45 }, { transform: `translateX(0) translateY(${-sus}px) rotate(0) scaleY(1)`, offset: 0.55 }, { transform: `translateX(${v.s * S.a * 0.8}px) translateY(0) rotate(${v.s * 8}deg)`, offset: 0.7 }, { transform: `translateX(${x1}px) rotate(0)` }], { duration: 1500, fill: "both", easing: "linear" });
      U.aici(S.x + v.s * S.a * 0.8, y, 10, 4).fum(4, { t: 1050, m: [8, 14], gr: 0 });
    },
    sunet(F) { F.rostogol(0, 450, 0.12); F.lemn(450, 500, 0.4); F.fasait(460, 900, 2000, 300, 0.08); F.lemn(1050, 380, 0.42); F.toba(1052, 0.2); F.rostogol(1060, 450, 0.1); },
  },

  /* Ping-pongul: pe o măsuță sub balon, mingea sare repede stânga-dreapta, apoi o lovitură tare. */
  pingpong: {
    tarie: 3.21,
    cat: 1750,
    alege: (z) => ({ s: parte(z), n: 5 + Math.floor(z() * 2) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = Math.min(U.W - 20, Math.max(170 * f, S.a * 2)), h = w * 70 / 200, b = balonul(U), y = Math.min(U.H - h / 2 - 4, b.jos + h * 0.3);
      vesel(U, ["bula", "hex", "zimti"], ["verde", "portocaliu", "albastru"], "sare", "", { d: 300 });
      U.desen(MASA, { x: S.x, y, px: w, cadre: APARE, cat: 200 });
      const [ax, ay] = pe([200, 70], S.x, y, w, 20, 22), [bx] = pe([200, 70], S.x, y, w, 180, 22), m = 12 * f;
      const mi = U.desen(PINGPONG, { x: ax, y: ay - m / 2, px: m, cadre: APARE, cat: 100 });
      const pts = [];
      for (let i = 0; i <= v.n; i++) { const k = i / v.n, x = (i % 2 ? bx - ax : 0); pts.push([x, 0, 0, 1, k * 0.8]); if (i < v.n) pts.push([((i % 2 ? bx - ax : 0) + (i % 2 ? 0 : bx - ax)) / 2, -30 * f, 0, 1, (k + 0.5 / v.n) * 0.8]); }
      const last = pts.at(-1)[0];
      pts.push([last + (last ? 1 : -1) * 260 * f, -60 * f, 0, 1, 1]);
      U.drum(mi, pts, { cat: 1400, t: 120, fill: "forwards" });
    },
    sunet(F, { v }) { for (let i = 0; i <= v.n; i++) { const t = 120 + (i / v.n) * 0.8 * 1400; F.lemn(t, i % 2 ? 1800 : 1500, 0.18); F.lemn(t + 40, 2600, 0.06); } F.fasait(120 + 0.8 * 1400, 2000, 5000, 200, 0.12); F.aplauze(1400, 700, 0.14); },
  },

  /* Șahul: calul sare în L pe o tablă mică, iar regele se culcă: șah mat! */
  sah: {
    tarie: 2.29,
    cat: 1800,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), n = 4, c = 26 * f, w = n * c, h = 2 * c, l = langa(U, w, h + c * 1.6, { vrea: v.s, dy: S.b * 0.3 }), y = l.y + c * 0.6;
      vesel(U, ["scut", "hex", "carte"], ["noapte", "hartie", "crem"], "pagina");
      U.desen(TABLA(n), { x: l.x, y, px: w, cadre: APARE, cat: 200 });
      const p = (i, j) => [l.x - w / 2 + c * (i + 0.5), y - h / 2 + c * (j + 0.5)], [kx, ky] = p(3, 0), [cx0, cy0] = p(1, 1);
      const r = U.desen(REGE, { x: kx, y: ky - c * 0.35, px: c * 0.85, cadre: APARE, cat: 200 });
      r.style.transformOrigin = "50% 95%";
      const cal = U.desen(CAL, { x: cx0, y: cy0 - c * 0.3, px: c * 0.85, cadre: APARE, cat: 200 });
      const [mx] = p(3, 1);
      U.drum(cal, [[0, 0], [0, -c * 0.8, 0, 1.15, 0.25], [mx - cx0, -c * 0.8, 0, 1.15, 0.55], [kx - cx0, ky - cy0, 0, 1, 1]], { cat: 600, t: 300, usor: "ease-in-out", fill: "forwards" });
      r.animate([{ transform: "none" }, { transform: `rotate(${v.s * 80}deg) translateY(${-c * 0.05}px)` }], { duration: 320, delay: 900, fill: "forwards", easing: "cubic-bezier(.5,0,.8,1)" });
      U.scris("șah mat!", { x: l.x, y: y - h / 2 - c * 0.9, m: 22, cls: "stg-scris--mana", t: 1050, cat: 240, cadre: POC });
    },
    sunet(F) { F.lemn(300, 900, 0.2); F.lemn(900, 700, 0.3); F.lemn(1180, 400, 0.24); F.sir(1050, "corn", "C4 G4", 160, 500, 0.12); },
  },

  /* Cubul: rândurile se răsucesc de câteva ori, iar la sfârșit fața e de o singură culoare. */
  rubik: {
    tarie: 1.5,
    cat: 1750,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#3ccc5c", "#ffe34d", "#2f9bff", "#ff5a94"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 74 * f, l = langa(U, w, w, { vrea: v.s, dy: -S.b * 0.2 });
      vesel(U, ["hex", "romb", "scut"], ["albastru", "verde", "galben"], "roteste");
      const toate = ["#3ccc5c", "#ffe34d", "#2f9bff", "#ff5a94", "#ff9d1f", "#fffdf3"], fete = Array.from({ length: 9 }, (_, i) => toate[(i * 5 + 2) % 6]);
      const d = U.desen(CUB(fete), { x: l.x, y: l.y, px: w, cadre: POC, cat: 260 });
      for (let k = 0; k < 4; k++) {
        const t = 320 + k * 170;
        d.animate([{ transform: "rotate(0)" }, { transform: `rotate(${(k % 2 ? 1 : -1) * 12}deg)` }, { transform: "rotate(0)" }], { duration: 150, delay: t });
        U.cand(t + 80, () => d.querySelectorAll("rect").forEach((r, i) => r.setAttribute("fill", k === 3 ? v.c : toate[(i * (k + 3) + k) % 6])));
      }
      U.cand(1000, () => d.animate([{ filter: "none" }, { filter: "brightness(1.4) drop-shadow(0 0 10px #fff27a)" }, { filter: "none" }], { duration: 500 }));
      U.aici(l.x, l.y, w * 0.5, w * 0.5).sclipiri(7, { t: 1000, v: 0.7 });
    },
    sunet(F) { for (let k = 0; k < 4; k++) { F.clic(320 + k * 170, 0.2, 2200); F.clic(360 + k * 170, 0.16, 2800); } F.sclipici(1000, 8, 0.06, 500); F.nota(1000, "xilofon", "C6+E6+G6", 500, 0.1); },
  },

  /* Zmeul: urcă pe sfoară peste balon, cu coada fluturând, și face o buclă. */
  zmeu: {
    tarie: 2.24,
    cat: 1800,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#ff5a94", "#2f9bff", "#ff9d1f", "#8b5cff"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 54 * f, h = w * 180 / 80, b = balonul(U), x = S.x + v.s * S.a * 0.8, y = Math.max(h * 0.3, b.sus - h * 0.25);
      vesel(U, ["nor", "bula"], ["albastru", "gheata", "turcoaz"], "sare", "", { d: 200 });
      const z = U.desen(ZMEU(v.c), { x, y, px: w });
      z.style.transformOrigin = "50% 20%";
      z.animate([{ transform: `translate(${-v.s * 200 * f}px,${U.H * 0.5}px) rotate(${-v.s * 30}deg)`, opacity: 0 }, { transform: `translate(${-v.s * 60 * f}px,${60 * f}px) rotate(${-v.s * 10}deg)`, opacity: 1, offset: 0.4 }, { transform: `translate(0,0) rotate(${v.s * 15}deg)`, offset: 0.6 }, { transform: "translate(0,0) rotate(" + v.s * 375 + "deg)", offset: 0.85 }, { transform: `translate(0,0) rotate(${v.s * 360}deg)` }], { duration: 1300, fill: "both", easing: "ease-out" });
      z.querySelector(".coada").animate([{ transform: "skewX(0)" }, { transform: "skewX(12deg)" }, { transform: "skewX(-12deg)" }, { transform: "skewX(0)" }], { duration: 400, iterations: 4 });
      U.aici(x, y, w, w).sclipiri(4, { t: 1100, v: 0.5 });
    },
    sunet(F) { F.vant(0, 1300, 0.08, 300, 1200); F.harpa(500, "D5", 8, 60, 0.07); F.fasait(900, 600, 2400, 400, 0.08); },
  },

  /* Pianul: clapele se aprind într-un glissando, apoi un acord, iar notele zboară. */
  pian: {
    tarie: 1.06,
    cat: 1700,
    alege: (z) => ({ s: parte(z), sus: z() < 0.5 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), n = 10, w = Math.min(U.W - 20, (n * 20 + 8) * 0.85 * f), h = w * 70 / (n * 20 + 8), b = balonul(U), y = Math.min(U.H - h / 2 - 4, b.jos + h * 0.45);
      vesel(U, ["bula", "nor", "carte"], ["noapte", "mov", "crem"], "sare", "val");
      const d = U.desen(PIAN(n), { x: S.x, y, px: w, cadre: APARE, cat: 200 });
      for (let i = 0; i < n; i++) { const k = v.sus ? i : n - 1 - i; d.querySelector(`.c${k}`).animate([{ fill: "#fffdf3" }, { fill: VESELE[k % VESELE.length] }, { fill: "#fffdf3" }], { duration: 260, delay: 200 + i * 55 }); }
      for (const k of [1, 4, 7]) d.querySelector(`.c${k}`).animate([{ fill: "#fffdf3" }, { fill: "#ffe34d" }, { fill: "#fffdf3" }], { duration: 500, delay: 820 });
      U.aici(S.x, y - h / 2, w * 0.4, 6).note(8, { t: 820, v: [120, 260] });
    },
    sunet(F, { v }) { const sc = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5"]; for (let i = 0; i < 10; i++) F.nota(200 + i * 55, "ciupit", v.sus ? sc[i] : sc[9 - i], 300, 0.1); F.nota(820, "ciupit", "C4+E4+G4+C5", 900, 0.12); F.nota(820, "coarde", "C3+G3", 800, 0.05); },
  },

  /* Toba: bețele lovesc de două ori, apoi talgerul: ba-dum-țss! */
  toba: {
    tarie: 0.79,
    cat: 1500,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), w = 104 * f, h = w * 130 / 160, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.3 });
      vesel(U, ["zimti", "stea"], ["rosu", "galben", "portocaliu"], "pocneste", "", { d: 560 });
      const d = U.desen(TOBA, { x: l.x, y: l.y, px: w, cadre: POC, cat: 240 });
      const [tx, ty] = pe([160, 130], l.x, l.y, w, 62, 58), [cx, cy] = pe([160, 130], l.x, l.y, w, 126, 22);
      for (const [i, t, tinta] of [[0, 260, [tx - 14 * f, ty]], [1, 420, [tx + 14 * f, ty]], [0, 600, [cx, cy]]]) {
        const s = U.desen(BAT, { x: tinta[0] + (i ? 1 : -1) * 26 * f, y: tinta[1] - 24 * f, px: 52 * f, t: 200, cat: 120, cadre: APARE, pana: 1200 });
        s.style.transformOrigin = i ? "100% 50%" : "0 50%";
        s.animate([{ transform: `rotate(${i ? 30 : -30}deg)` }, { transform: `rotate(${i ? -18 : 18}deg)` }, { transform: `rotate(${i ? 20 : -20}deg)` }], { duration: 160, delay: t - 80, fill: "both" });
      }
      d.querySelectorAll(".talger, .talger2").forEach((x) => x.animate([{ transform: "rotate(0)" }, { transform: "rotate(-14deg)" }, { transform: "rotate(9deg)" }, { transform: "rotate(-5deg)" }, { transform: "rotate(0)" }], { duration: 700, delay: 600 }));
      U.aici(cx, cy, 20 * f, 4).sclipiri(5, { t: 600, v: 0.6 });
    },
    sunet(F) { F.toba(260, 0.5); F.timpan(420, "G2", 0.4); F.toba(424, 0.2); F.talger(600, 0.3, 1100); },
  },

  /* Yo-yo-ul: coboară pe sfoară de deasupra balonului, se învârte, urcă și face „ocolul lumii”. */
  yoyo: {
    tarie: 8.71,
    cat: 1800,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#ff4b4b", "#2f9bff", "#3ccc5c", "#ffb800"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1.25), m = 34 * f, b = balonul(U), x = S.x + v.s * (S.a + 30 * f) > U.W - m ? S.x - v.s * (S.a + 30 * f) : S.x + v.s * (S.a + 30 * f), y0 = Math.max(10, b.sus - 50 * f), L = Math.min(U.H - y0 - m, (b.jos - y0) * 0.9);
      vesel(U, ["bula", "nor", "hex"], ["rosu", "albastru", "verde"], "sare", "", { d: 300 });
      const fir = U.desen(`<svg viewBox="0 0 10 100" preserveAspectRatio="none" style="height:${L.toFixed(0)}px"><path d="M5 0v100" stroke="#1a1033" stroke-width="2"/></svg>`, { x, y: y0 + L / 2, px: 10 * f, cls: "stg-fir" });
      fir.style.transformOrigin = "50% 0";
      fir.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)", offset: 0.3 }, { transform: "scaleY(1)", offset: 0.45 }, { transform: "scaleY(0.1)", offset: 0.65 }, { transform: "scaleY(0.1)" }], { duration: 1500, fill: "both", easing: "ease-in-out" });
      const yo = U.desen(YOYO(v.c), { x, y: y0, px: m });
      yo.animate([{ transform: "translateY(0) rotate(0)" }, { transform: `translateY(${L}px) rotate(${v.s * 720}deg)`, offset: 0.3 }, { transform: `translateY(${L}px) rotate(${v.s * 1260}deg)`, offset: 0.45 }, { transform: `translateY(${L * 0.1}px) rotate(${v.s * 1800}deg)`, offset: 0.65 }, { transform: `translate(${v.s * 50 * f}px,${-40 * f}px) rotate(${v.s * 2100}deg)`, offset: 0.8 }, { transform: `translate(0,${L * 0.1}px) rotate(${v.s * 2400}deg)` }], { duration: 1500, fill: "both", easing: "ease-in-out" });
    },
    sunet(F) { F.glis(0, 900, 300, 450, 0.06, "sine"); F.fasait(450, 1500, 1500, 220, 0.05, 3); F.glis(680, 300, 900, 300, 0.06, "sine"); F.fasait(980, 600, 2400, 300, 0.08); },
  },
};
