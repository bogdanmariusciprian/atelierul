// =========================================================
// IMAGINEA MARE, cu povestea ei: ce se vede și ce înseamnă pentru un elev.
//
// Se deschide din album („Vezi-o mare” ori o imagine de la „Colecționate”), numai pentru imaginile
// strânse toate, și de la profesor, din „Imaginile albumului”.
//
// POVESTEA (puzzle_imagini.poveste, pentru gimnaziu, și poveste_liceu; migrările 0150 și 0172):
//   { spune: ce se vede, repere: [{ ce, inseamna, text, x, y }], gand: de ținut minte }
// Fiecare reper e o metaforă legată de un loc din imagine (x, y: procente). Când ajungi la el, imaginea
// se apropie de locul acela, ca o cameră de filmat, iar restul se întunecă. Unde textul nu încape tot
// (pe telefon stă sub imagine și curge), camera se mută singură pe măsură ce citești.
//
// O imagine fără poveste se vede numai ea, cu titlul.
// Stilurile: album.css (.alb-mare, .alm-*).
// =========================================================
import { esc, calm, sarit } from "./joc-comun.js";
import { efect } from "./joc-sunet.js";

const APROAPE = 0.6;   // cât din imagine rămâne în cadru când camera se apropie
const MARIRE = 2.5;    // peste atât, desenul s-ar vedea neclar

/* „și-l”, „dintr-o”: nu se rup la cratimă. */
const proza = (t) => esc(t).replace(/[\p{L}]+(?:-[\p{L}]+)+/gu, (c) => `<span class="alm-lipit">${c}</span>`);

