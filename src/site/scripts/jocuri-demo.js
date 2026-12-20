// =========================================================
// DEMONSTRAȚIILE din cartonașele de la „Jocuri”: fiecare joc se joacă singur, în mic, ca să
// se vadă dintr-o privire ce faci acolo.
//
//   flashgame  bateria se încarcă la fiecare răspuns: grilă, completare, intrusul tăiat;
//   verbgame   verbul vine de la orizont, alegi poarta, iar drumul pleacă spre timpul lui;
//   puzzle     piesele din tavă se trag una câte una la locul lor, până iese imaginea.
//
// Se mișcă numai cât se văd pe ecran. Cine a cerut mai puțină mișcare vede un cadru nemișcat.
// Pentru cititoarele de ecran nu există (aria-hidden): ce spun e scris și în cartonaș.
// Stilurile: jocuri.css (.dmf, .dmv, .dmp).
// =========================================================
import { faOrizontul } from "./joc-orizont.js";
import { esc, calm, amesteca, drumDeFulger } from "./joc-comun.js";
import { taie, drum } from "./puzzle-piese.js";
import { scena } from "./puzzle-scena.js";

const OPRIT = Symbol("oprit");
const MANA = `<svg class="dm__mana" viewBox="0 0 24 30"><path d="M3 2v21l5.6-5 3.9 9 4.2-1.8-3.9-8.8 7.7-.6z" fill="#fff" stroke="#1a1033" stroke-width="2.2" stroke-linejoin="round"/></svg>`;

/* Joacă `pasii` la nesfârșit, cât se vede pe ecran. Întoarce oprirea. */
function bucla(el, pasii, peEcran = () => {}) {
  let viu = true, seVede = false, trezeste = () => {};
  const io = new IntersectionObserver(([x]) => { seVede = x.isIntersecting; peEcran(seVede); if (seVede) trezeste(); }, { threshold: 0.2 });
  io.observe(el);
  const stai = async (ms) => {
    await new Promise((gata) => setTimeout(gata, ms));
    while (viu && (!seVede || document.hidden)) await new Promise((gata) => { trezeste = gata; setTimeout(gata, 1500); });
    if (!viu) throw OPRIT;
  };
  (async () => {
    try { await stai(0); for (;;) await pasii(stai); } catch (e) { if (e !== OPRIT) throw e; }
  })();
  return () => { viu = false; trezeste(); io.disconnect(); };
}

