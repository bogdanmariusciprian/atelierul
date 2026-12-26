// =========================================================
// FEREASTRA PDF: un subiect deschis pe site, peste pagină, înaltă cât tot ecranul, cu „Descarcă”.
// O folosesc categoriile de teste cu `pdfAici` (test-categories.js); o deschide test-category.js.
//
// TEXTUL SE POATE SELECTA. Subiectele sunt scanări, adică poze: în PDF nu e niciun cuvânt de selectat.
// Așa că fiecare subiect are pe site un folder pregătit dinainte, în /teste/<categoria>/pdf/<subiectul>/:
//   1.webp, 2.webp…  paginile, ca poze;
//   text.json        textul recunoscut din ele, rând cu rând, cu locul fiecărui rând pe pagină.
// Poza se vede, iar deasupra ei stă textul, transparent, întins exact cât rândul din poză: pe el se face
// selecția. Mărimile sunt în `cqw` (sutimi din lățimea foii), deci textul rămâne la locul lui la orice
// mărire, fără să se mai socotească nimic.
//
// UN SUBIECT NEPREGĂTIT (adăugat între timp în Drive) se deschide ca înainte, în cadrul lui Google, fără
// selecție: Drive nu-i dă fișierul unei pagini de pe alt site (403 la orice fetch din browser). Ce e
// pregătit scrie în pdf/lista.json: numărul fișierului din Drive → [folderul, câte pagini]. Folderele le
// face Diverse/Subiecte/unelte-pdf/ (vezi CITESTE-MA.md de acolo).
//
// E un <dialog> adevărat: Esc, butonul „înapoi” al telefonului, focalizarea și pagina oprită dedesubt
// le face browserul. Apăsarea pe lângă ea o închide (closedby="any").
// Stilurile: pdf-fereastra.css. Cuprins în română, nume în engleză.
// =========================================================
import { esc, puneStilul } from "./joc-comun.js";

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const INCHIS = svg("M6 6l12 12M18 6L6 18");
const JOS = svg("M12 4v11m-5-4.5 5 5 5-5M5 20h14");
const PLUS = svg("M12 5v14M5 12h14");
const MINUS = svg("M5 12h14");

const TREPTE = [1, 1.25, 1.5, 2, 2.5, 3]; // de câte ori se mărește foaia; 1 = cât fereastra
const FONT = '"Times New Roman", Times, "Liberation Serif", serif';

