// =========================================================
// POVEȘTILE UNEI IMAGINI, la profesor („Imaginile albumului” → „Poveștile ei”): una pentru gimnaziu, una,
// mai adâncă, pentru liceu. Se trece de la una la alta de sus; „Salvează” le scrie pe amândouă.
//
// La stânga, imaginea cu locurile despre care e vorba: numerele se trag cu degetul ori cu mouse-ul,
// sau se mută cu săgețile. La dreapta, textele: ce se vede, metaforele cu înțelesul lor pentru un elev
// și gândul de la sfârșit. „Vezi ca elevul” arată fereastra lui (album-mare.js), cu ce e scris acum.
//
// O metaforă fără text nu se păstrează; dacă nu rămâne nimic, imaginea e fără poveste.
// Stilurile: puzzle-imagini.css (.pv).
// =========================================================
import { esc, puneStilul } from "./joc-comun.js";

const CATE = 6; // metafore, cel mult
const intre = (v) => Math.round(Math.min(98, Math.max(2, v)) * 10) / 10;

const curat = (s) => String(s || "").trim().replace(/\s+/g, " ");

/** O poveste, cum se păstrează: fără spații în plus și fără metafore goale. null = n-a rămas nimic. */
export function curataPovestea(p) {
  const repere = (Array.isArray(p?.repere) ? p.repere : []).slice(0, CATE)
    .map((r) => ({ ce: curat(r.ce), inseamna: curat(r.inseamna), text: curat(r.text), x: intre(Number(r.x) || 50), y: intre(Number(r.y) || 50) })).filter((r) => r.ce || r.text);
  const gata = { spune: curat(p?.spune), repere, gand: curat(p?.gand) };
  return gata.spune || repere.length || gata.gand ? gata : null;
}

const NIVELURI = [["gimnaziu", "Gimnaziu"], ["liceu", "Liceu"]];

const deScris = (poveste) => {
  const p = { spune: "", gand: "", ...structuredClone(poveste || {}) };
  p.repere = (p.repere || []).map((r) => ({ ce: "", inseamna: "", text: "", ...r }));
  if (!p.repere.length) p.repere.push({ ce: "", inseamna: "", text: "", x: 50, y: 50 });
  return p;
};

/** `im`: imaginea ({ titlu, raport, latime, inaltime, poveste, povesteLiceu }); `url`: poza ei;
 *  `salveaza({ gimnaziu, liceu })` întoarce dacă a mers. */
