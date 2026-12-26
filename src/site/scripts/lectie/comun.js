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

/* ---------- mișcarea ----------
   Regula scenelor: nimic nu apare, nu dispare și nu se mută dintr-odată. Ce se mută pornește și se oprește
   blând (LIN), ce apare se limpezește pe loc, ce dispare lasă o umbră care se stinge, iar cutia care își
   schimbă înălțimea crește ori scade treptat, cu tot ce e sub ea. */
export const LIN = "cubic-bezier(.45,.05,.25,1)";
const DURATA = 460;

/** Animație care se stinge singură când omul nu vrea mișcare; întoarce mereu ceva de așteptat. */
export function anima(e, cadre, optiuni = {}) {
  if (!miscare() || !e.animate) return Promise.resolve();
  return e.animate(cadre, { duration: 420, easing: "cubic-bezier(.3,.3,.3,1)", ...optiuni }).finished.catch(() => {});
}

/** Se limpezește pe locul lui, după ce textul vechi a apucat să se stingă. */
export const apare = (e, delay = 0) => anima(e, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 400, delay, fill: "backwards" });

export const scutura = (e) => anima(e, [
  { transform: "translateX(0)" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" },
  { transform: "translateX(-3px)" }, { transform: "translateX(0)" }], { duration: 420, easing: "ease-in-out" });

export const salta = (e) => anima(e, [{ transform: "scale(1)" }, { transform: "scale(1.05)" }, { transform: "scale(1)" }], { duration: 440, easing: "ease-in-out" });

/** O copie a ceea ce urmează să dispară rămâne pe loc cât se stinge; cu `spre` (un dreptunghi), zboară într-acolo. */
const HAINA = ["font", "lineHeight", "color", "padding", "textAlign", "whiteSpace", "wordSpacing", "textIndent", "textWrap"];
export function umbra(e, { ms = 200, loc = null, spre = null, haine = !!loc } = {}) {
  if (!miscare() || !e.animate) return null;
  const r = e.getBoundingClientRect(), stil = getComputedStyle(e), opac = stil.opacity, haina = haine ? HAINA.map((k) => [k, stil[k]]) : [];
  if (!r.width || !r.height) return null;
  /* piesa trasă cu mouse-ul e puțin rotită: chenarul ei măsurat e mai mare decât ea */
  const rotit = /rotate\([^)]*\)/.exec(e.style.transform)?.[0], w = rotit ? e.offsetWidth : r.width, h = rotit ? e.offsetHeight : r.height;
  const u = e.cloneNode(true);
  u.setAttribute("aria-hidden", "true");
  u.removeAttribute("data-id");
  u.inert = true;
  u.classList.add("lc-umbra");
  for (const [k, v] of haina) u.style[k] = v; // scoasă din locul ei, copia și-ar pierde literele și marginile
  Object.assign(u.style, { position: "absolute", margin: 0, transform: "none", boxSizing: "border-box", width: `${w}px`, height: `${h}px` });
  if (loc) loc.append(u); else e.after(u);
  const g = u.offsetParent;
  if (!g) { u.remove(); return null; }
  const q = g.getBoundingClientRect();
  u.style.left = `${r.left + (r.width - w) / 2 - q.left - g.clientLeft + g.scrollLeft}px`;
  u.style.top = `${r.top + (r.height - h) / 2 - q.top - g.clientTop + g.scrollTop}px`;
  const cadre = [{ opacity: opac }, { opacity: 0 }];
  if (spre) {
    const x = spre.left + spre.width / 2 - r.left - r.width / 2, y = spre.top + spre.height / 2 - r.top - r.height / 2;
    cadre.splice(0, 2, { transform: `translate(0px,0px) ${rotit || "rotate(0deg)"} scale(1)`, opacity: 1 }, { opacity: 1, offset: 0.5 }, { transform: `translate(${x}px,${y}px) rotate(0deg) scale(.78)`, opacity: 0 });
    u.style.zIndex = 4;
  }
  anima(u, cadre, { duration: ms, easing: spre ? LIN : "ease-out", fill: "forwards" }).then(() => u.remove());
  return u;
}

