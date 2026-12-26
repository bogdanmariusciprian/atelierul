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
  const textul = (c) => (typeof c === "string" ? c : c?.t ?? "");
  let grup = p; // cuvântul și ce e lipit de el (virgulă, desinență) nu se despart la capăt de rând
  const cuvinte = d.cuvinte.map((c, i) => {
    const t = textul(c);
    const lipit = t.startsWith("~");
    if (!lipit || !i) {
      if (i) p.append(" ");
      grup = p;
      if (textul(d.cuvinte[i + 1]).startsWith("~")) p.append(grup = el("span", "lc-tok__n"));
    }
    const e = el("span", "lc-tok");
    e.dataset.t = lipit ? t.slice(1) : t;
    e.textContent = e.dataset.t;
    grup.append(e);
    return e;
  });
  const strat = el("div", "lc-stage__semne");
  strat.setAttribute("aria-hidden", "true");
  stage.append(strat);

  /* Locul de sus și de jos al fiecărui rând: destul pentru cele mai multe semne din toți pașii, ca enunțul să nu sară. */
  const toate = d.pasi.flatMap((x) => x.m);
  const cuSageti = toate.some((m) => m.de != null);
  const sus = cuSageti ? 46 : toate.some((m) => m.eticheta && /cerc|patrat|bara/.test(m.fel)) ? 26 : 10;
  const etJos = toate.filter((m) => m.eticheta && !/cerc|patrat|bara/.test(m.fel));
  const jos = etJos.length > 2 ? 44 : etJos.length || (cuSageti && toate.some((m) => m.eticheta)) ? 28 : 12;
  stage.style.setProperty("--sus", `${sus}px`);
  stage.style.setProperty("--jos", `${jos}px`);

  let k = -1, maxim = -1, incuiat = false, jeton = 0, plus = 0;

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
          if (m.eticheta) etichete.push({ x: u.r + 8, y: u.t - 9, jos: u.b + 9, sus: 1, t: m.eticheta, nou, d: intarziere + 150, c: "bara" });
          continue;
        }
        for (const r of rr) pune(`lc-m--${m.fel}`, r);
        if (m.eticheta) {
          const r = rr[0], eSus = /cerc|patrat/.test(m.fel) || m.sus;
          etichete.push({ x: (r.l + r.r) / 2, y: eSus ? r.t - 10 : r.b + 7, jos: r.b + 7, sus: eSus, t: m.eticheta, nou, d: intarziere + 150, c: m.fel });
        }
      }
    }
    /* pe unde trece o săgeată, celelalte etichete coboară sub cuvânt */
    const arcuri = etichete.flatMap((x) => x.arc || []);
    for (const x of etichete) if (x.sus && !x.arc && arcuri.some(([l, r, y]) => x.x > l - 30 && x.x < r + 30 && Math.abs(x.y - y) < 24)) { x.sus = 0; x.y = x.jos; }
    /* etichetele: dacă două s-ar atinge pe același rând, a doua coboară (ori urcă) o treaptă */
    const puse = [], lat = strat.clientWidth;
    let capat = 0;
    for (const x of etichete.filter((y) => y.t)) {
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
      capat = Math.max(capat, t + h + 5);
    }
    /* o etichetă ajunsă sub enunț lărgește tabla (și tabla rămâne așa, ca să nu sară) */
    const inalt = strat.clientHeight - plus;
    if (capat > inalt + plus) { plus = Math.ceil(capat - inalt); stage.style.setProperty("--plus", `${plus}px`); }
  }

  /** Săgeata dintre două rânduri: urcă deasupra cuvântului, merge pe margine și coboară la țintă, fără să taie cuvinte. */
  function peMargine(ax, ay, bx, by) {
    const b = strat.getBoundingClientRect(), rr = cuvinte.filter((e) => e.textContent).map((e) => e.getBoundingClientRect());
    const st = Math.max(2, Math.min(...rr.map((r) => r.left - b.left)) - 10), dr = Math.min(strat.clientWidth - 2, Math.max(...rr.map((r) => r.right - b.left)) + 10);
    const xm = Math.abs(ax - st) + Math.abs(bx - st) <= Math.abs(ax - dr) + Math.abs(bx - dr) ? st : dr;
    const y1 = ay - 9, y2 = by - 12, s = xm < ax ? -1 : 1, z = xm < bx ? 1 : -1, v = y2 < y1 ? -1 : 1;
    const r1 = Math.min(7, Math.abs(xm - ax) / 2), r2 = Math.min(7, Math.abs(xm - bx) / 2);
    return { xm, y2, d: `M${ax},${ay} V${y1 + r1} Q${ax},${y1} ${ax + s * r1},${y1} H${xm - s * r1} Q${xm},${y1} ${xm},${y1 + v * r1} V${y2 - v * r2} Q${xm},${y2} ${xm + z * r2},${y2} H${bx - z * r2} Q${bx},${y2} ${bx},${y2 + r2} V${by}` };
  }

  function sageata(svg, m, nou, intarziere, etichete) {
    const a = randuri([m.de].flat())[0], b = randuri([m.spre].flat())[0];
    if (!a || !b) return;
    const ax = (a.l + a.r) / 2, bx = (b.l + b.r) / 2, acelasi = Math.abs(a.t - b.t) < 6;
    const h = Math.min(24, 13 + Math.abs(ax - bx) * 0.06);
    const ay = a.t - 3, by = b.t - 4, ocol = acelasi ? null : peMargine(ax, ay, bx, by);
    const dr = document.createElementNS(NS, "path");
    dr.setAttribute("d", ocol?.d || `M${ax},${ay} C${ax},${ay - h * 1.25} ${bx},${by - h * 1.25} ${bx},${by}`);
    dr.setAttribute("pathLength", "1");
    dr.setAttribute("class", `lc-m__sag${nou ? " is-nou" : ""}`);
    dr.style.setProperty("--d", `${intarziere}ms`);
    const v = document.createElementNS(NS, "path");
    v.setAttribute("d", `M${bx - 4.5},${by - 6} L${bx},${by + 1} L${bx + 4.5},${by - 6}`);
    v.setAttribute("class", `lc-m__varf${nou ? " is-nou" : ""}`);
    v.style.setProperty("--d", `${intarziere + 380}ms`);
    svg.append(dr, v);
    const x2 = ocol ? ocol.xm : bx, arc = [[Math.min(ax, x2), Math.max(ax, x2), ay]];
    if (ocol) arc.push([Math.min(bx, x2), Math.max(bx, x2), by]);
    /* eticheta stă deasupra liniei, nu peste ea */
    etichete.push({ x: ((ocol ? bx : ax) + x2) / 2, y: ocol ? ocol.y2 - 2 : Math.min(ay, by) - h * 0.94 - 1, sus: 1, t: m.text || "", nou, d: intarziere + 260, c: "sag", arc });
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
