// =========================================================
// Caruselul de la capătul lecției: 10 niveluri a câte 10 întrebări, tot mai grele.
//
// O rundă = un nivel. Întrebarea greșită se explică pe loc și se întoarce la coada rundei, deci nivelul
// se închide abia când toate cele zece au fost înțelese; stelele țin minte câte au ieșit din prima.
// La capăt: „Level 1 = rezolvat! Continuă cu Level 2!”.
//
// După răspuns, întrebarea următoare vine singură: explicația stă cât se citește (mai mult la greșeală).
// „Mai departe” sare peste așteptare, iar „Mai citesc” o oprește.
//
// Întrebările vin din `intrebari.json`, lângă pagina lecției: câte un pachet comprimat pe nivel, ca
// răspunsurile să nu stea scrise la vedere în depozitul public.
// =========================================================
import { isAdmin, isLoggedIn } from "../../../shared/scripts/session.js";
import { currentLessonSlug } from "../../../shared/scripts/lessons-index.js";
import { niveleleMele, salveazaNivelul } from "../../../shared/scripts/lesson-levels-repo.js";
import { amesteca, anima, apare, confetti, curge, el, LIN, miscare, pastreaza, salta, scutura, stare } from "./comun.js";
import { cuvinteDeAtins } from "./scene.js";

const LITERE = ["A", "B", "C", "D"];
/** Cât stă explicația pe ecran (ms), după lungimea ei: scurt la răspuns bun, destul de citit la greșeală. */
const asteptare = (semne, bun) => (bun ? Math.min(7000, Math.max(3000, 1500 + semne * 32)) : Math.min(14000, Math.max(6000, 3000 + semne * 60)));
const stele = (n) => (n >= 9 ? 3 : n >= 7 ? 2 : 1);

