// =========================================================
// Pagina „Despre”: trei lucruri mici, fiecare fără să strice pagina dacă lipsește.
//   1. LINIA de pix: pornește de sub logo, trece pe lângă fiecare secțiune ([data-linie] spune pe ce parte)
//      și se trage atât cât ai derulat; la capăt desenează zâmbetul din „O”. Ce s-a tras rămâne tras.
//   2. LOGOUL mare se desenează o dată, când se arată pagina.
//   3. ÎNTREBAREA de probă: răspunzi, afli pe loc și de ce.
// Cine a cerut mai puțină mișcare găsește linia trasă toată și logoul întreg.
// =========================================================
const pagina = document.querySelector(".dsp");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const deschis = new Promise((gata) => (document.documentElement.classList.contains("se-deschide")
  ? addEventListener("atelier:deschis", gata, { once: true }) : gata()));

// ---------- 1. linia ----------

const LANGA = 44;     // cât stă linia în afara textului, când are loc
const MARGINE = 8;    // cel mai aproape de marginea ecranului
const PRIVIRE = 0.62; // vârful pixului stă cam aici pe ecran, cât derulezi
const VITEZA = 2600;  // px pe secundă, cel mult: pe trecerile dintr-o parte în alta nu fulgeră

function linia() {
  const svg = pagina.querySelector(".dsp-linie");
  const pix = pagina.querySelector(".dsp-pix");
  const o = document.getElementById("dsp-o");
  let bucati = [], total = 0, acum = 0, pana = 0, cadru = 0, ultima = 0, inceput = 0;

  /** Drumul, din pozițiile de acum: treceri în golurile dintre secțiuni, iar pe lângă ele un urcuș ușor tremurat. */
  function drumul() {
    const cadrul = pagina.getBoundingClientRect(), stil = getComputedStyle(pagina);
    const loc = (e) => { const r = e.getBoundingClientRect(); return { sus: r.top - cadrul.top, jos: r.bottom - cadrul.top, x: (r.left + r.right) / 2 - cadrul.left }; };
    const parte = {
      stanga: Math.max(MARGINE - cadrul.left, parseFloat(stil.paddingLeft) - LANGA),
      dreapta: Math.min(document.documentElement.clientWidth - MARGINE - cadrul.left, cadrul.width - parseFloat(stil.paddingRight) + LANGA),
    };
    const drumuri = [];
    const logo = loc(document.getElementById("logo-despre"));
    let x = logo.x - 6, y = logo.jos + 24;
    inceput = y;
    const trece = (x2, y2) => { const r = (y2 - y) * 0.85; drumuri.push(`M${x} ${y}C${x} ${y + r} ${x2} ${y2 - r} ${x2} ${y2}`); x = x2; y = y2; }; // colțuri rotunde
    for (const e of pagina.querySelectorAll("[data-linie]")) {
      const s = loc(e);
      trece(parte[e.dataset.linie], s.sus);
      const cate = Math.max(1, Math.round((s.jos - s.sus) / 240)), pas = (s.jos - s.sus) / cate;
      const amp = Math.min(7, Math.abs(cadrul.left) + 2);
      let d = `M${x} ${y}`;
      for (let i = 0; i < cate; i += 1) { d += `C${x + amp} ${y + pas / 3} ${x - amp} ${y + (pas * 2) / 3} ${x} ${y + pas}`; y += pas; }
      drumuri.push(d);
    }
    const capat = loc(o);
    trece(capat.x, capat.sus + 8);
    return drumuri;
  }

  function aseaza() {
    const drumuri = drumul();
    svg.replaceChildren(...drumuri.map((d) => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      p.style.visibility = "hidden";
      return p;
    }));
    total = 0;
    bucati = [...svg.children].map((p) => {
      const lung = p.getTotalLength(), b = { p, lung, de: total, y: [], stare: "nimic" };
      for (let i = 0; i <= 40; i += 1) b.y.push(p.getPointAtLength((lung * i) / 40).y);
      total += lung;
      return b;
    });
    acum = panaLa(pana);
    deseneaza();
  }

  /** Cât din linie se află deasupra înălțimii `y` (linia coboară mereu, deci răspunsul e unul singur). */
  function panaLa(y) {
    let l = 0;
    for (const b of bucati) {
      if (y >= b.y[40]) { l = b.de + b.lung; continue; }
      const i = b.y.findIndex((v) => v > y);
      if (i > 0) l = b.de + (b.lung * (i - 1 + (y - b.y[i - 1]) / (b.y[i] - b.y[i - 1]))) / 40;
      break;
    }
    return l;
  }

  function deseneaza() {
    for (const b of bucati) {
      const cat = Math.max(0, Math.min(b.lung, acum - b.de));
      const stare = cat === 0 ? "nimic" : cat === b.lung ? "toata" : "acum";
      if (stare !== b.stare) {
        b.stare = stare;
        b.p.style.visibility = stare === "nimic" ? "hidden" : "";
        b.p.style.strokeDasharray = stare === "toata" ? "" : `${b.lung} ${b.lung + 10}`;
        if (stare === "toata") b.p.style.strokeDashoffset = "";
      }
      if (stare === "acum") b.p.style.strokeDashoffset = b.lung - cat;
      if (cat > 0 || b === bucati[0]) { const v = b.p.getPointAtLength(cat); pix.style.transform = `translate(${v.x}px, ${v.y}px)`; }
      if (stare !== "toata") break;
    }
    if (total && acum >= total - 1) { o.classList.add("e-gata"); pix.style.visibility = "hidden"; }
  }

  function pas(t) {
    const dt = Math.min(0.05, (t - ultima) / 1000 || 0.016), tinta = panaLa(pana), rest = tinta - acum;
    ultima = t;
    acum = rest < 0.6 ? Math.max(acum, tinta) : acum + Math.min(rest, Math.max(0.5, Math.min(rest * 5, VITEZA) * dt));
    deseneaza();
    cadru = acum < tinta ? requestAnimationFrame(pas) : 0;
  }

  function priveste() {
    const y = innerHeight * PRIVIRE - pagina.getBoundingClientRect().top;
    const laCapat = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 4; // pe un ecran foarte înalt, „O”-ul nu urcă până la PRIVIRE
    pana = Math.max(pana, calm.matches || laCapat ? Infinity : Math.max(y, inceput + 22)); // la deschidere, o trăsătură scurtă: de aici pornește
    if (!cadru) { ultima = 0; cadru = requestAnimationFrame(pas); }
  }

  pagina.classList.add("are-linie");
  pana = calm.matches ? Infinity : 0;
  new ResizeObserver(aseaza).observe(pagina);
  deschis.then(() => { priveste(); addEventListener("scroll", priveste, { passive: true }); });
}

