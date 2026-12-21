// =========================================================
// SUBIECTELE BUCURIEI (1): lucruri și sporturi. Ștampila care lovește, abțibildul lipit, clopoțelul,
// becul care se aprinde, piesa de puzzle care lipsea, lacătul descuiat, coșul, golul, popicele, ținta,
// cupa, medalia. Cum se scrie un subiect: joc-mesaje-unelte.js.
// =========================================================
import { TUS, VESELE, svg, unul, intre, latura, id, POC, APARE, BRUSC, DIN, LEGANA, TREMUR, langa, deasupra, pe, stea } from "./joc-mesaje-unelte.js";

// ---------- desenele ----------
const STAMPILA = (cer) => svg("0 0 120 150", `<ellipse cx="60" cy="24" rx="27" ry="19" fill="#c8743c"/><path d="M47 16c5-5 12-6 18-3" stroke="#f6c899" stroke-width="4"/><path d="M50 41h20l5 35H45z" fill="#a95a2a"/><path d="M12 76h96v38H12z" fill="#dc8f52"/><path d="M20 86h80" stroke="#f6c899" stroke-width="4"/><path d="M12 114h96v14H12z" fill="${cer}"/>`);
const RAMA = (w, h, cer, oval) => { const g = Math.max(5, h * 0.06); return `<svg viewBox="${-g} ${-g} ${w + 2 * g} ${h + 2 * g}"><g fill="none" stroke="${cer}" stroke-width="${g}">${oval ? `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}"/><ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2 - g * 1.8}" ry="${h / 2 - g * 1.8}" stroke-width="${g * 0.45}"/>` : `<rect width="${w}" height="${h}" rx="${h * 0.12}"/><rect x="${g * 1.7}" y="${g * 1.7}" width="${w - g * 3.4}" height="${h - g * 3.4}" rx="${h * 0.07}" stroke-width="${g * 0.45}"/>`}</g></svg>`; };

/* abțibildurile: fiecare cu marginea albă, tăiată după formă */
const ABTIBILDURI = {
  stea: (c) => `<path d="${stea(50, 53, 46, 21)}" fill="${c}"/><circle cx="41" cy="50" r="4" fill="${TUS}" stroke="none"/><circle cx="59" cy="50" r="4" fill="${TUS}" stroke="none"/><path d="M42 61q8 7 16 0" stroke-width="4"/>`,
  zambet: (c) => `<circle cx="50" cy="50" r="42" fill="${c}"/><circle cx="37" cy="42" r="5" fill="${TUS}" stroke="none"/><circle cx="63" cy="42" r="5" fill="${TUS}" stroke="none"/><path d="M30 58q20 22 40 0" stroke-width="5"/><circle cx="27" cy="58" r="6" fill="#ff8fb3" stroke="none" opacity=".7"/><circle cx="73" cy="58" r="6" fill="#ff8fb3" stroke="none" opacity=".7"/>`,
  inima: (c) => `<path d="M50 88C18 66 8 48 12 32c4-16 24-22 38-6 14-16 34-10 38 6 4 16-6 34-38 56z" fill="${c}"/><path d="M26 34c2-6 8-9 13-8" stroke="#fff" stroke-width="5"/>`,
  zece: (c) => `<circle cx="50" cy="50" r="42" fill="${c}"/><circle cx="50" cy="50" r="33" stroke="#fff" stroke-width="3" stroke-dasharray="4 5"/><text x="50" y="64" text-anchor="middle" font-family="Bangers, Arial Black, sans-serif" font-size="40" fill="#fff" stroke="${TUS}" stroke-width="2.5" paint-order="stroke">10</text>`,
  fulger: (c) => `<circle cx="50" cy="50" r="42" fill="${c}"/><path d="M56 12 28 56h18l-6 32 30-46H52z" fill="#ffe34d"/>`,
  coroana: (c) => `<path d="M12 74 8 28l22 18 20-30 20 30 22-18-4 46z" fill="${c}"/><path d="M14 62h72v12H14z" fill="#fff1a6"/><circle cx="50" cy="16" r="6" fill="#ff5a94"/>`,
};

const CLOPOT = (fel, c) => {
  const corp = fel === "mare"
    ? `<path d="M60 18c-22 0-34 16-34 40 0 20-5 34-16 44h100c-11-10-16-24-16-44 0-24-12-40-34-40z" fill="${c}"/><path d="M8 102h104v10H8z" fill="${c}"/><path d="M34 64c0-16 6-28 18-32" stroke="#fff6c2" stroke-width="5"/><path d="M50 18V8h20v10" fill="#8a5a2a"/>`
    : `<path d="M60 26c-18 0-27 13-27 32 0 17-4 28-13 36h80c-9-8-13-19-13-36 0-19-9-32-27-32z" fill="${c}"/><path d="M18 94h84v9H18z" fill="${c}"/><path d="M41 62c0-13 5-22 14-25" stroke="#fff6c2" stroke-width="5"/>${fel === "scoala" ? `<path d="M53 26V4h14v22" fill="#a95a2a"/><path d="M48 4h24" stroke-width="7"/>` : `<circle cx="60" cy="20" r="7" fill="${c}"/>`}`;
  return `<g class="corp tb-sus">${corp}<g class="limba tb-sus"><path d="M60 40v60" stroke-width="4"/><circle cx="60" cy="${fel === "mare" ? 112 : 104}" r="${fel === "mare" ? 9 : 7}" fill="#8a7a9a"/></g></g>`;
};
const UNDE_SONORE = `<g class="unde"><path d="M4 50q-6 18 0 36M-8 42q-10 26 0 52" stroke="#fff27a" stroke-width="5"/><path d="M116 50q6 18 0 36M128 42q10 26 0 52" stroke="#fff27a" stroke-width="5"/></g>`;

