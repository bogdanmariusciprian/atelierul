// =========================================================
// Ce au în comun jocurile (FlashGame, VerbGame): câteva unelte mici, efectele de pe
// ecran și fereastra „Semnalează o greșeală”. Stilurile: joc-flash.css și tests.css.
// =========================================================
import { showToast } from "../../shared/scripts/toast.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** A cerut, din setările dispozitivului, mai puțină mișcare? */
export const calm = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Scrie într-un câmp din altă parte a paginii (mesaje, căutare)? Atunci tastele nu sunt
 *  ale jocului. */
export const scrieAltundeva = (e, root) => !root.contains(e.target) && !!e.target.closest?.("input, textarea, select, [contenteditable]");

export function amesteca(xs) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}

/** „+10” care se ridică de lângă punctaj. */
export function plusPuncte(langa, textul, cls = "") {
  if (!langa || calm()) return;
  const r = langa.getBoundingClientRect();
  const n = document.createElement("span");
  n.className = `tgame-ptsfloat ${cls}`;
  n.textContent = textul;
  n.style.left = `${r.right - 14}px`;
  n.style.top = `${r.top}px`;
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 1100);
}

/** Hârtiuțe colorate, din mijlocul unui element. */
export function confetti(dinCe, { cate = 44, culori = ["#facc15", "#4ade80", "#60a5fa", "#f472b6", "#ffffff"] } = {}) {
  const r = dinCe?.getBoundingClientRect();
  if (!r || calm()) return;
  const strat = document.createElement("div");
  strat.className = "tgame-confetti";
  for (let i = 0; i < cate; i++) {
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 220;
    const bucata = document.createElement("i");
    bucata.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${culori[i % culori.length]};`
      + `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d + 120}px;--rot:${Math.random() * 720 - 360}deg;--d:${900 + Math.random() * 700}ms`;
    strat.appendChild(bucata);
  }
  document.body.appendChild(strat);
  setTimeout(() => strat.remove(), 1800);
}

/** O cifră care urcă de la 0 (ori de la `dela`) la cât e. `laPas` primește valoarea de pe ecran. */
export function urcaCifra(el, pana, { dela = 0, cat = 900, laPas } = {}) {
  if (!el) return;
  const pune = (v) => { el.textContent = v; laPas?.(v); };
  if (calm()) return pune(pana);
  const start = performance.now();
  el.dataset.tinta = pana;
  const acesta = () => el.isConnected && el.dataset.tinta === String(pana);
  const pas = (t) => {
    if (!acesta()) return;
    const k = Math.min(1, Math.max(0, (t - start) / cat));
    pune(Math.round(dela + (pana - dela) * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
  // Fila ținută în spate nu desenează cadre: la întoarcere, cifra e oricum cea adevărată.
  setTimeout(() => { if (acesta()) pune(pana); }, cat + 200);
}

/** Fereastra „Ce nu e în regulă?”. `trimite(motiv)` întoarce dacă a mers; `gata` se
 *  cheamă după ce s-a trimis. */
export function cereSemnalarea(root, { titlu, exemplu, trimite, gata }) {
  const dlg = document.createElement("dialog");
  dlg.className = "joc-dlg";
  dlg.innerHTML = `<form method="dialog">
      <h2>${esc(titlu)}</h2>
      <p>Scrie pe scurt. Profesorul primește semnalarea, cu întrebarea cu tot.</p>
      <textarea name="motiv" rows="4" maxlength="400" required aria-label="Ce nu e în regulă"
        placeholder="${esc(exemplu)}"></textarea>
      <menu><button value="nu" class="tgame-btn" formnovalidate>Renunț</button>
        <button value="da" class="tgame-btn tgame-btn--primary">Trimit</button></menu>
    </form>`;
  // În consolă (main.container), ca să ia culorile ei închise.
  (root.closest("main") || document.body).appendChild(dlg);
  dlg.addEventListener("close", async () => {
    const motiv = dlg.querySelector("textarea").value.trim();
    dlg.remove();
    if (dlg.returnValue !== "da" || !motiv) return;
    if (!(await trimite(motiv))) {
      return void showToast("N-am putut trimite semnalarea. Mai încearcă o dată.", { kind: "error" });
    }
    gata?.();
    showToast("Trimis. Mulțumesc, profesorul se uită.", { kind: "success" });
  });
  dlg.showModal();
}
