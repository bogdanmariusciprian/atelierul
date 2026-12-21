// =========================================================
// SUBIECTELE BUCURIEI (3): pentru șirurile lungi, când cuvântul stă în mijlocul ecranului.
//   4–5 la rând: racheta cu numărătoare, seiful, cufărul, cortina, cadoul, tortul, nivelul nou, tabela
//                cu plăcuțe, vulcanul cu confetti, curcubeul;
//   6–8 la rând: podiumul, valul din tribune, steaua căzătoare, OZN-ul, avionul cu banner, coroana,
//                globul disco, orchestra;
//   9+ la rând:  galaxia, aleea vedetelor, recordul, parada, flacăra, aurora, artificiile peste oraș.
// Cum se scrie un subiect: joc-mesaje-unelte.js. Fulgerele pe tot ecranul: cel mult două, rare și slabe.
// =========================================================
import { TUS, VESELE, AUR, svg, unul, intre, la, id, POC, APARE, BRUSC, LEGANA, TREMUR, CRESTE, langa, deasupra, pe, stea, peCuvant, podea, balonul } from "./joc-mesaje-unelte.js";

const txt = (x, y, m, c, s, { a = "middle", gros = m / 9 } = {}) => `<text x="${x}" y="${y}" font-family="Bangers, Arial Black, sans-serif" font-size="${m}" text-anchor="${a}" fill="${c}" stroke="${TUS}" stroke-width="${gros.toFixed(1)}" paint-order="stroke">${s}</text>`;
const mare = (U, forme, culori, intra = "zare", litere = "curcubeu", o = {}) => U.balon(unul(U.zar, forme), unul(U.zar, culori), intra, litere, "topeste", o);
const parte = (z) => (z() < 0.5 ? 1 : -1);

