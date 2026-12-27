// =========================================================
// Pagina unei fișe pentru Drept (făcută de Ateliere/Lectii/lectii-gimnaziu/unelte/drept.mjs): bara site-ului și
// fereastra PDF. Tipurile fără lecție de clasa a VIII-a (subiectiva, predicativa suplimentară, consecutiva,
// apozitiva, incidentele) au aici și ce are orice lecție: progresul, exercițiile propuse, comentariile.
// =========================================================
import { renderChrome } from "../../shared/components/site-chrome.js";

export async function initFisaDrept(baza) {
  renderChrome(baza);
  const fisa = document.querySelector(".lesson--drept"), buton = fisa.querySelector("[data-fisa]");
  const adresa = new URL("fisa.pdf", location.href).href, modul = () => import("./fisa-pdf.js");
  buton.addEventListener("pointerenter", () => modul().catch(() => {}), { once: true });
  buton.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    modul().then((m) => m.deschideFisaDrept(fisa, adresa)).catch(() => { location.href = adresa; });
  });
  if (!fisa.dataset.lessonSlug) return;
  const [p, x, c] = await Promise.all([import("./lesson-progress.js"), import("./propose-exercise.js"), import("./comments.js")]);
  p.initLessonProgress(baza);
  x.initProposeExercise(baza);
  c.initLessonComments(baza);
}
