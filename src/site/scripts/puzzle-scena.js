// =========================================================
// PUZZLE: scena de încercare, desenată aici din cod, deci a site-ului. Se vede în cartonașul de la
// „Jocuri” și pe masa celor care n-au cont, ca să poată pune mâna pe piese.
//
// Un balon trece peste dealuri, la răsărit. 1000 pe 800.
// =========================================================

/* Puncte împrăștiate mereu la fel. */
const zar = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const copac = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 0h8v-22h-8z" fill="#6b4226"/><path d="M0-96 26-52H14l20 34h-68l20-34h-12z" fill="${c}"/><path d="M0-96 26-52H14l20 34H0z" fill="#000" opacity=".13"/></g>`;
const casa = (x, y, s, perete, acoperis) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 0v-34h60V0z" fill="${perete}"/><path d="M-38-32 0-64l38 32z" fill="${acoperis}"/><path d="M14-58h10v20H14z" fill="${acoperis}"/><path d="M-20-24h14v14h-14zM6-24h14v14H6z" fill="#ffd66b"/><path d="M-7 0v-16H7V0z" fill="#7a4a2b"/></g>`;
const nor = (x, y, s, o = 0.92) => `<path transform="translate(${x} ${y}) scale(${s})" opacity="${o}" d="M-70 20a26 26 0 0 1 4-52 42 42 0 0 1 78-14 34 34 0 0 1 50 22 23 23 0 0 1 2 44z" fill="#fff"/>`;

const FASII = ["#ff4d6d", "#ffd166", "#ff4d6d", "#fff3e0", "#2ec4b6", "#fff3e0", "#ff4d6d", "#ffd166", "#ff4d6d"];
const balon = (() => {
  // fâșiile se strâng spre gura balonului, ca pe o sferă
  const r = 150, la = (k) => Math.sin(((k / FASII.length) * 2 - 1) * Math.PI / 2) * r;
  return `<g transform="translate(610 250)">${FASII.map((c, k) => `<path d="M0-168C${la(k) * 1.16}-168 ${la(k) * 1.22} 40 ${la(k) * 0.2} 156H${la(k + 1) * 0.2}C${la(k + 1) * 1.22} 40 ${la(k + 1) * 1.16}-168 0-168z" fill="${c}"/>`).join("")}
    <path d="M0-168C174-168 183 40 30 156H-30C-183 40-174-168 0-168z" fill="url(#pzb)"/>
    <path d="M-30 156-20 206M30 156 20 206M-10 157l-3 49M10 157l3 49" stroke="#5b3a22" stroke-width="3.5" fill="none"/>
    <path d="M-27 206h54l-6 44a7 7 0 0 1-7 6h-28a7 7 0 0 1-7-6z" fill="#b5763c"/><path d="M-29 202h58v11h-58z" fill="#8a5427"/><path d="M-24 226h48M-22 239h44" stroke="#8a5427" stroke-width="3"/>
    <circle cx="-9" cy="192" r="9" fill="#ffd9b8"/><path d="M-18 191a9 9 0 0 1 18 0z" fill="#3a2418"/><circle cx="11" cy="194" r="8" fill="#ffd9b8"/><path d="M3 193a8 8 0 0 1 16 0z" fill="#d94a38"/></g>`;
})();

/** Scena, ca text SVG. */
export const SCENA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" width="1000" height="800">
  <defs>
    <linearGradient id="pzc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f7fd6"/><stop offset=".42" stop-color="#8fc9f2"/><stop offset=".7" stop-color="#ffe3b0"/><stop offset="1" stop-color="#ffc07a"/></linearGradient>
    <radialGradient id="pzs"><stop offset="0" stop-color="#fffbe6"/><stop offset=".3" stop-color="#ffe9a3" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a3" stop-opacity="0"/></radialGradient>
    <linearGradient id="pzb" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a0a3a" stop-opacity=".42"/></linearGradient>
    <linearGradient id="pzr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0e8"/><stop offset="1" stop-color="#2f86b8"/></linearGradient>
  </defs>
  <path d="M0 0h1000v800H0z" fill="url(#pzc)"/>
  <circle cx="190" cy="440" r="240" fill="url(#pzs)"/><circle cx="190" cy="440" r="56" fill="#fffbe6"/>
  ${nor(170, 130, 1.25)}${nor(890, 96, 0.9)}${nor(360, 250, 0.7, 0.8)}${nor(930, 330, 0.75, 0.75)}${nor(60, 270, 0.55, 0.7)}
  <path d="M0 520 130 400l80 66 120-128 110 120 90-70 130 112 110-92 120 96 110-70v300H0z" fill="#8d8fc7"/>
  <path d="M330 338 290 381l26 14 18-20 26 22 14-11zM770 408l-24 20 20 6 12-12 18 16 8-5zM130 400l-26 24 24 6 12-12 16 10-2-8z" fill="#fff" opacity=".85"/>
  <path d="M0 560c120-70 230-60 340-14s240 40 340-20 220-40 320 10v270H0z" fill="#6fae7a"/>
  ${Array.from({ length: 22 }, (_, i) => copac(30 + i * 45 + zar(i) * 22, 566 + Math.sin(i * 0.9) * 18 + zar(i + 40) * 14, 0.42 + zar(i + 9) * 0.22, ["#3f8a5c", "#357a52", "#4b9966"][i % 3])).join("")}
  <path d="M0 630c150-50 330-40 480 6s330 30 520-34v200H0z" fill="#4f9a55"/>
  <path d="M560 800c-30-60 60-84 20-130-26-30-104-22-92-52 8-20 60-20 92-14-40 4-56 14-46 26 22 26 130 20 150 62 18 40-34 62-22 108z" fill="url(#pzr)"/>
  ${casa(250, 668, 1.05, "#fff1d6", "#d9523f")}${casa(340, 690, 0.86, "#ffe2c0", "#3f6fb0")}${casa(170, 700, 0.8, "#f4d9ff", "#8a4fbf")}${casa(830, 672, 0.95, "#fff6e0", "#e0862f")}${casa(905, 694, 0.75, "#e3f4ff", "#c23b5a")}
  ${[[60, 720, 1.1], [112, 742, 0.85], [420, 730, 0.95], [462, 752, 0.75], [760, 742, 1], [965, 748, 1.05]].map(([x, y, s], i) => copac(x, y, s, ["#2f7a4b", "#3b8a50"][i % 2])).join("")}
  <path d="M0 752c180-34 330-20 470 8s330 22 530-14v60H0z" fill="#3c8247"/>
  ${Array.from({ length: 46 }, (_, i) => `<circle cx="${(zar(i + 70) * 1000).toFixed(0)}" cy="${(766 + zar(i + 130) * 30).toFixed(0)}" r="${(3 + zar(i + 200) * 3.2).toFixed(1)}" fill="${["#ff6b8a", "#ffd166", "#fff", "#b388ff"][i % 4]}"/>`).join("")}
  ${balon}
  <path d="M330 150q14-14 24 0 12-14 26 0M396 182q10-10 18 0 9-10 19 0M300 196q9-9 16 0 8-9 17 0" fill="none" stroke="#2c3e66" stroke-width="5" stroke-linecap="round"/>
</svg>`;

/** Scena, ca imagine pentru placa video. */
let desenata = null;
export function scena() {
  desenata ||= (async () => {
    const url = URL.createObjectURL(new Blob([SCENA], { type: "image/svg+xml" })), img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 1000; c.height = 800;
    c.getContext("2d").drawImage(img, 0, 0);
    return { url, harta: c };
  })();
  return desenata;
}