// ---------- 2. logoul ----------

async function logoul() {
  if (calm.matches) return;
  const i = new Image(400, 400);
  i.alt = "Atelierul LRO: exerciții, explicăm, învățăm";
  i.src = "/assets/logo/logo-mare-animat.avif";
  const tarziu = new Promise((_, nu) => setTimeout(nu, 6000));
  await Promise.race([Promise.all([i.decode(), deschis]), tarziu]);
  const loc = document.getElementById("logo-despre"), intreg = [...loc.childNodes];
  loc.replaceChildren(i);
  setTimeout(() => loc.replaceChildren(...intreg), 5500); // desenul ține 4,2 secunde și se oprește pe logoul întreg; fișierul l-ar relua după un minut
}

// ---------- 3. întrebarea ----------

function intrebarea() {
  const variante = document.getElementById("dsp-variante"), gol = document.getElementById("dsp-gol"), raspuns = document.getElementById("dsp-raspuns");
  const DE_CE = "După „mi-ar” stă infinitivul: a plăcea, deci „mi-ar plăcea”.";
  variante.addEventListener("click", (ev) => {
    const ales = ev.target.closest("button");
    if (!ales || ales.getAttribute("aria-disabled") === "true") return;
    const bun = ales.dataset.v === "plăcea";
    for (const b of variante.children) {
      b.setAttribute("aria-disabled", "true");
      if (b.dataset.v === "plăcea") b.classList.add("e-corect");
      else if (b === ales) b.classList.add("e-gresit");
    }
    gol.textContent = "plăcea";
    raspuns.textContent = bun
      ? `Corect. ${DE_CE} Răspunzi, afli pe loc, înțelegi de ce.`
      : `Prima ta așchie. ${DE_CE} Greșești, afli pe loc, înțelegi de ce.`;
  });
}

for (const f of [intrebarea, linia, logoul]) {
  try { Promise.resolve(f()).catch(() => {}); } catch (e) { console.warn("despre:", e); }
}
