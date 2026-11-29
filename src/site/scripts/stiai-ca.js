// =========================================================
// „Știai că…”: un bilețel lipit în colțul bannerului de pe Acasă.
// Trei fapte pe zi, schimbate la 6:00, 14:00 și 19:00 (ora locală);
// între miezul nopții și 6:00 rămâne cel de la 19:00 din ziua dinainte.
// =========================================================
import { STIAI_CA } from "../../shared/scripts/stiai-ca-data.js";
import { QUOTES } from "../../shared/scripts/news-data.js";
import { localDayNumber } from "../../shared/scripts/format.js";

const ORE = [6, 14, 19];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* al câtelea fapt e acum: 3 pe zi, același pentru toți la aceeași oră */
function faptulAcum(acum = new Date()) {
  const zi = Math.floor(Date.UTC(acum.getFullYear(), acum.getMonth(), acum.getDate()) / 86400000);
  const h = acum.getHours();
  const tura = h >= ORE[2] ? 2 : h >= ORE[1] ? 1 : h >= ORE[0] ? 0 : -1; // -1: încă e tura de seară de ieri
  const n = zi * 3 + tura;
  return ((n % STIAI_CA.length) + STIAI_CA.length) % STIAI_CA.length;
}

/* cât mai e până la următoarea schimbare */
function panaLaUrmatoarea(acum = new Date()) {
  const urm = new Date(acum);
  const ora = ORE.find((o) => o > acum.getHours());
  if (ora == null) { urm.setDate(urm.getDate() + 1); urm.setHours(ORE[0], 0, 0, 0); }
  else urm.setHours(ora, 0, 0, 0);
  return Math.max(1000, urm - acum + 500);
}

export function renderStiaiCa() {
  const hero = document.querySelector(".page-hero");
  if (!hero || !STIAI_CA.length || hero.querySelector(".stiai")) return;
  renderColtulCuCitat(hero);

  const bilet = document.createElement("aside");
  bilet.className = "stiai";
  bilet.setAttribute("aria-label", "Știai că");
  hero.classList.add("page-hero--cu-bilet");
  hero.append(bilet);

  const arata = () => {
    const f = STIAI_CA[faptulAcum()];
    const sursa = f.sursa
      ? f.link
        ? `<a class="stiai__sursa" href="${esc(f.link)}" target="_blank" rel="noopener">sursa: ${esc(f.sursa)} ↗</a>`
        : `<span class="stiai__sursa">sursa: ${esc(f.sursa)}</span>`
      : "";
    bilet.innerHTML = `
      <p class="stiai__cap">Știai că…</p>
      <p class="stiai__text">${esc(f.text)}</p>
      ${sursa ? `<div class="stiai__jos">${sursa}</div>` : ""}`;
  };
  arata();

  // dacă pagina stă deschisă peste ora de schimbare, bilețelul se schimbă singur
  const programeaza = () => setTimeout(() => { arata(); programeaza(); }, panaLaUrmatoarea());
  programeaza();
}

/* =========================================================
   Colțul din stânga-jos al bannerului se ridică și lasă să se vadă, pe foaia
   de dedesubt, citatul zilei (același ca în „Noutăți”).

   Geometria, în colțul de jos: pliul merge de la (0, A) pe marginea stângă
   la (B, 0) pe marginea de jos. Triunghiul de sub pliu e foaia descoperită;
   clapa e același triunghi, răsfrânt peste pliu (vârful ei e colțul
   bannerului, oglindit). Totul din forme tăiate cu clip-path: fără filtre.
   ========================================================= */
function renderColtulCuCitat(hero) {
  if (!QUOTES || !QUOTES.length || hero.querySelector(".colt")) return;
  const q = QUOTES[localDayNumber() % QUOTES.length];
  const A = 100, B = 470;                          // cât urcă pliul și cât ține pe jos
  const L = Math.hypot(A, B);                      // lungimea pliului
  const unghi = Math.atan2(A, B) * 180 / Math.PI;  // înclinarea pliului
  // Vârful clapei: colțul oglindit peste pliu, dar apropiat de pliu (s = 0,35),
  // ca un colț doar ridicat spre tine, nu răsfrânt de tot pe banner.
  const k = 2 / (1 / (B * B) + 1 / (A * A));
  const ox = k / B, oy = k / A, s = 0.35;
  const vx = Math.round(ox / 2 * (1 + s)), vy = Math.round(oy / 2 * (1 + s));
  const H = Math.max(A, vy);                       // înălțimea cutiei
  const colt = document.createElement("div");
  colt.className = "colt";
  colt.setAttribute("aria-label", "Citatul zilei");
  colt.style.cssText = `--cw:${B}px;--ch:${H}px`;
  colt.innerHTML = `
    <span class="colt__foaie" style="clip-path:polygon(0 ${H - A}px, ${B}px ${H}px, 0 ${H}px)"></span>
    <span class="colt__umbra" style="clip-path:polygon(0 ${H - A - 5}px, ${B + 6}px ${H}px, ${vx + 8}px ${H - vy - 3}px)"></span>
    <span class="colt__clapa" style="clip-path:polygon(0 ${H - A}px, ${B}px ${H}px, ${vx}px ${H - vy}px)"></span>
    <div class="colt__text" style="top:${H - A}px;transform:rotate(${unghi.toFixed(2)}deg) translate(16px, 9px)">
      <p class="colt__citat">„${esc(q.text)}”</p>
      <p class="colt__autor">${esc(q.author)}</p></div>`;
  hero.classList.add("page-hero--cu-bilet");
  hero.append(colt);

  // Citatul stă pe un rând, paralel cu pliul. Dacă un citat e lung, literele se
  // micșorează până încape în foaia descoperită (care se îngustează spre colț).
  const t = colt.querySelector(".colt__citat");
  const h = A * B / L;                             // cât de adâncă e foaia sub pliu
  const loc = L - (L - (A * A) / L) * (28 / h) - 24;
  const potriveste = () => {
    if (!t.offsetWidth) return;
    for (let f = 14; f >= 10; f -= 0.5) { t.style.fontSize = f + "px"; if (t.offsetWidth <= loc) break; }
  };
  potriveste();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(potriveste);
  window.matchMedia("(min-width: 1100px)").addEventListener("change", potriveste);
}