export function scriePovestea({ im, url, salveaza }) {
  const toate = { gimnaziu: deScris(im.poveste), liceu: deScris(im.povesteLiceu) };
  let nivel = "gimnaziu", P = toate[nivel];
  const d = document.createElement("dialog");
  d.className = "pv";
  d.setAttribute("aria-label", `Povestea imaginii „${im.titlu}”`);
  document.body.appendChild(d);
  const $ = (s) => d.querySelector(s);
  let ales = 0, inainte = "", inchide = false;

  const ceE = () => ({ gimnaziu: curataPovestea(toate.gimnaziu), liceu: curataPovestea(toate.liceu) });
  const schimbat = () => JSON.stringify(ceE()) !== inainte;

  const camp = (eticheta, nume, val, rand, max, i = "") => `<label><span>${eticheta}</span>${rand
    ? `<textarea rows="${rand}" maxlength="${max}" data-camp="${nume}" data-i="${i}">${esc(val)}</textarea>`
    : `<input type="text" maxlength="${max}" data-camp="${nume}" data-i="${i}" value="${esc(val)}" autocomplete="off" />`}</label>`;

  function deseneaza() {
    d.innerHTML = `<form class="pv-in" method="dialog">
        <header><h2>Povestea imaginii <small>${esc(im.titlu)}</small></h2>
          <div class="fi-pastile" role="group" aria-label="Pentru cine e povestea">${NIVELURI.map(([v, nume]) => `<button type="button" class="fi-pastila${v === nivel ? " on" : ""}" aria-pressed="${v === nivel}" data-pv="nivel" data-v="${v}">${nume}</button>`).join("")}</div><button type="button" class="pv-x" data-pv="inchide" aria-label="Închide">×</button></header>
        <div class="pv-poza" style="--r:${im.raport.toFixed(4)}"><div><img src="${url}" alt="" draggable="false" />${P.repere.map((r, i) => punct(r, i)).join("")}</div><p>Trage numerele la locul despre care vorbesc.</p></div>
        <div class="pv-text">
          ${camp("Ce se vede", "spune", P.spune, 3, 400)}
          <p class="pv-titlu">Metaforele, pe înțelesul unui elev</p>
          ${P.repere.map((r, i) => `<fieldset data-i="${i}"><legend>${i + 1}</legend>
            <div>${camp("În imagine", "ce", r.ce, 0, 60, i)}${camp("Pentru un elev înseamnă", "inseamna", r.inseamna, 0, 60, i)}</div>
            ${camp("De ce", "text", r.text, 3, 420, i)}
            <button type="button" class="pv-scoate" data-pv="scoate" data-i="${i}" aria-label="Scoate metafora ${i + 1}" title="Scoate metafora">×</button></fieldset>`).join("")}
          ${P.repere.length < CATE ? `<button type="button" class="btn-mini" data-pv="adauga">+ Adaugă o metaforă</button>` : ""}
          ${camp("De ținut minte", "gand", P.gand, 2, 160)}
        </div>
        <footer><p class="pv-spune" role="status"></p><button type="button" class="btn btn--ghost btn--sm" data-pv="vezi">Vezi ca elevul</button><button type="button" class="btn btn--primary btn--sm" data-pv="salveaza">Salvează</button></footer>
      </form>`;
    alege(ales);
  }
  const punct = (r, i) => `<button type="button" class="pv-punct" data-i="${i}" style="left:${Number(r.x)}%;top:${Number(r.y)}%" aria-label="Locul metaforei ${i + 1}; îl muți cu săgețile">${i + 1}</button>`;

  function alege(i) {
    ales = Math.max(0, Math.min(i, P.repere.length - 1));
    d.querySelectorAll(".pv-punct, fieldset").forEach((x) => x.classList.toggle("on", Number(x.dataset.i) === ales));
  }
  function pune(i, x, y) {
    const r = P.repere[i], p = d.querySelector(`.pv-punct[data-i="${i}"]`);
    if (!r || !p) return;
    r.x = intre(x); r.y = intre(y);
    p.style.left = `${r.x}%`; p.style.top = `${r.y}%`;
  }
  const spune = (html, rau = false) => { const s = $(".pv-spune"); s.innerHTML = html; s.classList.toggle("e-rau", rau); };

  const cere = () => { // × ori Escape
    if (!schimbat()) return d.close();
    inchide = true;
    spune(`Ai schimbări nesalvate. <button type="button" class="btn-mini" data-pv="lasa">Închide fără ele</button>`, true);
  };

  d.addEventListener("cancel", (e) => { e.preventDefault(); if (inchide) d.close(); else cere(); });
  d.addEventListener("close", (e) => { if (e.target === d) d.remove(); });
  d.addEventListener("submit", (e) => e.preventDefault());
  d.addEventListener("input", (e) => {
    const { camp: c, i } = e.target.dataset;
    if (!c) return;
    if (i === "") P[c] = e.target.value; else P.repere[i][c] = e.target.value;
    inchide = false; spune("");
  });
  d.addEventListener("focusin", (e) => { const i = e.target.closest("fieldset, .pv-punct")?.dataset.i; if (i != null) alege(Number(i)); });

  /* Numărul se trage; un clic pe imagine îl aduce acolo pe cel ales. */
  let trage = null;
  const loc = (e) => { const b = $(".pv-poza img").getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100]; };
  d.addEventListener("pointerdown", (e) => {
    const p = e.target.closest(".pv-punct");
    if (!p && !e.target.matches(".pv-poza img")) return;
    if (p) alege(Number(p.dataset.i)); else pune(ales, ...loc(e));
    trage = ales;
    e.target.setPointerCapture(e.pointerId);
  });
  d.addEventListener("pointermove", (e) => { if (trage != null) pune(trage, ...loc(e)); });
  for (const ce of ["pointerup", "pointercancel"]) d.addEventListener(ce, () => { trage = null; });
  d.addEventListener("keydown", (e) => {
    const p = e.target.closest(".pv-punct"), pas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!p || !pas) return;
    e.preventDefault();
    const i = Number(p.dataset.i), k = e.shiftKey ? 5 : 1;
    pune(i, P.repere[i].x + pas[0] * k, P.repere[i].y + pas[1] * k);
  });

  d.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-pv]");
    if (!b) return;
    switch (b.dataset.pv) {
      case "inchide": return cere();
      case "lasa": return d.close();
      case "nivel":
        if (b.dataset.v === nivel) return;
        nivel = b.dataset.v; P = toate[nivel]; ales = 0;
        deseneaza();
        return $(`[data-v="${nivel}"]`).focus();
      case "adauga":
        P.repere.push({ ce: "", inseamna: "", text: "", x: 50, y: 50 });
        ales = P.repere.length - 1;
        deseneaza();
        return d.querySelectorAll("fieldset")[ales].querySelector("input").focus();
      case "scoate":
        P.repere.splice(Number(b.dataset.i), 1);
        deseneaza();
        return $(`[data-pv="adauga"]`).focus();
      case "vezi": {
        const [{ deschideMare }] = await Promise.all([import("./album-mare.js"), puneStilul("album.css")]);
        return void deschideMare({ gazda: d, titlu: im.titlu, url, latime: im.latime, inaltime: im.inaltime, poveste: curataPovestea(P), de: $(".pv-poza img") });
      }
      case "salveaza": {
        b.disabled = true;
        const da = await salveaza(ceE());
        if (da) return d.close();
        b.disabled = false;
        return spune("N-am putut salva. Verifică internetul și mai încearcă o dată.", true);
      }
      default: return;
    }
  });

  inainte = JSON.stringify(ceE());
  deseneaza();
  d.showModal();
  $(".pv-text textarea").focus({ preventScroll: true });
}
