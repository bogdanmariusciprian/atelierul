// =========================================================
// Ce au în comun jocurile (FlashGame, VerbGame): câteva unelte mici, efectele de pe ecran,
// albumul cu piese și fereastra „Semnalează o greșeală”.
// Stilurile: jocuri.css și tests.css.
// =========================================================
import { showToast } from "../../shared/scripts/toast.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** A cerut, din setările dispozitivului, mai puțină mișcare? */
export const calm = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Ceasul desenelor care se mișcă singure (cerul, strigătele): 1 = ca de obicei, mai puțin = cu
 *  încetinitorul (joc-simt.js). */
export const timp = { k: 1 };

/* Runda încape toată pe ecran (joc-incape.js): pagina n-are unde să se miște și nici nu trebuie. */
const incapeTot = () => document.body.classList.contains("joc-incape");

/** Bordul jocului, în capul ecranului, când runda nu încape toată (un browser vechi): altfel antetul ar acoperi
 *  viețile ori bateria, iar pe telefon n-ar încăpea variantele. */
export function aduSus(bord) {
  if (incapeTot()) return;
  const y = bord.getBoundingClientRect().top;
  if (y < 0 || y > 60) bord.scrollIntoView({ block: "start", behavior: "instant" });
  else window.scrollTo({ top: window.scrollY, behavior: "instant" }); // oprește coborârea lină spre verdict, dacă încă ține
}

/** Verdictul, la vedere: pe telefon poate cădea sub marginea ecranului. Întoarce cu cât urcă pagina: cu tot cu locul lăsat
 *  sub el (scroll-margin), dar cel mult până la capătul ei. Când runda încape toată, nu se mișcă nimic. */
export function arataJos(el) {
  if (incapeTot()) return 0;
  const { top, bottom } = el.getBoundingClientRect(), { scrollMarginTop: sus, scrollMarginBottom: jos } = getComputedStyle(el);
  const pagina = document.documentElement, ramas = pagina.scrollHeight - pagina.clientHeight - window.scrollY;
  el.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
  return Math.max(0, Math.min(bottom + (parseFloat(jos) || 0) - innerHeight, top - (parseFloat(sus) || 0), ramas));
}

/** Cheamă `ce(el)` pentru fiecare element, o singură dată, când ajunge aproape de ecran. Întoarce cum se oprește. */
export function candSeVad(elemente, ce) {
  const io = new IntersectionObserver((intrari) => {
    for (const { target, isIntersecting } of intrari) if (isIntersecting) { io.unobserve(target); ce(target); }
  }, { rootMargin: "400px 0px" });
  for (const el of elemente) io.observe(el);
  return () => io.disconnect();
}

/** Aduce o foaie de stil, dacă nu e deja pe pagină, și așteaptă să vină: ecranul nu se
   arată neîmbrăcat. Dacă nu vine, e ca un modul care n-a venit (test-category.js mai
   încearcă o dată, apoi o spune). */
export function puneStilul(fisier) {
  const href = new URL(`../styles/${fisier}`, import.meta.url).href;
  if ([...document.styleSheets].some((s) => s.href === href)) return null;
  return new Promise((gata, pica) => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    l.onload = gata;
    l.onerror = () => { l.remove(); pica(new Error(`module: ${fisier}`)); };
    document.head.appendChild(l);
  });
}

/** Litera jocului. Nu se așteaptă: până vine, titlurile stau în litera site-ului. */
export function puneLitera(...fonturi) {
  for (const f of fonturi) {
    const href = `https://fonts.googleapis.com/css2?family=${f}&display=swap`;
    if (document.querySelector(`link[href="${href}"]`)) continue;
    document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href }));
  }
}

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

/** Un titlu care sosește literă cu literă (album.css); rândul se rupe numai între cuvinte. */
export function sarit(t) {
  let i = 0;
  return `<span class="alb-ascuns">${esc(t)}</span><span aria-hidden="true">${t.split(" ").map((c) => `<span class="alb-cuvant">${[...c].map((l) => `<span style="--i:${i++}">${esc(l)}</span>`).join("")}</span>`).join(" ")}</span>`;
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

/** Un fulger frânt, de la un punct la altul, ca drum de SVG. */
export function drumDeFulger(x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, lung = Math.hypot(dx, dy) || 1;
  const n = Math.min(9, Math.max(4, Math.round(lung / 60))), lat = Math.min(34, lung * 0.15) / lung;
  let d = `M${x0.toFixed(1)} ${y0.toFixed(1)}`;
  for (let i = 1; i < n; i++) {
    const k = (i + (Math.random() - 0.5) * 0.5) / n, s = (i % 2 ? 1 : -1) * (0.5 + Math.random() * 0.5) * lat;
    d += `L${(x0 + dx * k - dy * s).toFixed(1)} ${(y0 + dy * k + dx * s).toFixed(1)}`;
  }
  return `${d}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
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

/** ALBUMUL cu piese se deschide din orice joc. Jocul pune cutia goală ALBUM unde vrea butonul, iar pe
 *  ecranul de la sfârșitul unei runde care aduce piese și RASPLATA; după ce s-a desenat ecranul, cheamă
 *  arataAlbumul. `aduse`: { cate piese pentru runda fără greșeală, pline: câte din rezervor, vas: cum îi
 *  zice, asteapta: până se umple, salvata în cont? }, ori null. Restul: album-buton.js. */
export const ALBUM = `<div class="joc-album" data-album hidden></div>`;
export const RASPLATA = `<div data-rasplata></div>`;
export function arataAlbumul(root, aduse = null) {
  const loc = root.querySelector("[data-album]"), rand = root.querySelector("[data-rasplata]");
  import("./album-buton.js").then((m) => { if (loc) m.puneButonul(loc); if (rand && aduse) m.dupaRunda(rand, aduse); }).catch((e) => console.warn("albumul:", e.message));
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
