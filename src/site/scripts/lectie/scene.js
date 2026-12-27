// =========================================================
// Lecțiile vii: comportarea scenelor. Fiecare funcție primește o scenă gata desenată în pagină
// (Ateliere/Lectii/lectii-gimnaziu/unelte/desen.mjs) și o pune în mișcare. Scenele cu `data-sarcina` spun
// „gata” o singură dată, când au fost rezolvate.
// =========================================================
import { aluneca, amesteca, anima, apare, confetti, curge, dateleScenei, el, gata, LIN, locuri, miscare, pastreaza, pliaza, salta, scutura, stare, umbra, verdict } from "./comun.js";
import { pasi } from "./pasi.js";

const starea = (scena, t) => { const e = scena.querySelector(".lc-cap__stare"); if (e) e.textContent = t; };
const sau = (...t) => t.find(Boolean) || "";

/* ---------- transformare: cuvintele se mută dintr-o formă în alta ---------- */
function transformare(scena) {
  const d = dateleScenei(scena), stage = scena.querySelector(".lc-tr__s");
  const taburi = [...scena.querySelectorAll("[data-st]")], expl = [...scena.querySelectorAll(".lc-tr__d p")];
  const vazute = new Set([0]);
  const desparte = (c) => { const m = /^(~?)(.*?)(?:#(\w+))?$/.exec(c); return { lipit: !!m[1], t: m[2], id: m[3] }; };
  /* piesa fără nume (o prepoziție, un punct) se recunoaște după text: dacă e și în forma următoare, alunecă și ea */
  const cheile = (lista) => { const n = {}; return lista.map((c) => c.id || `~${c.t}~${(n[c.t] = (n[c.t] || 0) + 1)}`); };
  const cutia = scena.querySelector(".lc-tr__d"), MS = 680;
  const R = document.createRange(), textul = (e) => { R.selectNodeContents(e); return R.getBoundingClientRect(); }; // locul literelor, nu al chenarului
  const haina = (e) => { const s = getComputedStyle(e); return { boxShadow: s.boxShadow, backgroundColor: s.backgroundColor, color: s.color }; };
  let acum = -1, piese = [];
  function arata(n) {
    if (n === acum) return;
    const prima = acum < 0, vechi = new Map(piese.map((x) => [x.cheie, { ...x, r: x.e.getBoundingClientRect(), q: textul(x.e), h: haina(x.e), pad: getComputedStyle(x.e).padding, raza: getComputedStyle(x.e).borderRadius, o: +getComputedStyle(x.e).opacity }])), s0 = stage.getBoundingClientRect();
    const scrie = () => {
      stage.textContent = "";
      const c = d.stari[n].map(desparte), chei = cheile(c);
      const capete = d.stari[n].filter((x) => /:$/.test(x)).length > 1; /* „prima: … a doua: …”: fiecare grup pe rândul lui */
      let grup = stage; /* piesele lipite (o desinență, un punct) nu se despart la capăt de rând */
      piese = c.map((x, i) => {
        if (capete && i && !x.id && x.t.endsWith(":")) stage.append(el("i", "lc-tr__rand"));
        const e = el("span", `lc-tr__c${x.lipit ? (/^[.,;:!?…”»)]+$/.test(x.t) ? " is-semn" : " is-lipit") : ""}${x.id ? ` lc-k${d.culori[x.id] || 0}` : ""}`);
        e.textContent = x.t;
        if (x.id) e.dataset.id = x.id;
        if (!x.lipit || !i) { grup = stage; if (c[i + 1]?.lipit) stage.append(grup = el("span", "lc-tr__n")); }
        grup.append(e);
        const v = vechi.get(chei[i]);
        if (!prima) { if (!v) { if (x.t.length > 1) e.classList.add("is-nou"); } else if (v.t !== x.t) e.classList.add("is-schimbat"); }
        return { e, t: x.t, cheie: chei[i] };
      });
      expl.forEach((p, i) => { p.hidden = i !== n; });
    };
    if (prima) { scrie(); piese.forEach(({ e }, i) => anima(e, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: i * 50, fill: "backwards" })); }
    else {
      umbra(expl[acum]);
      curge([stage, cutia], scrie, { ms: MS });
      apare(expl[n], 220);
      if (miscare()) {
        const mutate = piese.map(({ e, t, cheie }) => ({ e, t, cheie, q: textul(e) }));
        for (const { e, t, cheie, q } of mutate) {
          const v = vechi.get(cheie);
          if (!v) { anima(e, [{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "none" }], { duration: 460, delay: 400, fill: "backwards" }); continue; }
          vechi.delete(cheie);
          const x = v.q.left - q.left, y = v.q.top - q.top;
          if (Math.abs(x) + Math.abs(y) > 0.8) anima(e, [{ transform: `translate(${x}px,${y}px)` }, { transform: "none" }], { duration: MS, easing: LIN });
          if (v.t !== t) { stinge(v, s0); anima(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 200, fill: "backwards" }); } else anima(e, [{ ...v.h, opacity: v.o }, { ...haina(e), opacity: 1 }], { duration: 420 });
        }
        for (const v of vechi.values()) stinge(v, s0);
      }
    }
    taburi.forEach((b, i) => { b.setAttribute("aria-selected", String(i === n)); b.classList.toggle("is-vazut", vazute.has(i) || i === n); });
    acum = n;
    vazute.add(n);
    if (vazute.size === taburi.length) gata(scena);
  }
  /** Piesa care nu mai e în forma nouă se stinge acolo unde era. */
  function stinge({ e, r, pad, raza, o }, s0) {
    e.removeAttribute("data-id");
    e.setAttribute("aria-hidden", "true");
    e.classList.remove("is-lipit", "is-semn"); // altfel ar strânge marginea cuvântului rămas lângă ea
    e.classList.add("lc-umbra");
    Object.assign(e.style, { position: "absolute", boxSizing: "border-box", width: `${r.width}px`, height: `${r.height}px`, padding: pad, borderRadius: raza, whiteSpace: r.height > 48 ? "" : "nowrap", left: `${r.left - s0.left}px`, top: `${r.top - s0.top}px` });
    stage.append(e);
    anima(e, [{ opacity: o }, { opacity: 0 }], { duration: 280, easing: "ease-out", fill: "forwards" }).then(() => e.remove());
  }
  taburi.forEach((b, i) => b.addEventListener("click", () => arata(i)));
  arata(0);
}

