// =========================================================
// „Știai că…”: un bilețel lipit în colțul bannerului de pe Acasă.
// Trei fapte pe zi, schimbate la 6:00, 14:00 și 19:00 (ora locală);
// între miezul nopții și 6:00 rămâne cel de la 19:00 din ziua dinainte.
// =========================================================
import { STIAI_CA } from "../../shared/scripts/stiai-ca-data.js";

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