/* Pornește din nou o animație CSS legată de o clasă. */
function dinNou(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

/* Mijlocul unui element, față de cutia demonstrației. */
function mijlocul(el, cutie) {
  const a = el.getBoundingClientRect(), b = cutie.getBoundingClientRect(), k = cutie.offsetWidth / (b.width || 1); // cartonașul e puțin rotit
  return [(a.left + a.width / 2 - b.left) * k, (a.top + a.height / 2 - b.top) * k];
}

async function apasa(stai, mana, pe, cutie) {
  const [x, y] = mijlocul(pe, cutie);
  mana.style.setProperty("--mx", `${x}px`);
  mana.style.setProperty("--my", `${y}px`);
  mana.classList.add("e");
  await stai(680);
  mana.classList.add("apasa");
  pe.classList.add("apasat");
  await stai(150);
  mana.classList.remove("apasa");
  setTimeout(() => mana.classList.remove("e"), 900);
}

// ---------- FlashGame ----------

const FLASH = [
  { fel: "Grilă", f: "#8fe6fb", q: "Care e sinonimul lui „vesel”?", ops: ["trist", "voios", "obosit", "înalt"], bun: 1, bum: "ZAP!" },
  { fel: "Completare", f: "#ff9dbd", q: "Într-un text narativ, întâmplările le povestește ___.", scrie: "naratorul", bum: "BUM!" },
  { fel: "Intrusul", f: "#ffe873", q: "Trei sunt moduri personale. Care nu e?", ops: ["indicativ", "conjunctiv", "gerunziu", "imperativ"], bun: 2, taie: true, bum: "HAȚ!" },
];

function demoFlash(loc) {
  loc.innerHTML = `<div class="dmf">
      <div class="dmf__bat">${"<i></i>".repeat(10)}</div>
      <div class="dmf__foaie"><span class="dmf__fel"></span><p class="dmf__q"></p><div class="dmf__ops"></div></div>
      <svg class="dmf__fulger"><path/><path/><path/></svg>
      <b class="dmf__bum"></b>${MANA}
    </div>`;
  const d = loc.firstChild, $ = (s) => d.querySelector(s);
  const celule = [...d.querySelectorAll(".dmf__bat i")], foaie = $(".dmf__foaie"), ops = $(".dmf__ops"), mana = $(".dm__mana"), bum = $(".dmf__bum");
  let pline = 6;
  const arata = (x) => {
    foaie.style.setProperty("--f", x.f);
    $(".dmf__fel").textContent = x.fel;
    $(".dmf__q").innerHTML = esc(x.q).replace("___", "<u></u>");
    ops.className = "dmf__ops";
    ops.classList.toggle("dmf__litere", !x.ops);
    ops.innerHTML = (x.ops || ["ă", "â", "î", "ș", "ț"]).map((o, i) => `<span style="--i:${i}" data-t="${esc(o)}">${esc(o)}</span>`).join("");
  };
  const umple = () => celule.forEach((c, i) => c.classList.toggle("on", i < pline));
  arata(FLASH[0]); umple();
  if (calm()) {
    ops.classList.add("ales"); ops.children[1].classList.add("bun");
    mana.remove();
    return () => {};
  }
  const fulgera = (x0, y0, x1, y1) => {
    const drum = drumDeFulger(x0, y0, x1, y1);
    d.querySelectorAll(".dmf__fulger path").forEach((p) => p.setAttribute("d", drum));
    dinNou($(".dmf__fulger"), "da");
  };
  return bucla(d, async (stai) => {
    for (const x of FLASH) {
      arata(x);
      dinNou(foaie, "vine"); ops.classList.add("vine");
      await stai(x.ops ? 1300 : 900);
      let tinta;
      if (x.ops) {
        tinta = ops.children[x.bun];
        await apasa(stai, mana, tinta, d);
        ops.classList.remove("vine"); ops.classList.add("ales");
        tinta.classList.remove("apasat"); tinta.classList.add(x.taie ? "taiat" : "bun", "bun");
        if (x.taie) tinta.classList.add("bun");
      } else {
        tinta = $(".dmf__q u");
        for (let i = 1; i <= x.scrie.length; i++) { tinta.textContent = x.scrie.slice(0, i); await stai(105); }
        await stai(250);
        tinta.classList.add("bun");
      }
      const [tx, ty] = mijlocul(tinta, d), celula = celule[pline];
      fulgera(tx + 30, -14, tx, ty);
      bum.textContent = x.bum;
      bum.style.setProperty("--x", `${Math.min(d.offsetWidth - 64, Math.max(110, tx + 66))}px`);
      bum.style.setProperty("--y", `${Math.max(44, ty - 34)}px`);
      dinNou(bum, "da");
      await stai(420);
      fulgera(tx, ty, ...mijlocul(celula, d));
      pline += 1; umple(); dinNou(celula, "vine");
      await stai(1500);
      if (pline === 10) {
        dinNou($(".dmf__bat"), "plina");
        bum.textContent = "100!";
        bum.style.setProperty("--x", "58%"); bum.style.setProperty("--y", "50%");
        dinNou(bum, "da");
        await stai(1700);
        $(".dmf__bat").classList.remove("plina");
        pline = 1; umple();
        await stai(400);
      }
    }
  });
}

// ---------- VerbGame ----------

const VERB = [
  { verb: "<span>noi</span> <b>cântaserăm</b>", porti: ["perfect simplu", "imperfect", "mai-mult-ca-perfect", "viitor"], bun: 2, lume: "trecut", viteza: -2.4, spune: "înapoi în trecut" },
  { verb: "<span>tu</span> <b>vei pleca</b>", porti: ["prezent", "viitor", "viitor anterior", "imperfect"], bun: 1, lume: "viitor", viteza: 3, spune: "puncte ×2" },
  { verb: "★ <b>conjunctiv, prezent</b>", porti: ["ei scriu", "ei ar scrie", "ei vor scrie", "ei să scrie"], bun: 3, cer: "aur", lume: "poate", viteza: 1.2, spune: "verbul de aur" },
];

function demoVerb(loc) {
  loc.innerHTML = `<div class="dmv"><canvas></canvas>
      <div class="dmv__sus"><p class="dmv__verb"></p><div class="dmv__porti"></div><b class="dmv__lume"></b></div>${MANA}</div>`;
  const d = loc.firstChild, $ = (s) => d.querySelector(s);
  const cer = faOrizontul($("canvas"), { liniste: calm(), orizont: (h) => h * 0.52, soare: 0.36 });
  const verb = $(".dmv__verb"), porti = $(".dmv__porti"), lume = $(".dmv__lume"), mana = $(".dm__mana");
  const arata = (x) => {
    verb.innerHTML = x.verb;
    porti.className = "dmv__porti";
    porti.innerHTML = x.porti.map((p, i) => `<span style="--i:${i}">${esc(p)}</span>`).join("");
  };
  arata(VERB[0]);
  if (calm()) {
    porti.classList.add("ales"); porti.children[2].classList.add("bun");
    mana.remove();
    return () => cer.opreste();
  }
  const opreste = bucla(d, async (stai) => {
    for (const x of VERB) {
      arata(x);
      cer.tema(x.cer || "apus"); cer.mergi(3.4, 420);
      dinNou(verb, "vine"); porti.classList.add("vine");
      await stai(1500);
      const poarta = porti.children[x.bun];
      await apasa(stai, mana, poarta, d);
      porti.classList.remove("vine"); porti.classList.add("ales"); poarta.classList.add("bun");
      cer.tema(x.lume); cer.mergi(x.viteza, 2000);
      lume.textContent = x.spune;
      dinNou(lume, "da");
      await stai(2300);
    }
  }, (da) => cer.doarme(!da));
  return () => { opreste(); cer.opreste(); };
}

// ---------- Puzzle ----------

const IN_TAVA = [[1300, 130, -10], [1300, 400, 7], [1300, 670, -5]]; // mijlocul și înclinarea, pe planșa de 1000 pe 800

function demoPuzzle(loc) {
  let viu = true, opreste = () => {};
  scena().then(({ harta }) => { if (viu) opreste = masaMica(loc, harta.toDataURL("image/jpeg", 0.88)); }).catch(() => {});
  return () => { viu = false; opreste(); };
}

function masaMica(loc, poza) {
  const t = taie({ coloane: 5, randuri: 4, raport: 0.8, samanta: 5 });
  loc.innerHTML = `<div class="dmp"><svg viewBox="-36 -36 1556 872">
      <defs><pattern id="dmp-p" patternUnits="userSpaceOnUse" width="1000" height="800"><image href="${poza}" width="1000" height="800"/></pattern>
        <clipPath id="dmp-c"><path d="M0 0h1000v800H0z"/></clipPath></defs>
      <rect class="dmp__rama" x="-30" y="-30" width="1060" height="860" rx="20"/><rect class="dmp__fund" width="1000" height="800"/>
      <g class="dmp__sant">${t.muchii.map((m) => `<path d="${drum(m)}"/>`).join("")}</g>
      <rect class="dmp__tava" x="1100" y="-24" width="400" height="848" rx="26"/>
      ${t.piese.map((p) => { const d = drum(p.contur, true); return `<g class="dmp__p"><path d="${d}" fill="url(#dmp-p)"/><path d="${d}"/></g>`; }).join("")}
      <path class="dmp__unda"/><g clip-path="url(#dmp-c)"><rect class="dmp__dunga" y="-20" width="130" height="840"/></g>
    </svg>${MANA}</div>`;
  const d = loc.firstChild, svg = d.firstChild, mana = d.querySelector(".dm__mana"), unda = d.querySelector(".dmp__unda"), P = [...d.querySelectorAll(".dmp__p")];
  const muta = (i, x, y, r) => { const p = t.piese[i]; P[i].style.cssText = x == null ? "" : `--x:${x - p.cx * 1000}px;--y:${y - p.cy * 1000}px;--r:${r}deg`; };
  const inTava = (i, loc) => { P[i].classList.add("afara"); svg.insertBefore(P[i], unda); muta(i, ...IN_TAVA[loc]); };
  // Un ochi de puzzle care arată și ce iese, și ce lipsește.
  const afara = (cate) => amesteca(t.piese.map((p) => p.i)).slice(0, cate);
  if (calm()) {
    afara(3).forEach(inTava);
    mana.remove();
    return () => {};
  }
  let lipsa = afara(6);
  const desfa = () => lipsa.forEach((i, k) => { if (k < 3) inTava(i, k); else { P[i].classList.add("afara", "ascunsa"); muta(i, 1300, -60, 0); } });
  desfa();
  return bucla(d, async (stai) => {
    await stai(900);
    for (let k = 0; k < lipsa.length; k++) {
      const i = lipsa[k], g = P[i], urmatoarea = lipsa[k + 3];
      await apasa(stai, mana, g, d);
      // Mâna și piesa merg deodată, cu același pas.
      g.classList.add("luata"); mana.classList.add("e");
      const a = svg.getBoundingClientRect(), b = d.getBoundingClientRect(), scara = (a.width / 1556) * (d.offsetWidth / b.width);
      mana.style.setProperty("--mx", `${(a.left - b.left) * (d.offsetWidth / b.width) + (t.piese[i].cx * 1000 + 36) * scara}px`);
      mana.style.setProperty("--my", `${(a.top - b.top) * (d.offsetWidth / b.width) + (t.piese[i].cy * 1000 + 36) * scara}px`);
      muta(i);
      await stai(640);
      g.classList.remove("luata", "afara", "apasat");
      unda.setAttribute("d", drum(t.piese[i].contur, true));
      dinNou(unda, "da");
      if (urmatoarea != null) { const n = P[urmatoarea]; void n.getBoundingClientRect(); n.classList.remove("ascunsa"); inTava(urmatoarea, k % 3); }
      await stai(760);
    }
    mana.classList.remove("e");
    dinNou(d.querySelector(".dmp__dunga"), "da");
    await stai(2600);
    lipsa = afara(6);
    desfa();
    await stai(500);
  });
}

const DEMO = { flashgame: demoFlash, verbgame: demoVerb, puzzle: demoPuzzle };

/** Pornește demonstrația jocului în `loc`. Întoarce oprirea ei. */
export const pornesteDemo = (cheie, loc) => DEMO[cheie]?.(loc) || (() => {});