const BEC = svg("0 0 100 132", `<path class="sticla" d="M50 6C29 6 14 21 14 40c0 13 6 21 12 28 4 5 6 10 6 16h36c0-6 2-11 6-16 6-7 12-15 12-28C86 21 71 6 50 6z" fill="#e8e4f0"/><path class="fir" d="m38 50 6 8 6-9 6 9 6-8M44 58v26m12-26v26" stroke-width="3.5"/><path d="M32 86h36v9H32zm2 9h32v9H34zm4 9h24l-5 9H43z" fill="#cfc9dd"/><path d="M27 36c1-9 8-16 17-18" stroke="#fff" stroke-width="5"/>`);
const LUMINA = (c = "#ffe34d") => { const g = id(); return `<svg viewBox="0 0 100 100"><defs><radialGradient id="${g}"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset=".35" stop-color="${c}" stop-opacity=".6"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(#${g})"/></svg>`; };

/* puzzle-ul 2 × 2, cu urechi; piesa din dreapta jos e cea care lipsește */
const PIESE = ["M0 0H100V36a14 14 0 0 1 0 28V100H64a14 14 0 0 1-28 0H0Z", "M100 0H200V100H164a14 14 0 0 1-28 0H100V64a14 14 0 0 0 0-28Z", "M0 100H36a14 14 0 0 0 28 0H100V136a14 14 0 0 1 0 28V200H0Z", "M100 100H136a14 14 0 0 0 28 0H200V200H100V164a14 14 0 0 0 0-28Z"];
const PUZZLE = (culori, care) => svg("-12 -12 224 224", care.map((i) => `<path d="${PIESE[i]}" fill="${culori[i]}" stroke-width="6"/><circle cx="${(i % 2) * 100 + 50}" cy="${Math.floor(i / 2) * 100 + 50}" r="9" fill="#fff" stroke="none" opacity=".55"/>`).join(""));

const LACAT = (c) => svg("0 0 100 124", `<path class="toarta tb-jos" d="M27 54V34a23 23 0 0 1 46 0v20" stroke-width="11"/><path class="toarta2" d="M27 54V34a23 23 0 0 1 46 0v20" stroke="#cfc9dd" stroke-width="4" opacity="0"/><rect x="12" y="50" width="76" height="66" rx="12" fill="${c}"/><circle cx="50" cy="76" r="8" fill="${TUS}"/><path d="m46 80-4 18h16l-4-18z" fill="${TUS}"/><path d="M22 60c4-4 10-5 16-5" stroke="#fff" stroke-width="4"/>`);
const CHEIE = (c) => svg("0 0 130 50", `<path d="M44 25h78m-14 0v14m-14-14v10" stroke-width="9"/><path d="M44 25h78m-14 0v14m-14-14v10" stroke="${c}" stroke-width="3.5"/><circle cx="24" cy="25" r="19" fill="${c}"/><circle cx="24" cy="25" r="7" fill="#fff"/>`);

/* coșul: tabla, inelul din spate; apoi mingea; apoi inelul din față și plasa */
const COS_SPATE = svg("0 0 130 150", `<rect x="14" y="6" width="102" height="72" rx="5" fill="#fffdf3"/><rect x="45" y="38" width="40" height="30" stroke="#ff4b4b" stroke-width="5"/><path d="M37 82a28 7 0 0 1 56 0" stroke="#ff7a1f" stroke-width="5"/>`);
const COS_FATA = svg("0 0 130 150", `<g class="plasa tb-sus"><path d="M37 82l8 40m48-40-8 40M49 84l4 38m28-38-4 38M61 85v37m8-37v37M41 98h48M44 112h42" stroke="#fff" stroke-width="2.6"/></g><path d="M37 82a28 7 0 0 0 56 0" stroke="#ff7a1f" stroke-width="5.5"/>`);
const MINGE_BASCHET = svg("0 0 30 30", `<circle cx="15" cy="15" r="13" fill="#ff8a2a" stroke-width="2.5"/><path d="M2 15h26M15 2v26M6 5q7 10 0 20M24 5q-7 10 0 20" stroke-width="1.8"/>`);
const POARTA = svg("0 0 160 110", `<path d="M0 104h160v6H0z" fill="#3ccc5c" stroke-width="3"/><g class="plasa tb-dr"><path d="M14 18h132v86H14z" fill="#e9f0fa" fill-opacity=".88" stroke="#8aa0c0" stroke-width="2"/><path d="M14 30h132M14 46h132M14 62h132M14 78h132M14 94h132M30 18v86M46 18v86M62 18v86M78 18v86M94 18v86M110 18v86M126 18v86" stroke="#8aa0c0" stroke-width="1.8"/></g><path d="M10 106V12h140v94" stroke="${TUS}" stroke-width="14"/><path d="M10 106V12h140v94" stroke="#fff" stroke-width="7.5"/>`);
const MINGE = svg("0 0 30 30", `<circle cx="15" cy="15" r="13" fill="#fff" stroke-width="2.5"/><path d="m15 9 5 4-2 6h-6l-2-6z" fill="${TUS}" stroke-width="1.5"/><path d="M15 9V3m5 10 6-2m-8 8 3 6m-9-6-3 6m-2-12-6-2" stroke-width="1.6"/>`);
const POPIC = svg("0 0 24 64", `<path d="M12 2c5 0 6 6 4 12-2 5-1 8 2 14 3 7 4 16 2 24-1 6-4 10-8 10s-7-4-8-10c-2-8-1-17 2-24 3-6 4-9 2-14-2-6-1-12 4-12z" fill="#fffdf3" stroke-width="3"/><path d="M7 20h10M6 25h12" stroke="#ff4b4b" stroke-width="3"/>`);
const BILA = (c) => svg("0 0 40 40", `<circle cx="20" cy="20" r="17" fill="${c}" stroke-width="3"/><circle cx="14" cy="13" r="2.6" fill="${TUS}" stroke="none"/><circle cx="21" cy="11" r="2.6" fill="${TUS}" stroke="none"/><circle cx="18" cy="18" r="2.6" fill="${TUS}" stroke="none"/><path d="M9 26q4 5 10 6" stroke="#fff" stroke-width="3" opacity=".6"/>`);
const TINTA = svg("0 0 110 140", `<path d="M30 96 18 136m62-40 12 40" stroke-width="7"/><path d="M30 96 18 136m62-40 12 40" stroke="#c98a4b" stroke-width="3"/>${[[50, "#fffdf3"], [40, "#ff4b4b"], [30, "#fffdf3"], [20, "#2f9bff"], [10, "#ffe34d"]].map(([r, c]) => `<circle cx="55" cy="55" r="${r}" fill="${c}" stroke-width="${r === 50 ? 5 : 2.5}"/>`).join("")}`);
const SAGEATA = (mers) => svg("0 0 120 30", `<g${mers < 0 ? ' transform="matrix(-1 0 0 1 120 0)"' : ""}><path d="M10 15h96" stroke-width="10"/><path d="M10 15h96" stroke="#c98a4b" stroke-width="4"/><path d="m100 4 18 11-18 11 4-11z" fill="#cfc9dd"/><path d="M2 3h14l8 12-8 12H2l7-12z" fill="#ff4b4b"/></g>`);
const CUPA = (c1, c2) => { const g = id(); return svg("0 0 120 140", `<path d="M30 20H10c0 26 10 38 28 40m52-40h20c0 26-10 38-28 40" stroke-width="7"/><path d="M28 10h64c0 44-6 66-32 68C34 76 28 54 28 10z" fill="url(#${g})"/><path d="M40 22c0 22 3 34 10 44" stroke="#fffbe0" stroke-width="5"/><path d="M52 78h16v18H52z" fill="${c1}"/><path d="M34 96h52l6 14H28z" fill="${c1}"/><path d="M24 110h72v22H24z" fill="#5a2fd0"/><path d="M40 121h40" stroke="#ffe34d" stroke-width="4"/>`, `<linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".45" stop-color="${c2}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="#f39c00"/></linearGradient>`); };
const MEDALIE = (c, banda) => svg("0 0 100 150", `<path d="M30 0h18l10 70-14 6zM70 0H52L42 70l14 6z" fill="${banda[0]}"/><path d="M36 0h6l10 70h-5zM58 0h6L58 70h-5z" fill="${banda[1]}" stroke="none"/><circle cx="50" cy="104" r="34" fill="${c}"/><circle cx="50" cy="104" r="24" fill="#fff1a6" stroke-width="3"/><path d="${stea(50, 105, 16, 7)}" fill="${c}" stroke-width="3"/><path d="M26 92c3-8 10-14 18-16" stroke="#fff" stroke-width="4"/>`);