async function desfa(b64) {
  const octeti = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const curent = new Blob([octeti]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return JSON.parse(await new Response(curent).text());
}

export async function pornesteCaruselul(sectiune) {
  const loc = sectiune.querySelector(".lc-q");
  let pachet;
  try {
    const r = await fetch(sectiune.dataset.intrebari);
    if (!r.ok) throw new Error(r.status);
    pachet = await r.json();
  } catch {
    loc.innerHTML = '<p class="lc-q__asteapta">Întrebările n-au putut fi aduse. Verifică internetul și reîncarcă pagina.</p>';
    return;
  }
  const N = pachet.niveluri, gata = {};
  loc.innerHTML = `
    <ol class="lc-q__harta">${N.map((n, i) => `<li><button type="button" data-nivel="${i + 1}"><b>${i + 1}</b><i aria-hidden="true"></i><span>${n.nume}</span></button></li>`).join("")}</ol>
    <div class="lc-q__cap"><p><b></b><span></span></p><ol class="lc-q__puncte" aria-hidden="true"></ol></div>
    <div class="lc-q__scena" aria-live="polite"></div>`;
  const harta = [...loc.querySelectorAll("[data-nivel]")], scena = loc.querySelector(".lc-q__scena"), puncte = loc.querySelector(".lc-q__puncte");
  const numele = loc.querySelector(".lc-q__cap b"), desc = loc.querySelector(".lc-q__cap span");

  Object.assign(gata, stare().niveluri || {});
  const deschis = (n) => n === 1 || gata[n - 1] != null || gata[n] != null || isAdmin();
  const primulNefacut = () => { for (let n = 1; n <= N.length; n++) if (gata[n] == null) return n; return N.length; };

  function deseneazaHarta(curent) {
    harta.forEach((b, i) => {
      const n = i + 1;
      b.disabled = !deschis(n);
      b.classList.toggle("is-on", n === curent);
      b.classList.toggle("is-facut", gata[n] != null);
      b.querySelector("i").textContent = gata[n] != null ? "★".repeat(stele(gata[n])) : "";
      b.setAttribute("aria-label", `Level ${n}: ${N[i].nume}${gata[n] != null ? `, rezolvat, ${gata[n]} din 10 din prima` : deschis(n) ? "" : ", încă încuiat"}`);
    });
    document.dispatchEvent(new CustomEvent("lc:niveluri", { detail: Object.keys(gata).length }));
  }

  let nivel = 1, coada = [], dinPrima = 0, card = null, raspuns = false, jeton = 0;

  async function incepe(n, cuAtentie = true) {
    const j = ++jeton;
    nivel = n;
    const q = await desfa(N[n - 1].d);
    if (j !== jeton) return;
    coada = amesteca(q.map((x, i) => ({ ...x, i, prima: true })));
    dinPrima = 0;
    puncte.innerHTML = q.map(() => "<li></li>").join("");
    coada.forEach((x, i) => { x.punct = puncte.children[i]; });
    numele.textContent = `Level ${n}`;
    desc.textContent = N[n - 1].nume;
    deseneazaHarta(n);
    arata(cuAtentie);
  }

  function schimba(nou, cuAtentie) {
    const vechi = card;
    card = nou;
    if (!vechi) scena.append(nou);
    else {
      vechi.inert = true;
      curge([scena], () => { vechi.classList.add("is-pleaca"); scena.append(nou); }, { ms: 520, taie: false });
      anima(vechi, [{ transform: "none", opacity: 1 }, { opacity: 0, offset: 0.75 }, { transform: "translateX(-45%) rotate(-2deg)", opacity: 0 }], { duration: 460, easing: LIN, fill: "forwards" }).then(() => vechi.remove());
      anima(nou, [{ transform: "translateX(45%) rotate(2deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 580, delay: miscare() ? 140 : 0, easing: "cubic-bezier(.25,.4,.2,1)", fill: "backwards" });
    }
    if (!cuAtentie) return;
    const sus = loc.querySelector(".lc-q__cap").getBoundingClientRect().top;
    if (sus < 90 || nou.getBoundingClientRect().bottom > innerHeight) loc.querySelector(".lc-q__cap").scrollIntoView({ behavior: miscare() ? "smooth" : "auto", block: "start" });
    nou.focus({ preventScroll: true });
  }

  function arata(cuAtentie = true) {
    if (!coada.length) { final(); return; }
    const x = coada[0];
    raspuns = false;
    const rezolvate = 10 - new Set(coada.map((c) => c.i)).size;
    const c = el("article", "lc-q__card");
    c.tabIndex = -1;
    c.innerHTML = `<p class="lc-q__nr">${x.prima ? `Întrebarea ${rezolvate + 1} din 10` : "A revenit: acum o știi"}</p><h3>${x.q}</h3><div class="lc-q__v"></div><div class="lc-q__e" hidden></div>`;
    [...puncte.children].forEach((p) => p.classList.toggle("is-on", p === x.punct));
    const v = c.querySelector(".lc-q__v");
    if (x.f === "at") {
      v.classList.add("lc-q__v--at");
      const { cutie, bune, toate } = cuvinteDeAtins([x.t]);
      v.append(cutie);
      let gasite = 0;
      toate.forEach((b) => b.addEventListener("click", () => {
        if (raspuns || b.classList.contains("is-bun")) return;
        if (bune.includes(b)) { b.classList.add("is-bun"); salta(b); if (++gasite === bune.length) dupa(c, x, true); return; }
        b.classList.add("is-gresit");
        scutura(b);
        bune.forEach((y) => y.classList.add("is-bun"));
        dupa(c, x, false);
      }));
      if (bune.length > 1) c.querySelector("h3").insertAdjacentHTML("beforeend", ` <small>(${bune.length} de găsit)</small>`);
    } else {
      const lista = x.f === "af" ? [["Adevărat", x.c === 1], ["Fals", x.c === 0]] : amesteca(x.v.map((t, i) => [t, i === x.c]));
      if (x.f === "af") v.classList.add("lc-q__v--af");
      lista.forEach(([t, bun], i) => {
        const b = el("button", "lc-q__o", `<i aria-hidden="true">${x.f === "af" ? (i ? "✗" : "✓") : LITERE[i]}</i><span>${t}</span>`);
        b.dataset.bun = bun ? 1 : 0;
        b.addEventListener("click", () => {
          if (raspuns) return;
          v.querySelectorAll("button").forEach((y) => { y.classList.add(y.dataset.bun === "1" ? "is-bun" : y === b ? "is-gresit" : "is-stins"); y.setAttribute("aria-disabled", "true"); });
          if (bun) salta(b); else scutura(b);
          dupa(c, x, bun);
        });
        v.append(b);
      });
    }
    schimba(c, cuAtentie);
  }

  function dupa(c, x, bun) {
    raspuns = true;
    coada.shift();
    if (bun) {
      if (x.prima) dinPrima++;
      x.punct.className = x.prima ? "is-bun" : "is-invatat";
    } else {
      x.punct.className = "is-gresit";
      coada.push({ ...x, prima: false });
    }
    const e = c.querySelector(".lc-q__e");
    curge([scena], () => explica(e, c, x, bun));
    apare(e, 80);
    const jos = e.getBoundingClientRect().bottom + 16 - innerHeight;
    if (jos > 0) scrollBy({ top: jos, behavior: miscare() ? "smooth" : "auto" });
  }

  function explica(e, c, x, bun) {
    e.hidden = false;
    e.className = `lc-q__e ${bun ? "is-bun" : "is-gresit"}`;
    e.innerHTML = `<div><b>${bun ? "Corect!" : "Nu încă."}</b> <span>${x.e}</span>${bun ? "" : "<small>Întrebarea se întoarce la sfârșitul rundei.</small>"}</div>`;
    const b = el("button", "lc-btn lc-q__mai", `<i aria-hidden="true"></i><span>${coada.length ? "Mai departe" : "Vezi rezultatul"} ›</span>`);
    const stai = el("button", "lc-q__stai", "⏸ Mai citesc");
    const butoane = el("div", "lc-q__bb");
    butoane.append(stai, b);
    e.append(butoane);
    singur(c, b, stai, asteptare(e.querySelector("span").textContent.length, bun));
    b.focus({ preventScroll: true });
  }

  /** Trece singur la întrebarea următoare. Nu pleacă de sub ochi: cât pagina e ascunsă ori elevul s-a întors la teorie, așteaptă. */
  function singur(c, b, stai, ms) {
    const j = jeton;
    let ceas = 0;
    const alMeu = () => card === c && j === jeton;
    const inainte = () => { clearTimeout(ceas); if (alMeu()) arata(); };
    const incearca = () => {
      if (!alMeu()) return;
      const r = c.getBoundingClientRect();
      if (document.hidden || r.bottom < 80 || r.top > innerHeight - 80) { ceas = setTimeout(incearca, 700); return; }
      inainte();
    };
    ceas = setTimeout(incearca, ms);
    const bara = miscare() && b.firstElementChild.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: ms, fill: "forwards" });
    stai.addEventListener("click", () => { clearTimeout(ceas); if (bara) bara.cancel(); stai.remove(); b.focus({ preventScroll: true }); });
    b.addEventListener("click", inainte);
  }

  function final() {
    gata[nivel] = Math.max(dinPrima, gata[nivel] ?? 0);
    pastreaza({ niveluri: { ...gata } });
    if (isLoggedIn() && !isAdmin()) salveazaNivelul(currentLessonSlug(), nivel, dinPrima);
    const ultimul = nivel === N.length, s = stele(dinPrima);
    const c = el("article", "lc-q__card lc-q__card--final");
    c.tabIndex = -1;
    c.innerHTML = `<div class="lc-q__stele" role="img" aria-label="${s} din 3 stele">${[1, 2, 3].map((i) => `<span class="${i <= s ? "is-on" : ""}" style="--i:${i}">★</span>`).join("")}</div>
      <h3>Level ${nivel} = rezolvat!</h3>
      <p>${ultimul ? "Ai dus lecția până la capăt: toate cele 10 niveluri sunt ale tale." : `Continuă cu Level ${nivel + 1}!`}</p>
      <p class="lc-q__scor"><b>${dinPrima} din 10</b> din prima încercare${dinPrima === 10 ? ". Fără greșeală!" : dinPrima >= 7 ? "." : ". Restul le-ai învățat pe drum."}</p>
      <div class="lc-q__b"></div>`;
    const b = c.querySelector(".lc-q__b");
    if (!ultimul) {
      const d = el("button", "lc-btn lc-btn--mare", `Level ${nivel + 1}: ${N[nivel].nume}\u00a0›`);
      d.addEventListener("click", () => incepe(nivel + 1));
      b.append(d);
    }
    const r = el("button", "lc-btn lc-btn--gol", `↺ Reia Level ${nivel}`);
    r.addEventListener("click", () => incepe(nivel));
    b.append(r);
    [...puncte.children].forEach((p) => p.classList.remove("is-on"));
    deseneazaHarta(nivel);
    schimba(c, true);
    setTimeout(() => confetti(c, ultimul ? 120 : 64), 260);
  }

  harta.forEach((b) => b.addEventListener("click", () => incepe(+b.dataset.nivel)));

  /* tastele 1–4 ori a–d aleg varianta, când caruselul e pe ecran și nu se scrie nicăieri */
  document.addEventListener("keydown", (e) => {
    if (raspuns || !card || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
    const i = "1234".indexOf(e.key) >= 0 ? +e.key - 1 : "abcd".indexOf(e.key.toLowerCase());
    if (i < 0 || e.key.length !== 1) return;
    const r = card.getBoundingClientRect();
    if (r.top > innerHeight * 0.75 || r.bottom < innerHeight * 0.25) return;
    card.querySelectorAll(".lc-q__o")[i]?.click();
  });

  await incepe(primulNefacut(), false);

  /* pe cont: nivelurile făcute pe alt dispozitiv se văd și aici */
  if (isLoggedIn() && !isAdmin()) {
    const aduse = await niveleleMele(currentLessonSlug());
    let nou = false;
    for (const [n, c] of Object.entries(aduse)) if (gata[n] == null || gata[n] < c) { gata[n] = c; nou = true; }
    if (nou) {
      pastreaza({ niveluri: { ...gata } });
      deseneazaHarta(nivel);
      if (nivel !== primulNefacut() && !raspuns && dinPrima === 0) incepe(primulNefacut(), false);
    }
  }
}