/** Cât se mișcă scenele, ancora de derulare a browserului e oprită: altfel ar muta pagina dintr-odată. */
let ceas = 0;
export function fixeaza() {
  const a = document.querySelector(".lesson--viu");
  if (!a) return;
  a.classList.add("lc-misca");
  clearTimeout(ceas);
  /* se dă drumul abia când nu mai curge nimic (animațiile fără sfârșit nu se pun la socoteală) */
  const vezi = () => {
    if (a.getAnimations?.({ subtree: true }).some((x) => x.playState !== "finished" && x.effect.getComputedTiming().endTime !== Infinity)) ceas = setTimeout(vezi, 400);
    else a.classList.remove("lc-misca");
  };
  ceas = setTimeout(vezi, 900);
}

const curg = new WeakMap(); // cutia → animația ei de înălțime
function masura(e) {
  const s = getComputedStyle(e);
  if (!e.isConnected || s.display === "none") return null;
  return { d: s.display, o: +s.opacity, h: e.getBoundingClientRect().height, m: [s.marginTop, s.marginBottom, s.paddingTop, s.paddingBottom], jos: s.boxShadow === "none" ? 0 : -30 };
}
function curge1(e, a, b, ms, taie) {
  if (!e.animate || (!a && !b) || (a && b && Math.abs(a.h - b.h) < 1 && a.m.join() === b.m.join())) return null;
  const ce = b || a, cadru = (x) => {
    const [marginTop, marginBottom, paddingTop, paddingBottom] = x ? x.m : Array(4).fill("0px");
    const c = { height: `${x ? x.h : 0}px`, minHeight: "0px", boxSizing: "border-box", marginTop, marginBottom, paddingTop, paddingBottom };
    if (taie) c.clipPath = `inset(-90px -100vw ${ce.jos}px -100vw)`;
    /* pornește de la cât se vede acum (poate era la mijlocul altei treceri); la capăt rămâne cum e ea */
    if (!a || !b || Math.abs(a.o - b.o) > 0.02) { if (x === a) c.opacity = a ? a.o : 0; else if (!b) c.opacity = 0; }
    if (!b) c.display = a.d; // cutia ascunsă se mai vede cât se strânge
    return c;
  };
  const m = e.animate([cadru(a), cadru(b)], { duration: ms, easing: LIN });
  curg.set(e, m);
  return m;
}
/** Oprește creșterea unei cutii, ca să poată fi măsurată așa cum e. */
export const opreste = (e) => curg.get(e)?.cancel();

/** Face schimbarea, iar cutiile date trec lin de la înălțimea veche la cea nouă (și când apar ori se ascund). */
export function curge(cutii, fa, { ms = DURATA, taie = true } = {}) {
  fixeaza();
  if (!miscare()) return fa();
  const e = [...new Set(cutii)].filter(Boolean), sus = e[0]?.closest(".lc-scena, .lc-rezolvare, .lc-carlig, .lc-q") || e[0]?.parentElement;
  const cat = () => sus?.getBoundingClientRect().height || 0, h0 = cat(), inainte = e.map(masura);
  e.forEach(opreste);
  const r = fa(), dupa = e.map(masura), h1 = cat();
  const pornite = e.map((x, i) => curge1(x, inainte[i], dupa[i], ms, taie)).filter(Boolean);
  if (pornite.length) { indreapta(pornite, cat, h0, h1); for (const x of pornite) x.currentTime = 0; }
  return r;
}
/** Marginile vecine se contopesc altfel cât cutia are înălțime fixă: diferența de câțiva pixeli se pune în marginea de jos. */
function indreapta(m, cat, h0, h1) {
  const ultima = m.at(-1), sfarsit = ultima.effect.getComputedTiming().endTime - 0.01, cadre = ultima.effect.getKeyframes();
  const pune = (i, t, tinta) => {
    for (let n = 0; n < 4; n++) {
      for (const x of m) x.currentTime = t;
      const plus = cat() - tinta;
      if (Math.abs(plus) < 0.8) return;
      cadre[i].marginBottom = `${parseFloat(cadre[i].marginBottom) - plus}px`;
      ultima.effect.setKeyframes(cadre);
    }
  };
  pune(1, sfarsit, h1);
  pune(0, 0, h0);
}

