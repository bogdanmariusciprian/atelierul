// =========================================================
// Pornirea unei lecții vii (paginile făcute de Ateliere/Lectii/lectii-gimnaziu/unelte/genereaza.mjs):
// bara site-ului, scenele, șina cu pașii, provocarea de la început, fișa de buzunar, caruselul, apoi
// ce are orice lecție: progresul, exercițiile propuse, comentariile.
// =========================================================
import { renderChrome } from "../../../shared/components/site-chrome.js";
import { initLessonComments } from "../comments.js";
import { initProposeExercise } from "../propose-exercise.js";
import { initLessonProgress } from "../lesson-progress.js";
import { anima, apare, curge, miscare, pastreaza, pliaza, stare, umbra } from "./comun.js";
import { pornesteScenele } from "./scene.js";
import { pornesteCaruselul } from "./carusel.js";

export function initLectie(baza) {
  renderChrome(baza);
  const lectie = document.querySelector(".lesson--viu");
  pornesteScenele(lectie);
  provocarea(lectie);
  fisa(lectie);
  /* fragmentele colorate și golurile din fișă curg ca textul, deci nu sunt <button>: Enter și Spațiu le apasă la fel */
  lectie.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches('span[role="button"]')) { e.preventDefault(); e.target.click(); }
  });
  /* arborele, strategiile, modelul de la atelier: se desfac și se strâng treptat */
  lectie.addEventListener("click", (e) => {
    const s = e.target.closest("summary"), d = s?.parentElement;
    if (!d?.matches("details") || e.defaultPrevented || !miscare()) return;
    e.preventDefault();
    pliaza(d, !d.open || d.classList.contains("is-inchide"));
  });
  aparitii(lectie);
  sina(lectie);
  const q = lectie.querySelector("#carusel");
  /* întrebările se aduc când elevul se apropie de ele, ca pagina să pornească repede */
  let pornit = false;
  const porneste = () => { if (!pornit) { pornit = true; pornesteCaruselul(q); } };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); porneste(); } }, { rootMargin: "1400px 0px" }).observe(q);
  initLessonProgress(baza);
  initProposeExercise(baza);
  initLessonComments(baza);
}

/* ---------- aparițiile la derulare ----------
   Numai ce e sub ecran la pornire se ascunde, și numai de aici: fără scripturi, totul se vede. */
function aparitii(lectie) {
  if (!miscare()) return;
  const o = new IntersectionObserver((lista) => {
    for (const x of lista) if (x.isIntersecting) { x.target.classList.remove("lc-ascuns"); x.target.classList.add("lc-intra"); o.unobserve(x.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  lectie.querySelectorAll(".lc-rev, .lc-scena").forEach((e) => {
    if (e.getBoundingClientRect().top > innerHeight) { e.classList.add("lc-ascuns"); o.observe(e); } else e.classList.add("lc-intra");
  });
}

/* ---------- provocarea de la început și dezlegarea ei ---------- */
function provocarea(lectie) {
  const c = lectie.querySelector("[data-carlig]"), r = lectie.querySelector("[data-rezolvare]");
  if (!c || !r) return;
  const v = [...c.querySelectorAll("[data-v]")];
  const alege = (i, cuSalt) => {
    v.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    const s = c.querySelector(".lc-carlig__s");
    if (!s.hidden) return;
    if (cuSalt) { curge([s], () => { s.hidden = false; }); apare(s, 120); } else s.hidden = false;
  };
  const ales = stare().ales;
  if (ales != null && v[ales]) alege(ales, false);
  v.forEach((b, i) => b.addEventListener("click", () => { alege(i, true); pastreaza({ ales: i }); }));
  const buton = r.querySelector("[data-arata]");
  buton.addEventListener("click", () => {
    const a = stare().ales, bun = +r.dataset.corect;
    r.querySelector(".lc-rezolvare__t").innerHTML = a == null
      ? `Răspunsul bun: <b>${v[bun].innerHTML}</b>`
      : a === bun ? `Ai ales <b>${v[a].innerHTML}</b>. Ai avut dreptate de la început!`
        : `Ai ales <i>${v[a].innerHTML}</i>. Acum știi: răspunsul bun e <b>${v[bun].innerHTML}</b>.`;
    const cutie = buton.nextElementSibling;
    umbra(buton);
    curge([r], () => { cutie.hidden = false; buton.remove(); });
    apare(cutie, 140);
  });
}

/* ---------- fișa de buzunar ---------- */
function fisa(lectie) {
  const f = lectie.querySelector("#fisa"), asc = [...f.querySelectorAll(".lc-asc")];
  const arata = (b) => { b.classList.add("is-descoperit"); b.removeAttribute("aria-label"); };
  const socoteste = () => { if (asc.every((b) => b.classList.contains("is-descoperit"))) f.dispatchEvent(new CustomEvent("lc:pas", { bubbles: true })); };
  asc.forEach((b) => b.addEventListener("click", () => { arata(b); socoteste(); }));
  const toate = f.querySelector("[data-descopera]");
  toate.addEventListener("click", () => { asc.forEach(arata); toate.disabled = true; socoteste(); });
  /* „Deschide fișa în PDF” e o legătură adevărată către fisa.pdf: cu Ctrl ori fără fereastră, se deschide fișierul. */
  const pdf = f.querySelector("[data-tipareste]"), modul = () => import("../fisa-pdf.js");
  pdf.addEventListener("pointerenter", () => modul().catch(() => {}), { once: true });
  pdf.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const adresa = new URL("fisa.pdf", location.href).href;
    modul().then((m) => m.deschideFisa(lectie, adresa)).catch(() => { location.href = adresa; });
  });
  /* Fișa pentru Drept are pagina ei (lectii/liceu/): de aici se deschide în aceeași fereastră, fără să pleci din lecție. */
  const drept = f.querySelector("[data-drept]");
  drept?.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    Promise.all([modul(), fetch(drept.href).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status))))])
      .then(([m, h]) => m.deschideFisaDrept(new DOMParser().parseFromString(h, "text/html").querySelector(".lesson--drept"), new URL("fisa.pdf", drept.href).href))
      .catch(() => { location.href = drept.href; });
  });
}