const aduce = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status} ${url}`))));

/** Subiectul pregătit pentru site: { baza, pagini } sau null, dacă nu e pregătit ori n-a venit. */
async function pregatit(categoria, id) {
  const pdf = `/teste/${categoria}/pdf/`;
  try {
    const [folder] = (await aduce(`${pdf}lista.json`))[id] || [];
    if (!folder) return null;
    return { baza: `${pdf}${folder}/`, pagini: (await aduce(`${pdf}${folder}/text.json`)).pagini };
  } catch (x) { console.warn("pdf-fereastra:", x?.message); return null; }
}

/** Deschide un PDF din Drive. `titlu`: ce scrie sus; `id`: numărul fișierului în Drive; `descarca`:
 *  legătura butonului; `categoria`: numele din adresă, ca să-i știe folderul. */
export async function deschidePdf({ titlu, id, descarca, categoria }) {
  if (document.querySelector("dialog.pdfv[open]")) return;
  const vine = pregatit(categoria, id);
  await puneStilul("pdf-fereastra.css");
  if (document.querySelector("dialog.pdfv[open]")) return; // două clicuri, cât a venit stilul
  const d = document.createElement("dialog");
  d.className = "pdfv";
  d.setAttribute("closedby", "any");
  d.setAttribute("aria-labelledby", "pdfv-titlu");
  d.innerHTML = `
    <header class="pdfv__bara">
      <h1 class="pdfv__titlu" id="pdfv-titlu">${esc(titlu)}</h1>
      <a class="pdfv__btn pdfv__btn--plin" href="${esc(descarca)}">${JOS}Descarcă</a>
      <button type="button" class="pdfv__btn pdfv__x" data-inchide aria-label="Închide" title="Închide" autofocus>${INCHIS}</button>
    </header>
    <div class="pdfv__cadru">
      <p class="pdfv__stare" role="status">Se deschide subiectul…</p>
    </div>`;
  /* Apăsarea începută pe foaie și terminată pe lângă ea e o selecție, nu un „închide”. */
  let inceputAfara = false;
  d.addEventListener("pointerdown", (e) => { inceputAfara = e.target === d; });
  d.addEventListener("click", (e) => {
    if (e.target.closest("[data-inchide]")) return d.close();
    /* Unde browserul nu știe `closedby` (Safari): apăsarea pe lângă fereastră. */
    if (e.target !== d || !inceputAfara || "closedBy" in HTMLDialogElement.prototype) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right) d.close();
  });
  const inchide = () => d.close();
  window.addEventListener("hashchange", inchide);
  d.addEventListener("close", () => { window.removeEventListener("hashchange", inchide); d.remove(); });
  document.body.appendChild(d);
  d.showModal();

  const s = await vine;
  if (!d.isConnected) return; // închisă cât se aducea
  const cadru = d.querySelector(".pdfv__cadru");
  if (s) punePaginile(cadru, s, titlu);
  else puneGoogle(cadru, id, titlu);
}

function puneGoogle(cadru, id, titlu) {
  cadru.insertAdjacentHTML("beforeend",
    `<iframe src="https://drive.google.com/file/d/${encodeURIComponent(id)}/preview" title="${esc(titlu)}"></iframe>`);
  cadru.querySelector("iframe").addEventListener("load", () => cadru.querySelector(".pdfv__stare")?.remove());
}

// ---- Paginile, cu textul deasupra ----
function punePaginile(cadru, { baza, pagini }, titlu) {
  cadru.innerHTML = `
    <div class="pdfv__foi" tabindex="0" role="document" aria-label="${esc(titlu)}">${pagini.map((p, i) => `
      <section class="pdfv__foaie" style="aspect-ratio:1/${p.r}" aria-label="Pagina ${i + 1}">
        <img src="${baza}${i + 1}.webp" alt="" width="1600" height="${Math.round(1600 * p.r)}" draggable="false" decoding="async"${i ? ' loading="lazy"' : ' fetchpriority="high"'}>
        <div class="pdfv__text" lang="ro"></div>
      </section>`).join("")}
    </div>
    <div class="pdfv__marire" role="group" aria-label="Mărimea paginii">
      <button type="button" class="pdfv__btn" data-pas="-1" aria-label="Micșorează" title="Micșorează">${MINUS}</button>
      <output class="pdfv__pag" aria-label="Pagina">1 / ${pagini.length}</output>
      <button type="button" class="pdfv__btn" data-pas="1" aria-label="Mărește" title="Mărește">${PLUS}</button>
    </div>`;
  const foi = cadru.querySelector(".pdfv__foi");
  const text = [...foi.querySelectorAll(".pdfv__text")];
  pagini.forEach((p, i) => puneTextul(text[i], p));
  foi.addEventListener("copy", copiaza);
  leagaMarirea(cadru, foi, pagini.length);
}

let creion = null;
const latime = (t) => {
  creion ??= document.createElement("canvas").getContext("2d");
  creion.font = `100px ${FONT}`;
  return creion.measureText(t).width;
};
const n = (x) => +x.toFixed(4);

/* UN RÂND DIN text.json: [baza, legătura cu rândul dinainte, bucățile], unde o bucată e
   [de unde începe, cât ține, cât din ea sunt spații, textul]; toate în zecimi de miime din lățimea foii.
   Litera se alege atât de mare încât cuvintele să țină cât în poză, iar golurile dintre ele la fel.
   Rândurile sunt blocuri obișnuite, lipite unul de altul de sus până jos: oriunde ai trage, ești pe un
   rând, deci selecția nu sare la capătul paginii, cum face când textul plutește. */
function puneTextul(gazda, p) {
  const litera = ([, lat, gol, t]) => (lat - gol) / latime(t.replaceAll(" ", "")); // mărimea literei, în cqw
  const marimi = p.randuri.flatMap((r) => r[2].map(litera)).sort((a, b) => a - b);
  const f = marimi[marimi.length >> 1] || 1.5; // litera obișnuită a paginii: după ea se așază rândul
  const inaltime = 1.2 * f;
  const sus = p.randuri.map(([baza]) => baza / 100 - inaltime / 2 - 0.3375 * f); // Times: cât urcă litera peste mijlocul rândului
  const html = p.randuri.map(([, leg, bucati], i) => {
    const pana = Math.max((sus[i + 1] ?? sus[i] + inaltime) - sus[i], 0.4); // până la rândul următor
    let x = 0;
    const b = bucati.map((c, k) => {
      const [x0, lat, gol, t] = c, lit = litera(c), spatii = t.split(" ").length - 1;
      const sp = spatii ? gol / 100 / spatii - (lit * latime(" ")) / 100 : 0;
      const stanga = x0 / 100 - x;
      x = (x0 + lat) / 100;
      /* O bucată cu spațiu la capăt ține până la următoarea. Între celelalte (numărul itemului și text)
         golul îl face marginea, iar spațiul e doar pentru copiere. */
      return `${k && !bucati[k - 1][3].endsWith(" ") ? '<span class="pdfv__gol"> </span>' : ""}<span style="margin-left:${n(stanga)}cqw;font-size:${n(lit)}cqw;word-spacing:${n(sp)}cqw">${esc(t)}</span>`;
    }).join("");
    return `<div class="pdfv__rand" data-leg="${leg}" style="height:${n(pana)}cqw;line-height:${n(Math.min(pana, inaltime))}cqw">${b}</div>`;
  }).join("");
  gazda.style.fontSize = `${n(f)}cqw`;
  gazda.style.paddingTop = `${n(Math.max(0, sus[0] ?? 0))}cqw`;
  gazda.innerHTML = html;
}

/* COPIEREA dă textul curgător, nu tăiat la fiecare capăt de rând ca în poză: rândurile aceluiași item se
   leagă, cuvântul despărțit în silabe se lipește la loc, iar itemul nou începe pe rând nou. Se pune doar
   text simplu: altfel, în Word ar ajunge și înfățișarea rândului (litere transparente). */
function copiaza(e) {
  const sel = getSelection();
  if (!sel.rangeCount || sel.isCollapsed) return;
  const r = sel.getRangeAt(0);
  let t = "";
  for (const rand of e.currentTarget.querySelectorAll(".pdfv__rand")) {
    if (!r.intersectsNode(rand)) continue;
    const bucata = document.createRange();
    bucata.selectNodeContents(rand);
    if (r.compareBoundaryPoints(Range.START_TO_START, bucata) > 0) bucata.setStart(r.startContainer, r.startOffset);
    if (r.compareBoundaryPoints(Range.END_TO_END, bucata) < 0) bucata.setEnd(r.endContainer, r.endOffset);
    const x = bucata.toString();
    if (!x.trim()) continue;
    const leg = rand.dataset.leg; // 0 = continuă, 1 = rând nou, 2 = cuvânt despărțit, 3 = cratima e a cuvântului
    if (!t) t = x;
    else if (leg === "2") t = t.replace(/-\s*$/, "") + x;
    else if (leg === "3") t = t.trimEnd() + x;
    else t = `${t.trimEnd()}${leg === "1" ? "\n" : " "}${x}`;
  }
  if (!t) return;
  e.preventDefault();
  e.clipboardData.setData("text/plain", t);
}

function leagaMarirea(cadru, foi, cate) {
  const pag = cadru.querySelector(".pdfv__pag"), butoane = [...cadru.querySelectorAll("[data-pas]")];
  let treapta = 0;
  const arata = () => butoane.forEach((b) => { b.disabled = !TREPTE[treapta + +b.dataset.pas]; });
  cadru.querySelector(".pdfv__marire").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pas]");
    if (!b || !TREPTE[treapta + +b.dataset.pas]) return;
    /* Ce era în mijlocul ferestrei rămâne în mijloc. */
    const y = (foi.scrollTop + foi.clientHeight / 2) / foi.scrollHeight;
    const x = (foi.scrollLeft + foi.clientWidth / 2) / foi.scrollWidth;
    treapta += +b.dataset.pas;
    foi.style.setProperty("--marire", TREPTE[treapta]);
    foi.scrollTo(x * foi.scrollWidth - foi.clientWidth / 2, y * foi.scrollHeight - foi.clientHeight / 2);
    arata();
  });
  /* Pagina din mijlocul ferestrei, scrisă între butoane. */
  const foaie = [...foi.children];
  foi.addEventListener("scroll", () => {
    const m = foi.scrollTop + foi.clientHeight / 2;
    let k = foaie.findIndex((f) => f.offsetTop + f.offsetHeight > m);
    if (k < 0) k = cate - 1;
    pag.textContent = `${k + 1} / ${cate}`;
  }, { passive: true });
  arata();
}
