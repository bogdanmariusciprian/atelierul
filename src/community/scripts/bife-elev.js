// =========================================================
// ITEMII LUCRAȚI de un elev la Admitere Drept, în fișa lui din tablou.
//
// Elevii de la meditații bifează în joc itemii pe care i-au lucrat (tests_ticks, migrarea 0175). Aici îi
// vede profesorul: un rând de subiect, câte un pătrățel de item, verde dacă e bifat. Bifa e spusa
// elevului, nu răspunsul lui.
//
// Hubul se redesenează întreg la orice schimbare. Partea asta stă de aceea într-un element al ei, mutat
// de fiecare dată în locul gol lăsat de hub (bifeSlot), ca la punctaje-jocuri.js: datele nu se mai cer
// și nimic nu clipește. Paza e în bază: funcția 0178 răspunde numai profesorului.
// Stilurile: admin-tablou.css, „Itemii lucrați”.
// =========================================================
import { adminPupilTicks } from "../../shared/scripts/test-repo.js";
import { TEST_CAT_BY_SLUG } from "../../site/scripts/test-categories.js";
import { esc, nf } from "./admin-tablou.js";
import { ora, ziScurta } from "./admin-conturi.js";

const EXAMEN = "admitere-drept";
const PROASPETE = 20000; // ms în care bifele abia aduse nu se mai cer o dată

let el = null;       // elementul, unul singur, mutat dintr-un loc gol în altul
let cine = null;     // elevul ale cărui bife le arată
let subiecte = null; // null = încă nu au venit; false = n-au putut veni
let aduseLa = 0;
let bilet = 0;       // ultima cerere; una veche, venită târziu, nu mai desenează
let cateRanduri = 4; // câte rânduri palide se țin cât se așteaptă, ca fișa să nu sară când vin datele

/** Locul gol pe care-l lasă fișa. */
export const bifeSlot = (elev) => `<div id="cx-bife" data-cine="${esc(elev)}"></div>`;

/** Hubul cheamă asta după fiecare desen al lui. */
export function mountBife(loc) {
  if (!loc) return;
  if (!el) {
    el = document.createElement("section");
    el.className = "tab-cs tab-lc";
    el.addEventListener("click", (e) => {
      if (!e.target.closest("[data-iar]")) return;
      subiecte = null;
      deseneaza();
      adu();
    });
  }
  if (cine !== loc.dataset.cine) {
    cine = loc.dataset.cine;
    subiecte = null;
    aduseLa = 0;
    deseneaza();
  }
  if (el.parentNode !== loc) loc.replaceChildren(el);
  if (Date.now() - aduseLa > PROASPETE) adu();
}

async function adu() {
  const acesta = ++bilet;
  aduseLa = Date.now();
  const noi = await adminPupilTicks(cine, EXAMEN);
  if (acesta !== bilet) return;
  if (!noi) aduseLa = 0; // la următoarea deschidere mai încearcă
  if (noi) cateRanduri = noi.length || cateRanduri;
  const inainte = JSON.stringify(subiecte);
  subiecte = noi || subiecte || false;
  if (JSON.stringify(subiecte) !== inainte) deseneaza();
}

/* „Examen iulie” și „Iulie - G1” → „iulie”; grila se scrie numai dacă subiectul are mai multe. */
function numeleSesiunii(s) {
  const scurt = (x) => x.session.replace(/^examen\s+/i, "").replace(/\s*-\s*G\d+$/i, "").toLowerCase();
  const gemene = subiecte.filter((x) => x.year === s.year && scurt(x) === scurt(s)).length > 1;
  return scurt(s) + (gemene ? ` ${s.session.match(/G\d+$/i)?.[0] || ""}` : "");
}

/** 1, 2, 3, 7 → „1–3, 7”: pentru cine ascultă pagina, nu o vede. */
function peIntervale(numere) {
  const grupe = [];
  for (const n of numere) {
    const g = grupe.at(-1);
    if (g && n === g[1] + 1) g[1] = n; else grupe.push([n, n]);
  }
  return grupe.map(([a, b]) => (a === b ? a : b === a + 1 ? `${a}, ${b}` : `${a}–${b}`)).join(", ");
}

const candul = (ms) => { const zi = ziScurta(ms); return `${/^\d/.test(zi) ? "pe " : ""}${zi}, ${ora(ms)}`; };

function rand(s) {
  const bifati = s.items.filter((n) => s.ticks[n]);
  const ultima = Math.max(...bifati.map((n) => s.ticks[n]));
  return `<b>${s.year} <small>${esc(numeleSesiunii(s))}</small></b>
    <div class="tab-lc__s" role="img" aria-label="${bifati.length ? `Bifați: ${peIntervale(bifati)}` : "Niciun item bifat"}">${s.items.map((n) =>
      (s.ticks[n] ? `<i data-cand="Itemul ${n} · bifat ${esc(candul(s.ticks[n]))}">${n}</i>` : `<i>${n}</i>`)).join("")}</div>
    <span class="tab-lc__n">${bifati.length ? `<b>${bifati.length}</b> din ${s.items.length} · ${esc(ziScurta(ultima))}` : "încă nimic"}</span>`;
}

function deseneaza() {
  let langa = "", corp;
  if (subiecte) {
    const toti = subiecte.reduce((t, s) => t + s.items.length, 0);
    langa = `${nf(subiecte.reduce((t, s) => t + s.items.filter((n) => s.ticks[n]).length, 0))} din ${nf(toti)}`;
    corp = `<div class="tab-lc__g">${subiecte.map(rand).join("")}</div>`;
  } else if (subiecte === false) {
    corp = `<p class="cx-warn" role="alert">Bifele nu s-au putut aduce. <button type="button" class="tab-lk" data-iar>Mai încearcă</button></p>`;
  } else {
    langa = "aduc bifele…";
    corp = `<div class="tab-lc__g" aria-hidden="true">${`<b>&nbsp;</b><div class="tab-lc__s gol"></div><span></span>`.repeat(cateRanduri)}</div>`;
  }
  el.innerHTML = `<h3>Itemi lucrați la ${esc(TEST_CAT_BY_SLUG[EXAMEN].title)}${langa ? ` <span>${langa}</span>` : ""}</h3>${corp}`;
}