/* ---------- șina: unde ești și ce ai cucerit ---------- */
function sina(lectie) {
  const nav = lectie.querySelector(".lc-sina"), lega = [...nav.querySelectorAll("a")];
  const facuti = new Set(stare().pasi || []);
  const sectiuni = lega.map((a) => document.getElementById(a.dataset.spre));
  const bifeaza = (id, nou = true) => {
    const a = lega.find((x) => x.dataset.spre === id);
    if (!a) return;
    if (nou && !facuti.has(id)) { facuti.add(id); pastreaza({ pasi: [...facuti] }); anima(a.querySelector("i"), [{ transform: "scale(1)" }, { transform: "scale(1.5)" }, { transform: "scale(1)" }], { duration: 480 }); }
    a.classList.add("is-facut");
  };
  facuti.forEach((id) => bifeaza(id, false));

  /* un pas cu sarcini e făcut când toate sunt rezolvate; unul fără, când ai ajuns la capătul lui */
  lectie.addEventListener("lc:gata", (e) => {
    const s = e.target.closest("[data-pas]");
    if (s && [...s.querySelectorAll("[data-sarcina]")].every((x) => x.classList.contains("is-gata"))) bifeaza(s.id);
  });
  lectie.addEventListener("lc:pas", (e) => bifeaza(e.target.id));
  const capat = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { bifeaza(x.target.closest("[data-pas]").id); capat.unobserve(x.target); } }), { threshold: 1 });
  lectie.querySelectorAll("[data-pas]").forEach((s) => { if (!s.querySelector("[data-sarcina]") && s.lastElementChild) capat.observe(s.lastElementChild); });
  document.addEventListener("lc:niveluri", (e) => { if (e.detail >= 10) bifeaza("carusel"); });

  const aici = new IntersectionObserver((l) => l.forEach((x) => {
    if (!x.isIntersecting) return;
    lega.forEach((a) => { const on = a.dataset.spre === x.target.id; a.classList.toggle("is-aici", on); on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); if (on && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + 20, behavior: miscare() ? "smooth" : "auto" }); });
  }), { rootMargin: "-45% 0px -50% 0px" });
  sectiuni.forEach((s) => s && aici.observe(s));

  lectie.addEventListener("click", (e) => {
    const a = e.target.closest(".lc-sina a, .lc-punte");
    if (!a || e.ctrlKey || e.metaKey) return;
    const s = document.getElementById(a.getAttribute("href").slice(1));
    if (!s) return;
    e.preventDefault();
    s.scrollIntoView({ behavior: miscare() ? "smooth" : "auto", block: "start" });
    s.focus({ preventScroll: true });
  });
}
