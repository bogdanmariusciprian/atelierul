// =========================================================
// Pagina „Despre”: trei lucruri mici; dacă lipsesc, pagina rămâne întreagă.
//   1. SIMBOLURILE își joacă înțelesul o dată, când ajung pe ecran (foaia se întoarce, lacătul se închide), apoi
//      din nou când treci cu mausul peste bloc ori îl atingi. Mișcările sunt în despre.css, sub clasa e-viu.
//   2. LOGOUL se desenează o dată, când se arată pagina.
//   3. „Scrie-i profesorului” deschide mesageria aici, pe pagină (fără script, linkul duce la ea pe prima pagină).
// Cine a cerut mai puțină mișcare vede totul desenat și nemișcat.
// Pagina se scrie din Ateliere/Pagini/despre-si-termeni/pagina.py.
// =========================================================
const pagina = document.querySelector(".dsp");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const deschis = new Promise((gata) => (document.documentElement.classList.contains("se-deschide")
  ? addEventListener("atelier:deschis", gata, { once: true }) : gata()));

// ---------- 1. simbolurile ----------

/** Pornește mișcarea unui bloc; cât se joacă, nu se reia. La capăt desenul e ca la început, deci clasa pleacă fără salt. */
async function joaca(bloc) {
  if (calm.matches || bloc.classList.contains("e-viu")) return;
  bloc.classList.add("e-viu");
  await Promise.allSettled(bloc.getAnimations({ subtree: true }).map((a) => a.finished));
  bloc.classList.remove("e-viu");
}

async function simbolurile() {
  const blocuri = [...pagina.querySelectorAll("[data-viu]")], desen = (b) => b.querySelector(".sim") || b;
  const deLa = new Map(blocuri.map((b) => [desen(b), b]));
  await deschis;
  const paza = new IntersectionObserver((vazute) => {
    // cele care intră deodată pornesc pe rând, nu toate în aceeași clipă
    vazute.filter((v) => v.isIntersecting).forEach((v, i) => { paza.unobserve(v.target); setTimeout(joaca, 200 + i * 260, deLa.get(v.target)); });
  }, { threshold: 0.7, rootMargin: "0px 0px -6% 0px" });
  deLa.forEach((_, d) => paza.observe(d));
  for (const b of blocuri) for (const semn of ["pointerenter", "click"]) b.addEventListener(semn, () => joaca(b));
}

// ---------- 2. logoul ----------

async function logoul() {
  if (calm.matches) return;
  const intreg = pagina.querySelector(".dsp-logo"), viu = intreg.cloneNode();
  viu.src = "/assets/logo/logo-mare-animat.avif";
  const tarziu = new Promise((_, nu) => setTimeout(nu, 6000));
  await Promise.race([Promise.all([viu.decode(), deschis]), tarziu]);
  intreg.replaceWith(viu);
  setTimeout(() => viu.replaceWith(intreg), 5500); // desenul ține 4,2 secunde și se oprește pe logoul întreg; fișierul l-ar relua după un minut
}

// ---------- 3. mesageria ----------

function mesageria() {
  pagina.addEventListener("click", async (ev) => {
    const leg = ev.target.closest("[data-scrie]");
    if (!leg || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    ev.stopPropagation(); // altfel același clic, ajuns la pagină, închide fereastra abia deschisă
    try {
      const { deschide } = await import("../../shared/components/mesagerie.js");
      deschide({ de: "buzunar", catreProf: true, deschizator: leg });
    } catch { location.href = leg.href; }
  });
}

for (const f of [mesageria, simbolurile, logoul]) {
  Promise.resolve().then(f).catch((e) => console.warn("despre:", e?.message || e));
}
