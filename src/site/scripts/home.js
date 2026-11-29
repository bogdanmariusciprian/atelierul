// =========================================================
// Home page logic: render the lesson-domain cards.
// Domains come from the shared data module (DRY).
// A domain may declare a `watermark` (SVG) that reacts to the cursor,
// reusing the same "flee the pointer" motion as the lesson panels.
// =========================================================
import { LESSON_DOMAINS } from "../../shared/scripts/domains.js";
import { WORDS_OF_DAY } from "../../shared/scripts/news-data.js";
import { localDayNumber } from "../../shared/scripts/format.js";

/** basePath = path from this page back to project root. */
export function renderDomainCards(basePath = "") {
  const mount = document.getElementById("domain-cards");
  if (!mount) return;

  mount.innerHTML = LESSON_DOMAINS.map((domain) => {
    // The mask URL is set inline (not via a CSS var) so it resolves
    // relative to the page, not to the stylesheet's folder.
    const wm = `${basePath}${domain.watermark}`;
    const watermark = domain.watermark
      ? `<span class="domain-card__watermark" aria-hidden="true"
              style="-webkit-mask: url('${wm}') no-repeat center / contain;
                     mask: url('${wm}') no-repeat center / contain;"></span>`
      : "";
    return `
      <a class="domain-card domain-card--${domain.slug}"
         href="${basePath}lectii/#${domain.slug}">
        ${watermark}
        <h3 class="domain-card__title">${domain.label}</h3>
      </a>`;
  }).join("");

  wireWatermarks(mount);
  renderWordCard(); // fișa „Cuvântul zilei”, la capătul grilei
}

/**
 * Watermark "flees" the cursor: it slides opposite to the mouse across the
 * card, then glides slowly back to rest on leave. Same feel as the lesson
 * panel watermark (see fancy-scroll.js), tuned for the smaller card.
 *
 * Mișcarea are bucla ei (requestAnimationFrame), ca butonul-săgeată: mouse-ul
 * doar mută ținta, iar pictograma se apropie lin de ea în fiecare cadru, după
 * timpul scurs. Așa nu mai depinde de cât de des și de regulat vin
 * evenimentele mouse-ului (cu F12 deschis, ori pe un calculator mai lent, vin
 * neregulat, iar o tranziție CSS repornită la fiecare eveniment sacada).
 */
const REPAUS = { x: 0, y: 0, rot: -8, s: 1 }; // = transform-ul din CSS: rotate(-8deg)

function wireWatermarks(mount) {
  mount.querySelectorAll(".domain-card").forEach((card) => {
    const wm = card.querySelector(".domain-card__watermark");
    if (!wm) return;
    // transform-ul îl scrie bucla; din CSS rămâne doar tranziția opacității
    wm.style.transition = "opacity 0.4s ease";

    const cur = { ...REPAUS };
    let tinta = REPAUS, tau = 0.15, cadru = 0, ultim = 0;

    const pas = (acum) => {
      const dt = Math.min(0.05, Math.max(0, (acum - ultim) / 1000));
      ultim = acum;
      // apropiere lină de țintă: repede cât fuge de mouse, încet la întoarcere
      const k = 1 - Math.exp(-dt / tau);
      let gata = true;
      for (const c of ["x", "y", "rot", "s"]) {
        cur[c] += (tinta[c] - cur[c]) * k;
        if (Math.abs(tinta[c] - cur[c]) > (c === "s" ? 1e-4 : 0.02)) gata = false;
      }
      if (gata) {
        Object.assign(cur, tinta);
        cadru = 0;
        if (tinta === REPAUS) { wm.style.transform = ""; wm.style.willChange = ""; return; }
      }
      wm.style.transform = `translate(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px) rotate(${cur.rot.toFixed(2)}deg) scale(${cur.s.toFixed(4)})`;
      if (!gata) cadru = requestAnimationFrame(pas);
    };
    const porneste = () => {
      if (cadru) return;
      wm.style.willChange = "transform";
      ultim = performance.now();
      cadru = requestAnimationFrame(pas);
    };

    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width; // 0..1
      const fy = (e.clientY - r.top) / r.height;
      // drift opposite to the cursor
      tinta = { x: -(fx - 0.5) * 60, y: -(fy - 0.5) * 40, rot: -8 + (0.5 - fx) * 24, s: 1.12 };
      tau = 0.15; // quick, responsive flee
      porneste();
    });

    card.addEventListener("pointerleave", () => {
      tinta = REPAUS;
      tau = 0.6; // glides slowly back to rest (cam 2,6 s)
      porneste();
    });
  });
}

/**
 * „Cuvântul zilei”: un card în plus, la capătul grilei cu domenii.
 * Arată ca o fișă de dicționar (nu ca un domeniu de lecții), ca să se
 * vadă că e altceva. Același cuvânt ca în Comunitate (aceeași zi locală).
 */
export function renderWordCard() {
  const mount = document.getElementById("domain-cards");
  if (!mount || !WORDS_OF_DAY.length || mount.querySelector(".word-card")) return;
  const w = WORDS_OF_DAY[localDayNumber() % WORDS_OF_DAY.length];
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const azi = new Date().toLocaleDateString("ro-RO", { day: "numeric", month: "short" });
  mount.insertAdjacentHTML("beforeend", `
    <a class="word-card" href="${esc(w.href)}" target="_blank" rel="noopener"
       aria-label="Cuvântul zilei: ${esc(w.word)}. Deschide pe dexonline">
      <span class="word-card__pin" aria-hidden="true"></span>
      <span class="word-card__cap"><span>Cuvântul zilei</span><span>${esc(azi)}</span></span>
      <span class="word-card__word">${esc(w.word)}</span>
      <span class="word-card__pos">${esc(w.pos)}</span>
      <span class="word-card__def">${esc(w.def)}</span>
      <span class="word-card__link">dexonline ↗</span>
    </a>`);
}