/** `gazda`: elementul în care stă fereastra; `de`: de unde crește imaginea (un element de pe ecran). */
export function deschideMare({ gazda, titlu = "", url, latime, inaltime, poveste = null, de = null }) {
  const repere = (poveste?.repere || []).map((r) => ({ ...r, x: Number(r.x) || 50, y: Number(r.y) || 50 })), d = document.createElement("dialog");
  d.className = "alb-mare";
  d.setAttribute("aria-label", titlu || "Imaginea, mare");
  d.innerHTML = `<div class="alm${poveste ? "" : " alm--simpla"}" style="--raport:${(inaltime / latime).toFixed(4)}">
      <div class="alm-rama"><div class="alm-scena"><span class="alm-umplut" style="background-image:url('${url}')"></span>
        <div class="alm-cam" style="width:${latime}px;height:${inaltime}px"><img src="${url}" alt="${esc(poveste?.spune || titlu)}" /><span class="alm-umbra"></span>
          ${repere.map((r, i) => `<span class="alm-punct" data-reper="${i}" style="left:${r.x}%;top:${r.y}%;--i:${i}" aria-hidden="true"><b>${i + 1}</b></span>`).join("")}</div></div></div>
      <div class="alm-text">
        <h2>${sarit(titlu)}</h2>
        ${poveste ? `<p class="alm-spune" style="--i:1">${proza(poveste.spune)}</p>
        ${repere.length ? `<h3 style="--i:2">Ce înseamnă pentru un elev</h3>
        <ol>${repere.map((r, i) => `<li style="--i:${i + 3}"><button type="button" class="alm-reper" data-reper="${i}" aria-pressed="false"><b>${i + 1}</b><span><strong>${proza(r.ce)}</strong> <i aria-hidden="true">→</i><span class="alb-ascuns"> înseamnă </span> <em>${proza(r.inseamna)}</em></span></button><p>${proza(r.text)}</p></li>`).join("")}</ol>` : ""}
        ${poveste.gand ? `<p class="alm-gand" style="--i:${repere.length + 3}"><small>De ținut minte</small>${proza(poveste.gand)}</p>` : ""}` : ""}
      </div>
      <button type="button" class="alb-x" aria-label="Închide" data-inchide>×</button>
    </div>`;
  gazda.appendChild(d);
  const $ = (s) => d.querySelector(s), scena = $(".alm-scena"), cam = $(".alm-cam"), text = $(".alm-text");
  let acum = -1, intra = true, tine = 0; // −1 = toată imaginea; `tine`: până când nu se ia după derulare

  const asaza = () => {
    const W = scena.clientWidth, H = scena.clientHeight, r = repere[acum], toata = Math.min(W / latime, H / inaltime);
    const s = r ? Math.max(toata * 1.2, Math.min(MARIRE, Math.max(W / (APROAPE * latime), H / (APROAPE * inaltime)))) : toata;
    // Locul vine la mijloc, dar fără să se vadă marginea, cât încape.
    const loc = (cadru, p, lung) => (lung * s <= cadru ? (cadru - lung * s) / 2 : Math.min(0, Math.max(cadru - lung * s, cadru / 2 - (p / 100) * lung * s)));
    cam.style.transform = `translate(${loc(W, r?.x ?? 50, latime).toFixed(1)}px, ${loc(H, r?.y ?? 50, inaltime).toFixed(1)}px) scale(${s.toFixed(4)})`;
    cam.style.setProperty("--k", (1 / s).toFixed(4));
    if (r) { cam.style.setProperty("--x", `${r.x}%`); cam.style.setProperty("--y", `${r.y}%`); cam.style.setProperty("--r", `${(Math.min(W, H) * 0.27 / s).toFixed(0)}px`); }
  };
  /** Camera la reperul `k`; −1 = înapoi la toată imaginea. */
  const mergi = (k, { arata = false } = {}) => {
    if (k === acum || k < -1 || k >= repere.length) return;
    acum = k;
    d.classList.toggle("e-aproape", k >= 0);
    d.querySelectorAll("[data-reper]").forEach((x) => x.classList.toggle("e-acum", Number(x.dataset.reper) === k));
    d.querySelectorAll(".alm-reper").forEach((x, i) => x.setAttribute("aria-pressed", i === k));
    asaza();
    if (!arata || k < 0) return;
    efect("clic", k + 2);
    tine = performance.now() + 900;
    d.querySelectorAll(".alm-text li")[k].scrollIntoView({ block: curge() ? "center" : "nearest", behavior: calm() ? "auto" : "smooth" });
  };

  const masura = new ResizeObserver(asaza);
  masura.observe(scena);

  /* Când textul se derulează, camera se mută la reperul care a ajuns la citit, iar la gândul de la
     sfârșit se vede iar toată. Pragul coboară odată cu derularea, altfel ultimele n-ar mai ajunge la el. */
  const curge = () => getComputedStyle($(".alm-rama")).position === "sticky"; // textul, sub imagine
  const citit = (e) => {
    if (performance.now() < tine) return;
    const c = e.currentTarget, sus = curge() ? $(".alm-rama").getBoundingClientRect().bottom : c.getBoundingClientRect().top;
    const prag = sus + (c.getBoundingClientRect().bottom - sus) * (0.3 + 0.7 * c.scrollTop / Math.max(1, c.scrollHeight - c.clientHeight));
    let k = -1;
    d.querySelectorAll(".alm-text li, .alm-gand").forEach((x, i) => { if (x.getBoundingClientRect().top < prag) k = i; });
    mergi(k < repere.length ? k : -1);
  };
  for (const c of [$(".alm"), text]) c.addEventListener("scroll", citit, { passive: true });

  // Cu mouse-ul ajunge să treci peste o metaforă; cu degetul ori de la tastatură, o apeși. La început,
  // oriunde ar sta mouse-ul, se vede întâi toată imaginea.
  text.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || intra || curge() || (!e.movementX && !e.movementY)) return;
    const li = e.target.closest("li");
    if (li) mergi([...li.parentElement.children].indexOf(li)); else if (e.target.closest("h2, .alm-spune, .alm-gand")) mergi(-1);
  });
  d.addEventListener("click", (e) => {
    e.stopPropagation();
    const b = e.target.closest("[data-reper]"), k = Number(b?.dataset.reper);
    if (b) return mergi(k === acum && b.matches(".alm-punct") ? -1 : k, { arata: true });
    if (e.target.closest("[data-inchide]") || e.target.matches(".alm, .alb-mare")) return d.close();
    if (e.target.closest(".alm-scena") && !curge()) mergi(-1);
  });
  d.addEventListener("keydown", (e) => {
    const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!pas || !repere.length || curge()) return;
    e.preventDefault();
    mergi(acum + pas, { arata: true });
  });
  d.addEventListener("close", (e) => { e.stopPropagation(); masura.disconnect(); d.remove(); });

  const dela = de?.getBoundingClientRect();
  d.showModal();
  $("[data-inchide]").focus({ preventScroll: true });
  asaza();
  efect("piesa");
  setTimeout(() => { intra = false; }, 1400);
  if (dela?.width && !calm()) { // imaginea crește de unde era
    const la = scena.getBoundingClientRect(), k = Math.min(dela.width / la.width, dela.height / la.height);
    $(".alm-rama").animate([{ transform: `translate(${dela.left + dela.width / 2 - la.left - la.width / 2}px, ${dela.top + dela.height / 2 - la.top - la.height / 2}px) scale(${k})`, opacity: 0.4 }, { transform: "none", opacity: 1 }],
      { duration: 620, easing: "cubic-bezier(0.2, 0.9, 0.25, 1.04)" });
  }
  return d;
}