/* ---------- sortare: pe rând, fiecare piesă în coșul ei ---------- */
function sortare(scena) {
  const d = dateleScenei(scena), loc = scena.querySelector(".lc-sort__p"), cosuri = [...scena.querySelectorAll(".lc-cos")];
  let rand = amesteca(d.piese.map((p, i) => ({ ...p, i }))), puse = 0, dinPrima = 0, ocupat = false;
  const gresite = new Set(), zona = loc.closest(".lc-sort__z") || loc;
  let piesa = null;

  function urmatoarea() {
    const veche = piesa?.isConnected ? piesa : loc.firstElementChild;
    if (veche) umbra(veche, { loc: zona });
    curge([zona], () => { zona.style.minHeight = ""; loc.textContent = ""; pune1(); }, { taie: false });
  }
  function pune1() {
    piesa = null;
    if (!rand.length) {
      verdict(scena, true, `Toate la locul lor: <b>${dinPrima} din ${d.piese.length}</b> din prima. ${d.final}`);
      const b = el("button", "lc-mic", "↺ Încă o dată");
      b.addEventListener("click", () => { const pline = cosuri.map((c) => c.querySelector(".lc-cos__in")); pline.forEach((x) => umbra(x, { ms: 260 })); curge(pline, () => pline.forEach((x) => { x.textContent = ""; })); rand = amesteca(d.piese.map((p, i) => ({ ...p, i }))); puse = dinPrima = 0; gresite.clear(); verdict(scena, null, ""); starea(scena, `0/${d.piese.length}`); urmatoarea(); });
      loc.append(b);
      apare(b, 200);
      gata(scena);
      return;
    }
    piesa = el("div", "lc-piesa", rand[0].t);
    loc.append(piesa);
    anima(piesa, [{ opacity: 0, transform: "translateY(-12px)" }, { opacity: 1, transform: "none" }], { duration: 440, delay: 80, fill: "backwards" });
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
      const plin = cos.querySelector(".lc-cos__in"), frati = locuri([...plin.children].filter((e) => !e.classList.contains("lc-umbra")));
      const jeton = el("span", "lc-cos__j", x.t);
      zona.style.minHeight = `${zona.offsetHeight}px`; /* locul piesei nu se închide între două piese */
      curge([plin], () => plin.append(jeton), { ms: 600, taie: false });
      aluneca(frati, { ms: 600 });
      umbra(piesa, { ms: 600, loc: scena, spre: jeton.getBoundingClientRect() });
      loc.textContent = "";
      starea(scena, `${puse}/${d.piese.length}`);
      verdict(scena, true, sau(x.d, "Da."));
      salta(cos);
      await anima(jeton, [{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration: 640 });
    } else {
      gresite.add(x.i);
      cos.classList.add("is-nu");
      verdict(scena, false, `Nu aici. ${x.d}`);
      if (piesa.style.transform) await inapoi(piesa); else await scutura(piesa);
      cos.classList.remove("is-nu");
      rand.push(rand.shift());
    }
    ocupat = false;
    urmatoarea();
  }

  /** Piesa lăsată unde nu trebuie se întoarce singură la locul ei. */
  function inapoi(p) {
    const era = p.style.transform;
    p.style.transform = "";
    return anima(p, [{ transform: era || "none" }, { transform: "none" }], { duration: 440, easing: LIN });
  }

  function trage(p) {
    let x0, y0, tras = false;
    const peste = (x, y) => cosuri.findIndex((c) => { const r = c.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top - 12 && y < r.bottom + 12; });
    p.addEventListener("pointerdown", (e) => { if (ocupat) return; const r = p.getBoundingClientRect(); p.getAnimations?.().forEach((a) => a.cancel()); const q = p.getBoundingClientRect(); x0 = e.clientX - r.left + q.left; y0 = e.clientY - r.top + q.top; tras = true; if (Math.abs(r.left - q.left) + Math.abs(r.top - q.top) > 1) p.style.transform = `translate(${r.left - q.left}px,${r.top - q.top}px)`; p.setPointerCapture(e.pointerId); p.classList.add("is-trasa"); });
    p.addEventListener("pointermove", (e) => { if (!tras) return; p.style.transform = `translate(${e.clientX - x0}px,${e.clientY - y0}px) rotate(${(e.clientX - x0) / 40}deg)`; const i = peste(e.clientX, e.clientY); cosuri.forEach((c, j) => c.classList.toggle("is-peste", i === j)); });
    const lasa = (e) => {
      if (!tras) return;
      tras = false;
      p.classList.remove("is-trasa");
      cosuri.forEach((c) => c.classList.remove("is-peste"));
      const i = e.type === "pointerup" ? peste(e.clientX, e.clientY) : -1;
      if (i >= 0) pune(i); else inapoi(p);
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
    legate.forEach((i, k) => {
      const x = a[i].getBoundingClientRect(), y = b[i].getBoundingClientRect();
      const x1 = x.right - r.left, y1 = x.top + x.height / 2 - r.top, x2 = y.left - r.left, y2 = y.top + y.height / 2 - r.top, m = (x1 + x2) / 2;
      let q = svg.children[k];
      if (!q) {
        q = document.createElementNS("http://www.w3.org/2000/svg", "path");
        q.setAttribute("class", `lc-k${(k % 8) + 1}${i === noua ? " is-nou" : ""}`);
        q.setAttribute("pathLength", "1");
        svg.append(q);
      }
      q.setAttribute("d", `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`);
    });
  }
  function apasa(e, fel) {
    if (e.classList.contains("is-legat")) return;
    if (!ales || felAles === fel) { ales?.classList.remove("is-ales"); ales = ales === e ? null : e; felAles = fel; ales?.classList.add("is-ales"); return; }
    ales.classList.remove("is-ales");
    if (ales.dataset.i === e.dataset.i) {
      const i = +e.dataset.i;
      legate.push(i);
      for (const x of [a[i], b[i]]) { x.classList.add("is-legat", `lc-k${((legate.length - 1) % 8) + 1}`); }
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
  const d = dateleScenei(scena), locul = [...scena.querySelectorAll(".lc-ord__s li")], bazin = scena.querySelector(".lc-ord__p");
  let k = 0;
  let am = amesteca([...d.e.keys()]);
  if (am.every((x, i) => x === i)) am = am.reverse();
  am.forEach((i) => {
    const b = el("button", "lc-ord__e", d.e[i].t);
    bazin.append(b);
    b.addEventListener("click", () => {
      if (i !== k) { scutura(b); verdict(scena, false, k ? "Nu încă. Ce urmează imediat?" : "Nu cu acesta se începe."); return; }
      const R = document.createRange();
      R.selectNodeContents(b);
      const r = R.getBoundingClientRect(), loc = locul[k], frati = locuri([...bazin.children].filter((e) => e !== b && !e.classList.contains("lc-umbra")));
      umbra(b);
      curge([loc, bazin], () => {
        loc.innerHTML = `<b>${d.e[i].t}</b>${d.e[i].d ? `<span>${d.e[i].d}</span>` : ""}`;
        loc.classList.add("is-pus");
        b.remove();
        if (k === d.e.length - 1) bazin.style.display = "none";
      }, { ms: 560, taie: false });
      aluneca(frati, { ms: 560 });
      /* textul pleacă de pe buton și se așază pe rândul lui; explicația apare după el */
      const t = loc.querySelector("b");
      R.selectNodeContents(t);
      const q = R.getBoundingClientRect();
      /* dacă pe rând cuvintele se împart altfel decât pe buton, textul nou se limpezește pe drum, peste cel vechi */
      if (Math.abs(r.height - q.height) > 3 || Math.abs(r.width - q.width) > 3) anima(t, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
      anima(t, [{ transform: `translate(${r.left - q.left}px,${r.top - q.top}px)` }, { transform: "none" }], { duration: 560, easing: LIN });
      if (d.e[i].d) apare(loc.lastElementChild, 380);
      starea(scena, `${++k}/${d.e.length}`);
      if (k === d.e.length) { verdict(scena, true, `Ordinea e bună. ${d.final}`); gata(scena); } else verdict(scena, null, "");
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
/** Forma bună rămâne în enunț. Pe un singur rând, variantele se strâng într-un cuvânt, iar restul se apropie
    treptat; pe mai multe rânduri cuvintele ar sări de pe unul pe altul, așa că tot enunțul trece lin în cel nou. */
function pusa(li, g, f) {
  const vechi = [...g.childNodes], r0 = g.getBoundingClientRect(), un = () => li.getBoundingClientRect().height < 58;
  const scrie = (pus) => { g.classList.toggle("is-deschis", !pus); g.classList.toggle("is-pus", pus); if (pus) g.textContent = f; else g.replaceChildren(...vechi); };
  let scurt = un();
  scrie(true);
  scurt &&= un();
  scrie(false);
  if (!scurt) {
    const u = umbra(li, { ms: 260, loc: li.parentElement, haine: false });
    if (u) u.value = [...li.parentElement.children].indexOf(li) + 1; // își păstrează numărul din listă
    curge([li], () => scrie(true), { taie: false });
    anima(li, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 100, fill: "backwards" });
    return;
  }
  umbra(g, { ms: 240, loc: li });
  curge([li], () => scrie(true), { taie: false });
  const cutia = (r) => ({ display: "inline-flex", alignItems: "center", boxSizing: "border-box", verticalAlign: "middle", whiteSpace: "nowrap", lineHeight: 1.5, width: `${r.width}px`, height: `${r.height}px` });
  anima(g, [cutia(r0), cutia(g.getBoundingClientRect())], { duration: 460, easing: LIN });
  anima(g, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: 120, fill: "backwards" });
}
function completeaza(scena) {
  const d = dateleScenei(scena), v = d.g.flat(1).length ? d.g : [], total = v.reduce((a, x) => a + x.length, 0);
  let facute = 0;
  scena.querySelectorAll(".lc-comp li").forEach((li, r) => {
    li.querySelectorAll(".lc-gol").forEach((g, i) => {
      const forme = v[r][i], dupa = g.nextSibling, semn = dupa?.nodeType === 3 && /^[.,;:!?…”»)]+/.exec(dupa.textContent)?.[0];
      if (semn) { /* punctul de după variante nu cade singur pe rândul următor */
        dupa.textContent = dupa.textContent.slice(semn.length);
        const n = el("span", "lc-gol__n");
        g.replaceWith(n);
        n.append(g, semn);
      }
      g.textContent = "";
      g.classList.add("is-deschis");
      amesteca(forme).forEach((f) => {
        const b = el("button", "", "");
        b.textContent = f;
        g.append(b);
        b.addEventListener("click", () => {
          if (f !== forme[0]) { b.classList.add("is-gresit"); b.disabled = true; scutura(b); verdict(scena, false, "Nu această formă. Citește din nou enunțul."); return; }
          pusa(li, g, f);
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
    const x = d.cazuri[c], prima = !loc.childElementCount;
    if (drum.childElementCount) umbra(drum);
    if (!prima) umbra(cazul);
    stinge();
    curge(prima ? [] : [cazul, drum, loc], () => {
      drum.textContent = "";
      cazul.hidden = !x;
      if (x) {
        cazul.innerHTML = `<small>Cazul ${c + 1} din ${d.cazuri.length}</small><p>${x.t}</p>`;
        starea(scena, `${c}/${d.cazuri.length}`);
      }
      nod(d.start);
    });
    if (!prima && x) apare(cazul, 130);
  }
  const deAcum = () => [...loc.children].filter((e) => !e.classList.contains("lc-umbra"));
  const stinge = () => deAcum().forEach((e) => umbra(e)); // înainte de orice mutare, ca umbra să rămână unde era întrebarea
  function nod(id) {
    const n = d.noduri[id];
    deAcum().forEach((e) => e.remove());
    if (n.r) {
      const x = d.cazuri[c];
      loc.append(el("div", "lc-det__r", `<small>Verdict</small><b>${n.r}</b><p>${x?.e || n.d}</p>`));
      const urm = d.cazuri.length ? c + 1 < d.cazuri.length : false;
      if (!urm) { starea(scena, d.cazuri.length ? `${d.cazuri.length}/${d.cazuri.length}` : ""); gata(scena); }
      const b = el("button", "lc-btn", urm ? "Cazul următor ›" : "↺ De la capăt");
      b.addEventListener("click", () => { c = urm ? c + 1 : 0; incepe(); });
      loc.append(b);
      loc.querySelectorAll(":scope > :not(.lc-umbra)").forEach((e, i) => apare(e, 140 + i * 160));
      return;
    }
    const q = el("div", "lc-det__q", `<p>${n.q}</p>`), ajutor = el("p", "lc-det__a");
    n.o.forEach((o) => {
      const b = el("button", "lc-opt", o.t);
      b.addEventListener("click", () => {
        const x = d.cazuri[c], bun = !x || simplu(o.t) === simplu(x.d[pas]);
        if (!bun) { scutura(b); b.classList.add("is-gresit"); if (!ajutor.textContent) { curge([loc], () => { ajutor.innerHTML = n.a || "Mai citește o dată enunțul."; }); apare(ajutor); } return; }
        const pasul = el("li", "", `${n.q} <b>${o.t}</b>`);
        stinge();
        curge([drum, loc], () => { drum.append(pasul); pas++; nod(o.k); });
        apare(pasul, 100);
      });
      q.append(b);
    });
    q.append(ajutor);
    loc.append(q);
    apare(q, 140);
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
  const cutia = scena.querySelector(".lc-axa__d");
  const alege = (i, lin = true) => {
    pct.forEach((p, j) => p.classList.toggle("is-on", i === j));
    if (!note[i].hidden && lin) return;
    const fa = () => note.forEach((n, j) => { n.hidden = i !== j; });
    if (!lin) { fa(); return; }
    note.forEach((n) => { if (!n.hidden) umbra(n); });
    curge([cutia], fa);
    apare(note[i], 130);
  };
  pct.forEach((p, i) => p.addEventListener("click", () => alege(i)));
  alege(Math.max(0, pct.findIndex((p) => p.classList.contains("lc-axa__p--acum"))), false);
}

/* ---------- mașina de cuvinte ---------- */
function masina(scena) {
  const d = dateleScenei(scena), ales = Array(d.n).fill(null), but = [...scena.querySelectorAll("[data-col]")];
  const cuv = scena.querySelector(".lc-mas__cuv"), txt = scena.querySelector(".lc-mas__r p"), raft = scena.querySelector(".lc-mas__g"), total = Object.keys(d.k).length, gasite = new Set();
  const rez = scena.querySelector(".lc-mas__r");
  /** Cuvântul și explicația lui se schimbă împreună. */
  const spune = (c, t, nu = false) => {
    const la_fel = cuv.innerHTML === c && txt.innerHTML === t;
    if (la_fel) return;
    umbra(cuv, { haine: true });
    if (txt.innerHTML !== t) umbra(txt);
    const alt = txt.innerHTML !== t, loc = locuri([txt]);
    curge([rez], () => { rez.classList.toggle("is-nu", nu); cuv.innerHTML = c; txt.innerHTML = t; });
    apare(cuv, 120);
    if (alt) apare(txt, 180);
    else aluneca(loc); // cuvântul a trecut pe încă un rând: indiciul coboară odată cu caseta
  };
  but.forEach((b) => b.addEventListener("click", () => {
    const c = +b.dataset.col;
    ales[c] = b.dataset.v;
    but.filter((x) => +x.dataset.col === c).forEach((x) => { const on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); });
    if (ales.some((x) => x === null)) { spune(ales.map((x) => x ?? "…").join(" + "), "Mai alege o piesă."); return; }
    const k = ales.join("|"), r = d.k[k];
    if (!r) { spune(ales.filter(Boolean).join(" + "), "Combinația aceasta nu merge. Schimbă o piesă.", true); return; }
    spune(r.r, r.d);
    if (!gasite.has(k)) {
      gasite.add(k);
      const nou = el("span", "", r.r), frati = locuri(raft.children);
      curge([raft], () => raft.append(nou));
      aluneca(frati);
      apare(nou, 200);
      starea(scena, `${gasite.size}/${total}`);
      if (gasite.size >= d.prag) gata(scena);
    }
  }));
}

/* ---------- textul literar cu fragmente explicate ---------- */
function literar(scena) {
  const lit = scena.querySelector(".lc-lit"), cutie = scena.querySelector(".lc-lit__n");
  const frag = [...scena.querySelectorAll(".lc-lit__f")], note = [...scena.querySelectorAll("[data-nota]")], filtre = [...scena.querySelectorAll(".lc-lit__k button")];
  frag.forEach((f) => f.addEventListener("click", () => {
    if (f.classList.contains("is-on")) return;
    frag.forEach((x) => x.classList.toggle("is-on", x === f));
    const nota = note.find((n) => n.dataset.nota === f.dataset.n), indiciu = scena.querySelector(".lc-lit__h");
    const arata = () => { indiciu.hidden = true; note.forEach((n) => { n.hidden = n !== nota; }); };
    /* pe telefon, explicația se deschide chiar sub rândul atins, nu peste text */
    const jos = matchMedia("(max-width: 760px)").matches, p = f.closest("p"), acasa = jos ? cutie.previousElementSibling === p : cutie.parentElement === lit;
    if (acasa) {
      if (nota.hidden) { [indiciu, ...note].forEach((n) => { if (!n.hidden) umbra(n); }); curge([cutie], arata); apare(nota, 130); }
      return;
    }
    /* locul vechi se strânge în timp ce sub rândul atins se deschide cel nou */
    const barele = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sticky-top")) || 104) + 34; // meniul de sus și șirul de pași
    const sus = jos && !!(cutie.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING), y0 = p.getBoundingClientRect().top;
    if (sus && cutie.getBoundingClientRect().bottom <= barele) {
      /* explicația veche a rămas deasupra ecranului: se scoate pe nevăzute, iar rândul atins stă pe loc */
      cutie.style.display = "none";
      scrollBy({ top: p.getBoundingClientRect().top - y0, behavior: "instant" });
      curge([cutie], () => { p.after(cutie); cutie.style.display = ""; arata(); });
      apare(nota, 130);
      vazuta(0);
      return;
    }
    const gol = el("div", "lc-lit__n"), s = getComputedStyle(cutie), vechi = [indiciu, ...note].filter((n) => !n.hidden);
    Object.assign(gol.style, { height: `${cutie.offsetHeight}px`, marginTop: s.marginTop, marginBottom: s.marginBottom });
    cutie.after(gol); // după ea, ca nota veche să fie măsurată unde e
    vechi.forEach((n) => umbra(n, { loc: gol, haine: false }));
    cutie.style.display = "none";
    const cat = sus ? ["height", "marginTop", "marginBottom"].reduce((t, x) => t + parseFloat(gol.style[x]), 0) : 0;
    curge([gol, cutie], () => {
      gol.style.display = "none";
      if (jos) p.after(cutie); else lit.append(cutie);
      cutie.style.display = "";
      arata();
    });
    setTimeout(() => gol.remove(), 600);
    apare(nota, 130);
    if (jos) vazuta(cat);
    /** Aduce pe ecran explicația nouă, fără să ascundă rândul atins; `minus` = cât mai urcă ea după ce se strânge cea veche. */
    function vazuta(minus) {
      const n = nota.getBoundingClientRect(), t = f.getClientRects()[0] || f.getBoundingClientRect();
      const y = Math.min(Math.max(0, n.bottom - minus - innerHeight + 16), t.top - minus - barele - 6);
      if (Math.abs(y) > 2) scrollBy({ top: y, behavior: miscare() ? "smooth" : "auto" });
    }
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
    umbra(b);
    curge([c], () => { c.classList.add("is-dezlegata"); b.remove(); });
    apare(c.querySelector(".lc-capc__este"), 160);
  }));
}
function tabel(scena) {
  const b = scena.querySelector("[data-ascunde]");
  if (!b) return;
  const cel = [...scena.querySelectorAll("tbody [data-asc]")];
  let ascuns = false;
  /* cele două nume ale butonului stau în același loc, ca să nu-și schimbe mărimea */
  b.textContent = "";
  const nume = ["🙈 Ascunde și încearcă din memorie", "👁️ Arată tot"].map((t) => { const e = el("span", "", t); b.append(e); return e; });
  const scrie = () => nume.forEach((e, i) => { e.classList.toggle("is-stins", ascuns !== !!i); if (ascuns !== !!i) e.setAttribute("aria-hidden", "true"); else e.removeAttribute("aria-hidden"); });
  scrie();
  b.addEventListener("click", () => {
    ascuns = !ascuns;
    scrie();
    cel.forEach((c) => c.classList.toggle("is-ascuns", ascuns));
  });
  cel.forEach((c) => c.addEventListener("click", () => c.classList.remove("is-ascuns")));
}
function arbore(scena) {
  /* o singură frunză deschisă pe ramură, ca arborele să rămână ușor de cuprins */
  scena.querySelectorAll(".lc-arb__ram").forEach((r) => r.addEventListener("toggle", (e) => { if (e.target.open && !e.target.classList.contains("is-inchide")) r.querySelectorAll("details[open]").forEach((x) => { if (x !== e.target) pliaza(x, false); }); }, true));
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