const vazut = new WeakMap(); // conținutul unui <details> → cât se vede din el
function lumina(x, cadre, optiuni) {
  vazut.get(x)?.cancel();
  vazut.set(x, x.animate(cadre, { easing: "ease", ...optiuni }));
}
/** Un <details> se desface și se strânge treptat; vecinii lui de pe rând își așază înălțimea odată cu el. */
export function pliaza(d, deschide) {
  fixeaza();
  if (!miscare() || !d.animate) { d.open = deschide; return; }
  const e = d.matches(".lc-strat > *") ? [...d.parentElement.children] : [d], rest = [...d.children].slice(1);
  /* un vecin prins la mijlocul închiderii se închide de tot; înălțimea lui curge mai departe de unde a rămas */
  const incheie = () => e.forEach((x) => { if (x !== d && x.classList.contains("is-inchide")) { x.classList.remove("is-inchide"); x.open = false; } });
  const cat = rest.map((x) => +getComputedStyle(x).opacity); // cât se vede acum, dacă era la mijlocul drumului
  if (deschide) {
    const intoarsa = d.classList.contains("is-inchide");
    /* redeschisă înainte să se fi închis: browserul nu mai anunță nimic, deci vecina deschisă din arbore se strânge de aici */
    if (intoarsa) d.closest(".lc-arb__ram")?.querySelectorAll("details[open]").forEach((x) => { if (x !== d) pliaza(x, false); });
    d.classList.remove("is-inchide");
    curge(e, () => { incheie(); d.open = true; });
    rest.forEach((x, i) => lumina(x, [{ opacity: intoarsa ? cat[i] : 0 }, { opacity: 1 }], { duration: 380, delay: intoarsa ? 0 : 90, fill: "backwards" }));
    return;
  }
  if (!d.open || d.classList.contains("is-inchide")) return;
  /* cât se strânge, conținutul e tot acolo: se închide de-a binelea abia la capăt */
  const inainte = e.map(masura);
  e.forEach(opreste);
  incheie();
  d.classList.add("is-inchide");
  d.open = false;
  const dupa = e.map(masura);
  d.open = true;
  let m = null;
  const gata = () => { if (d.classList.contains("is-inchide")) { d.classList.remove("is-inchide"); d.open = false; } m?.cancel(); };
  e.forEach((x, i) => { const q = curge1(x, inainte[i], dupa[i], DURATA, true); if (x === d) m = q; });
  rest.forEach((x, i) => lumina(x, [{ opacity: cat[i] }, { opacity: 0, offset: 0.75 }, { opacity: 0 }], { duration: DURATA + 40 }));
  if (m) { m.effect.updateTiming({ fill: "forwards" }); m.onfinish = gata; } else gata();
}

const muta = new WeakMap(); // elementul → alunecarea lui
/** Unde sunt acum elementele (cu tot cu alunecarea neterminată); după schimbare, `aluneca` le duce lin la locul nou. */
export function locuri(lista) {
  const l = [...lista].map((e) => [e, e.getBoundingClientRect(), +getComputedStyle(e).opacity]);
  for (const [e] of l) muta.get(e)?.cancel();
  return l;
}
export function aluneca(vechi, { ms = DURATA } = {}) {
  if (!miscare()) return;
  const l = vechi.filter(([e]) => e.isConnected && e.animate).map(([e, v, o]) => { const r = e.getBoundingClientRect(); return [e, v.left - r.left, v.top - r.top, v.width && r.width, Math.abs(o - getComputedStyle(e).opacity) > 0.02 ? { opacity: o } : null]; });
  for (const [e, x, y, vazut, stins] of l) if (vazut && (stins || Math.abs(x) + Math.abs(y) > 0.8)) muta.set(e, e.animate([{ transform: `translate(${x}px,${y}px)`, ...stins }, { transform: "none" }], { duration: ms, easing: LIN }));
}

/** Cuvântul cu text nou se ivește la locul lui; `locuri` îi oprește și lui mișcarea, ca să fie măsurat unde stă de fapt. */
export function iveste(e, delay = 180) {
  if (miscare() && e.animate) muta.set(e, e.animate([{ opacity: 0, transform: "translateY(-6px)" }, { transform: "none" }], { duration: 420, delay, easing: LIN, fill: "backwards" })); // până la cât se vede el (poate fi stins)
}

/** Propoziția de verdict de sub scenă. */
export function verdict(scena, bine, html) {
  const v = scena.querySelector(".lc-verdict");
  if (!v) return;
  const era = v.textContent;
  if (era) umbra(v, { ms: 180 });
  curge([v], () => {
    v.className = `lc-verdict ${bine == null ? "" : bine ? "is-bun" : "is-gresit"}`;
    v.innerHTML = html;
  });
  if (html) anima(v, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: era ? 120 : 60, fill: "backwards" });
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
