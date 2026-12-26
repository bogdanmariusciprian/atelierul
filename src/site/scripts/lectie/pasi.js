// =========================================================
// Scena „pe viu”: un enunț se analizează pas cu pas, ca pe tablă. Fiecare pas pune semne peste cuvinte
// (linie, cerc, pătrat, fond, tăietură, bară, săgeată) și le explică. Semnele se desenează într-un strat
// aparte, măsurat după așezarea cuvintelor, deci enunțul poate curge pe oricâte rânduri.
// =========================================================
import { anima, dateleScenei, el, gata, miscare } from "./comun.js";

const NS = "http://www.w3.org/2000/svg";

export function pasi(scena) {
  const d = dateleScenei(scena);
  const stage = scena.querySelector(".lc-stage"), p = stage.querySelector(".lc-stage__p");
  const lista = [...scena.querySelectorAll(".lc-pasi__l button")];
  const inapoi = scena.querySelector("[data-inapoi]"), inainte = scena.querySelector("[data-inainte]");
  const progres = scena.querySelector(".lc-pasi__p"), expl = scena.querySelector(".lc-pasi__e");
  const contor = scena.querySelector(".lc-contor"), schema = scena.querySelector(".lc-schema");
  const start = { t: expl.querySelector("h3").innerHTML, d: expl.querySelector("p").innerHTML };

  /* ---------- cuvintele ---------- */
  p.textContent = "";
  const cuvinte = d.cuvinte.map((c, i) => {
    const t = typeof c === "string" ? c : c.t;
    const lipit = t.startsWith("~");
    if (i && !lipit) p.append(" ");
    const e = el("span", "lc-tok");
    e.dataset.t = lipit ? t.slice(1) : t;
    e.textContent = e.dataset.t;
    p.append(e);
    return e;
  });
  const strat = el("div", "lc-stage__semne");
  strat.setAttribute("aria-hidden", "true");
  stage.append(strat);

  /* Locul de sus și de jos al fiecărui rând: destul pentru cele mai multe semne din toți pașii, ca enunțul să nu sară. */
  const toate = d.pasi.flatMap((x) => x.m);
  const sus = toate.some((m) => m.de != null) ? 46 : toate.some((m) => m.eticheta && /cerc|patrat|bara/.test(m.fel)) ? 26 : 10;
  const etJos = toate.filter((m) => m.eticheta && !/cerc|patrat|bara/.test(m.fel));
  const jos = etJos.length ? (etJos.length > 2 ? 44 : 28) : 12;
  stage.style.setProperty("--sus", `${sus}px`);
  stage.style.setProperty("--jos", `${jos}px`);

  let k = -1, maxim = -1, incuiat = false, jeton = 0;

  function randuri(la) {
    const b = strat.getBoundingClientRect(), out = [];
    for (const i of la) {
      const e = cuvinte[i];
      if (!e || !e.textContent) continue;
      const r = e.getBoundingClientRect(), x = { l: r.left - b.left, r: r.right - b.left, t: r.top - b.top, b: r.bottom - b.top };
      const u = out.at(-1);
      if (u && Math.abs(u.t - x.t) < 6 && i - u.i === 1) { u.r = x.r; u.i = i; } else out.push({ ...x, i });
    }
    return out;
  }

  function deseneaza(animat) {
    strat.textContent = "";
    /* semnele adunate până la pasul curent (un pas cu „șterge” o ia de la tablă curată) */
    let de = 0;
    for (let i = 0; i <= k; i++) if (d.pasi[i].x) de = i;
    const texte = {};
    for (let i = 0; i <= k; i++) Object.assign(texte, d.pasi[i].s || {});
    cuvinte.forEach((e, i) => {
      const nou = texte[i] ?? e.dataset.t;
      if (e.textContent !== nou) {
        e.textContent = nou;
        if (animat && nou) anima(e, [{ opacity: 0, transform: "translateY(-14px) rotateX(70deg)" }, { opacity: 1, transform: "none" }], { duration: 460 });
      }
      e.className = "lc-tok" + (nou !== e.dataset.t ? " is-schimbat" : "");
    });
    const svg = document.createElementNS(NS, "svg");
    strat.append(svg);
    const etichete = [];
    let ordine = 0;
    for (let i = de; i <= k; i++) {
      for (const m of d.pasi[i].m) {
        const nou = animat && i === k, intarziere = nou ? ordine++ * 170 : 0;
        const pune = (clasa, r, extra = "") => {
          const e = el("i", `lc-m ${clasa}${nou ? " is-nou" : ""}`);
          e.style.cssText = `left:${r.l}px;top:${r.t}px;width:${r.r - r.l}px;height:${r.b - r.t}px;--d:${intarziere}ms;${extra}`;
          strat.append(e);
          return e;
        };
        if (m.de != null) { sageata(svg, m, nou, intarziere, etichete); continue; }
        if (m.fel === "stins") { m.la.forEach((x) => cuvinte[x]?.classList.add("is-stins")); continue; }
        const rr = randuri(m.la);
        if (!rr.length) continue;
        if (m.fel === "bara") {
          const u = rr.at(-1);
          pune("lc-m--bara", { l: u.r + 3, r: u.r + 9, t: u.t - 6, b: u.b + 6 });
          if (m.eticheta) etichete.push({ x: u.r + 8, y: u.t - 9, sus: 1, t: m.eticheta, nou, d: intarziere + 150, c: "bara" });
          continue;
        }
        for (const r of rr) pune(`lc-m--${m.fel}`, r);
        if (m.eticheta) {
          const r = rr[0], eSus = /cerc|patrat/.test(m.fel) || m.sus;
          etichete.push({ x: (r.l + r.r) / 2, y: eSus ? r.t - 10 : r.b + 7, sus: eSus, t: m.eticheta, nou, d: intarziere + 150, c: m.fel });
        }
      }
    }
    /* unde trece o săgeată, etichetele vechi de deasupra îi fac loc */
    const arcuri = etichete.filter((x) => x.arc);
    for (let i = etichete.length; i--;) { const x = etichete[i]; if (x.sus && !x.arc && x.c !== "bara" && !x.nou && arcuri.some((a) => x.x > a.arc[0] - 30 && x.x < a.arc[1] + 30 && Math.abs(x.y - a.rand) < 24)) etichete.splice(i, 1); }
    /* etichetele: dacă două s-ar atinge pe același rând, a doua coboară (ori urcă) o treaptă */
    const puse = [], lat = strat.clientWidth;
    for (const x of etichete) {
      const e = el("span", `lc-m__et lc-m__et--${x.c}${x.nou ? " is-nou" : ""}`);
      e.textContent = x.t;
      e.style.setProperty("--d", `${x.d}ms`);
      strat.append(e);
      const w = e.offsetWidth, h = e.offsetHeight;
      let l = Math.max(0, Math.min(lat - w, x.x - w / 2)), t = x.sus ? x.y - h : x.y;
      for (let n = 0; n < 3 && puse.some((q) => l < q.l + q.w + 4 && l + w + 4 > q.l && t < q.t + q.h && t + h > q.t); n++) t += x.sus ? -(h + 2) : h + 2;
      e.style.left = `${l}px`;
      e.style.top = `${t}px`;
      puse.push({ l, t, w, h });
    }
  }

  function sageata(svg, m, nou, intarziere, etichete) {
    const a = randuri([m.de].flat())[0], b = randuri([m.spre].flat())[0];
    if (!a || !b) return;
    const ax = (a.l + a.r) / 2, bx = (b.l + b.r) / 2, acelasi = Math.abs(a.t - b.t) < 6;
    const h = acelasi ? Math.min(40, 16 + Math.abs(ax - bx) * 0.1) : 26;
    const ay = a.t - 3, by = b.t - 4;
    const dr = document.createElementNS(NS, "path");
    dr.setAttribute("d", `M${ax},${ay} C${ax},${ay - h * 1.25} ${bx},${by - h * 1.25} ${bx},${by}`);
    dr.setAttribute("pathLength", "1");
    dr.setAttribute("class", `lc-m__sag${nou ? " is-nou" : ""}`);
    dr.style.setProperty("--d", `${intarziere}ms`);
    const v = document.createElementNS(NS, "path");
    v.setAttribute("d", `M${bx - 4.5},${by - 6} L${bx},${by + 1} L${bx + 4.5},${by - 6}`);
    v.setAttribute("class", `lc-m__varf${nou ? " is-nou" : ""}`);
    v.style.setProperty("--d", `${intarziere + 380}ms`);
    svg.append(dr, v);
    if (m.text) etichete.push({ x: (ax + bx) / 2, y: Math.min(ay, by) - h * 0.94 + 8, sus: 1, t: m.text, nou, d: intarziere + 260, c: "sag", arc: [Math.min(ax, bx), Math.max(ax, bx)], rand: Math.min(ay, by) });
  }

  function arata(animat) {
    const pornit = k >= 0, s = d.pasi[k];
    deseneaza(animat);
    expl.querySelector(".lc-pasi__nr").textContent = k + 1;
    expl.querySelector("h3").innerHTML = pornit ? s.t : start.t;
    expl.querySelector("p").innerHTML = pornit ? s.d : start.d;
    if (animat) anima(expl.lastElementChild, [{ opacity: 0, transform: "translateX(14px)" }, { opacity: 1, transform: "none" }], { duration: 300 });
    progres.textContent = pornit ? `Pasul ${k + 1} din ${d.pasi.length}` : "Start";
    inapoi.disabled = !pornit;
    inainte.disabled = k === d.pasi.length - 1;
    inainte.textContent = !pornit ? "Începe ›" : k === d.pasi.length - 1 ? "Gata ✓" : "Înainte ›";
    lista.forEach((b, i) => {
      b.disabled = i > maxim + 1;
      b.classList.toggle("is-on", i === k);
      b.classList.toggle("is-facut", i < k || (i <= maxim && i !== k));
    });
    if (contor) contor.hidden = k + 1 < d.contor;
    if (schema) schema.hidden = k < d.pasi.length - 1;
    if (k === d.pasi.length - 1) gata(scena);
  }

  function mergi(n) {
    n = Math.max(-1, Math.min(d.pasi.length - 1, n));
    if (incuiat && n > k) return;
    const nou = n > maxim;
    if (nou) maxim = n;
    k = n;
    const j = ++jeton;
    incuiat = false;
    arata(nou);
    if (!nou || !miscare()) return;
    /* pasul nou: „Înainte” așteaptă până se termină de desenat semnele */
    incuiat = true;
    inainte.classList.add("is-asteapta");
    const descuie = () => { if (j === jeton) { incuiat = false; inainte.classList.remove("is-asteapta"); } };
    requestAnimationFrame(() => {
      const a = stage.getAnimations?.({ subtree: true }) || [];
      Promise.race([Promise.all(a.map((x) => x.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1100))]).then(descuie);
    });
  }

  inainte.addEventListener("click", () => mergi(k + 1));
  inapoi.addEventListener("click", () => mergi(k - 1));
  lista.forEach((b, i) => b.addEventListener("click", () => mergi(i)));
  scena.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); mergi(k + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); mergi(k - 1); }
  });
  let lat = 0;
  new ResizeObserver(() => { if (stage.clientWidth !== lat) { lat = stage.clientWidth; deseneaza(false); } }).observe(stage);
  document.fonts?.ready.then(() => deseneaza(false));
  arata(false);
}
