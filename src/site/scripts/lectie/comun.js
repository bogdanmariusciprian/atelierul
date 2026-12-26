// =========================================================
// Lecțiile vii: uneltele comune ale scenelor (animații, amestecat, confetti, starea salvată).
// =========================================================
import { store } from "../../../shared/scripts/store.js";
import { currentLessonSlug } from "../../../shared/scripts/lessons-index.js";

/** Omul vrea mișcare? (setarea „animații reduse” din sistem) */
export const miscare = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

export function el(tag, clasa = "", html = "") {
  const e = document.createElement(tag);
  if (clasa) e.className = clasa;
  if (html) e.innerHTML = html;
  if (tag === "button") e.type = "button";
  return e;
}

export function amesteca(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Datele scenei: bucățica de JSON scrisă în pagină lângă ea. */
export function dateleScenei(scena) {
  const s = scena.querySelector(':scope > script[type="application/json"]');
  return s ? JSON.parse(s.textContent) : {};
}

/** Animație care se stinge singură când omul nu vrea mișcare; întoarce mereu ceva de așteptat. */
export function anima(e, cadre, optiuni = {}) {
  if (!miscare() || !e.animate) return Promise.resolve();
  return e.animate(cadre, { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)", ...optiuni }).finished.catch(() => {});
}

export const scutura = (e) => anima(e, [
  { transform: "translateX(0)" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" },
  { transform: "translateX(-4px)" }, { transform: "translateX(0)" }], { duration: 340, easing: "ease-in-out" });

export const salta = (e) => anima(e, [{ transform: "scale(1)" }, { transform: "scale(1.09)" }, { transform: "scale(1)" }], { duration: 320 });

/** Propoziția de verdict de sub scenă. */
export function verdict(scena, bine, html) {
  const v = scena.querySelector(".lc-verdict");
  if (!v) return;
  v.className = `lc-verdict ${bine == null ? "" : bine ? "is-bun" : "is-gresit"}`;
  v.innerHTML = html;
  if (html) anima(v, [{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 220 });
}

/** Scena e rezolvată: se bifează și se anunță pagina (șina din stânga ține socoteala). */
export function gata(scena) {
  if (scena.classList.contains("is-gata")) return;
  scena.classList.add("is-gata");
  scena.dispatchEvent(new CustomEvent("lc:gata", { bubbles: true }));
}

const CULORI = ["#7c3aed", "#2563eb", "#f59e0b", "#10b981", "#e11d48", "#06b6d4"];
/** Confetti scurte, dintr-un punct al paginii. */
export function confetti(gazda, cate = 46) {
  if (!miscare()) return;
  const r = gazda.getBoundingClientRect();
  const strat = el("div", "lc-confetti");
  strat.setAttribute("aria-hidden", "true");
  document.body.append(strat);
  const plec = [];
  for (let i = 0; i < cate; i++) {
    const p = el("i");
    p.style.cssText = `left:${r.left + r.width * (0.3 + Math.random() * 0.4)}px;top:${Math.min(innerHeight - 60, Math.max(60, r.top + r.height * 0.35))}px;background:${CULORI[i % 6]};border-radius:${i % 3 ? "2px" : "50%"}`;
    strat.append(p);
    const a = Math.PI * (1.1 + Math.random() * 0.8), v = 130 + Math.random() * 260;
    plec.push(p.animate([
      { transform: "translate(0,0) rotate(0)", opacity: 1 },
      { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: 0.45, easing: "ease-in" },
      { transform: `translate(${Math.cos(a) * v * 1.25}px,${Math.sin(a) * v + 420}px) rotate(${Math.random() * 900}deg)`, opacity: 0 },
    ], { duration: 1300 + Math.random() * 700, easing: "cubic-bezier(.15,.7,.4,1)" }).finished.catch(() => {}));
  }
  Promise.all(plec).then(() => strat.remove());
}

/* ---------- starea lecției, pe dispozitiv și pe cont ----------
   { pasi: [numerele pașilor făcuți], niveluri: { nr: câte din prima }, ales: varianta din provocare, ciorna } */
const cheia = () => `atelier_lectie_${currentLessonSlug()}`;
export const stare = () => store.get(cheia(), {});
export function pastreaza(bucata) {
  const s = { ...stare(), ...bucata };
  store.set(cheia(), s);
  return s;
}
