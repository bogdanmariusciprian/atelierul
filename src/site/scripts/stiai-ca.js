// =========================================================
// „Știai că…”: un bilețel lipit în colțul bannerului de pe Acasă.
// Arată faptul zilei; „altul” trece la următorul.
// =========================================================
import { STIAI_CA } from "../../shared/scripts/stiai-ca-data.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function renderStiaiCa() {
  const hero = document.querySelector(".page-hero");
  if (!hero || !STIAI_CA.length || hero.querySelector(".stiai")) return;

  // faptul zilei: se schimbă la miezul nopții, la fel pentru toți
  const zi = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  let i = zi % STIAI_CA.length;

  const bilet = document.createElement("aside");
  bilet.className = "stiai";
  bilet.setAttribute("aria-label", "Știai că");
  hero.classList.add("page-hero--cu-bilet");
  hero.append(bilet);

  const arata = () => {
    const f = STIAI_CA[i];
    const sursa = f.sursa
      ? f.link
        ? `<a class="stiai__sursa" href="${esc(f.link)}" target="_blank" rel="noopener">sursa: ${esc(f.sursa)} ↗</a>`
        : `<span class="stiai__sursa">sursa: ${esc(f.sursa)}</span>`
      : "<span></span>";
    bilet.innerHTML = `
      <p class="stiai__cap">Știai că…</p>
      <p class="stiai__text" aria-live="polite">${esc(f.text)}</p>
      <div class="stiai__jos">${sursa}<button type="button" class="stiai__alt" title="Alt „Știai că…”" aria-label="Alt fapt">↻</button></div>`;
  };
  arata();

  bilet.addEventListener("click", (e) => {
    if (!e.target.closest(".stiai__alt")) return;
    i = (i + 1) % STIAI_CA.length;
    bilet.classList.remove("stiai--intoarce");
    void bilet.offsetWidth; // repornește mișcarea
    bilet.classList.add("stiai--intoarce");
    arata();
  });
}