// ---------- subiectele ----------
export const BUCURIE_S = {
  /* Ștampila lovește, iar cuvântul e chiar urma ei, cu cerneală. Al doilea, mai mic: „10” ori o bifă. */
  stampila: {
    tarie: 1.27,
    alege: (z) => ({ cer: unul(z, ["#e0303c", "#2f5bd8", "#7a3fd0", "#16935a"]), u: intre(z, -13, -5), oval: z() < 0.3, doi: z() < 0.55 }),
    scena(U, { v, k, fel }) {
      const { S } = U, f = U.m(1), lat = Math.max(S.a * 2.7 + 20 * f, 130 * f);
      const loveste = (x, y, l, t) => U.desen(STAMPILA(v.cer), { x, y: y - 0.44 * l, px: l, t, cat: 760, pana: t + 760, cadre: [
        { transform: `translateY(${-y - l * 1.25}px) rotate(-10deg)`, easing: "cubic-bezier(.55,0,1,.65)" }, { transform: "translateY(0) scale(1.05,.9)", offset: 0.28 },
        { transform: "translateY(-6px) scale(.98,1.03)", offset: 0.38 }, { transform: "none", offset: 0.55, easing: "ease-in" }, { transform: `translateY(${-y - l * 1.25}px) rotate(18deg)` }] });
      loveste(S.x, S.y, lat, 0);
      S.misca.classList.add("stg--cerneala");
      U.balon("gol", "rosu", "brusc", "", "topeste", { r: v.u, d: 212, t: v.cer });
      const w = S.a * 2.6 + 34 * f, h = S.b * 2.6 + 26 * f;
      U.desen(RAMA(w, h, v.cer, v.oval), { x: S.x, y: S.y, px: w * 1.1, cls: "stg-desen--cerneala", t: 0, cat: 213, cadre: BRUSC.map((c) => ({ ...c, transform: `rotate(${v.u}deg)` })) });
      if (k >= 3) U.linii({ t: 200, v: 0.24, n: 22 });
      U.arunca("punct", 12, { c: v.cer, m: [2, 5], t: 212, v: [120, 340], imp: 1.1, gr: 240 });
      U.zguduie(3 + k * 0.6, 212, 240);
      if (fel === "zece" || (v.doi && k >= 2)) {
        const x2 = Math.min(U.W - 40 * f, S.x + S.a * 1.3 + 16 * f), y2 = Math.max(40 * f, S.y - S.b * 1.3);
        loveste(x2, y2, 62 * f, 470);
        const s = U.scris(fel === "zece" ? "10" : "✓", { x: x2, y: y2, m: 30, cls: "stg-scris--cerneala stg-scris--cerc", t: 0, cat: 683, cadre: BRUSC.map((c) => ({ ...c, transform: "rotate(-14deg)" })) });
        s.style.setProperty("--cer", v.cer);
      }
    },
    sunet(F, { v, k, fel }) {
      F.fasait(20, 2400, 500, 190, 0.16);
      F.toba(212, 0.6); F.lemn(214, 170, 0.5); F.clic(220, 0.22, 900);
      F.fasait(430, 700, 2600, 200, 0.07);
      F.nota(470, "clopotel", "E6", 420, 0.1);
      if (fel === "zece" || (v.doi && k >= 2)) { F.toba(683, 0.42); F.lemn(685, 240, 0.36); F.nota(760, "clopotel", "B6", 420, 0.09); }
    },
  },

  /* Un abțibild zboară, se lipește în colțul cuvântului și i se plimbă o lumină pe față. */
  abtibild: {
    tarie: 1.67,
    alege: (z) => ({ ce: unul(z, Object.keys(ABTIBILDURI)), c: unul(z, ["#ffe34d", "#ff5a94", "#2f9bff", "#3ccc5c", "#ff9d1f", "#8b5cff"]), forma: unul(z, ["bula", "nor", "romb", "soare"]), culori: unul(z, ["roz", "albastru", "turcoaz", "mov", "portocaliu"]), u: intre(z, -18, 18) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), g = id(), m = 110 * f, x = Math.min(U.W - m / 2 - 4, S.x + S.a * 1.05), y = Math.max(m / 2 + 4, S.y - S.b * 1.05);
      U.balon(v.forma, v.culori, "sare", "val");
      const d = U.desen(svg("-8 -8 116 116", `<clipPath id="${g}"><circle cx="50" cy="50" r="60"/></clipPath><g stroke="#fff" stroke-width="14">${ABTIBILDURI[v.ce](v.c)}</g>${ABTIBILDURI[v.ce](v.c)}<g clip-path="url(#${g})"><path class="luciu" d="M20-20h18l-40 140h-18z" fill="#fff" stroke="none" opacity=".55"/></g>`), { x, y, px: m, t: 140, cat: 520, cadre: [
        { transform: `translate(${U.W * 0.5}px,${U.H * 0.6}px) rotate(400deg) scale(1.6)`, opacity: 1 }, { transform: `translate(0,0) rotate(${v.u - 8}deg) scale(1.28)`, opacity: 1, offset: 0.72 }, { transform: `rotate(${v.u + 3}deg) scale(.94)`, opacity: 1, offset: 0.86 }, { transform: `rotate(${v.u}deg)`, opacity: 1 }] });
      d.querySelector(".luciu").animate([{ transform: "translateX(-40px)" }, { transform: "translateX(150px)" }], { duration: 520, delay: 760, fill: "both", easing: "ease-in-out" });
      U.aici(x, y, m / 2, m / 2).sclipiri(5, { t: 700, v: 0.6 });
    },
    sunet(F) { F.fasait(140, 900, 4200, 330, 0.12); F.palma(520, 0.42); F.hartie(500, 120, 0.12); F.sclipici(760, 6, 0.07, 450); },
  },

  /* Clopoțelul se leagănă și sună la fiecare capăt; limba lui merge după el. */
  clopotel: {
    tarie: { "": 0.95, "mare": 0.83, "scoala": 1.02 },
    alege: (z, { k, fel }) => ({ fel: fel || (k >= 5 ? "mare" : unul(z, ["mic", "mic", "scoala"])), c: unul(z, ["#ffb800", "#ffd23f", "#f0a020"]), u: intre(z, 20, 30), sus: z() < 0.5 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = (v.fel === "mare" ? 118 : 92) * f, h = w * 1.15, l = deasupra(U, w, h, { dx: (v.sus ? 1 : -1) * S.a * 0.35 });
      U.balon(unul(U.zar, ["unda", "bula", "soare"]), unul(U.zar, ["galben", "auriu", "portocaliu"]), "pendul", "val");
      const d = U.desen(svg("-14 0 148 138", CLOPOT(v.fel, v.c) + UNDE_SONORE), { x: l.x, y: l.y, px: w * 1.2, cadre: POC, cat: 300 });
      const T = [0, 180, 440, 700, 940, 1160, 1320], A = [0, v.u, -v.u * 0.82, v.u * 0.62, -v.u * 0.42, v.u * 0.2, 0];
      d.querySelector(".corp").animate(T.map((t, i) => ({ transform: `rotate(${A[i]}deg)`, offset: t / 1320 })), { duration: 1320, delay: 120, easing: "ease-in-out", fill: "both" });
      d.querySelector(".limba").animate(T.map((t, i) => ({ transform: `rotate(${-A[i] * 0.55}deg)`, offset: t / 1320 })), { duration: 1320, delay: 175, easing: "ease-in-out", fill: "both" });
      const unde = d.querySelector(".unde");
      for (const t of [300, 560, 820]) unde.animate([{ opacity: 0, transform: "scale(.8)" }, { opacity: 1, transform: "scale(1)", offset: 0.25 }, { opacity: 0, transform: "scale(1.25)" }], { duration: 260, delay: t });
      unde.style.opacity = 0; unde.style.transformOrigin = "60px 70px";
      U.aici(l.x, l.y + h * 0.4, w / 2, h / 3).note(v.fel === "mare" ? 6 : 4, { t: 320 });
    },
    sunet(F, { v }) {
      const note = v.fel === "mare" ? [["clopot", "C4"], ["clopot", "G3"], ["clopot", "C4"]] : v.fel === "scoala" ? [["clopotel", "A5"], ["clopotel", "A5"], ["clopotel", "A5"]] : [["clopotel", "E6"], ["clopotel", "C6"], ["clopotel", "G6"]];
      [300, 560, 820].forEach((t, i) => F.nota(t, note[i][0], note[i][1], v.fel === "mare" ? 1600 : 700, v.fel === "mare" ? 0.34 : 0.26));
      if (v.fel === "scoala") F.alarma(300, 520, 0.05);
    },
  },

  /* Becul pâlpâie de câteva ori, apoi se aprinde de-a binelea. */
  bec: {
    tarie: 1.16,
    cat: (p) => 300 + p.v.ori * 150 + 120 + 1150,
    alege: (z, { k }) => ({ c: unul(z, ["#ffe34d", "#fff27a", "#ffd23f"]), ori: 2 + Math.floor(z() * 2), raze: k >= 2 || z() < 0.35 }),
    scena(U, { v, k }) {
      const { S } = U, f = U.m(1), w = 74 * f, h = w * 1.32, l = deasupra(U, w, h, { dx: S.a * 0.2 }), T0 = 300, aprins = T0 + v.ori * 150 + 120;
      const lum = U.desen(LUMINA(v.c), { x: l.x, y: l.y - h * 0.12, px: w * 2.1, spate: true });
      lum.style.opacity = 0;
      const d = U.desen(BEC, { x: l.x, y: l.y, px: w, cadre: POC, cat: 280 });
      const sticla = d.querySelector(".sticla"), clipe = [];
      for (let i = 0; i < v.ori; i++) clipe.push({ offset: (i * 150) / (aprins - T0), opacity: 0.85 }, { offset: (i * 150 + 70) / (aprins - T0), opacity: 0.05 });
      lum.animate([{ opacity: 0 }, ...clipe, { opacity: 1 }].map((c, i, a) => ({ ...c, offset: i === 0 ? 0 : i === a.length - 1 ? 1 : c.offset, easing: "steps(1, end)" })), { duration: aprins - T0, delay: T0, fill: "forwards" });
      sticla.animate([{ fill: "#e8e4f0" }, { fill: "#fff6b0" }], { duration: 120, delay: aprins, fill: "forwards" });
      lum.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 900, delay: aprins, iterations: 2, composite: "add" });
      const A = U.aici(l.x, l.y - h * 0.12, w * 0.5, w * 0.5);
      if (v.raze) A.raze({ n: 16, c: ["#fff27a", "#fffbe0"], t: aprins, v: 1.1, r: Math.min(0.2, (w * 1.6) / Math.hypot(U.W, U.H)), a: 0.65 });
      A.sclipiri(6, { t: aprins + 80, v: 0.7 });
      U.balon(unul(U.zar, ["soare", "bula", "stea"]), "galben", "zare", k >= 3 ? "creste" : "", "topeste", { d: aprins - 60 });
    },
    sunet(F, { v }) {
      const T0 = 300, aprins = T0 + v.ori * 150 + 120;
      F.clic(T0 - 20, 0.3, 2200);
      for (let i = 0; i < v.ori; i++) F.nota(T0 + i * 150, "sint", 120, 60, 0.05);
      F.nota(aprins, "clopotel", "E7", 700, 0.16); F.nota(aprins + 90, "clopotel", "B6", 700, 0.12); F.sclipici(aprins + 100, 8, 0.06, 600);
    },
  },

  /* Trei piese stau, a patra zboară, se învârte și intră cu un clic. */
  puzzle: {
    tarie: 1.15,
    cat: 1800,
    alege: (z) => ({ culori: [0, 1, 2, 3].map(() => unul(z, VESELE)), s: z() < 0.5 ? 1 : -1, u: intre(z, 160, 260) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), m = 92 * f, l = langa(U, m, m, { vrea: v.s });
      U.desen(PUZZLE(v.culori, [0, 1, 2]), { x: l.x, y: l.y, px: m, cadre: POC, cat: 300 });
      const p = U.desen(PUZZLE(v.culori, [3]), { x: l.x, y: l.y, px: m, t: 220, cat: 460, usor: "cubic-bezier(.2,.8,.3,1)", cadre: [
        { transform: `translate(${l.s * U.W * 0.45}px,${-U.H * 0.3}px) rotate(${l.s * v.u}deg) scale(1.4)`, opacity: 1 }, { transform: "translate(0,0) rotate(-6deg) scale(1.08)", opacity: 1, offset: 0.82 }, { transform: "none", opacity: 1 }] });
      p.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.8)" }, { filter: "brightness(1)" }], { duration: 360, delay: 700 });
      U.aici(l.x, l.y, m / 2, m / 2).cerc(2, { c: "#fff", gros: 7, t: 680, pas: 120 });
      U.aici(l.x, l.y, m / 2, m / 2).stele(8, { t: 690 });
      U.balon(unul(U.zar, ["hex", "romb", "bula"]), unul(U.zar, ["verde", "turcoaz", "albastru", "mov"]), "pocneste", "aduna", "topeste", { d: 650 });
    },
    sunet(F) { F.fasait(220, 900, 3600, 420, 0.12); F.clic(680, 0.4, 2600); F.lemn(690, 1500, 0.3); F.sir(760, "xilofon", "C6 E6 G6", 70, 300, 0.2); },
  },

  /* Cheia intră în lacăt, se răsucește, iar toarta sare. */
  lacat: {
    tarie: 1.37,
    cat: 2050,
    alege: (z) => ({ c: unul(z, ["#ffb800", "#cfc9dd", "#ff9d1f"]), ch: unul(z, ["#ffe34d", "#cfc9dd", "#ffb800"]), s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), w = 74 * f, h = w * 1.24, l = langa(U, w + 70 * f, h, { vrea: v.s }), lx = l.x + l.s * 35 * f;
      const [kx, ky] = pe([100, 124], lx, l.y, w, 50, 80), lk = 96 * f;
      const cheie = U.desen(CHEIE(v.ch), { x: kx - lk * 0.42 * (l.s > 0 ? 1 : 1), y: ky, px: lk, t: 160, cat: 380, cadre: [{ transform: `translateX(${-U.W * 0.3}px) rotate(-30deg)`, opacity: 0 }, { transform: "translateX(-14px)", opacity: 1, offset: 0.7 }, { transform: "translateX(6px)", opacity: 1 }] });
      cheie.animate([{ transform: "translateX(6px) scaleY(1)" }, { transform: "translateX(6px) scaleY(.15)" }, { transform: "translateX(6px) scaleY(-1)" }], { duration: 300, delay: 600, fill: "forwards", easing: "ease-in-out" });
      const d = U.desen(LACAT(v.c), { x: lx, y: l.y, px: w, cadre: POC, cat: 280 });
      d.querySelector(".toarta").animate([{ transform: "none" }, { transform: "translateY(-16px)", offset: 0.5 }, { transform: "translateY(-11px) rotate(-14deg)" }], { duration: 300, delay: 900, fill: "forwards", easing: "cubic-bezier(.3,1.6,.5,1)" });
      d.animate(TREMUR(2.5, 6), { duration: 240, delay: 900 });
      U.aici(lx, l.y - h * 0.3, w / 2, h / 3).stele(8, { t: 920 });
      U.balon(unul(U.zar, ["scut", "hex", "bula"]), unul(U.zar, ["auriu", "galben", "turcoaz"]), "pocneste", "rotesc", "topeste", { d: 900 });
    },
    sunet(F) { F.fasait(160, 600, 2600, 300, 0.1); F.clic(500, 0.3, 3600); F.lemn(520, 1300, 0.26); F.clic(640, 0.32, 3100); F.clic(760, 0.32, 3400); F.clic(880, 0.4, 2600); F.lemn(900, 900, 0.36); F.nota(930, "clopotel", "G6", 700, 0.16); F.sclipici(960, 7, 0.06, 500); },
  },

  /* Mingea intră în coș: curat, din panou, din trei puncte ori cu o zdruncinătură. */
  cos: {
    tarie: { "": 1.41, "dunk": 0.92, "panou": 1.41, "trei": 1.08 },
    cat: (p) => (p.fel === "trei" ? 2400 : p.fel === "dunk" ? 1700 : 1950),
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1, h: intre(z, 130, 190) }),
    scena(U, { v, fel, k }) {
      const { S } = U, f = U.m(1), P = 108 * f, PH = P * 150 / 130, l = langa(U, P, PH, { vrea: v.s, dy: -S.b * 0.6 });
      const [rx, ry] = pe([130, 150], l.x, l.y, P, 65, 82), bm = P * 30 / 130, dir = -l.s; // mingea vine dinspre cuvânt
      U.desen(COS_SPATE, { x: l.x, y: l.y, px: P, cadre: APARE, cat: 200 });
      const minge = U.desen(MINGE_BASCHET, { x: rx, y: ry - bm * 0.35, px: bm });
      const fata = U.desen(COS_FATA, { x: l.x, y: l.y, px: P, cadre: APARE, cat: 200 });
      const x0 = dir * (fel === "trei" ? U.W * 0.62 : 250 * f), y0 = 140 * f, h = (fel === "trei" ? 1.5 : 1) * v.h * f;
      const T = fel === "trei" ? 1100 : 640, t0 = fel === "dunk" ? 0 : 120, intra = fel === "dunk" ? 520 : t0 + T;
      let drum;
      if (fel === "dunk") drum = [[dir * 80 * f, -170 * f, 0, 1, 0], [dir * 30 * f, -90 * f, dir * 90, 1, 0.55, "ease-in"], [0, 0, dir * 160, 1, 0.72], [0, 52 * f, dir * 200, 1, 0.8], [0, 150 * f, dir * 260, 1, 0.92], [dir * -12 * f, 118 * f, dir * 300, 1, 1]];
      else if (fel === "panou") { const A = U.aruncare(x0, y0, -dir * 6 * f, -66 * f, h, { n: 12, rot: dir * 400 }); drum = [...A.map((p, i) => [...p, (i / 12) * 0.5]), [0, 0, dir * 450, 1, 0.62], [0, 52 * f, dir * 480, 1, 0.72], [0, 150 * f, dir * 520, 1, 0.86], [-dir * 14 * f, 118 * f, dir * 560, 1, 0.94], [-dir * 22 * f, 150 * f, dir * 600, 1, 1]]; }
      else { const A = U.aruncare(x0, y0, 0, 0, h, { n: 14, rot: dir * 540 }); drum = [...A.map((p, i) => [...p, (i / 14) * 0.62]), [0, 52 * f, dir * 560, 1, 0.74], [0, 150 * f, dir * 600, 1, 0.86], [-dir * 14 * f, 118 * f, dir * 640, 1, 0.94], [-dir * 22 * f, 150 * f, dir * 680, 1, 1]]; }
      U.drum(minge, drum, { cat: fel === "dunk" ? 1000 : T / 0.62, t: t0 });
      fata.querySelector(".plasa").animate([{ transform: "none" }, { transform: "scale(.86,1.32)" }, { transform: "scale(1.06,.9)" }, { transform: "scale(.98,1.04)" }, { transform: "none" }], { duration: 520, delay: intra - 30, easing: "ease-out" });
      if (fel === "dunk") { U.zguduie(9, intra, 320); fata.animate(LEGANA(7, 5), { duration: 600, delay: intra }); U.aici(rx, ry, P / 3, P / 8).linii({ t: intra - 40, v: 0.3, n: 30 }); }
      if (fel === "trei") U.scris("+3", { x: rx + l.s * P * 0.55, y: ry - P * 0.75, m: 46, cadre: POC, cat: 320, t: intra + 40 });
      U.aici(rx, ry + P * 0.2, P / 3, P / 4).stele(k >= 3 ? 10 : 6, { t: intra });
      U.balon(unul(U.zar, ["bula", "zimti", "stea"]), unul(U.zar, ["portocaliu", "rosu", "galben"]), fel === "dunk" ? "stampila" : "sare", "sar", "topeste", { d: intra + 40 });
    },
    sunet(F, { fel, k }) {
      const T = fel === "trei" ? 1100 : 640, t0 = fel === "dunk" ? 0 : 120, intra = fel === "dunk" ? 520 : t0 + T;
      if (fel !== "dunk") { F.toba(t0 - 110, 0.3); F.lemn(t0 - 108, 140, 0.25); }
      if (fel === "panou") { F.lemn(t0 + T * 0.8, 260, 0.45); F.toba(t0 + T * 0.8, 0.25); }
      if (fel === "dunk") { F.fasait(250, 400, 2200, 250, 0.16); F.timpan(intra, "D2", 0.5); F.lemn(intra, 500, 0.36); F.coarda(intra + 10, 80, 300, 0.12); }
      F.fasait(intra - 10, 3800, 900, 260, 0.24, 2);
      F.toba(intra + 260, 0.22); F.toba(intra + 420, 0.14);
      if (fel === "trei") { F.bazait(intra - 120, 420, 0.1); F.sir(intra + 60, "alama", "C5 G5", 90, 400, 0.16); }
      if (k >= 3 || fel === "trei") F.multime(intra + 60, 1100, 0.22);
    },
  },

  /* Șutul: mingea zboară, plasa se umflă, stadionul strigă. */
  gol: {
    tarie: 0.77,
    cat: 1780,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1, sus: z() < 0.5 }),
    scena(U, { v, fel, k }) {
      const { S } = U, f = U.m(1), P = 150 * f, PH = P * 110 / 160, l = langa(U, P, PH, { vrea: v.s, dy: S.b * 0.2 }), dir = l.s; // spre poartă
      const poarta = U.desen(POARTA, { x: l.x, y: l.y, px: P, cadre: APARE, cat: 220 });
      const colt = fel === "vinclu" || v.sus;
      const [tx, ty] = pe([160, 110], l.x, l.y, P, dir > 0 ? (colt ? 128 : 96) : colt ? 32 : 64, colt ? 30 : 74), bm = P * 0.15;
      const minge = U.desen(MINGE, { x: tx, y: ty, px: bm });
      const sx = S.x - l.s * S.a * 0.3, sy = Math.min(U.H - 20 * f, S.y + S.b + 34 * f);
      U.drum(minge, [...U.aruncare(sx - tx, sy - ty, 0, 0, colt ? 70 * f : 30 * f, { n: 10, rot: 900, s0: 1.5, s1: 1 }).map((p, i) => [...p, (i / 10) * 0.42]), [0, 8 * f, 960, 0.98, 0.5], [l.s * 10 * f, 30 * f, 1000, 0.98, 0.62], [l.s * 4 * f, PH * 0.42, 1080, 0.98, 1]], { cat: 1100, t: 140 });
      poarta.querySelector(".plasa").animate([{ transform: "none" }, { transform: `scale(${1 + 0.05},1.04) translateX(${l.s * 6}px)` }, { transform: "scale(.99,1)" }, { transform: "none" }], { duration: 600, delay: 600, easing: "ease-out" });
      if (k >= 3) U.tunuri(50, 700);
      U.balon(unul(U.zar, ["zimti", "stea", "scut"]), unul(U.zar, ["verde", "albastru", "rosu"]), "zare", "val", "topeste", { d: 620 });
    },
    sunet(F, { k }) { F.toba(120, 0.55); F.lemn(122, 300, 0.3); F.fasait(140, 4200, 800, 420, 0.18); F.fasait(600, 900, 300, 320, 0.2, 0.7); F.fluierat(700, 0.1); F.multime(640, 1500, k >= 3 ? 0.4 : 0.3, 1.1); },
  },

  /* Bila se rostogolește și le culcă pe toate: „strike”. */
  popice: {
    tarie: 1.04,
    cat: 1720,
    alege: (z) => ({ c: unul(z, ["#8b5cff", "#2f9bff", "#ff4b4b", "#19c9c0"]), s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v, k }) {
      const { S } = U, f = U.m(1), pw = 22 * f, ph = pw * 64 / 24, latime = pw * 4.2, l = langa(U, latime, ph * 1.6, { vrea: v.s, dy: S.b * 0.3 }), dir = -l.s;
      const loc = [[0, 0], [-1, -0.5], [1, -0.5], [-2, -1], [0, -1], [2, -1]];
      const popice = loc.map(([i, j], n) => U.desen(POPIC, { x: l.x + i * pw * 0.62, y: l.y + j * ph * 0.42, px: pw, cadre: POC, cat: 220, t: n * 30 }));
      const bm = 34 * f, bila = U.desen(BILA(v.c), { x: l.x, y: l.y + ph * 0.36, px: bm });
      U.drum(bila, [[-dir * (U.W * 0.5), 0, -dir * 720], [0, 0, 0], [dir * 160 * f, -10 * f, dir * 240]], { cat: 900, t: 120, usor: "cubic-bezier(.3,.2,.6,1)" });
      popice.forEach((p, n) => { const u = intre(U.zar, -1, 1), h = intre(U.zar, 60, 150) * f; U.drum(p, U.aruncare(0, 0, dir * intre(U.zar, 40, 160) * f + u * 40 * f, intre(U.zar, -20, 80) * f, h, { n: 8, rot: intre(U.zar, -540, 540) }), { cat: 620, t: 560 + n * 25, usor: "ease-out", fill: "forwards" }); });
      U.zguduie(5, 560, 260);
      U.scris("X", { x: l.x, y: l.y - ph * 0.9, m: 54, cadre: POC, cat: 300, t: 760 }).style.color = "#ff4b4b";
      U.balon(unul(U.zar, ["zimti", "stea", "hex"]), unul(U.zar, ["mov", "rosu", "albastru"]), "rostogol", "blocuri", "topeste", { d: 560 });
      if (k >= 3) U.confetti(30, { t: 700 });
    },
    sunet(F, { k }) { F.rostogol(100, 520, 0.36); for (let i = 0; i < 9; i++) F.lemn(560 + i * 22 + Math.random() * 20, 700 + Math.random() * 900, 0.3); F.toba(560, 0.4); F.clic(600, 0.2); F.multime(700, 1000, k >= 3 ? 0.3 : 0.18); },
  },

  /* Săgeata zboară și se înfige în mijlocul țintei, unde mai tremură puțin. Ori două, una în alta. */
  tinta: {
    tarie: 1.52,
    cat: 1620,
    alege: (z) => ({ s: z() < 0.5 ? 1 : -1 }),
    scena(U, { v, fel }) {
      const { S } = U, f = U.m(1), P = 96 * f, PH = P * 140 / 110, l = langa(U, P, PH, { vrea: v.s, dy: S.b * 0.2 }), mers = l.s; // zboară dinspre cuvânt spre țintă
      U.desen(TINTA, { x: l.x, y: l.y, px: P, cadre: POC, cat: 260 });
      const [cx, cy] = pe([110, 140], l.x, l.y, P, 55, 55), sl = P * 0.95;
      const trage = (t, dy = 0) => {
        const s = U.desen(SAGEATA(mers), { x: cx - mers * sl * 0.42, y: cy + dy, px: sl, cadre: [{ transform: `translate(${-mers * U.W * 0.6}px,${-40 * f}px)`, opacity: 1 }, { transform: "translate(0,0)", opacity: 1 }], cat: 300, t, usor: "cubic-bezier(.3,.4,.6,1)" });
        s.style.transformOrigin = mers > 0 ? "92% 50%" : "8% 50%"; // tremură în jurul vârfului înfipt
        s.animate([-4, 3, -2, 1, 0].map((u) => ({ transform: `rotate(${u * mers}deg)` })), { duration: 420, delay: t + 300, fill: "forwards" });
        return s;
      };
      trage(140);
      U.aici(cx, cy, P * 0.12, P * 0.12).cerc(2, { c: "#fff27a", gros: 6, t: 440, pas: 110 });
      U.zguduie(3, 440, 200);
      if (fel === "dublu") { trage(780, 0); U.aici(cx, cy, P * 0.12, P * 0.12).scantei(18, { t: 1080 }); }
      U.scris("10", { x: cx + l.s * P * 0.5, y: cy - P * 0.62, m: 40, cadre: POC, cat: 300, t: 520 });
      U.balon(unul(U.zar, ["tinta", "bula", "zimti"]), unul(U.zar, ["rosu", "albastru", "galben"]), "pocneste", "", "topeste", { d: 460 });
    },
    sunet(F, { fel }) { F.coarda(60, 98, 300, 0.3); F.fasait(140, 3200, 900, 300, 0.16); F.lemn(440, 230, 0.55); F.boing(450, 0.18, 90, 360); F.nota(540, "clopotel", "G6", 500, 0.14); if (fel === "dublu") { F.coarda(700, 110, 260, 0.24); F.fasait(780, 3200, 900, 300, 0.14); F.lemn(1080, 900, 0.4); F.clic(1085, 0.4, 1800); F.multime(1120, 900, 0.25); } },
  },

  /* Cupa urcă din jos, cu raze aurii; o lumină îi trece pe față. */
  cupa: {
    tarie: 1.12,
    alege: (z) => ({ c: unul(z, [["#ffb800", "#fff1a6"], ["#f0a020", "#ffe98a"]]) }),
    scena(U, { k }) {
      const { S } = U, f = U.m(1), P = (k >= 6 ? 150 : 120) * f, l = deasupra(U, P, P * 1.17), [c1, c2] = unul(U.zar, [["#ffb800", "#fff1a6"], ["#f0a020", "#ffe98a"]]);
      const d = U.desen(CUPA(c1, c2), { x: l.x, y: l.y, px: P, cat: 620, usor: "cubic-bezier(.2,.9,.3,1)", cadre: [{ transform: `translateY(${U.H * 0.6}px) scale(.6)`, opacity: 1 }, { transform: "translateY(-14px) scale(1.06)", opacity: 1, offset: 0.75 }, { transform: "none", opacity: 1 }] });
      d.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.5) drop-shadow(0 0 14px #ffe34d)" }, { filter: "brightness(1)" }], { duration: 700, delay: 640 });
      const A = U.aici(l.x, l.y, P * 0.4, P * 0.4);
      A.raze({ n: 18, c: ["#ffe34d", "#fff1a6"], t: 420, v: 1.4, r: 0.7, a: 0.6 });
      A.sclipiri(9, { t: 600, v: 0.9 });
      U.confetti(k >= 6 ? 70 : 40, { t: 640, c: ["#ffe34d", "#ffb800", "#fff", "#ff5a94"] });
      U.balon(unul(U.zar, ["panglica", "scut", "soare"]), "auriu", "zare", "curcubeu", "topeste", { d: 560, aur: true });
    },
    sunet(F) { F.urca(0, 560, 0.1); F.sir(560, "alama", "C5 E5 G5 C6", 110, 700, 0.2); F.talger(560, 0.16); F.sclipici(700, 10, 0.06, 700); F.aplauze(900, 1100, 0.3); },
  },

  /* Medalia coboară pe panglică și se leagănă, cu o sclipire pe ea. */
  medalie: {
    tarie: 1.64,
    alege: (z) => ({ banda: unul(z, [["#2f9bff", "#ff4b4b"], ["#ff4b4b", "#ffe34d"], ["#3ccc5c", "#fff"], ["#8b5cff", "#ff5a94"]]), u: intre(z, 14, 22) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(1), P = 70 * f, PH = P * 1.5, l = deasupra(U, P, PH, { dx: S.a * 0.55 });
      const d = U.desen(MEDALIE("#ffb800", v.banda), { x: l.x, y: l.y, px: P, cat: 1300, t: 60, cadre: [{ transform: `translateY(${-l.y - PH}px) rotate(0deg)`, opacity: 1 }, { transform: `translateY(0) rotate(${v.u}deg)`, opacity: 1, offset: 0.3 }, { transform: `rotate(${-v.u * 0.6}deg)`, offset: 0.5 }, { transform: `rotate(${v.u * 0.35}deg)`, offset: 0.68 }, { transform: `rotate(${-v.u * 0.15}deg)`, offset: 0.84 }, { transform: "none", opacity: 1 }] });
      d.style.transformOrigin = "50% 0";
      const [mx, my] = pe([100, 150], l.x, l.y, P, 50, 104);
      U.aici(mx, my, P * 0.3, P * 0.3).sclipiri(5, { t: 520, v: 0.8 });
      U.balon(unul(U.zar, ["panglica", "bula", "scut"]), unul(U.zar, ["auriu", "albastru", "rosu"]), "pendul", "", "topeste", { d: 300 });
    },
    sunet(F) { F.fasait(60, 600, 2200, 360, 0.08); F.nota(440, "clopotel", "A6", 500, 0.12); F.nota(560, "clopotel", "E7", 600, 0.1); F.sir(620, "alama", "G4 C5 E5", 100, 500, 0.16); },
  },
};
