// =========================================================
// Lecțiile vii: comportarea scenelor. Fiecare funcție primește o scenă gata desenată în pagină
// (Diverse/lectii-gimnaziu/unelte/desen.mjs) și o pune în mișcare. Scenele cu `data-sarcina` spun
// „gata” o singură dată, când au fost rezolvate.
// =========================================================
import { amesteca, anima, confetti, dateleScenei, el, gata, miscare, pastreaza, salta, scutura, stare, verdict } from "./comun.js";
import { pasi } from "./pasi.js";

const starea = (scena, t) => { const e = scena.querySelector(".lc-cap__stare"); if (e) e.textContent = t; };
const sau = (...t) => t.find(Boolean) || "";

/* ---------- transformare: cuvintele se mută dintr-o formă în alta ---------- */
function transformare(scena) {
  const d = dateleScenei(scena), stage = scena.querySelector(".lc-tr__s");
  const taburi = [...scena.querySelectorAll("[data-st]")], expl = [...scena.querySelectorAll(".lc-tr__d p")];
  const vazute = new Set([0]);
  const desparte = (c) => { const m = /^(~?)(.*?)(?:#(\w+))?$/.exec(c); return { lipit: !!m[1], t: m[2], id: m[3] }; };
  let acum = -1;
  function arata(n) {
    if (n === acum) return;
    const vechi = new Map([...stage.children].filter((e) => e.dataset.id).map((e) => [e.dataset.id, { r: e.getBoundingClientRect(), t: e.textContent }]));
    const h0 = stage.offsetHeight;
    stage.textContent = "";
    let nr = 0;
    const capete = d.stari[n].filter((x) => /:$/.test(x)).length > 1; /* „prima: … a doua: …”: fiecare grup pe rândul lui */
    d.stari[n].map(desparte).forEach((c, i) => {
      if (capete && i && !c.id && c.t.endsWith(":")) stage.append(el("i", "lc-tr__rand"));
      const e = el("span", `lc-tr__c${c.lipit ? (/^[.,;:!?…”»)]+$/.test(c.t) ? " is-semn" : " is-lipit") : ""}${c.id ? ` lc-k${d.culori[c.id] || 0}` : ""}`);
      e.textContent = c.t;
      if (c.id) e.dataset.id = c.id;
      stage.append(e);
      const v = vechi.get(c.id);
      if (acum < 0) anima(e, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: nr++ * 45, fill: "backwards" });
      else if (v) {
        const r = e.getBoundingClientRect();
        anima(e, [{ transform: `translate(${v.r.left - r.left}px,${v.r.top - r.top}px)` }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.3,.9,.25,1)" });
        if (v.t !== c.t) { e.classList.add("is-schimbat"); }
        vechi.delete(c.id);
      } else { anima(e, [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 380, fill: "backwards" }); if (c.t.length > 1) e.classList.add("is-nou"); }
    });
    if (acum >= 0) anima(stage, [{ height: `${h0}px` }, { height: `${stage.offsetHeight}px` }], { duration: 420 });
    taburi.forEach((b, i) => { b.setAttribute("aria-selected", String(i === n)); b.classList.toggle("is-vazut", vazute.has(i) || i === n); });
    expl.forEach((p, i) => { p.hidden = i !== n; });
    acum = n;
    vazute.add(n);
    if (vazute.size === taburi.length) gata(scena);
  }
  taburi.forEach((b, i) => b.addEventListener("click", () => arata(i)));
  arata(0);
}

/* ---------- sortare: pe rând, fiecare piesă în coșul ei ---------- */
function sortare(scena) {
  const d = dateleScenei(scena), loc = scena.querySelector(".lc-sort__p"), cosuri = [...scena.querySelectorAll(".lc-cos")];
  let rand = amesteca(d.piese.map((p, i) => ({ ...p, i }))), puse = 0, dinPrima = 0, ocupat = false;
  const gresite = new Set();
  let piesa = null;

  function urmatoarea() {
    loc.textContent = "";
    piesa = null;
    if (!rand.length) {
      verdict(scena, true, `Toate la locul lor: <b>${dinPrima} din ${d.piese.length}</b> din prima. ${d.final}`);
      const b = el("button", "lc-mic", "↺ Încă o dată");
      b.addEventListener("click", () => { cosuri.forEach((c) => { c.querySelector(".lc-cos__in").textContent = ""; }); rand = amesteca(d.piese.map((p, i) => ({ ...p, i }))); puse = dinPrima = 0; gresite.clear(); verdict(scena, null, ""); starea(scena, `0/${d.piese.length}`); urmatoarea(); });
      loc.append(b);
      gata(scena);
      return;
    }
    piesa = el("div", "lc-piesa", rand[0].t);
    loc.append(piesa);
    anima(piesa, [{ opacity: 0, transform: "translateY(-22px) scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 320 });
    trage(piesa);
  }

  async function pune(c) {
    if (ocupat || !piesa) return;
    ocupat = true;
    const x = rand[0], cos = cosuri[c];
    if (x.c === c) {
      rand.shift();
      puse++;
      if (!gresite.has(x.i)) dinPrima++;
      const a = piesa.getBoundingClientRect();
      const jeton = el("span", "lc-cos__j", x.t);
      cos.querySelector(".lc-cos__in").append(jeton);
      const b = jeton.getBoundingClientRect();
      loc.textContent = "";
      starea(scena, `${puse}/${d.piese.length}`);
      verdict(scena, true, sau(x.d, "Da."));
      salta(cos);
      await anima(jeton, [{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top - b.top}px) scale(1.5)`, opacity: 0.6 }, { transform: "none", opacity: 1 }], { duration: 420 });
    } else {
      gresite.add(x.i);
      cos.classList.add("is-nu");
      verdict(scena, false, `Nu aici. ${x.d}`);
      piesa.style.transform = "";
      await scutura(piesa);
      cos.classList.remove("is-nu");
      rand.push(rand.shift());
    }
    ocupat = false;
    urmatoarea();
  }

  function trage(p) {
    let x0, y0, tras = false;
    const peste = (x, y) => cosuri.findIndex((c) => { const r = c.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top - 12 && y < r.bottom + 12; });
    p.addEventListener("pointerdown", (e) => { if (ocupat) return; x0 = e.clientX; y0 = e.clientY; tras = true; p.setPointerCapture(e.pointerId); p.classList.add("is-trasa"); });
    p.addEventListener("pointermove", (e) => { if (!tras) return; p.style.transform = `translate(${e.clientX - x0}px,${e.clientY - y0}px) rotate(${(e.clientX - x0) / 40}deg)`; const i = peste(e.clientX, e.clientY); cosuri.forEach((c, j) => c.classList.toggle("is-peste", i === j)); });
    const lasa = (e) => {
      if (!tras) return;
      tras = false;
      p.classList.remove("is-trasa");
      cosuri.forEach((c) => c.classList.remove("is-peste"));
      const i = e.type === "pointerup" ? peste(e.clientX, e.clientY) : -1;
      if (i >= 0) pune(i); else p.style.transform = "";
    };
    p.addEventListener("pointerup", lasa);
    p.addEventListener("pointercancel", lasa);
  }
  cosuri.forEach((c, i) => c.addEventListener("click", () => pune(i)));
  urmatoarea();
}

/* ---------- atinge: găsește cuvintele cerute, chiar în text ---------- */
export function cuvinteDeAtins(linii) {
  const cutie = document.createDocumentFragment(), bune = [], toate = [];
  for (const l of linii) {
    const p = el("p");
    // Cuvântul și semnele lipite de el stau împreună: virgula nu ajunge singură la început de rând.
    let g = p;
    l.forEach((c, i) => {
      if (!c.lipit || !i) {
        if (i) p.append(" ");
        g = p;
        if (l[i + 1]?.lipit) p.append(g = el("span", "lc-w__n"));
      }
      if (c.semn) { g.append(c.t); return; }
      const b = el("button", "lc-w");
      b.textContent = c.t;
      if (c.bun) bune.push(b);
      toate.push(b);
      g.append(b);
    });
    cutie.append(p);
  }
  return { cutie, bune, toate };
}
function atinge(scena) {
  const d = dateleScenei(scena), loc = scena.querySelector(".lc-at");
  const { cutie, bune, toate } = cuvinteDeAtins(d.linii);
  loc.textContent = "";
  loc.append(cutie);
  let gasite = 0, rau = 0;
  starea(scena, `0/${bune.length}`);
  toate.forEach((b) => b.addEventListener("click", () => {
    if (b.classList.contains("is-bun") || scena.classList.contains("is-gata")) return;
    if (bune.includes(b)) {
      b.classList.add("is-bun");
      salta(b);
      starea(scena, `${++gasite}/${bune.length}`);
      if (gasite === bune.length) { verdict(scena, true, `Le-ai găsit pe toate. ${d.final}`); gata(scena); } else verdict(scena, true, "Da! Mai caută.");
    } else {
      b.classList.add("is-gresit");
      scutura(b).then(() => setTimeout(() => b.classList.remove("is-gresit"), 700));
      verdict(scena, false, ++rau >= 2 && d.indiciu ? `Nu acesta. Indiciu: ${d.indiciu}` : "Nu acesta. Mai încearcă.");
    }
  }));
}

/* ---------- perechi ---------- */
function perechi(scena) {
  const d = dateleScenei(scena), cutie = scena.querySelector(".lc-per"), svg = cutie.querySelector("svg");
  const n = d.p.length, a = [], b = [];
  const fa = (loc, lista, ordine, fel) => ordine.forEach((i) => {
    const e = el("button", "lc-per__e", d.p[i][fel]);
    e.dataset.i = i;
    lista[i] = e;
    loc.append(e);
    e.addEventListener("click", () => apasa(e, fel));
  });
  const stanga = amesteca([...Array(n).keys()]);
  let dreapta = amesteca(stanga);
  // Perechile nu stau niciodată gata aliniate: cel mult una pe același rând.
  for (let k = 0; k < 40 && dreapta.filter((x, i) => x === stanga[i]).length > 1; k++) dreapta = amesteca(stanga);
  fa(cutie.querySelector(".lc-per__a"), a, stanga, 0);
  fa(cutie.querySelector(".lc-per__b"), b, dreapta, 1);
  let ales = null, felAles = 0;
  const legate = [];
  function linii(noua = -1) {
    const r = cutie.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
    svg.innerHTML = legate.map((i, k) => {
      const x = a[i].getBoundingClientRect(), y = b[i].getBoundingClientRect();
      const x1 = x.right - r.left, y1 = x.top + x.height / 2 - r.top, x2 = y.left - r.left, y2 = y.top + y.height / 2 - r.top, m = (x1 + x2) / 2;
      return `<path class="lc-k${(k % 6) + 1}${i === noua ? " is-nou" : ""}" pathLength="1" d="M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}"/>`;
    }).join("");
  }
  function apasa(e, fel) {
    if (e.classList.contains("is-legat")) return;
    if (!ales || felAles === fel) { ales?.classList.remove("is-ales"); ales = ales === e ? null : e; felAles = fel; ales?.classList.add("is-ales"); return; }
    ales.classList.remove("is-ales");
    if (ales.dataset.i === e.dataset.i) {
      const i = +e.dataset.i;
      legate.push(i);
      for (const x of [a[i], b[i]]) { x.classList.add("is-legat", `lc-k${((legate.length - 1) % 6) + 1}`); }
      linii(i);
      starea(scena, `${legate.length}/${n}`);
      if (legate.length === n) { verdict(scena, true, `Toate perechile sunt legate. ${d.final}`); gata(scena); } else verdict(scena, true, "Se potrivesc.");
    } else { scutura(e); scutura(ales); verdict(scena, false, "Nu se potrivesc. Mai încearcă."); }
    ales = null;
  }
  new ResizeObserver(() => linii()).observe(cutie);
}

/* ---------- ordine ---------- */
function ordine(scena) {
  const d = dateleScenei(scena), locuri = [...scena.querySelectorAll(".lc-ord__s li")], bazin = scena.querySelector(".lc-ord__p");
  let k = 0;
  let am = amesteca([...d.e.keys()]);
  if (am.every((x, i) => x === i)) am = am.reverse();
  am.forEach((i) => {
    const b = el("button", "lc-ord__e", d.e[i].t);
    bazin.append(b);
    b.addEventListener("click", () => {
      if (i !== k) { scutura(b); verdict(scena, false, k ? "Nu încă. Ce urmează imediat?" : "Nu cu acesta se începe."); return; }
      const r = b.getBoundingClientRect(), loc = locuri[k];
      loc.innerHTML = `<b>${d.e[i].t}</b>${d.e[i].d ? `<span>${d.e[i].d}</span>` : ""}`;
      loc.classList.add("is-pus");
      const q = loc.getBoundingClientRect();
      b.remove();
      anima(loc, [{ transform: `translate(${r.left - q.left}px,${r.top - q.top}px)`, opacity: 0.5 }, { transform: "none", opacity: 1 }], { duration: 430 });
      starea(scena, `${++k}/${d.e.length}`);
      if (k === d.e.length) { bazin.remove(); verdict(scena, true, `Ordinea e bună. ${d.final}`); gata(scena); } else verdict(scena, null, "");
    });
  });
}

/* ---------- alege: o singură întrebare, cu explicație ---------- */
function alege(scena) {
  const d = dateleScenei(scena), loc = scena.querySelector(".lc-al__v");
  amesteca(d.v.map((t, i) => ({ t, i }))).forEach(({ t, i }) => {
    const b = el("button", "lc-opt", t);
    loc.append(b);
    b.addEventListener("click", () => {
      if (scena.classList.contains("is-gata")) return;
      if (i === 0) { b.classList.add("is-bun"); salta(b); verdict(scena, true, d.e); gata(scena); loc.querySelectorAll("button").forEach((x) => { x.disabled = x !== b; }); }
      else { b.classList.add("is-gresit"); b.disabled = true; scutura(b); verdict(scena, false, sau(d.dc[i], "Nu chiar. Mai încearcă.")); }
    });
  });
}

/* ---------- completează: formele se aleg chiar în enunț ---------- */
function completeaza(scena) {
  const d = dateleScenei(scena), v = d.g.flat(1).length ? d.g : [], total = v.reduce((a, x) => a + x.length, 0);
  let facute = 0;
  scena.querySelectorAll(".lc-comp li").forEach((li, r) => {
    li.querySelectorAll(".lc-gol").forEach((g, i) => {
      const forme = v[r][i];
      g.textContent = "";
      g.classList.add("is-deschis");
      amesteca(forme).forEach((f) => {
        const b = el("button", "", "");
        b.textContent = f;
        g.append(b);
        b.addEventListener("click", () => {
          if (f !== forme[0]) { b.classList.add("is-gresit"); b.disabled = true; scutura(b); verdict(scena, false, "Nu această formă. Citește din nou enunțul."); return; }
          g.classList.remove("is-deschis");
          g.classList.add("is-pus");
          g.textContent = f;
          salta(g);
          starea(scena, `${++facute}/${total}`);
          verdict(scena, true, sau(d.e[r], "Corect."));
          if (facute === total) { if (d.final) verdict(scena, true, d.final); gata(scena); }
        });
      });
    });
  });
}

/* ---------- detectivul: arborele de întrebări, pe cazuri ---------- */
/* textul fără semne și fără legătura nevăzută de după cratimă („-oi”) */
const simplu = (h) => String(h).replace(/<[^>]+>|\u2060/g, "");
function detectiv(scena) {
  const d = dateleScenei(scena), loc = scena.querySelector(".lc-det__n"), drum = scena.querySelector(".lc-det__d"), cazul = scena.querySelector(".lc-det__caz");
  let c = 0, pas = 0;
  function incepe() {
    pas = 0;
    drum.textContent = "";
    const x = d.cazuri[c];
    cazul.hidden = !x;
    if (x) { cazul.innerHTML = `<small>Cazul ${c + 1} din ${d.cazuri.length}</small><p>${x.t}</p>`; starea(scena, `${c}/${d.cazuri.length}`); anima(cazul, [{ opacity: 0, transform: "translateY(-10px)" }, { opacity: 1, transform: "none" }], { duration: 300 }); }
    nod(d.start);
  }
  function nod(id) {
    const n = d.noduri[id];
    loc.textContent = "";
    if (n.r) {
      const x = d.cazuri[c];
      loc.append(el("div", "lc-det__r", `<small>Verdict</small><b>${n.r}</b><p>${x?.e || n.d}</p>`));
      const urm = d.cazuri.length ? c + 1 < d.cazuri.length : false;
      if (!urm) { starea(scena, d.cazuri.length ? `${d.cazuri.length}/${d.cazuri.length}` : ""); gata(scena); }
      const b = el("button", "lc-btn", urm ? "Cazul următor ›" : "↺ De la capăt");
      b.addEventListener("click", () => { c = urm ? c + 1 : 0; incepe(); });
      loc.append(b);
      anima(loc.firstElementChild, [{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 340 });
      return;
    }
    const q = el("div", "lc-det__q", `<p>${n.q}</p>`), ajutor = el("p", "lc-det__a");
    n.o.forEach((o) => {
      const b = el("button", "lc-opt", o.t);
      b.addEventListener("click", () => {
        const x = d.cazuri[c], bun = !x || simplu(o.t) === simplu(x.d[pas]);
        if (!bun) { scutura(b); b.classList.add("is-gresit"); ajutor.innerHTML = n.a || "Mai citește o dată enunțul."; return; }
        drum.append(el("li", "", `${n.q} <b>${o.t}</b>`));
        pas++;
        nod(o.k);
      });
      q.append(b);
    });
    q.append(ajutor);
    loc.append(q);
    anima(q, [{ opacity: 0, transform: "translateX(18px)" }, { opacity: 1, transform: "none" }], { duration: 280 });
  }
  incepe();
}

/* ---------- axa timpului ori curba tensiunii ---------- */
function axa(scena) {
  const d = dateleScenei(scena), cutie = scena.querySelector(".lc-linia"), svg = cutie.querySelector("svg"), pct = [...cutie.querySelectorAll(".lc-axa__p")];
  const note = [...scena.querySelectorAll(".lc-axa__d > div")];
  const P = pct.map((p) => [40 + +p.style.getPropertyValue("--x") * 9.2, d.curba ? 285 - +p.style.getPropertyValue("--y") * 2.45 : 60]);
  let dr = `M${P[0]}`;
  for (let i = 0; i < P.length - 1; i++) {
    if (!d.curba) { dr += ` L${P[i + 1]}`; continue; }
    const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c;
    dr += ` C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  if (!d.curba) dr = "M10,60 L985,60 M968,50 L985,60 L968,70";
  svg.innerHTML = `<path class="lc-axa__l" pathLength="1" d="${dr}"/>`;
  const alege = (i) => { pct.forEach((p, j) => p.classList.toggle("is-on", i === j)); note.forEach((n, j) => { n.hidden = i !== j; }); anima(note[i], [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 240 }); };
  pct.forEach((p, i) => p.addEventListener("click", () => alege(i)));
  alege(Math.max(0, pct.findIndex((p) => p.classList.contains("lc-axa__p--acum"))));
}

/* ---------- mașina de cuvinte ---------- */
function masina(scena) {
  const d = dateleScenei(scena), ales = Array(d.n).fill(null), but = [...scena.querySelectorAll("[data-col]")];
  const cuv = scena.querySelector(".lc-mas__cuv"), txt = scena.querySelector(".lc-mas__r p"), raft = scena.querySelector(".lc-mas__g"), total = Object.keys(d.k).length, gasite = new Set();
  but.forEach((b) => b.addEventListener("click", () => {
    const c = +b.dataset.col;
    ales[c] = b.dataset.v;
    but.filter((x) => +x.dataset.col === c).forEach((x) => { const on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); });
    if (ales.some((x) => x === null)) { cuv.textContent = ales.map((x) => x ?? "…").join(" + "); txt.textContent = "Mai alege o piesă."; return; }
    const k = ales.join("|"), r = d.k[k];
    scena.querySelector(".lc-mas__r").classList.toggle("is-nu", !r);
    if (!r) { cuv.textContent = ales.filter(Boolean).join(" + "); txt.textContent = "Combinația aceasta nu merge. Schimbă o piesă."; scutura(cuv); return; }
    cuv.textContent = r.r;
    txt.innerHTML = r.d;
    salta(cuv);
    if (!gasite.has(k)) { gasite.add(k); raft.append(el("span", "", r.r)); starea(scena, `${gasite.size}/${total}`); if (gasite.size >= d.prag) gata(scena); }
  }));
}

/* ---------- textul literar cu fragmente explicate ---------- */
function literar(scena) {
  const lit = scena.querySelector(".lc-lit"), cutie = scena.querySelector(".lc-lit__n");
  const frag = [...scena.querySelectorAll(".lc-lit__f")], note = [...scena.querySelectorAll("[data-nota]")], filtre = [...scena.querySelectorAll(".lc-lit__k button")];
  frag.forEach((f) => f.addEventListener("click", () => {
    scena.querySelector(".lc-lit__h").hidden = true;
    frag.forEach((x) => x.classList.toggle("is-on", x === f));
    /* pe telefon, explicația se deschide chiar sub rândul atins, nu peste text */
    const jos = matchMedia("(max-width: 760px)").matches;
    if (jos) f.closest("p").after(cutie); else if (cutie.parentElement !== lit) lit.append(cutie);
    note.forEach((n) => { n.hidden = n.dataset.nota !== f.dataset.n; if (!n.hidden) anima(n, [{ opacity: 0, transform: "translateX(12px)" }, { opacity: 1, transform: "none" }], { duration: 260 }); });
    if (jos) cutie.scrollIntoView({ block: "nearest", behavior: miscare() ? "smooth" : "auto" });
  }));
  let numai = null;
  filtre.forEach((b) => b.addEventListener("click", () => {
    numai = numai === b.dataset.k ? null : b.dataset.k;
    filtre.forEach((x) => x.setAttribute("aria-pressed", String(!numai || x.dataset.k === numai)));
    frag.forEach((f) => f.classList.toggle("is-stins", !!numai && f.dataset.cat !== numai));
  }));
}

function carduri(scena) {
  scena.querySelectorAll(".lc-crd__c").forEach((c) => c.addEventListener("click", () => c.setAttribute("aria-pressed", String(c.getAttribute("aria-pressed") !== "true"))));
}
function capcane(scena) {
  scena.querySelectorAll(".lc-capc__b").forEach((b) => b.addEventListener("click", () => {
    const c = b.closest(".lc-capc");
    c.classList.add("is-dezlegata");
    b.remove();
    anima(c.querySelector(".lc-capc__este"), [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 340 });
  }));
}
function tabel(scena) {
  const b = scena.querySelector("[data-ascunde]");
  if (!b) return;
  const cel = [...scena.querySelectorAll("tbody [data-asc]")];
  let ascuns = false;
  b.addEventListener("click", () => {
    ascuns = !ascuns;
    b.textContent = ascuns ? "👁️ Arată tot" : "🙈 Ascunde și încearcă din memorie";
    cel.forEach((c) => c.classList.toggle("is-ascuns", ascuns));
  });
  cel.forEach((c) => c.addEventListener("click", () => c.classList.remove("is-ascuns")));
}
function arbore(scena) {
  /* o singură frunză deschisă pe ramură, ca arborele să rămână ușor de cuprins */
  scena.querySelectorAll(".lc-arb__ram").forEach((r) => r.addEventListener("toggle", (e) => { if (e.target.open) r.querySelectorAll("details[open]").forEach((x) => { if (x !== e.target) x.open = false; }); }, true));
}
function atelier(scena, i) {
  const t = scena.querySelector("textarea"), n = scena.querySelector(".lc-ate__n"), min = +n.dataset.min, max = +n.dataset.max, coada = n.textContent.replace(/^0 cuvinte/, "");
  t.value = stare().ciorna?.[i] || "";
  const numara = () => {
    const c = (t.value.trim().match(/\S*[\p{L}\d]\S*/gu) || []).length;
    n.textContent = `${c} ${c === 1 ? "cuvânt" : c % 100 >= 20 || (c && c % 100 === 0) ? "de cuvinte" : "cuvinte"}${coada}`;
    n.classList.toggle("is-bun", !!min && c >= min && (!max || c <= max));
  };
  let ceas;
  t.addEventListener("input", () => { numara(); clearTimeout(ceas); ceas = setTimeout(() => pastreaza({ ciorna: { ...(stare().ciorna || {}), [i]: t.value } }), 500); });
  scena.querySelector("[data-sterge]").addEventListener("click", () => { t.value = ""; t.dispatchEvent(new Event("input")); t.focus(); });
  numara();
}

const PORNIRI = { pasi, transformare, sortare, atinge, perechi, ordine, alege, completeaza, detectiv, axa, masina, literar, carduri, capcane, tabel, arbore, atelier };

export function pornesteScenele(radacina) {
  const nr = {};
  radacina.querySelectorAll("[data-scena]").forEach((s) => {
    const f = s.dataset.scena;
    try { PORNIRI[f]?.(s, (nr[f] = (nr[f] ?? -1) + 1)); } catch (e) { console.error("scena", f, e); }
  });
  radacina.addEventListener("lc:gata", (e) => { if (miscare() && e.target.matches("[data-sarcina]")) confetti(e.target, 22); });
}
