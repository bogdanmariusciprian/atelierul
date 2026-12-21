// =========================================================
// SUBIECTELE SUPĂRĂRII (2): floarea care se ofilește, omul de zăpadă care se topește (numai iarna),
// bărcuța de hârtie care se scufundă, castelul de nisip luat de val, umbrela întoarsă de vânt, frunza care
// cade, lacrima, mingea care se dezumflă; iar când a trecut timpul: lumânarea care se stinge.
// Tot blânde: necazuri ale lucrurilor, niciodată ale celui care a greșit. Cum se scrie un subiect:
// joc-mesaje-unelte.js.
// =========================================================
import { TUS, svg, unul, intre, la, POC, APARE, BRUSC, LEGANA, TREMUR, langa, deasupra, ploua, balonul } from "./joc-mesaje-unelte.js";

// ---------- desenele ----------
const FLOARE = (c) => svg("0 0 90 160", `<path d="M24 120h42l-5 34H29z" fill="#e07a4a"/><path d="M19 113h52v10H19z" fill="#c8643a"/><path d="M45 113V80" stroke-width="7"/><path d="M45 113V80" stroke="#3ccc5c" stroke-width="3.5"/><path d="M45 102c-10-2-18-8-20-17 10 0 18 7 20 17zM45 95c10-2 16-8 18-15-9 0-16 6-18 15z" fill="#3ccc5c" stroke-width="3"/><g class="sus tb-jos"><path d="M45 82V40" stroke-width="7"/><path d="M45 82V40" stroke="#3ccc5c" stroke-width="3.5"/><g class="cap tb">${[0, 1, 2, 3, 4, 5].map((i) => `<ellipse class="p${i}" cx="45" cy="17" rx="8" ry="13" transform="rotate(${i * 60} 45 31)" fill="${c}" stroke-width="3"/>`).join("")}<circle cx="45" cy="31" r="9.5" fill="#ffc21a" stroke-width="3"/><circle cx="41.5" cy="30" r="1.7" fill="${TUS}" stroke="none"/><circle cx="48.5" cy="30" r="1.7" fill="${TUS}" stroke="none"/><path d="M41.5 36q3.5-2.5 7 0" stroke-width="1.8"/></g></g>`);
const PETALA = (c) => svg("0 0 20 30", `<ellipse cx="10" cy="15" rx="7" ry="12" fill="${c}" stroke-width="2.5"/>`);
const OM = svg("0 0 110 170", `<g class="trup tb-jos"><circle cx="55" cy="128" r="36" fill="#fffdf6"/><path d="M30 116c4-10 12-18 22-20" stroke="#dff3ff" stroke-width="6"/><circle cx="55" cy="76" r="25" fill="#fffdf6"/><circle cx="55" cy="38" r="19" fill="#fffdf6"/><path d="M38 56h34v9H38z" fill="#ff4b4b" stroke-width="3"/><path d="M64 64l4 14h-8z" fill="#ff4b4b" stroke-width="3"/><circle cx="55" cy="78" r="3" fill="${TUS}" stroke="none"/><circle cx="55" cy="90" r="3" fill="${TUS}" stroke="none"/><circle cx="49" cy="34" r="2.8" fill="${TUS}" stroke="none"/><circle cx="61" cy="34" r="2.8" fill="${TUS}" stroke="none"/><path d="M48 47q7-4.5 14 0" stroke-width="2.6"/><path d="M32 74 12 60M16 63l-6 1M78 74l20-14M94 63l6 1" stroke="#8a5a2a" stroke-width="4"/></g><g class="morcov"><path d="M56 39l22 5-22 4z" fill="#ff9d1f" stroke-width="2.5"/></g><g class="palarie"><rect x="41" y="2" width="28" height="19" rx="2" fill="#2b2440"/><rect x="34" y="19" width="42" height="6" rx="2" fill="#2b2440"/><path d="M41 15h28" stroke="#ff4b4b" stroke-width="4"/></g>`);
const BALTA = svg("0 0 120 24", `<ellipse cx="60" cy="12" rx="56" ry="9" fill="#cfeaff" stroke-width="3.5"/><path d="M30 10q10-4 22-2" stroke="#fff" stroke-width="3" opacity=".9"/>`);
const BARCA = svg("0 0 120 66", `<path d="M6 32h108L94 60H26z" fill="#fffdf3"/><path d="M30 32 60 3l30 29z" fill="#e8e4f0"/><path d="M60 3v29" stroke-width="3"/><path d="M22 40h76" stroke="#cfc9dd" stroke-width="3"/><path d="M40 30 60 10" stroke="#fff" stroke-width="3"/>`);
const UNDE = (c) => svg("0 0 240 52", `<path d="M0 18c20-12 40-12 60 0s40 12 60 0 40-12 60 0 40 12 60 0V52H0z" fill="${c}"/><path d="M8 14c14-6 30-6 44 0M128 14c14-6 30-6 44 0" stroke="#fff" stroke-width="4" opacity=".85"/>`);
const CASTEL = svg("0 0 140 112", `<g class="tot tb-jos"><path d="M16 106V72h4V52h-2v-8h6v5h6v-5h6v5h6v-5h6v8h-2v20h8V38h-2v-8h6v5h6v-5h6v5h6v-5h6v8h-2v34h8V52h-2v-8h6v5h6v-5h6v5h6v-5h6v8h-2v20h4v34z" fill="#f2cf8a"/><path d="M62 106V92a8 8 0 0 1 16 0v14z" fill="#8a5a2a" stroke-width="3"/><rect x="28" y="60" width="6" height="9" fill="#8a5a2a" stroke-width="2"/><rect x="106" y="60" width="6" height="9" fill="#8a5a2a" stroke-width="2"/><rect x="67" y="50" width="6" height="10" fill="#8a5a2a" stroke-width="2"/>${[[24, 88], [44, 96], [96, 84], [114, 96], [84, 76], [56, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#c8963c" stroke="none"/>`).join("")}</g><g class="steag" style="transform-box:view-box;transform-origin:70px 30px"><path d="M70 30V6" stroke-width="3"/><path d="M70 6l18 6-18 6z" fill="#ff4b4b" stroke-width="2.5"/></g>`);
const VAL = svg("0 0 220 130", `<path d="M0 130V70C24 30 80 4 136 8c44 4 76 34 82 70-14-18-38-24-54-12 16 10 18 32 8 50-10 14-22 14-30 14z" fill="#2f9bff"/><path d="M136 8c44 4 76 34 82 70-14-18-38-24-54-12" fill="#8fd0ff" stroke-width="4"/><path d="M20 84c30-26 70-40 110-38" stroke="#bfe6ff" stroke-width="5" opacity=".8"/>${[[150, 16], [176, 26], [198, 44], [128, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke-width="2.5"/>`).join("")}`);
const UMBRELA = (c) => svg("0 0 160 150", `<path d="M80 70v58c0 14-20 14-20 2" stroke-width="8"/><path d="M80 70v58c0 14-20 14-20 2" stroke="#8a5a2a" stroke-width="3.5"/><g class="panza tb-jos"><path d="M8 70C8 30 40 6 80 6s72 24 72 64c-10-10-26-10-36 0-10-10-26-10-36 0-10-10-26-10-36 0-10-10-26-10-36 0z" fill="${c}"/><path d="M80 6c-14 16-20 40-20 64M80 6c14 16 20 40 20 64" stroke-width="3"/><path d="M28 42c8-14 22-24 38-28" stroke="#fff" stroke-width="5" opacity=".5"/><path d="M80 6V0" stroke-width="5"/></g>`);
const FRUNZA = (c) => svg("0 0 60 80", `<path d="M30 4C10 20 6 46 30 74 54 46 50 20 30 4z" fill="${c}"/><path d="M30 10v66M30 28l-9-7M30 28l9-7M30 44l-11-8M30 44l11-8M30 59l-8-6M30 59l8-6" stroke-width="2.5"/>`);
const LACRIMA = svg("0 0 40 56", `<path d="M20 3C14 17 6 27 6 37a14 14 0 0 0 28 0C34 27 26 17 20 3z" fill="#8fd0ff"/><path d="M13 37c0-5 2-9 5-12" stroke="#fff" stroke-width="4"/>`);
const MINGE = svg("0 0 80 80", `<g class="corp tb-jos"><g class="rot tb"><circle cx="40" cy="40" r="34" fill="#fffdf3"/><path d="M40 6C24 14 18 32 21 50c6-12 12-28 19-44zM40 6c16 8 22 26 19 44-6-12-12-28-19-44z" fill="#ff4b4b" stroke-width="3"/><path d="M21 50c8 16 30 16 38 0-8 5-30 5-38 0z" fill="#2f9bff" stroke-width="3"/><path d="M40 6v20" stroke-width="3"/><circle cx="40" cy="38" r="4" fill="#ffe34d" stroke-width="2.5"/><path d="M16 30c2-8 6-12 10-14" stroke="#fff" stroke-width="4"/></g></g>`);
const LUMANARE = svg("0 0 70 160", `<g class="ceara tb-jos"><rect x="22" y="50" width="26" height="88" rx="4" fill="#fffdf3"/><path d="M27 56v20" stroke="#e8e4f0" stroke-width="4"/><path d="M44 50v12c0 4 4 5 4 10" stroke-width="3"/></g><path d="M8 138h54l-6 14H14z" fill="#ffc21a"/><path d="M14 138h40" stroke="#fff1a6" stroke-width="3"/><g class="varf"><path d="M35 50v-8" stroke-width="3"/><g class="flacara tb-jos"><path d="M35 12c-8 10-10 18-4 27 2 2 6 2 8 0 6-9 4-17-4-27z" fill="#ff9d1f" stroke-width="3"/><path d="M35 23c-3 5-4 9-1 13 2 1 3 1 4 0 2-4 1-8-3-13z" fill="#ffe34d" stroke="none"/></g></g>`);

/* Cât de mari sunt desenele: cuvântul supărării e mai mic decât al bucuriei. */
const MARE = 1.45;
const trist = (U, forma = "bula", culori = "gri", intra = "bland", litere = "curg", o = {}) => U.balon(forma, culori, intra, litere, "cade", o);
const parte = (z) => (z() < 0.5 ? 1 : -1);
/* Castelul crește din nisip, de jos în sus. */
const CRESTE_JOS = [{ transform: "scaleY(.2)", opacity: 0, transformOrigin: "50% 100%" }, { transform: "none", opacity: 1, transformOrigin: "50% 100%" }];
/* Linia „podelei”: sub balon, dar pe ecran. */
const jos = (U) => Math.min(U.H - 10, balonul(U).jos + U.m(10));

// ---------- subiectele ----------
export const SUPARARE2_S = {
  /* Floarea din ghiveci: se ține dreaptă o clipă, apoi se apleacă, se decolorează și își pierde două petale. */
  ofilita: {
    tarie: 4.17,
    cat: 2000,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#ff5a94", "#ff9fc2", "#8b5cff", "#ff4b4b"]) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 82 * f, h = w * 160 / 90, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.4 }), s = l.sus ? v.s : l.s;
      trist(U, unul(U.zar, ["bula", "pata", "nor"]), unul(U.zar, ["gri", "roz", "crem"]), "bland", "curg");
      const d = U.desen(FLOARE(v.c), { x: l.x, y: l.y, px: w, cadre: APARE, cat: 240 });
      d.querySelector(".sus").animate([{ transform: "rotate(0)" }, { transform: `rotate(${-s * 5}deg)`, offset: 0.18 }, { transform: `rotate(${s * 22}deg)`, offset: 0.5 }, { transform: `rotate(${s * 62}deg)`, offset: 0.86 }, { transform: `rotate(${s * 56}deg)` }], { duration: 1100, delay: 300, fill: "both", easing: "ease-in-out" });
      d.querySelector(".cap").animate([{ transform: "none" }, { transform: `rotate(${s * 28}deg) scale(.9)` }], { duration: 800, delay: 600, fill: "both", easing: "ease-in" });
      d.animate([{ filter: "none" }, { filter: "saturate(.35) brightness(.93)" }], { duration: 1000, delay: 500, fill: "forwards" });
      [[1, 950], [4, 1250]].forEach(([i, t], k) => U.cand(t, () => {
        const p = d.querySelector(`.p${i}`), r = p.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, pw = w * 20 / 90;
        p.style.opacity = 0;
        const c = U.desen(PETALA(v.c), { x, y, px: pw, pana: S.cat - t });
        c.style.filter = "saturate(.5)";
        const dy = Math.max(jos(U), l.y + h * 0.5) - y - pw * 0.6, a = (k ? -1 : 1) * 10 * f;
        U.drum(c, [[0, 0, 0], [a, dy * 0.25, 40], [-a, dy * 0.5, -30], [a * 0.8, dy * 0.75, 35], [0, dy, 85]], { cat: 900, usor: "ease-in" });
      }));
    },
    sunet(F) { F.glis(300, 880, 300, 1100, 0.045, "sine"); F.nota(950, "ciupit", "E5", 300, 0.05); F.nota(1250, "ciupit", "C5", 340, 0.05); F.fasait(960, 900, 2200, 500, 0.03, 0.8); },
  },

  /* Omul de zăpadă se topește: nasul-morcov cade, pălăria coboară, iar la sfârșit rămâne o băltoacă. Numai iarna. */
  omzapada: {
    tarie: 2.66,
    luni: [11, 0, 1],
    cat: 2100,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 92 * f, h = w * 170 / 110, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.4 });
      trist(U, unul(U.zar, ["bula", "nor"]), unul(U.zar, ["gheata", "gri", "albastru"]), "bland", "curg");
      const d = U.desen(OM, { x: l.x, y: l.y, px: w, cadre: APARE, cat: 240 }), q = 0.2, T = { duration: 1200, delay: 450, fill: "both", easing: "cubic-bezier(.5,0,.75,1)" };
      d.querySelector(".trup").animate([{ transform: "none" }, { transform: `scale(1.28,${q})` }], T);
      d.querySelector(".palarie").animate([{ transform: "none" }, { transform: `translateY(${(164 - 19) * (1 - q)}px) rotate(${v.s * 14}deg)` }], T);
      d.querySelector(".morcov").animate([{ transform: "none" }, { transform: "translate(4px,4px) rotate(8deg)", offset: 0.2 }, { transform: `translate(${v.s * 14}px,112px) rotate(${v.s * 100}deg)` }], { duration: 520, delay: 520, fill: "both", easing: "cubic-bezier(.5,0,1,.7)" });
      ploua(U, l.x, l.y + h * 0.1, w * 0.7, { t: 520, cat: 1000, des: 1.2, c: ["#cfeaff", "#fff", "#8fd0ff"], m: [3, 4.5] });
      U.desen(BALTA, { x: l.x, y: l.y + h * 0.47, px: w * 1.25, t: 700, cat: 900, cadre: [{ transform: "scale(.1,.3)", opacity: 0 }, { transform: "none", opacity: 1 }], spate: true });
    },
    sunet(F) { F.sir(300, "clopotel", "G5 E5 C5 A4", 300, 600, 0.06); F.stropi(600, 5, 0.05); F.stropi(1000, 6, 0.05); F.lemn(1040, 700, 0.14); F.fasait(450, 1400, 500, 1200, 0.03, 0.7); },
  },

  /* Bărcuța de hârtie se leagănă pe valuri, ia apă, se înclină și se scufundă, cu bule. */
  barcuta: {
    tarie: 2.7,
    cat: 2000,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#5aa7e6", "#2f9bff", "#19c9c0"]) }),
    scena(U, { v }) {
      const { S, W } = U, f = U.m(MARE), ww = Math.min(W - 20, Math.max(S.a * 1.6, 200 * f)), hw = ww * 52 / 240, yw = jos(U) - hw * 0.3, bw = 88 * f, hb = bw * 66 / 120, x = la(S.x + v.s * S.a * 0.35, bw, W - bw);
      trist(U, unul(U.zar, ["unda", "bula", "nor"]), unul(U.zar, ["ploaie", "gheata", "albastru"]), "clatina", "curg");
      const b = U.desen(BARCA, { x, y: yw - hw * 0.35 - hb * 0.32, px: bw, cadre: APARE, cat: 200 });
      U.drum(b, [[0, 0, 0], [0, -2 * f, -7, 1, 0.12], [0, 0, 7, 1, 0.25], [0, -2 * f, -6, 1, 0.37], [0, 4 * f, v.s * 10, 1, 0.5], [0, 12 * f, v.s * 22, 1, 0.64], [0, 24 * f, v.s * 30, 1, 0.8], [0, hb * 1.1, v.s * 40, 1, 1]], { cat: 1500, t: 100 });
      const u = U.desen(UNDE(v.c), { x: S.x, y: yw, px: ww, cadre: APARE, cat: 200 });
      u.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-9 * f}px)` }, { transform: "translateX(0)" }], { duration: 760, iterations: 3, delay: 200, easing: "ease-in-out", composite: "add" });
      for (const t of [900, 1150, 1400]) U.aici(x, yw - hw * 0.3, 12 * f, 3).arunca("punct", 3, { c: ["#fff", "#cfeaff"], u: [-1.9, -1.25], v: [50, 120], gr: -160, m: [3, 6], viata: [0.5, 0.8], t, imp: 0 });
    },
    sunet(F) { F.val(0, 1500, 0.12); F.glis(800, 620, 200, 900, 0.045, "sine"); F.bule(950, 9, 700, 0.1); F.nota(1550, "ciupit", "C4", 420, 0.05); },
  },

  /* Castelul de nisip: un val mare vine din lateral, îl acoperă, iar când se retrage, castelul e o grămăjoară. */
  castel: {
    tarie: 1.33,
    cat: 2100,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S, W } = U, f = U.m(MARE), w = 100 * f, h = w * 112 / 140, l = langa(U, w, h, { vrea: -v.s, dy: S.b * 0.5, gol: 10 * f }), x = l.x, y = l.y, dir = l.sus ? v.s : -l.s; // valul vine dinspre margine, nu peste cuvânt
      trist(U, unul(U.zar, ["unda", "bula", "nor"]), unul(U.zar, ["crem", "gri", "ploaie"]), "bland", "curg");
      const c = U.desen(CASTEL, { x, y, px: w, cadre: CRESTE_JOS, cat: 300 }), T = { duration: 360, delay: 760, fill: "both", easing: "cubic-bezier(.4,0,.6,1)" };
      c.querySelector(".tot").animate([{ transform: "none" }, { transform: `scale(1.18,.3) skewX(${dir * 10}deg)` }], T);
      c.querySelector(".steag").animate([{ transform: "none" }, { transform: `translateY(54px) rotate(${-dir * 84}deg)` }], T);
      const vw = w * 1.9, vh = vw * 130 / 220, val = U.desen(VAL, { x, y: y + h / 2 - vh * 0.42, px: vw });
      if (dir < 0) val.firstChild.style.transform = "scaleX(-1)";
      val.animate([{ transform: `translateX(${-dir * (W * 0.55 + vw)}px)`, opacity: 1 }, { transform: `translateX(${-dir * vw * 0.12}px)`, opacity: 1, offset: 0.38 }, { transform: `translateX(${-dir * vw * 0.06}px)`, opacity: 0.95, offset: 0.52 }, { transform: `translateX(${-dir * (W * 0.55 + vw)}px)`, opacity: 0 }], { duration: 1700, delay: 150, fill: "both", easing: "ease-in-out" });
      U.aici(x, y, w * 0.4, h * 0.2).arunca("punct", 10, { c: ["#fff", "#cfeaff"], u: [-2.6, -0.5], v: [120, 300], gr: 600, m: [3, 6], viata: [0.5, 0.8], t: 760 });
    },
    sunet(F) { F.val(150, 1400, 0.28); F.fasait(760, 320, 900, 520, 0.12, 0.6); F.stropi(780, 8, 0.07); F.sir(1350, "fluier", "E5 C5", 260, 500, 0.05); },
  },

  /* Umbrela deasupra cuvântului: o rafală o întoarce pe dos și o ia pe sus; cuvântul rămâne în ploaie. */
  umbrela: {
    tarie: 2.5,
    cat: 2000,
    alege: (z) => ({ s: parte(z), c: unul(z, ["#ff4b4b", "#2f9bff", "#8b5cff", "#ffe34d"]) }),
    scena(U, { v }) {
      const { S, W } = U, f = U.m(MARE), w = Math.min(Math.max(S.a * 1.3, 110 * f), 210 * f), h = w * 150 / 160, l = deasupra(U, w, h * 0.55, { gol: -h * 0.05 });
      trist(U, unul(U.zar, ["bula", "nor", "pata"]), unul(U.zar, ["ploaie", "gri"]), "bland", "curg");
      const d = U.desen(UMBRELA(v.c), { x: l.x, y: l.y + h * 0.22, px: w, cadre: APARE, cat: 220 });
      d.style.transformOrigin = "50% 47%";
      d.querySelector(".panza").animate([{ transform: "none" }, { transform: "scaleY(-.9)", offset: 0.7 }, { transform: "scaleY(-.78)" }], { duration: 200, delay: 640, fill: "both", easing: "ease-out" });
      U.drum(d, [[0, 0, 0], [0, 0, -v.s * 4, 1, 0.12], [v.s * 6 * f, 0, v.s * 14, 1, 0.32], [v.s * 10 * f, -6 * f, v.s * 18, 1, 0.4], [v.s * W * 0.3, -h * 0.9, v.s * 120, 1, 0.75], [v.s * W * 0.7, -h * 2.2, v.s * 260, 1, 1]], { cat: 1600, t: 220, usor: "ease-in" });
      U.aici(v.s > 0 ? 0 : W, l.y, 4, h * 0.6).arunca("linie", 14, { c: ["#fff", "#cfeaff"], u: v.s > 0 ? [-0.08, 0.08] : [Math.PI - 0.08, Math.PI + 0.08], v: [900, 1300], m: [2, 3.5], gr: 0, viata: [0.5, 0.8], t: 360, imp: 0, vr: 0 });
      if (!l.jos) ploua(U, S.x, l.y - h * 0.1, S.a * 1.7, { t: 980, cat: 900, des: 2.6, m: [4, 6.5] });
    },
    sunet(F) { F.vant(330, 900, 0.12, 300, 1300); F.boing(640, 0.14, 230, 300); F.poc(645, 0.18, 700); F.fasait(980, 2600, 2400, 900, 0.04, 0.4); F.stropi(1000, 8, 0.05); },
  },

  /* O frunză (uneori două) cade încet de sus, legănându-se, și se așază sub cuvânt. */
  frunza: {
    tarie: 3.85,
    cat: 2200,
    alege: (z) => ({ dx: intre(z, -0.6, 0.6), doua: z() < 0.45, c: unul(z, [["#ff9d1f", "#e8642e"], ["#c8a020", "#ff9d1f"], ["#b5482a", "#ffc21a"]]) }),
    scena(U, { v }) {
      const { S, W } = U, f = U.m(MARE);
      trist(U, unul(U.zar, ["bula", "nor", "pata"]), unul(U.zar, ["crem", "gri", "portocaliu"]), "bland", "curg");
      (v.doua ? [0, 1] : [0]).forEach((i) => {
        const w = (i ? 38 : 52) * f, h = w * 80 / 60, x = la(S.x + (v.dx + (i ? -0.7 * Math.sign(v.dx || 1) : 0)) * S.a, w, W - w), y0 = -h, dy = jos(U) - h * 0.3 - y0, A = (i ? 26 : 40) * f, t = i ? 420 : 0;
        const d = U.desen(FRUNZA(v.c[i]), { x, y: y0, px: w, pana: 2200 });
        U.drum(d, [[0, 0, -30], [A, dy * 0.16, 30, 1, 0.16], [-A * 0.9, dy * 0.34, -32, 1, 0.34], [A * 0.8, dy * 0.52, 28, 1, 0.52], [-A * 0.6, dy * 0.7, -24, 1, 0.7], [A * 0.4, dy * 0.86, 20, 1, 0.86], [0, dy, 82, 1, 1]], { cat: 1700 - t, t, usor: "linear" });
      });
    },
    sunet(F, { v }) { for (let i = 0; i < 5; i++) F.fasait(120 + i * 290, 900, 2400, 230, 0.03, 0.8); F.sir(250, "ciupit", "A4 F4 D4 . C4", 300, 700, 0.05); F.hartie(1720, 200, 0.06); if (v.doua) F.hartie(1760, 160, 0.04); },
  },

  /* O lacrimă mare se adună pe marginea balonului, alunecă, cade și se sparge într-o băltoacă mică. */
  lacrima: {
    tarie: 4.54,
    cat: 1900,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 28 * f, h = w * 56 / 40, x = S.x + v.s * (S.a + 8 * f), y = S.y - S.b * 0.25, fl = jos(U), dy1 = S.b * 1.1, dy2 = fl - y - h * 0.45;
      trist(U, unul(U.zar, ["bula", "nor"]), unul(U.zar, ["ploaie", "gri", "gheata"]), "bland", "curg");
      const d = U.desen(LACRIMA, { x, y, px: w, t: 200, cat: 380, usor: "cubic-bezier(.2,1.4,.4,1)", cadre: [{ transform: "scale(0)", opacity: 0 }, { transform: "scale(.6,.5)", opacity: 1, offset: 0.4 }, { transform: "none", opacity: 1 }] });
      d.style.transformOrigin = "50% 0";
      U.drum(d, [[0, 0, 0, 1], [0, 2 * f, 0, 1, 0.2], [v.s * 3 * f, dy1, 0, 1, 0.62, "ease-in"], [v.s * 4 * f, dy2, 0, 1, 1]], { cat: 900, t: 600, usor: "ease-in", add: true, fill: "forwards" });
      d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: 1500, fill: "forwards" });
      U.aici(x + v.s * 4 * f, fl - 4, 8, 2).stropi(9, { t: 1500, c: ["#8fd0ff", "#cfeaff"], m: [2.5, 4.5], v: [120, 260], u: [-2.9, -0.25] });
      U.desen(BALTA, { x: x + v.s * 4 * f, y: fl - 4, px: w * 1.9, t: 1500, cat: 260, cadre: [{ transform: "scale(.2,.4)", opacity: 0 }, { transform: "none", opacity: 1 }], spate: true });
    },
    sunet(F) { F.nota(200, "ciupit", "E6", 200, 0.04); F.glis(700, 900, 600, 500, 0.025, "sine"); F.glis(1500, 1300, 380, 140, 0.07, "sine"); F.stropi(1505, 5, 0.06); },
  },

  /* Mingea sare tot mai jos, apoi șuieră și se dezumflă, turtită pe jos. */
  minge: {
    tarie: 2.99,
    cat: 2000,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 66 * f, l = langa(U, w, w, { vrea: v.s, gol: 20 * f }), x = l.x, fl = jos(U), y = fl - w / 2, H0 = Math.min(y - 10, 150 * f);
      trist(U, unul(U.zar, ["bula", "nor", "pata"]), unul(U.zar, ["gri", "rosu", "crem"]), "bland", "curg");
      const d = U.desen(MINGE, { x, y, px: w, pana: 2000 }), dx = -l.s * 10 * f;
      U.drum(d, [[0, -H0, 0, 1, 0, "ease-in"], [dx * 0.3, 0, 0, 1, 0.22, "ease-out"], [dx * 0.55, -H0 * 0.5, 0, 1, 0.4, "ease-in"], [dx * 0.75, 0, 0, 1, 0.56, "ease-out"], [dx * 0.88, -H0 * 0.2, 0, 1, 0.68, "ease-in"], [dx, 0, 0, 1, 0.78, "ease-out"], [dx * 1.05, -H0 * 0.06, 0, 1, 0.86, "ease-in"], [dx * 1.08, 0, 0, 1, 1]], { cat: 1100, usor: "linear" });
      // se rostogolește spre cuvânt; turtirea e pe ecran, în jos, oricum s-ar fi rotit
      d.querySelector(".rot").animate([{ transform: "rotate(0)" }, { transform: `rotate(${Math.sign(dx) * 320}deg)` }], { duration: 1150, fill: "forwards", easing: "cubic-bezier(.3,.6,.4,1)" });
      const corp = d.querySelector(".corp");
      [[242, 0.7], [616, 0.8], [858, 0.88]].forEach(([t, q]) => corp.animate([{ transform: "none" }, { transform: `scale(${2 - q},${q})` }, { transform: "none" }], { duration: 120, delay: t }));
      corp.animate([{ transform: "none" }, { transform: "scale(1.12,.86)", offset: 0.2 }, { transform: "scale(1.06,.9)", offset: 0.35 }, { transform: "scale(1.3,.5)", offset: 0.7 }, { transform: "scale(1.42,.3)" }], { duration: 700, delay: 1150, fill: "forwards", easing: "ease-in" });
      U.cand(1150, () => { const r = d.getBoundingClientRect(); U.aici(r.left + r.width / 2, r.top + r.height * 0.3, 4, 4).fum(4, { c: ["#fffdf3", "#e8e4f0"], m: [6, 12], v: [60, 140], u: [-2.2, -0.9], viata: [0.4, 0.7] }); });
    },
    sunet(F) { F.boing(242, 0.2, 180, 260); F.boing(616, 0.13, 170, 220); F.boing(858, 0.08, 160, 170); F.lemn(1030, 300, 0.05); F.fasait(1150, 4200, 1600, 720, 0.07, 3); F.glis(1200, 520, 150, 640, 0.05, "sine"); },
  },

  // ---------- când a trecut timpul ----------

  /* Lumânarea arde repede până jos, flacăra pâlpâie, apoi se stinge cu un firicel de fum. */
  lumanare: {
    tarie: 8.48,
    timp: true,
    cat: 2000,
    alege: (z) => ({ s: parte(z) }),
    scena(U, { v }) {
      const { S } = U, f = U.m(MARE), w = 58 * f, h = w * 160 / 70, l = langa(U, w, h, { vrea: v.s, dy: S.b * 0.3 }), q = 0.28;
      trist(U, unul(U.zar, ["bula", "nor"]), unul(U.zar, ["noapte", "gri", "crem"]), "palpaie", "curg");
      const d = U.desen(LUMANARE, { x: l.x, y: l.y, px: w, cadre: APARE, cat: 200 }), T = { duration: 1050, delay: 150, fill: "both", easing: "cubic-bezier(.55,0,.85,.6)" };
      d.querySelector(".ceara").animate([{ transform: "none" }, { transform: `scaleY(${q})` }], T);
      d.querySelector(".varf").animate([{ transform: "none" }, { transform: `translateY(${88 * (1 - q)}px)` }], T);
      const fc = d.querySelector(".flacara");
      fc.animate([{ transform: "scale(1)" }, { transform: "scale(1.12,.9) skewX(5deg)" }, { transform: "scale(.92,1.1) skewX(-5deg)" }], { duration: 160, iterations: 7, direction: "alternate" });
      fc.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.7,1.2)", opacity: 1, offset: 0.4 }, { transform: "scale(0,.4)", opacity: 0 }], { duration: 260, delay: 1200, fill: "forwards", easing: "ease-in" });
      U.cand(1300, () => { const r = d.querySelector(".varf path").getBoundingClientRect(); U.aici(r.left + r.width / 2, r.top, 3, 3).fum(5, { c: ["#cfc9dd", "#e8e4f0"], m: [6, 12], v: [40, 90], u: [-1.85, -1.3], gr: -50, viata: [0.8, 1.2] }); });
    },
    sunet(F) { F.foc(100, 1100, 0.04); [200, 450, 650, 800, 920, 1010, 1080, 1130].forEach((t) => F.tic(t, 1900, 0.07)); F.fasait(1200, 1400, 400, 320, 0.1, 0.8); F.nota(1320, "voci", "A3", 600, 0.04); },
  },
};