// ---------- desenele ----------
const RACHETA = svg("0 0 80 180", `<g class="flacara tb-sus"><path d="M28 146c-6 14 0 26 12 34 12-8 18-20 12-34z" fill="#ff9d1f"/><path d="M34 148c-3 8 0 14 6 20 6-6 9-12 6-20z" fill="#ffe34d" stroke="none"/></g><path d="M40 4c20 18 26 50 22 92l-6 52H24l-6-52C14 54 20 22 40 4z" fill="#fffdf3"/><path d="M40 4c10 9 16 20 19 34H21C24 24 30 13 40 4z" fill="#ff4b4b"/><circle cx="40" cy="70" r="12" fill="#8fd0ff" stroke-width="4"/><path d="M35 65c2-3 5-4 8-4" stroke="#fff" stroke-width="3"/><path d="M18 96 4 128l18-6zM62 96l14 32-18-6z" fill="#ff4b4b"/><path d="M40 112v34" stroke="#ff4b4b" stroke-width="6"/>`);
const RAMPA = svg("0 0 120 40", `<path d="M10 36h100" stroke-width="7"/><path d="M30 36 42 8h36l12 28" fill="#9aa6c4"/><path d="M48 8v28M72 8v28" stroke-width="3"/>`);
const SEIF = svg("0 0 140 140", `<rect x="6" y="6" width="128" height="122" rx="12" fill="#5a5274"/><g class="interior"><rect x="18" y="18" width="104" height="98" rx="6" fill="#ffe98a" stroke-width="4"/>${[30, 52, 74, 96].map((x) => `<circle cx="${x + 6}" cy="98" r="9" fill="#ffc21a" stroke-width="3"/>`).join("")}<path d="M28 74h84" stroke-width="4"/></g><g class="usa tb-st"><rect x="18" y="18" width="104" height="98" rx="6" fill="#7d76a0"/><g class="disc tb"><circle cx="70" cy="62" r="26" fill="#cfc9dd"/><circle cx="70" cy="62" r="18" fill="#9aa6c4" stroke-width="3"/>${Array.from({ length: 12 }, (_, i) => { const u = (i * 30 * Math.PI) / 180; return `<path d="M${(70 + Math.cos(u) * 21).toFixed(1)} ${(62 + Math.sin(u) * 21).toFixed(1)}L${(70 + Math.cos(u) * 25).toFixed(1)} ${(62 + Math.sin(u) * 25).toFixed(1)}" stroke-width="2"/>`; }).join("")}<path d="M70 44v10" stroke="#ff4b4b" stroke-width="4"/></g><path d="M104 92v18" stroke-width="7"/><path d="M28 30h20" stroke="#9a93bd" stroke-width="4"/></g><path d="M18 128v8M122 128v8" stroke-width="8"/>`);
const CUFAR = svg("0 0 140 120", `<g class="capac tb-jos"><path d="M12 50c0-30 116-30 116 0z" fill="#a8642e"/><path d="M12 50c0-30 116-30 116 0" stroke="#ffc21a" stroke-width="5"/><path d="M40 28v22M100 28v22" stroke="#ffc21a" stroke-width="8"/></g><rect x="12" y="50" width="116" height="62" rx="6" fill="#8a5022"/><path d="M40 50v62M100 50v62" stroke="#ffc21a" stroke-width="8"/><path d="M40 50v62M100 50v62" stroke-width="2"/><rect x="60" y="56" width="20" height="24" rx="4" fill="#ffc21a" stroke-width="4"/><circle cx="70" cy="68" r="3.5" fill="${TUS}" stroke="none"/><path d="M20 62h20M106 62h16" stroke="#b8732f" stroke-width="3"/>`);
const CORTINA = (H, s) => `<svg viewBox="0 0 100 ${H.toFixed(0)}" preserveAspectRatio="none" style="height:${H.toFixed(0)}px"><defs><linearGradient id="${s}" x1="0" x2="1"><stop offset="0" stop-color="#a5122a"/><stop offset=".25" stop-color="#e0303c"/><stop offset=".5" stop-color="#a5122a"/><stop offset=".75" stop-color="#e0303c"/><stop offset="1" stop-color="#a5122a"/></linearGradient></defs><rect width="100" height="${H.toFixed(0)}" fill="url(#${s})"/><path d="M0 0h100v26H0z" fill="#ffc21a"/><path d="M0 26h100" stroke="#1a1033" stroke-width="3"/></svg>`;
const CADOU = (c, f) => svg("0 0 120 130", `<g class="capac"><path d="M60 30c-10-26-40-20-28-4 6 6 20 6 28 4zM60 30c10-26 40-20 28-4-6 6-20 6-28 4z" fill="${f}"/><rect x="8" y="30" width="104" height="24" rx="5" fill="${c}"/><path d="M52 30h16v24H52z" fill="${f}"/></g><rect x="16" y="54" width="88" height="70" rx="5" fill="${c}"/><path d="M52 54h16v70H52z" fill="${f}"/><path d="M24 64c4-4 10-6 16-6" stroke="#fff" stroke-width="4" opacity=".5"/>`);
const TORT = svg("0 0 140 160", `${[0, 1, 2].map((i) => `<g class="lum${i}"><path class="fl tb-jos" d="M${44 + i * 26} 10c-6 8-6 14 0 18 6-4 6-10 0-18z" fill="#ffc21a" stroke-width="2.5" opacity="0"/></g><rect x="${40 + i * 26}" y="28" width="8" height="26" rx="3" fill="${["#ff5a94", "#2f9bff", "#3ccc5c"][i]}" stroke-width="3"/>`).join("")}<path d="M28 56h84v30H28z" fill="#ffd6e6"/><path d="M28 56h84v8c-8 8-14-6-21 4-7-10-14 6-21-2-7 8-14-6-21 2-7-8-14 6-21-4z" fill="#fff" stroke="none"/><path d="M16 86h108v36H16z" fill="#ff9fc2"/><path d="M8 122h124v30H8z" fill="#ff5a94"/><path d="M16 86h108M8 122h124" stroke-width="4"/>${[30, 56, 84, 110].map((x) => `<circle cx="${x}" cy="104" r="5" fill="#ffe34d" stroke-width="2"/>`).join("")}<path d="M4 154h132" stroke-width="6"/>`);
const VULCAN = svg("0 0 220 150", `<path d="M4 146 82 30h56l78 116z" fill="#8a5a3a"/><path d="M82 30h56l-8 12c-12 6-28 6-40 0z" fill="#ff4b4b"/><path d="M96 34c6 4 22 4 28 0" stroke="#ffc21a" stroke-width="4"/><path d="M60 80l18 10M150 70l-14 14M120 110l20 12M70 120l16-6" stroke="#6b4428" stroke-width="5"/><path d="M84 32c-6 30-2 56 4 80" stroke="#ff9d1f" stroke-width="7" opacity=".85"/>`);
const PODIUM = svg("0 0 300 150", `<rect x="104" y="16" width="92" height="134" fill="#ffc21a"/><rect x="10" y="56" width="94" height="94" fill="#cfd8e8"/><rect x="196" y="80" width="94" height="70" fill="#e8a35c"/>${txt(150, 92, 60, "#fff", "1")}${txt(57, 118, 46, "#fff", "2")}${txt(243, 130, 40, "#fff", "3")}<path d="M110 26h80M16 64h82M202 88h82" stroke="#fff" stroke-width="4" opacity=".55"/>`);
const OM = (c) => svg("0 0 40 70", `<g class="mana tb-jos"><path d="M10 34 4 12M30 34l6-22" stroke-width="5"/><path d="M10 34 4 12M30 34l6-22" stroke="${c}" stroke-width="2"/></g><path d="M8 66V42c0-8 6-12 12-12s12 4 12 12v24z" fill="${c}"/><circle cx="20" cy="20" r="10" fill="#ffd9b8"/><path d="M16 22q4 4 8 0" stroke-width="2"/>`);
const STEA = (g) => `<svg viewBox="0 0 400 60"><defs><linearGradient id="${g}"><stop offset="0" stop-color="#fff27a" stop-opacity="0"/><stop offset=".85" stop-color="#fff6c2" stop-opacity=".9"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><path d="M0 30 380 22v16z" fill="url(#${g})"/><path d="${stea(380, 30, 22, 9)}" fill="#fff27a" stroke="#1a1033" stroke-width="4" stroke-linejoin="round"/></svg>`;
const OZN = svg("0 0 160 90", `<path d="M54 40c0-20 52-20 52 0z" fill="#bfeaff" fill-opacity=".85"/><path d="M64 30c4-6 10-8 16-8" stroke="#fff" stroke-width="4"/><ellipse cx="80" cy="50" rx="74" ry="20" fill="#9aa6c4"/><ellipse cx="80" cy="44" rx="56" ry="10" fill="#cfd8e8" stroke-width="3"/>${[24, 52, 80, 108, 136].map((x, i) => `<circle class="l${i}" cx="${x}" cy="56" r="5" fill="${VESELE[i]}" stroke-width="2.5"/>`).join("")}<circle cx="72" cy="30" r="3" fill="${TUS}" stroke="none"/><circle cx="88" cy="30" r="3" fill="${TUS}" stroke="none"/>`);
const RAZA = (g) => `<svg viewBox="0 0 200 300"><defs><linearGradient id="${g}" y2="1" x2="0"><stop offset="0" stop-color="#7dffa0" stop-opacity=".95"/><stop offset="1" stop-color="#b8ffc9" stop-opacity=".35"/></linearGradient></defs><path d="M70 0h60l70 300H0z" fill="url(#${g})"/><path d="M70 0 0 300M130 0l70 300" stroke="#2fd36a" stroke-width="5" opacity=".8"/><path d="M100 0v300" stroke="#fff" stroke-width="14" opacity=".35"/></svg>`;
const AVION = svg("0 0 140 70", `<path d="M20 34c0-8 6-12 14-12h70c14 0 26 6 32 12-6 6-18 12-32 12H34c-8 0-14-4-14-12z" fill="#ff4b4b"/><path d="M60 22 74 2h12L80 22zM60 46l14 20h12L80 46z" fill="#ffe34d"/><path d="M22 28 8 12h10l12 12z" fill="#ffe34d"/><circle cx="112" cy="30" r="6" fill="#8fd0ff" stroke-width="3"/><g class="elice tb"><path d="M137 18v32" stroke-width="5"/></g><path d="M2 34h18" stroke-width="3"/>`);
const COROANA = svg("0 0 140 100", `<path d="M14 88 6 24l30 26 34-44 34 44 30-26-8 64z" fill="#ffc21a"/><path d="M14 72h112v16H14z" fill="#ffb800"/><circle cx="70" cy="80" r="7" fill="#ff4b4b" stroke-width="3"/><circle cx="36" cy="80" r="5" fill="#2f9bff" stroke-width="3"/><circle cx="104" cy="80" r="5" fill="#3ccc5c" stroke-width="3"/><circle cx="70" cy="8" r="6" fill="#ff5a94" stroke-width="3"/><circle cx="6" cy="22" r="5" fill="#ffe34d" stroke-width="3"/><circle cx="134" cy="22" r="5" fill="#ffe34d" stroke-width="3"/><path d="M30 64c4-12 10-20 18-26" stroke="#fff6c2" stroke-width="5"/>`);
const DISCO = (g) => svg("0 0 100 140", `<path d="M50 0v40" stroke-width="3"/><g class="glob tb"><circle cx="50" cy="88" r="44" fill="url(#${g})"/>${[-30, -15, 0, 15, 30].map((y) => `<path d="M${50 - Math.sqrt(44 * 44 - y * y).toFixed(0)} ${88 + y}h${(2 * Math.sqrt(44 * 44 - y * y)).toFixed(0)}" stroke="#5a5274" stroke-width="1.5"/>`).join("")}${[-30, -15, 0, 15, 30].map((x) => `<ellipse cx="50" cy="88" rx="${Math.abs(x) + 0.1}" ry="44" stroke="#5a5274" stroke-width="1.5"/>`).join("")}<circle cx="50" cy="88" r="44" stroke-width="5"/></g>`, `<radialGradient id="${g}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#cfd8e8"/><stop offset="1" stop-color="#7d76a0"/></radialGradient>`);
const BAGHETA = svg("0 0 140 40", `<path d="M20 22 136 8" stroke-width="6"/><path d="M20 22 136 8" stroke="#fffdf3" stroke-width="3"/><path d="M4 26c0-10 8-14 18-12l6 12c-4 8-12 10-18 8-4-2-6-4-6-8z" fill="#fffdf3" stroke-width="4"/>`);
const VIOARA = svg("0 0 50 110", `<path d="M25 4v34" stroke-width="7"/><path d="M25 38c-12 0-18 8-14 18-6 4-8 14-2 22 6 10 26 10 32 0 6-8 4-18-2-22 4-10-2-18-14-18z" fill="#c8743c"/><path d="M19 56c2 4 2 8 0 12M31 56c-2 4-2 8 0 12" stroke-width="2.5"/><path d="M25 40v48" stroke="#fff6c2" stroke-width="1.5"/>`);
const TROMPETA = svg("0 0 120 50", `<path d="M8 22h70" stroke="#ffc21a" stroke-width="10"/><path d="M8 22h70" stroke-width="2"/><path d="M78 22c12-2 24-10 34-18v40c-10-8-22-16-34-18z" fill="#ffc21a"/><path d="M40 22v-14M52 22v-14M64 22v-14" stroke-width="5"/>`);
const PLANETA = svg("0 0 120 80", `<ellipse cx="60" cy="40" rx="56" ry="14" stroke="#ffe9b8" stroke-width="5" transform="rotate(-14 60 40)"/><circle cx="60" cy="40" r="24" fill="#ff9d1f"/><path d="M40 34c6 2 14 2 22-2M42 48c8 0 18-2 30-8" stroke="#ffd23f" stroke-width="4"/><path d="M8 50a56 14-14 0 0 104-28" stroke="#ffe9b8" stroke-width="5" transform="rotate(0)"/>`);
const PLACA = svg("0 0 160 120", `<rect x="6" y="6" width="148" height="108" rx="10" fill="#ff9fc2"/><rect x="16" y="16" width="128" height="88" rx="6" fill="#ffd6e6" stroke-width="3"/><path d="${stea(80, 60, 40, 17)}" fill="#ffc21a"/><path d="M64 54c4-6 10-10 16-10" stroke="#fff6c2" stroke-width="4"/>`);
const CRONO = svg("0 0 90 104", `<path d="M38 4h14M45 4v12M70 22l8-8" stroke-width="6"/><circle cx="45" cy="60" r="38" fill="#fffdf3"/><circle cx="45" cy="60" r="30" stroke="#cfc9dd" stroke-width="3"/><g class="ac tb-jos"><path d="M45 60V34" stroke="#ff4b4b" stroke-width="5"/></g><circle cx="45" cy="60" r="4" fill="${TUS}"/>`);
const BALONAS = (c) => svg("0 0 40 110", `<path d="M20 52c-4 10 6 16 0 26s6 16 0 28" stroke-width="2"/><path d="M20 4C9 4 3 13 3 24c0 13 9 24 17 24s17-11 17-24C37 13 31 4 20 4z" fill="${c}"/><path d="M16 48h8l-2 5h-4z" fill="${c}"/><path d="M10 18c2-5 6-8 10-8" stroke="#fff" stroke-width="4" opacity=".7"/>`);
const TORTA = svg("0 0 60 160", `<path d="M30 60v96" stroke-width="10"/><path d="M30 60v96" stroke="#cfd8e8" stroke-width="5"/><path d="M14 44h32l-6 20H20z" fill="#ffc21a"/><g class="foc tb-jos"><path d="M30 2c-14 16-16 30-4 42 14-6 18-22 4-42z" fill="#ff9d1f"/><path d="M30 18c-6 8-7 16-2 22 6-3 8-11 2-22z" fill="#ffe34d" stroke="none"/></g>`);
const CAZAN = svg("0 0 160 150", `<path d="M30 50h100c0 30-20 48-50 48S30 80 30 50z" fill="#ffc21a"/><path d="M22 44h116v10H22z" fill="#ffb800"/><path d="M70 98h20l10 42H60z" fill="#cfd8e8"/><path d="M44 140h72v8H44z" fill="#9aa6c4"/><path d="M44 62c6 14 18 22 34 24" stroke="#fff6c2" stroke-width="5"/>`);
const ORAS = (W, H) => { const L = []; let x = 0, i = 0; while (x < W) { const w = 40 + ((i * 37) % 50), h = 50 + ((i * 53) % 90); L.push([x, w, h]); x += w + 4; i++; } return `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" preserveAspectRatio="none" style="height:${H.toFixed(0)}px">${L.map(([x, w, h], k) => `<rect x="${x}" y="${H - h}" width="${w}" height="${h}" fill="${k % 2 ? "#1d1640" : "#241b52"}"/>${Array.from({ length: Math.floor(h / 18) * Math.floor(w / 14) }, (_, j) => { const cx = x + 5 + (j % Math.floor(w / 14)) * 14, cy = H - h + 8 + Math.floor(j / Math.floor(w / 14)) * 18; return (j * 7 + k) % 3 ? `<rect x="${cx}" y="${cy}" width="6" height="8" fill="#ffe98a" opacity=".85"/>` : ""; }).join("")}`).join("")}</svg>`; };
const AURORA = (g, c1, c2, W) => `<svg viewBox="0 0 400 120" preserveAspectRatio="none" style="height:${(W * 0.3).toFixed(0)}px"><defs><linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${c1}" stop-opacity="0"/><stop offset=".5" stop-color="${c1}" stop-opacity=".75"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></linearGradient></defs><path d="M0 70C60 20 120 100 200 50S340 20 400 60V120H0z" fill="url(#${g})"/></svg>`;

// ---------- subiectele ----------
export const BUCURIE3_S = {
  // ---------- 4–5 la rând: suspans și dezvăluiri ----------

  /* Racheta: 3, 2, 1... și decolează, cu foc și nori de fum; cuvântul apare când pleacă ea. */
  racheta: {
    tarie: 0.75,
    cat: 2400,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = 66 * f, h = w * 180 / 80, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.6, gol: 40 * f });
      mare(U, ["fulger", "stea", "zimti"], ["albastru", "noapte", "rosu"], "erupe", "sar", { d: 1050 });
      U.desen(RAMPA, { x: l.x, y: l.y + h * 0.5, px: w * 1.6, cadre: APARE, cat: 200 });
      const r = U.desen(RACHETA, { x: l.x, y: l.y, px: w, cadre: APARE, cat: 200 });
      const fl = r.querySelector(".flacara");
      fl.animate([{ transform: "scale(.3,.2)" }, { transform: "scale(.6,.5)" }, { transform: "scale(.4,.3)" }], { duration: 160, iterations: 6, fill: "both" });
      fl.animate([{ transform: "scale(1.1,1.6)" }, { transform: "scale(1,1.3)" }], { duration: 90, delay: 1000, iterations: 12, direction: "alternate" });
      ["3", "2", "1"].forEach((n, i) => U.scris(n, { x: S.x, y: S.y, m: 110, t: 150 + i * 300, cat: 260, pana: 150 + i * 300 + 290, cadre: [{ transform: "scale(2)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: 0.3 }, { transform: "scale(.9)", opacity: 1 }] }));
      r.animate(TREMUR(2, 10), { duration: 400, delay: 650 });
      U.drum(r, [[0, 0], [0, 6 * f, 0, 1, 0.08], [0, -h * 0.4, 0, 1, 0.4], [0, -(l.y + h * 1.2), 0, 1, 1]], { cat: 1000, t: 1050, usor: "ease-in", fill: "forwards" });
      U.aici(l.x, l.y + h * 0.5, w, 8).fum(16, { t: 1050, m: [18, 34], v: [120, 380], u: [-3.1, 0], gr: -40 });
      U.zguduie(7, 1050, 500);
      U.confetti(40, { t: 1300 });
    },
    sunet(F) { [150, 450, 750].forEach((t, i) => F.bip(t, i === 2 ? 1320 : 880, 140, 0.1)); F.bubuit(1050, 0.5, 1200); F.motor(1050, 40, 180, 1100, 0.14); F.urca(1100, 900, 0.12); F.multime(1400, 1000, 0.24); },
  },

  /* Seiful: rotița se învârte (clic, clic), ușa se deschide, iar dinăuntru strălucește aurul. */
  seif: {
    tarie: 0.84,
    cat: 2300,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = 150 * f, l = langa(U, w, w, { vrea: v.s, dy: S.b * 0.2, gol: 30 * f });
      mare(U, ["soare", "scut", "hex"], ["auriu", "galben"], "zare", "curcubeu", { d: 1150, aur: true });
      const d = U.desen(SEIF, { x: l.x, y: l.y, px: w, cadre: POC, cat: 280 });
      d.querySelector(".disc").animate([{ transform: "rotate(0)" }, { transform: "rotate(130deg)", offset: 0.3 }, { transform: "rotate(-90deg)", offset: 0.65 }, { transform: "rotate(40deg)" }], { duration: 800, delay: 260, fill: "both", easing: "ease-in-out" });
      d.querySelector(".usa").animate([{ transform: "scaleX(1)" }, { transform: "scaleX(-.25)" }], { duration: 380, delay: 1100, fill: "both", easing: "ease-out" });
      const A = U.aici(l.x, l.y, w * 0.35, w * 0.35);
      A.raze({ n: 16, c: ["#ffe34d", "#fff1a6"], t: 1150, v: 1.1, r: 0.6, a: 0.55 });
      A.monede(20, { t: 1200 });
      A.sclipiri(8, { t: 1250, v: 0.8 });
    },
    sunet(F) { for (let i = 0; i < 7; i++) F.clic(300 + i * 110, 0.16, 2600 + (i % 2) * 600); F.lemn(1060, 1400, 0.24); F.scartait(1100, 400, 0.08, 260); F.harpa(1150, "C5", 14, 34, 0.1); F.monede(1200, 16, 0.1, 900); F.sir(1250, "alama", "C5 E5 G5 C6", 100, 700, 0.18); },
  },

  /* Cufărul: tresare de două ori, capacul se ridică, razele aurii și comorile sar afară. */
  cufar: {
    tarie: 0.83,
    cat: 2300,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = 160 * f, h = w * 120 / 140, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.6, gol: 30 * f });
      mare(U, ["soare", "panglica", "scut"], ["auriu", "portocaliu"], "zare", "curcubeu", { d: 950, aur: true });
      const d = U.desen(CUFAR, { x: l.x, y: l.y, px: w, cadre: POC, cat: 280 });
      d.style.transformOrigin = "50% 100%";
      [320, 620].forEach((t) => d.animate([{ transform: "none" }, { transform: "scale(1.06,.92) translateY(2px)" }, { transform: "scale(.96,1.06) translateY(-6px)" }, { transform: "none" }], { duration: 220, delay: t }));
      d.querySelector(".capac").animate([{ transform: "none" }, { transform: "scaleY(-.55) translateY(6px)" }], { duration: 300, delay: 900, fill: "both", easing: "cubic-bezier(.2,1.4,.4,1)" });
      const [cx, cy] = pe([140, 120], l.x, l.y, w, 70, 48), A = U.aici(cx, cy, w * 0.3, 6);
      A.raze({ n: 14, c: ["#ffe34d", "#fff1a6"], t: 920, v: 1.2, r: 0.7, a: 0.6 });
      A.monede(22, { t: 950 });
      A.stele(10, { t: 980, c: ["#ff5a94", "#2f9bff", "#3ccc5c", "#fff"] });
    },
    sunet(F) { F.lemn(320, 300, 0.3); F.lemn(620, 340, 0.34); F.scartait(900, 300, 0.1, 220); F.harpa(950, "D5", 14, 30, 0.1); F.monede(980, 18, 0.1, 900); F.sir(1000, "alama", "D5 F#5 A5 D6", 90, 800, 0.18); },
  },

  /* Cortina: două perdele roșii acoperă scena, tobele bat, apoi se trag și cuvântul e în lumina reflectoarelor. */
  cortina: {
    tarie: 1.21,
    cat: 2500,
    alege: () => ({}),
    scena(U) {
      const { S, W, H } = U;
      mare(U, ["panglica", "stea", "soare"], ["auriu", "rosu"], "zare", "curcubeu", { d: 650 });
      for (const s of [-1, 1]) {
        const c = U.desen(CORTINA(H, id()), { x: W / 2 + (s * W) / 4, y: H / 2, px: W / 2 + 2, cadre: [{ transform: `translateX(${s * W * 0.5}px)` }, { transform: "none" }], cat: 260, usor: "ease-out", pana: 1500 });
        c.style.transformOrigin = s < 0 ? "0 0" : "100% 0";
        c.animate([{ transform: "none" }, { transform: `translateX(${s * W * 0.04}px) scaleX(.96)`, offset: 0.2 }, { transform: `translateX(${s * W * 0.5}px) scaleX(.5)` }], { duration: 700, delay: 640, fill: "forwards", easing: "cubic-bezier(.5,0,.3,1)" });
      }
      U.reflectoare({ t: 900, v: 1.5 });
      U.confetti(50, { t: 1100 });
    },
    sunet(F) { F.rapaiala(60, 560, 0.3); F.talger(640, 0.28, 1300); F.fasait(650, 800, 300, 700, 0.12, 0.6); F.aplauze(800, 1500, 0.34); F.sir(900, "alama", "G4 C5 E5 G5", 110, 700, 0.18); },
  },

  /* Cadoul: tremură, tot mai tare; capacul zboară și din cutie țâșnesc confetti și o stea. */
  cadou: {
    tarie: 0.99,
    cat: 2300,
    alege: (z) => ({ s: parte(z), c: unul(z, [["#2f9bff", "#ffe34d"], ["#ff5a94", "#fff"], ["#3ccc5c", "#ff4b4b"], ["#8b5cff", "#ffc21a"]]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = 140 * f, h = w * 130 / 120, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.5, gol: 30 * f });
      mare(U, ["stea", "soare", "zimti"], ["roz", "mov", "galben"], "erupe", "sar", { d: 1050 });
      const d = U.desen(CADOU(...v.c), { x: l.x, y: l.y, px: w, cadre: POC, cat: 280 });
      d.style.transformOrigin = "50% 100%";
      [[300, 3], [560, 6], [800, 10]].forEach(([t, a]) => d.animate([0, a, -a, a * 0.6, -a * 0.6, 0].map((u) => ({ transform: `rotate(${u}deg)` })), { duration: 220, delay: t }));
      U.drum(d.querySelector(".capac"), [[0, 0], [l.s * 30, -90, l.s * 40, 1, 0.5], [l.s * 80, 60, l.s * 160, 1, 1]], { cat: 700, t: 1050, usor: "ease-out", fill: "forwards" });
      const [cx, cy] = pe([120, 130], l.x, l.y, w, 60, 50), A = U.aici(cx, cy, w * 0.3, 6);
      A.confetti(50, { t: 1050, v: [400, 900] });
      A.stele(8, { t: 1080, v: [200, 500] });
      U.scris("★", { x: cx, y: cy - h * 0.6, m: 70, t: 1100, cat: 420, cadre: [{ transform: "translateY(60px) scale(.2)", opacity: 0 }, { transform: "none", opacity: 1 }], usor: "cubic-bezier(.2,1.5,.4,1)" }).style.color = "#ffe34d";
    },
    sunet(F) { F.lemn(300, 500, 0.16); F.lemn(560, 520, 0.24); F.lemn(800, 540, 0.32); F.poc(1050, 0.4, 300); F.fasait(1050, 900, 4000, 300, 0.14); F.sclipici(1080, 12, 0.08, 700); F.sir(1100, "alama", "C5 E5 G5 C6", 90, 700, 0.18); },
  },

  /* Tortul: lumânările se aprind, una câte una; apoi sclipiri și o melodie scurtă. */
  tort: {
    tarie: 1.62,
    cat: 2300,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = 140 * f, h = w * 160 / 140, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.4, gol: 30 * f });
      mare(U, ["panglica", "bula", "soare"], ["roz", "crem", "galben"], "zare", "curcubeu", { d: 300 });
      const d = U.desen(TORT, { x: l.x, y: l.y, px: w, cadre: [{ transform: `translateX(${l.s * 160 * f}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], cat: 360 });
      [0, 1, 2].forEach((i) => { const fl = d.querySelector(`.lum${i} .fl`); fl.animate([{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1.3)" }, { opacity: 1, transform: "scale(1)" }], { duration: 220, delay: 520 + i * 260, fill: "both" }); fl.animate([{ transform: "scale(1) skewX(0)" }, { transform: "scale(1.1,.9) skewX(6deg)" }, { transform: "scale(.95,1.08) skewX(-5deg)" }], { duration: 180, delay: 760 + i * 260, iterations: 8, direction: "alternate", composite: "add" }); });
      d.animate([{ filter: "none" }, { filter: "drop-shadow(0 0 16px #ffe34d)" }], { duration: 300, delay: 1300, fill: "forwards" });
      U.aici(l.x, l.y - h * 0.3, w * 0.4, 10).sclipiri(10, { t: 1300, v: 0.9 });
    },
    sunet(F) { [520, 780, 1040].forEach((t, i) => { F.clic(t, 0.14, 1800); F.foc(t, 260, 0.05); F.nota(t + 20, "clopotel", ["C6", "E6", "G6"][i], 300, 0.08); }); F.sir(1300, "clopotel", "G5 G5 A5 G5 C6 B5", 110, 500, 0.12); },
  },

  /* Nivel nou: bara de experiență se umple sub cuvânt, numerele sar, iar la plin: „NIVEL NOU!”. */
  nivel: {
    tarie: 1.6,
    cat: 2100,
    alege: (z) => ({ c: unul(z, ["#3ccc5c", "#2f9bff", "#ff5a94"]) }),
    scena(U, { v }) {
      const { S, W } = U, f = U.m(1), w = Math.min(W - 30, S.a * 2 + 40 * f), b = balonul(U), y = Math.min(U.H - 30 * f, b.jos + 20 * f), h = 22 * f;
      mare(U, ["hex", "romb", "scut"], ["albastru", "noapte", "verde"], "zare", "blocuri");
      const bar = U.desen(`<svg viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}"><rect x="2" y="2" width="${(w - 4).toFixed(0)}" height="${(h - 4).toFixed(0)}" rx="${(h / 2).toFixed(0)}" fill="#2b2440" stroke="#1a1033" stroke-width="4"/><rect class="plin" x="6" y="6" width="${(w - 12).toFixed(0)}" height="${(h - 12).toFixed(0)}" rx="${(h / 2 - 4).toFixed(0)}" fill="${v.c}" style="transform-box:fill-box;transform-origin:0 50%"/></svg>`, { x: S.x, y, px: w, cadre: APARE, cat: 200 });
      bar.querySelector(".plin").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 760, delay: 200, fill: "both", easing: "cubic-bezier(.3,.1,.3,1)" });
      bar.animate([{ filter: "none" }, { filter: "brightness(1.8) drop-shadow(0 0 12px #fff)" }, { filter: "none" }], { duration: 400, delay: 960 });
      for (let i = 0; i < 5; i++) U.scris(`+${(i + 1) * 20}`, { x: S.x - w / 2 + (w * (i + 0.5)) / 5, y: y - h * 1.4, m: 22, cls: "stg-scris--pixel", t: 240 + i * 150, cat: 420, pana: 240 + i * 150 + 500, cadre: [{ transform: "translateY(10px)", opacity: 0 }, { transform: "translateY(-8px)", opacity: 1, offset: 0.4 }, { transform: "translateY(-24px)", opacity: 0 }] });
      U.scris("NIVEL NOU!", { x: S.x, y: b.sus - 26 * f, m: 46, cls: "stg-scris--pixel", t: 980, cat: 360, cadre: POC });
      U.aici(S.x, y, w * 0.4, 6).stele(14, { t: 980, c: ["#ffe34d", "#fff", v.c] });
    },
    sunet(F) { for (let i = 0; i < 5; i++) F.bip(240 + i * 150, 660 + i * 110, 60, 0.05); F.sir(980, "biti", "C5 E5 G5 C6 E6 G6 C7", 55, 400, 0.1); F.sclipici(1000, 8, 0.05, 500); },
  },

  /* Tabela de aeroport: plăcuțele se dau peste cap, tot mai încet, până scrie câte sunt la rând. */
  tabela: {
    tarie: 3.05,
    cat: 2300,
    alege: () => ({}),
    scena(U, { k }) {
      const { S, W } = U, f = U.m(1), mesaj = `${k} LA RÂND`, n = mesaj.length, m = 30, b = balonul(U), lat = Math.min((W - 30) / n, 30 * f), y = Math.max(lat, b.sus - 30 * f);
      mare(U, ["hex", "scut"], ["noapte", "albastru"], "zare", "blocuri", { d: 300 });
      const L = "ABCDEFGHIJKLMNOPRSTUVZ0123456789";
      [...mesaj].forEach((c, i) => {
        const p = U.scris(" ", { x: S.x + (i - (n - 1) / 2) * lat, y, m: m * (lat / (30 * f)), cls: "stg-scris--placuta", t: 100, cat: 120, cadre: APARE }), gata = 600 + i * 90;
        for (let t = 140; t < gata; t += 60) U.cand(t, () => { p.textContent = L[Math.floor(Math.random() * L.length)]; });
        U.cand(gata, () => { p.textContent = c === " " ? " " : c; p.animate([{ transform: "scaleY(.2)" }, { transform: "none" }], { duration: 90 }); });
      });
    },
    sunet(F, { cuvant }) { for (let t = 140; t < 1500; t += 45) F.placuta(t, 0.1 * (1 - t / 1800)); F.bip(1500, 1320, 90, 0.06); F.nota(1560, "xilofon", "C6+E6", 400, 0.1); },
  },

  /* Vulcanul: se ridică în spatele cuvântului, bubuie, apoi erupe cu confetti și stele. */
  vulcan: {
    tarie: 0.74,
    cat: 2400,
    alege: () => ({}),
    scena(U) {
      const { S, H } = U, f = U.m(1), w = Math.max(S.a * 2.2, 260 * f), h = w * 150 / 220, b = balonul(U), y = Math.min(H - h / 2, b.jos + h * 0.1);
      mare(U, ["fulger", "zimti", "stea"], ["portocaliu", "rosu", "galben"], "erupe", "sar", { d: 1000 });
      const d = U.desen(VULCAN, { x: S.x, y, px: w, spate: true, cat: 500, cadre: [{ transform: `translateY(${h}px)` }, { transform: "none" }], usor: "ease-out" });
      d.animate(TREMUR(4, 12), { duration: 500, delay: 500 });
      U.zguduie(6, 500, 500);
      const [cx, cy] = pe([220, 150], S.x, y, w, 110, 34), A = U.aici(cx, cy, w * 0.1, 4);
      A.confetti(70, { t: 1000, u: [-2.2, -0.95], v: [700, 1300] });
      A.stele(14, { t: 1050, u: [-2.4, -0.7], v: [500, 900] });
      A.scantei(30, { t: 1000, u: [-2.3, -0.8] });
      A.fum(10, { t: 980, m: [20, 36], c: ["#e8e4f0", "#cfc9dd"] });
    },
    sunet(F) { F.bubuit(300, 0.3, 900); F.tunet(500, 0.3, 900); F.bubuit(1000, 0.55, 1000); F.foc(1000, 900, 0.12); F.harpa(1100, "C5", 16, 28, 0.1); F.multime(1200, 1000, 0.22); },
  },

  /* Curcubeul: se arcuiește peste cuvânt, culoare cu culoare, între doi nori; la capăt, o oală cu aur. */
  curcubeu: {
    tarie: 1.01,
    cat: 2200,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S, W } = U, f = U.m(1), b = balonul(U), R = Math.min(W / 2 - 20, Math.max(S.a * 1.4, 180 * f)), cy = b.jos - 10 * f, L = R * 2 + 40;
      mare(U, ["nor", "bula", "soare"], ["crem", "gheata", "galben"], "zare", "curcubeu", { d: 200 });
      const CUL = ["#ff4b4b", "#ff9d1f", "#ffe34d", "#3ccc5c", "#2f9bff", "#8b5cff"], g = 12 * f;
      const arc = U.desen(`<svg viewBox="0 0 ${L.toFixed(0)} ${(R + 30).toFixed(0)}">${CUL.map((c, i) => { const r = R - i * g; return `<path d="M${(L / 2 - r).toFixed(1)} ${(R + 20).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(L / 2 + r).toFixed(1)} ${(R + 20).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${(g + 1).toFixed(1)}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`; }).join("")}</svg>`, { x: S.x, y: cy - (R + 30) / 2 + 10, px: L, spate: true });
      arc.querySelectorAll("path").forEach((p, i) => p.animate([{ strokeDashoffset: v.s > 0 ? 1 : -1 }, { strokeDashoffset: 0 }], { duration: 700, delay: 150 + i * 60, fill: "both", easing: "ease-out" }));
      for (const s of [-1, 1]) U.desen(svg("0 0 130 80", `<path d="M30 72c-15 0-26-9-26-22 0-12 9-21 21-21 3-14 15-23 30-23 13 0 24 8 28 19 3-1 6-1 9-1 14 0 25 11 25 24S106 72 92 72z" fill="#fffdf3"/>`), { x: S.x + s * (R - 2.5 * g), y: cy + 8 * f, px: 90 * f, t: 100, cat: 300, cadre: POC });
      U.aici(S.x + v.s * (R - 2.5 * g), cy, 30 * f, 10).monede(10, { t: 900, v: [250, 500] });
      U.aici(S.x, cy - R, R * 0.6, 20).sclipiri(10, { t: 800, v: 1 });
    },
    sunet(F) { F.harpa(150, "C4", 20, 34, 0.11); F.nota(800, "coarde", "C4+E4+G4+C5", 1100, 0.1); F.sclipici(850, 10, 0.06, 700); F.monede(900, 8, 0.07, 500); },
  },

  // ---------- 6–8 la rând: mari, în mijlocul scenei ----------

  /* Podiumul: urcă de jos, cu cuvântul pe treapta întâi; confetti din tunuri și blițuri. */
  podium: {
    tarie: 0.84,
    cat: 2500,
    alege: () => ({}),
    scena(U) {
      const { S, W, H } = U, f = U.m(1), w = Math.min(W - 20, Math.max(S.a * 2.6, 300 * f)), h = w * 150 / 300, b = balonul(U), y = Math.min(H - h / 2, b.jos + h * 0.42);
      mare(U, ["panglica", "scut", "stea"], ["auriu", "rosu"], "zare", "curcubeu", { d: 650, aur: true });
      U.desen(PODIUM, { x: S.x, y, px: w, cat: 600, cadre: [{ transform: `translateY(${H - y + h}px)` }, { transform: "translateY(-10px)", offset: 0.8 }, { transform: "none" }], usor: "ease-out" });
      U.tunuri(80, 700);
      U.aici(S.x, b.sus, S.a, 20).sclipiri(10, { t: 900, v: 1.1 });
      U.blit("#fff", 0.3, 160, 900);
    },
    sunet(F) { F.urca(0, 600, 0.12); F.timpan(600, "C2", 0.5); F.bubuit(700, 0.3, 500); F.sir(700, "alama", "C5 C5 C5 E5 G5 . E5 G5", 110, 800, 0.2); F.aplauze(800, 1600, 0.36); F.clic(900, 0.2, 3000); },
  },

  /* Valul din tribune: un rând de spectatori pe marginea de jos face valul, de două ori. */
  ola: {
    tarie: 1.1,
    cat: 2500,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S, W, H } = U, f = U.m(1), n = Math.max(10, Math.round(W / (44 * f))), w = W / n, h = w * 70 / 40;
      mare(U, ["stea", "zimti", "soare"], ["albastru", "rosu", "galben"], "zare", "val");
      for (let i = 0; i < n; i++) {
        const k = v.s > 0 ? i : n - 1 - i, o = U.desen(OM(VESELE[i % VESELE.length]), { x: w * (i + 0.5), y: H - h * 0.42, px: w * 0.92, cat: 300, t: i * 20, cadre: [{ transform: `translateY(${h}px)` }, { transform: "none" }] });
        for (const t0 of [350, 1150]) o.animate([{ transform: "none" }, { transform: `translateY(${-h * 0.45}px)` }, { transform: "none" }], { duration: 360, delay: t0 + k * 38, easing: "ease-in-out" });
        o.querySelector(".mana").animate([{ transform: "scaleY(.4)" }, { transform: "scaleY(1)" }, { transform: "scaleY(.4)" }], { duration: 360, delay: 350 + k * 38, iterations: 1, fill: "backwards" });
      }
      U.aici(S.x, H * 0.7, W * 0.45, 30).sclipiri(12, { t: 500, v: 1.6 });
    },
    sunet(F) { F.multime(200, 2000, 0.34, 1.1); F.vocal(400, 240, 600, 0.12); F.vocal(1200, 260, 600, 0.12); F.aplauze(600, 1400, 0.28); },
  },

  /* Steaua căzătoare: se lasă seara și o stea taie cerul, cu o coadă lungă, lăsând sclipiri în urmă. */
  stea: {
    tarie: 1.27,
    cat: 2300,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S, W, H } = U, f = U.m(1), L = Math.min(W * 0.7, 600 * f);
      U.umbra("#0c0626", 0.5, 2200, 0);
      mare(U, ["stea", "bula", "nor"], ["noapte", "mov", "auriu"], "zare", "plutesc", { d: 500 });
      const d = U.desen(STEA(id()), { x: 0, y: 0, px: L });
      const x0 = v.s > 0 ? -L * 0.6 : W + L * 0.6, x1 = v.s > 0 ? W + L * 0.4 : -L * 0.4, y0 = H * 0.08, y1 = H * 0.62, u = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
      d.style.transformOrigin = "100% 50%"; d.style.left = `${-L}px`;
      d.animate([{ transform: `translate(${x0}px,${y0}px) rotate(${u}deg)` }, { transform: `translate(${x1}px,${y1}px) rotate(${u}deg)` }], { duration: 1100, delay: 200, fill: "both", easing: "cubic-bezier(.4,0,.8,1)" });
      for (let i = 1; i <= 5; i++) { const q = i / 6; U.aici(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, 20, 20).sclipiri(3, { t: 200 + 1100 * q, v: 0.8 }); }
      U.aici(S.x, S.y, S.a, S.b).sclipiri(10, { t: 900, v: 1.2 });
    },
    sunet(F) { F.glis(200, 3400, 900, 1100, 0.05, "sine"); F.fasait(200, 6000, 1500, 1100, 0.05, 2); F.sclipici(400, 16, 0.06, 1200); F.harpa(900, "E5", 12, 40, 0.08); },
  },

  /* OZN-ul: coboară deasupra cuvântului, îl luminează cu o rază verde și îl ridică puțin, apoi pleacă. */
  ozn: {
    tarie: 6.43,
    cat: 2500,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S, W } = U, f = U.m(1), w = 170 * f, h = w * 90 / 160, b = balonul(U), y = Math.max(h * 0.6, b.sus - h * 0.9);
      mare(U, ["bula", "hex", "nor"], ["verde", "noapte", "turcoaz"], "zare", "plutesc", { d: 450 });
      const o = U.desen(OZN, { x: S.x, y, px: w });
      o.animate([{ transform: `translate(${-v.s * W * 0.7}px,${-y}px) rotate(${-v.s * 10}deg)` }, { transform: "translate(0,0) rotate(0)", offset: 0.25 }, { transform: "translate(0,0) rotate(0)", offset: 0.78 }, { transform: `translate(${v.s * W * 0.8}px,${-y - h}px) rotate(${v.s * 14}deg)` }], { duration: 2200, fill: "both", easing: "ease-in-out" });
      o.querySelectorAll("circle[class^=l]").forEach((c, i) => c.animate([{ opacity: 1 }, { opacity: 0.25 }], { duration: 180, delay: i * 60, iterations: 12, direction: "alternate" }));
      const R = U.desen(RAZA(id()), { x: S.x, y: (y + b.jos) / 2 + h * 0.2, px: Math.max(S.a * 2.4, w * 1.1), spate: true, t: 560, cat: 300, pana: 1700, cadre: [{ transform: "scaleY(0)", opacity: 0 }, { transform: "none", opacity: 1 }] });
      R.style.transformOrigin = "50% 0"; R.firstChild.style.height = `${(b.jos - y).toFixed(0)}px`; R.firstChild.setAttribute("preserveAspectRatio", "none");
      U.drum(S.misca, [[0, 0], [0, -20 * f, 0, 1, 0.5], [0, -14 * f, 0, 1, 0.8], [0, 0]], { cat: 1100, t: 700, usor: "ease-in-out", add: true });
      U.aici(S.x, S.y, S.a, S.b).sclipiri(10, { t: 800, v: 1, c: "#d4ffd8" });
    },
    sunet(F) { F.glis(0, 300, 900, 550, 0.06, "sine"); for (let i = 0; i < 5; i++) F.glis(600 + i * 220, 700, 1100, 220, 0.04, "sine"); F.laser(1750, 0.08, 400, 2400, 400); F.fasait(1800, 400, 5000, 400, 0.1); },
  },

  /* Avionul cu banner: trece peste ecran trăgând o pânză pe care scrie „BRAVO!”. */
  avion: {
    tarie: 1.23,
    cat: 2500,
    alege: (z) => ({ s: parte(z), t: unul(z, ["BRAVO!", "SUPER!", "FELICITĂRI!", "EȘTI ÎN FORMĂ!"]) }),
    scena(U, { v }) {
      const { S, W } = U, f = U.m(1), w = 110 * f, b = balonul(U), y = Math.max(40 * f, b.sus - 60 * f), bw = (v.t.length * 22 + 50) * f, bh = 44 * f;
      mare(U, ["panglica", "nor"], ["albastru", "gheata", "rosu"], "zare", "val", { d: 300 });
      const p = U.desen(AVION, { x: S.x, y, px: w });
      if (v.s < 0) p.firstChild.style.transform = "scaleX(-1)";
      p.querySelector(".elice").animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.1)" }], { duration: 60, iterations: 40, direction: "alternate" });
      const ban = U.desen(`<svg viewBox="0 0 ${bw.toFixed(0)} ${bh.toFixed(0)}"><path d="M0 ${bh / 2}h14" stroke="#1a1033" stroke-width="3"/><path class="panza" d="M14 4h${(bw - 18).toFixed(0)}q-6 ${(bh / 2 - 4).toFixed(0)} 0 ${(bh - 8).toFixed(0)}H14z" fill="#fffdf3" stroke="#1a1033" stroke-width="4"/><text x="${((bw + 14) / 2).toFixed(0)}" y="${(bh * 0.72).toFixed(0)}" text-anchor="middle" font-family="Bangers, Arial Black, sans-serif" font-size="${(bh * 0.62).toFixed(0)}" fill="#ff4b4b" stroke="#1a1033" stroke-width="2" paint-order="stroke">${v.t}</text></svg>`, { x: S.x - v.s * (w / 2 + bw / 2), y, px: bw });
      if (v.s < 0) { ban.firstChild.style.transform = "scaleX(-1)"; ban.querySelector("text").setAttribute("transform", `matrix(-1 0 0 1 ${(bw + 14).toFixed(0)} 0)`); }
      for (const el of [p, ban]) el.animate([{ transform: `translateX(${-v.s * (W / 2 + w + bw)}px) translateY(0)` }, { transform: `translateX(0) translateY(-6px)`, offset: 0.5 }, { transform: `translateX(${v.s * (W / 2 + w + bw)}px) translateY(0)` }], { duration: 2400, fill: "both", easing: "linear" });
      ban.animate([{ transform: "skewY(0)" }, { transform: "skewY(2deg)" }, { transform: "skewY(-2deg)" }], { duration: 300, iterations: 8, direction: "alternate", composite: "add" });
    },
    sunet(F) { F.elice(0, 2400, 0.16); F.vant(400, 1600, 0.05, 300, 900); F.multime(800, 1200, 0.16); },
  },

  /* Coroana: cade de sus pe cuvânt, sare puțin și se așază; pietrele sclipesc, o lumină trece pe ea. */
  coroana: {
    tarie: 0.97,
    cat: 2200,
    alege: (z) => ({ u: intre(z, -10, 10) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = Math.min(S.a * 0.95, 150 * f), h = w * 100 / 140, y = Math.max(h / 2 + 4, S.y - S.b * 0.85 - h * 0.36);
      mare(U, ["panglica", "soare", "scut"], ["auriu", "mov", "rosu"], "zare", "curcubeu", { aur: true });
      const d = U.desen(COROANA, { x: S.x, y, px: w, cat: 700, usor: "linear", cadre: [{ transform: `translateY(${-y - h}px) rotate(${v.u * 3}deg)` }, { transform: `rotate(${v.u}deg)`, offset: 0.5, easing: "ease-out" }, { transform: `translateY(-26px) rotate(${-v.u}deg)`, offset: 0.7, easing: "ease-in" }, { transform: `rotate(${v.u * 0.5}deg)`, offset: 0.85 }, { transform: `rotate(${v.u * 0.5}deg)` }] });
      d.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.5) drop-shadow(0 0 14px #ffe34d)" }, { filter: "brightness(1)" }], { duration: 600, delay: 800 });
      U.aici(S.x, y, w * 0.45, h * 0.3).sclipiri(12, { t: 750, v: 1.2 });
      U.confetti(50, { t: 700, c: AUR.concat("#fff") });
    },
    sunet(F) { F.fasait(0, 3000, 800, 350, 0.1); F.lemn(350, 600, 0.3); F.lemn(600, 700, 0.2); F.sclipici(700, 14, 0.07, 900); F.sir(750, "alama", "G4 C5 E5 G5 C6", 100, 900, 0.2); },
  },

  /* Globul disco: coboară, se învârte, iar petele de lumină colorate trec peste tot ecranul. */
  disco: {
    tarie: 0.6,
    cat: 2600,
    alege: () => ({}),
    scena(U) {
      const { S, W, H } = U, f = U.m(1), w = 90 * f, h = w * 140 / 100, b = balonul(U), y = Math.max(h / 2, b.sus - h * 0.55);
      U.umbra("#12062e", 0.55, 2500, 0);
      mare(U, ["stea", "hex", "zimti"], ["mov", "roz", "turcoaz"], "zare", "sar", { d: 400 });
      const d = U.desen(DISCO(id()), { x: S.x, y, px: w, cat: 500, cadre: [{ transform: `translateY(${-y - h}px)` }, { transform: "none" }], usor: "ease-out" });
      d.querySelector(".glob").animate([{ filter: "hue-rotate(0)" }, { filter: "hue-rotate(360deg)" }], { duration: 1200, iterations: 2 });
      for (let i = 0; i < 9; i++) {
        const c = VESELE[i % VESELE.length], m = (40 + (i % 3) * 20) * f, pata = U.desen(`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="${c}" opacity=".45"/></svg>`, { x: S.x, y, px: m, spate: true, t: 500 + i * 40, cat: 200, cadre: APARE });
        const u0 = (i / 9) * Math.PI * 2, R = Math.max(W, H) * 0.45;
        U.drum(pata, Array.from({ length: 9 }, (_, j) => { const u = u0 + j * 0.45; return [Math.cos(u) * R * (0.4 + 0.6 * ((i % 3) / 2)), Math.sin(u) * R * 0.6 + R * 0.2, 0, 1]; }), { cat: 2000, t: 500 + i * 40 });
      }
    },
    sunet(F) { const bas = "E2 . E3 . G2 . A2 B2"; F.sir(400, "bas", bas, 125, 200, 0.2); F.sir(1400, "bas", bas, 125, 200, 0.2); for (let i = 0; i < 16; i++) { F.toba(400 + i * 125 * 2, 0.22); F.talger(400 + i * 125 * 2 + 125, 0.06, 120); } },
  },

  /* Orchestra: bagheta dirijorului bate măsura, apar vioara și trompeta, iar la sfârșit, acordul mare. */
  orchestra: {
    tarie: 0.76,
    cat: 2500,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), b = balonul(U), w = 190 * f;
      mare(U, ["panglica", "carte", "soare"], ["auriu", "noapte", "crem"], "zare", "val", { d: 1200, aur: true });
      const bg = U.desen(BAGHETA, { x: S.x, y: b.sus - 30 * f, px: w, cadre: APARE, cat: 200 });
      bg.style.transformOrigin = "5% 60%";
      bg.animate([[0, 0], [-20, 30], [30, 20], [10, -30], [0, 0], [-25, 34], [34, 22], [12, -34], [0, -40]].map(([u, y]) => ({ transform: `translateY(${y * 0.5}px) rotate(${u}deg)` })), { duration: 1100, delay: 150, fill: "both", easing: "ease-in-out" });
      const instr = [[VIOARA, -1, 46], [TROMPETA, 1, 100]];
      instr.forEach(([D, s, px], i) => { const l = langa(U, px * f, px * f, { vrea: s * v.s, gol: 40 * f }); const el = U.desen(D, { x: l.x, y: l.y, px: px * f, t: 400 + i * 300, cat: 320, cadre: POC }); el.animate(LEGANA(8, 4, 0.7), { duration: 600, delay: 760 + i * 300 }); U.aici(l.x, l.y, 10, 10).note(5, { t: 500 + i * 300 }); });
      U.aici(S.x, S.y, S.a, S.b).note(10, { t: 1200, v: [160, 360] });
      U.blit("#fff6c2", 0.22, 200, 1200);
    },
    sunet(F) { F.nota(150, "coarde", "C4", 270, 0.08); F.nota(420, "coarde", "E4", 270, 0.09); F.nota(690, "coarde", "G4", 270, 0.1); F.nota(960, "coarde", "B4", 240, 0.11); F.rapaiala(700, 500, 0.12); F.nota(1200, "coarde", "C4+E4+G4+C5", 1200, 0.16); F.nota(1200, "alama", "C5+E5+G5", 1000, 0.16); F.timpan(1200, "C2", 0.5); F.talger(1200, 0.2, 1200); },
  },

  // ---------- 9+ la rând: epic ----------

  /* Galaxia: ecranul devine cosmos, stelele zboară, iar o planetă cu inele dă ocol cuvântului. */
  galaxie: {
    tarie: 1.23,
    cat: 2800,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = 110 * f, R = S.a + 60 * f;
      U.cosmos({ v: 2.6 });
      mare(U, ["stea", "soare", "bula"], ["noapte", "auriu", "mov"], "zare", "curcubeu", { d: 300, aur: true });
      const p = U.desen(PLANETA, { x: S.x, y: S.y, px: w, t: 300, cat: 300, cadre: APARE });
      U.drum(p, Array.from({ length: 17 }, (_, i) => { const u = (v.s * i * Math.PI * 2) / 16 + Math.PI; return [Math.cos(u) * R, Math.sin(u) * (S.b + 40 * f), 0, 0.75 + 0.25 * Math.sin(u)]; }), { cat: 2200, t: 300 });
      U.aici(S.x, S.y, S.a, S.b).orbite(12, { t: 400, v: 2 });
      U.aici(S.x, S.y, S.a, S.b).sclipiri(14, { t: 600, v: 1.8 });
    },
    sunet(F) { F.urca(0, 1400, 0.08); F.nota(300, "coarde", "D3+A3+D4+F#4", 2200, 0.1); F.sclipici(500, 20, 0.05, 1800); F.harpa(1400, "D5", 14, 50, 0.07); },
  },

  /* Aleea vedetelor: o placă cu stea apare sub cuvânt, iar blițurile fotografilor sclipesc din toate părțile. */
  aleea: {
    tarie: 1.44,
    cat: 2700,
    alege: () => ({}),
    scena(U) {
      const { S, W, H } = U, f = U.m(1), w = 150 * f, h = w * 120 / 160, b = balonul(U), y = Math.min(H - h / 2 - 4, b.jos + h * 0.45);
      mare(U, ["stea", "panglica"], ["roz", "auriu"], "zare", "curcubeu", { aur: true });
      U.desen(PLACA, { x: S.x, y, px: w, t: 300, cat: 400, cadre: CRESTE });
      for (let i = 0; i < 14; i++) { const x = (i % 2 ? W * 0.82 : W * 0.18) + intre(U.zar, -1, 1) * W * 0.14, yy = H * (0.15 + 0.7 * U.zar()); U.aici(x, yy, 6, 6).sclipiri(2, { t: 300 + i * 120, v: 0.4 }); }
      U.blit("#fff", 0.35, 120, 500);
      U.blit("#fff", 0.3, 120, 1300);
      U.aici(S.x, y, w * 0.3, h * 0.3).sclipiri(8, { t: 700, v: 1 });
      U.confetti(40, { t: 800, c: ["#ff5a94", "#ffe34d", "#fff"] });
    },
    sunet(F) { for (let i = 0; i < 14; i++) { F.clic(300 + i * 120, 0.18, 3200); F.fasait(305 + i * 120, 3000, 6000, 60, 0.05, 1.5); } F.aplauze(400, 2000, 0.32); F.sir(700, "alama", "C5 E5 G5 C6", 120, 900, 0.16); },
  },

  /* Recordul: tabela digitală numără până la șirul de acum, cronometrul se oprește: RECORD! */
  record: {
    tarie: 1.02,
    cat: 2600,
    alege: () => ({}),
    scena(U, { k }) {
      // Pe ecranele înguste nu e loc lângă cuvânt: tabela și cronometrul stau amândouă deasupra, alături.
      const { S } = U, f = U.m(1), b = balonul(U), w = 90 * f, l = langa(U, w, w * 1.15, { vrea: 1, gol: 30 * f });
      const y = l.sus ? l.y : Math.max(40 * f, b.sus - 44 * f), nx = l.sus ? S.x - w * 0.62 : S.x, cx = l.sus ? S.x + w * 0.62 : l.x;
      mare(U, ["scut", "panglica", "soare"], ["auriu", "rosu"], "zare", "curcubeu", { d: 1200, aur: true });
      const n = U.scris("0", { x: nx, y, m: 70, cls: "stg-scris--ecran", cat: 200, cadre: APARE, pana: 2500 });
      n.style.setProperty("--c", "#ff4b4b");
      for (let i = 1; i <= k; i++) U.cand(150 + (i / k) ** 0.7 * 900, () => { n.textContent = String(i); });
      const c = U.desen(CRONO, { x: cx, y: l.y, px: w, cadre: POC, cat: 260 });
      c.querySelector(".ac").animate([{ transform: "rotate(0)" }, { transform: "rotate(1080deg)" }], { duration: 1050, delay: 150, fill: "forwards", easing: "linear" });
      U.confetti(80, { t: 1200, c: AUR.concat(["#fff", "#ff4b4b"]) });
      U.blit("#fff6c2", 0.3, 180, 1200);
    },
    sunet(F, { k }) { for (let i = 1; i <= k; i++) F.placuta(150 + (i / k) ** 0.7 * 900, 0.14); F.tic(150, 1600, 0.08); F.alarma(1150, 300, 0.08); F.timpan(1200, "C2", 0.5); F.sir(1200, "alama", "C5 E5 G5 C6 . G5 C6", 100, 900, 0.22); F.aplauze(1300, 1300, 0.3); },
  },

  /* Parada: tunuri de confetti din ambele colțuri, iar baloane colorate urcă de jos, legănându-se. */
  parada: {
    tarie: 1.09,
    cat: 2700,
    alege: () => ({}),
    scena(U) {
      const { S, W, H } = U, f = U.m(1), n = Math.max(8, Math.round(W / (90 * f)));
      mare(U, ["stea", "soare", "panglica"], ["rosu", "auriu", "albastru"], "zare", "sar", { aur: true });
      U.tunuri(100, 150);
      U.tunuri(80, 900);
      for (let i = 0; i < n; i++) {
        const w = 34 * f, x = (W * (i + 0.5)) / n + intre(U.zar, -12, 12), t = 200 + ((i * 7) % n) * 70, d = U.desen(BALONAS(VESELE[i % VESELE.length]), { x, y: H + w * 2, px: w, t, cat: 1, cadre: BRUSC, pana: 2700 });
        U.drum(d, Array.from({ length: 9 }, (_, j) => { const k = j / 8; return [Math.sin(k * 6 + i) * 12 * f, -(H + w * 4) * k, Math.sin(k * 5 + i) * 8, 1]; }), { cat: 2200 + (i % 3) * 200, t, usor: "ease-in" });
      }
    },
    sunet(F) { F.bubuit(150, 0.35, 500); F.bubuit(900, 0.3, 500); F.sir(200, "alama", "C5 C5 G4 C5 E5 . C5 E5 G5", 120, 700, 0.18); F.toba(200, 0.3); F.toba(440, 0.3); F.toba(680, 0.3); F.aplauze(400, 2000, 0.34); F.multime(400, 2000, 0.26); },
  },

  /* Flacăra: o torță vine din lateral și aprinde un cazan mare, iar flăcările se înalță. */
  flacara: {
    tarie: 1.11,
    cat: 2700,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = 120 * f, h = w * 150 / 160, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.4, gol: 40 * f });
      mare(U, ["flacara", "soare", "panglica"], ["portocaliu", "rosu", "auriu"], "zare", "curcubeu", { d: 900, aur: true });
      U.desen(CAZAN, { x: l.x, y: l.y, px: w, cadre: POC, cat: 280 });
      const tw = 40 * f, [cx, cy] = pe([160, 150], l.x, l.y, w, 80, 44);
      const t = U.desen(TORTA, { x: cx + l.s * 50 * f, y: cy - 40 * f, px: tw, pana: 1400 });
      t.querySelector(".foc").animate([{ transform: "scale(1)" }, { transform: "scale(1.15,.9)" }, { transform: "scale(.9,1.1)" }], { duration: 160, iterations: 10, direction: "alternate" });
      t.animate([{ transform: `translate(${l.s * 300 * f}px,${60 * f}px) rotate(${l.s * 20}deg)` }, { transform: `translate(0,0) rotate(${-l.s * 30}deg)`, offset: 0.7 }, { transform: `translate(${-l.s * 10 * f}px,${10 * f}px) rotate(${-l.s * 40}deg)` }], { duration: 850, fill: "both", easing: "ease-out" });
      const A = U.aici(cx, cy - 10 * f, w * 0.38, 10);
      A.flacari({ t: 860, v: 1.6, n: 50 });
      A.scantei(30, { t: 860, u: [-2.4, -0.7] });
      U.blit("#ffb800", 0.25, 200, 860);
    },
    sunet(F) { F.foc(0, 800, 0.06); F.fasait(840, 200, 2400, 400, 0.2, 0.7); F.foc(860, 1500, 0.2); F.vant(860, 1200, 0.08, 200, 800); F.sir(900, "alama", "G4 C5 D5 E5 . C5 G5", 140, 900, 0.22); F.timpan(900, "C2", 0.4); },
  },

  /* Aurora: cerul se întunecă, panglici de lumină verde și violetă unduiesc deasupra, stelele clipesc. */
  aurora: {
    tarie: 1.39,
    cat: 2700,
    alege: () => ({}),
    scena(U) {
      const { S, W, H } = U;
      U.umbra("#041026", 0.72, 2600, 0);
      mare(U, ["bula", "stea", "nor"], ["noapte", "turcoaz", "mov"], "zare", "plutesc", { d: 500 });
      [["#5dffb0", "#19c9c0", 0.16], ["#b88cff", "#5dffb0", 0.3], ["#7fe0ff", "#8b5cff", 0.22]].forEach(([c1, c2, y], i) => {
        const a = U.desen(AURORA(id(), c1, c2, W), { x: W / 2, y: H * y, px: W * 1.3, spate: true, t: 200 + i * 200, cat: 700, cadre: [{ opacity: 0 }, { opacity: 1 }] });
        a.animate([{ transform: "translateX(0) skewX(0)" }, { transform: `translateX(${(i % 2 ? 1 : -1) * W * 0.08}px) skewX(${i % 2 ? 8 : -8}deg) scaleY(1.2)` }, { transform: "translateX(0) skewX(0)" }], { duration: 1600, delay: 200 + i * 200, iterations: 2, composite: "add" });
      });
      U.aici(W / 2, H * 0.3, W * 0.45, H * 0.25).sclipiri(18, { t: 400, v: 2 });
    },
    sunet(F) { F.nota(200, "coarde", "E3+B3+E4+G#4", 2400, 0.09); F.nota(200, "voci", "B4", 2000, 0.05); F.harpa(600, "E5", 12, 90, 0.06, [0, 4, 7, 11]); F.sclipici(800, 14, 0.04, 1600); },
  },

  /* Artificiile peste oraș: siluetele blocurilor, cu ferestre aprinse, și focuri de artificii pe cer. */
  oras: {
    tarie: 1.3,
    cat: 2800,
    alege: () => ({}),
    scena(U) {
      const { S, W, H } = U, h = H * 0.26;
      U.umbra("#0a0730", 0.6, 2700, 0);
      mare(U, ["stea", "soare", "zimti"], ["noapte", "auriu", "mov"], "zare", "curcubeu", { d: 300, aur: true });
      U.desen(ORAS(W, h), { x: W / 2, y: H - h / 2, px: W, spate: true, cat: 500, cadre: [{ transform: `translateY(${h}px)` }, { transform: "none" }] });
      U.artificii(4, { t: 300, pas: 260 });
      U.artificii(4, { t: 1300, pas: 240 });
    },
    sunet(F) { for (let i = 0; i < 8; i++) { const t = (i < 4 ? 300 + i * 260 : 1300 + (i - 4) * 240) + 340; F.bubuit(t, 0.22, 500); F.sclipici(t + 60, 6, 0.04, 500); } F.multime(500, 2000, 0.2); F.aplauze(1200, 1400, 0.24); },
  },
};
