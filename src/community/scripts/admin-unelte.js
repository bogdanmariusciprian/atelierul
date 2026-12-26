// =========================================================
// Uneltele care se deschid în tablou: Lecții, Teste, Provocări, Întrebări
// bonus, Setările site-ului, De făcut și Fișa elevului.
//
// Fiecare funcție primește ce are de arătat și întoarce HTML; nu ține minte
// nimic. Datele le aduce și le schimbă community.js, iar apăsările ajung la el
// prin `data-action`. „De hotărât”, Conturi și Statistici au fișierele lor.
//
// `data-tine` pe un câmp = ce ai scris în el nu se pierde dacă ecranul se
// redesenează între timp (vezi `pastreazaScrisul` din community.js).
// Content Romanian, identifiers English.
// =========================================================
import { countNoun, plural, localDayStr } from "../../shared/scripts/format.js";
import { LESSONS } from "../../shared/scripts/lessons-index.js";
import { LESSON_DOMAINS } from "../../shared/scripts/domains.js";
import { TEST_CATEGORIES } from "../../site/scripts/test-categories.js";
import { directDownloadUrl } from "../../shared/scripts/test-repo.js";
import { pePagini } from "../../shared/scripts/todo-repo.js";
import { MAX_LEVEL } from "../../shared/scripts/xp-bar.js";
import { esc, nf, I, nr, gol, intrerupator, decizieRand } from "./admin-tablou.js";

const LINIUTA = `<span class="tab-mut">—</span>`;
const cifra = (n, l, h = "") => `<div class="tab-cf"><b>${n}</b><span>${esc(l)}</span>${h ? `<small>${esc(h)}</small>` : ""}</div>`;

/* =============== LECȚII =============== */
const domeniul = (slug) => LESSON_DOMAINS.find((d) => d.slug === slug)?.label || "";

export function lectiiHtml({ material, propuneri }) {
  const gata = LESSONS.filter((l) => l.ready);
  const jum = Math.ceil(gata.length / 2);
  const tabel = (l) => `<table class="tab-tb"><thead><tr><th>Lecție</th><th class="n">În bancă</th><th></th></tr></thead><tbody>${l.map((x) => {
    const p = propuneri[x.slug] || 0;
    return `<tr><td><b>${esc(x.title)}</b><small class="bl">${esc(domeniul(x.domain))}${p ? ` · <button type="button" class="tab-lk hot" data-action="admin-go" data-tab="lessons" data-lectie="${x.slug}" data-parte="exercitii">${countNoun(p, "exercițiu de hotărât", "exerciții de hotărât")}</button>` : ""}</small></td>
      <td class="n">${material[x.slug] ? nf(material[x.slug]) : LINIUTA}</td>
      <td class="n"><button type="button" class="tab-lk" data-action="admin-go" data-tab="lessons" data-lectie="${x.slug}" data-parte="tabla" aria-label="Deschide ${esc(x.title)}">Deschide${I("dreapta")}</button></td></tr>`;
  }).join("")}</tbody></table>`;
  return `<div class="tab-doua">${tabel(gata.slice(0, jum))}${tabel(gata.slice(jum))}</div>`;
}

/** Filele unei lecții: banca de cuvinte și exercițiile. */
export const parteLectiei = (lectie, parti, acum, nrPropuneri) => `<nav class="tab-fl" aria-label="Părțile lecției">${parti.map((p) =>
  `<button type="button" class="tab-f${p.slug === acum ? " on" : ""}"${p.slug === acum ? ' aria-current="page"' : ""} data-action="admin-go" data-tab="lessons" data-lectie="${lectie.slug}" data-parte="${p.slug}">${p.nume}${p.slug === "exercitii" ? nr(nrPropuneri) : ""}</button>`).join("")}</nav>`;

/* =============== TESTE =============== */
function ceAAdus(st) {
  if (!st) return "";
  if (st.loading) return "Aduc fișierele…";
  if (st.error) return `⚠ ${st.error}`;
  if (st.added === undefined) return "";
  if (st.blocked) return "Folderul pare gol, deci n-am șters nimic. Verifică legătura folderului.";
  const v = [st.added && `${countNoun(st.added, "fișier nou", "fișiere noi")}`, st.updated && `${st.updated} ${st.updated === 1 ? "actualizat" : "actualizate"}`, st.removed && `${st.removed} ${st.removed === 1 ? "scos" : "scoase"}, fiindcă nu mai ${st.removed === 1 ? "e" : "sunt"} în Drive`].filter(Boolean);
  return v.length ? v.join(", ") : "Era deja la zi.";
}
const adu = (slug, cfg, st) => {
  const folder = cfg[`drive_folder_${slug}`], cheie = cfg.drive_api_key;
  const deCe = !cheie ? "Lipsește cheia pentru Drive, din Setările site-ului" : !folder ? "Pune întâi folderul din Drive" : "";
  return `<button type="button" class="tab-b mic" data-action="drive-load" data-slug="${slug}"${deCe || st?.loading ? " disabled" : ""}${deCe ? ` title="${deCe}"` : ""}>${I("nor")}${st?.loading ? "Se aduc…" : "Adu din Drive"}</button>`;
};

export function testeHtml({ fisiere, cfg, stari, baza }) {
  return `<table class="tab-tb"><thead><tr><th>Examen</th><th class="n">Fișiere</th><th class="n">Rezolvate integral</th><th></th><th></th></tr></thead><tbody>${TEST_CATEGORIES.map((c) => {
    const ale = fisiere.filter((f) => f.exam === c.slug), st = stari[c.slug];
    return `<tr><td><button type="button" class="tab-tt" data-action="admin-go" data-tab="tests" data-examen="${c.slug}">${esc(c.title)}</button></td><td class="n">${ale.length || LINIUTA}</td><td class="n">${ale.length ? ale.filter((f) => f.solved).length : LINIUTA}</td>
      <td class="tab-mut" role="status">${esc(ceAAdus(st))}</td>
      <td class="n"><span class="tab-rb">${adu(c.slug, cfg, st)}<button type="button" class="tab-lk" data-action="admin-go" data-tab="tests" data-examen="${c.slug}" aria-label="Deschide ${esc(c.title)}">Deschide${I("dreapta")}</button></span></td></tr>`;
  }).join("")}</tbody></table>
  <p class="tab-leg"><a class="tab-lk" target="_blank" rel="noopener" href="${baza}teste/">Pagina examenelor${I("afara")}</a><button type="button" class="tab-lk" data-action="admin-go" data-tab="site">Cheia pentru Drive${I("dreapta")}</button></p>`;
}

export function examenHtml(cat, { fisiere, cfg, stari }) {
  const ale = fisiere.filter((f) => f.exam === cat.slug), st = stari[cat.slug], spus = ceAAdus(st);
  return `<form class="tab-bara" data-slug="${cat.slug}"><label class="tab-cmp lat"><span>Folderul din Drive (partajat „oricine are linkul”)</span><input type="text" data-f="folder" data-slug="${cat.slug}" data-tine="folder" value="${esc(cfg[`drive_folder_${cat.slug}`] || "")}" placeholder="Lipește legătura folderului…" autocomplete="off" /></label>
      <button type="submit" class="tab-b" data-action="drive-save-folder" data-slug="${cat.slug}">Salvează folderul</button></form>
    ${spus ? `<p class="tab-mut" role="status">${esc(spus)}</p>` : ""}
    ${ale.length ? `<ul class="tab-fis">${ale.map((d) => { const nume = `${d.label || "fișier"}.${String(d.kind || "PDF").toLowerCase()}`; return `<li><button type="button" class="tab-lk" data-action="dl-copy" data-url="${esc(directDownloadUrl(d.url))}" title="Copiază legătura de descărcare">${esc(nume)}</button>${intrerupator({ on: d.solved, act: "dl-solved", date: `data-id="${esc(d.id)}" data-on="${d.solved ? 1 : 0}"`, text: "Rezolvat" })}</li>`; }).join("")}</ul>`
      : `<p class="tab-mut">Niciun fișier încă. Pune folderul din Drive, apoi apasă „Adu din Drive”.</p>`}`;
}
export const aduDinDrive = adu;

/* =============== PROVOCĂRI =============== */
export const ORELE = ["6:00", "14:00", "19:00"];
const peZi = (iso, plus) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + plus); return localDayStr(d); };
const vorba = (iso, cum) => new Date(`${iso}T12:00:00`).toLocaleDateString("ro-RO", cum);

/** Șapte zile de la `deLa`, fiecare cu cele trei locuri ale ei. O provocare fără oră ține toată ziua. */
export function programul(lista, deLa) {
  return [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const iso = peZi(deLa, i), ale = lista.filter((c) => c.date === iso), toata = ale.find((c) => c.slot == null) || null;
    const locuri = [0, 1, 2].map((s) => ale.find((c) => c.slot === s) || toata);
    return { iso, locuri, pline: locuri.filter(Boolean).length, nr: Number(iso.slice(8)), scurt: vorba(iso, { weekday: "short" }), lung: vorba(iso, { weekday: "long" }) };
  });
}

/** Întrebările cu zi care n-au căpătat niciun loc în tabel (o zi plină și încă una pe toată
 *  ziua): se arată separat, altfel n-ar mai avea de unde fi mutate ori șterse. */
export function faraLoc(lista, azi) {
  return [...new Set(lista.filter((c) => c.date && c.date >= azi).map((c) => c.date))].sort().flatMap((iso) => {
    const vazute = new Set(programul(lista, iso)[0].locuri);
    return lista.filter((c) => c.date === iso && !vazute.has(c));
  });
}
/** Primul loc liber de acum încolo, ca o întrebare fără zi să aibă deja unul propus. */
export function primulLocLiber(lista, [zi, tura]) {
  for (let i = 0; i < 400; i++) {
    const z = programul(lista || [], peZi(zi, i))[0], s = z.locuri.findIndex((c, k) => !c && (i > 0 || k >= tura));
    if (s >= 0) return { date: z.iso, slot: s };
  }
  return { date: "", slot: null };
}

function formularul(ch, avertisment) {
  const o = ch.options || [];
  return `<form class="tab-form tab-chf" data-chid="${esc(ch.id || "")}"><div>
      <label class="tab-cmp"><span>Întrebarea</span><textarea id="chf-prompt" rows="2">${esc(ch.prompt || "")}</textarea></label>
      <label class="tab-cmp"><span>Explicația (apare după răspuns)</span><textarea id="chf-explanation" rows="2">${esc(ch.explanation || "")}</textarea></label></div>
    <fieldset><legend>Variantele; bifează răspunsul corect</legend>${[0, 1, 2, 3].map((i) => `<label class="tab-opt"><input type="radio" name="chf-correct" value="${i}"${i === (ch.correct ?? 0) ? " checked" : ""} aria-label="Varianta ${i + 1} e corectă" /><input type="text" id="chf-opt-${i}" value="${esc(o[i] || "")}" placeholder="Varianta ${i + 1}${i < 2 ? "" : ", dacă vrei"}" aria-label="Varianta ${i + 1}" autocomplete="off" /></label>`).join("")}</fieldset>
    <div><div class="tab-trei"><label class="tab-cmp"><span>Ziua</span><input type="date" id="chf-date" value="${esc(ch.date || "")}" /></label>
      <label class="tab-cmp"><span>De la ora</span><select id="chf-slot"><option value="">toată ziua</option>${ORELE.map((h, i) => `<option value="${i}"${ch.slot === i ? " selected" : ""}>${h}</option>`).join("")}</select></label>
      <label class="tab-cmp"><span>Puncte</span><input type="number" id="chf-reward" min="5" max="50" value="${ch.reward ?? 15}" /></label></div>
      ${avertisment ? `<p class="cx-warn" role="alert">${esc(avertisment)}</p>` : ""}
      <div class="tab-hp__b"><button type="submit" class="tab-b tab-b--da" data-action="ch-save" data-chid="${esc(ch.id || "")}">${I("bifa")}${ch.id ? "Salvează" : "Adaugă"}</button><button type="button" class="tab-b tab-b--nu" data-action="ch-cancel">Renunță</button>${ch.id ? `<button type="button" class="tab-b tab-b--nu" data-action="ch-del" data-chid="${esc(ch.id)}">${I("gunoi")}Șterge</button>` : ""}</div></div></form>`;
}

/** `zile`: vezi `programul`. `acum`: [ziua, tura] de pe site. `deschis`: ce se scrie acum, ori null. */
export function provocariHtml({ zile, acum, deschis, avertisment, faraData, faraLoc: neasezate = [], inceput }) {
  const cap = zile.map((z) => `<th scope="col"${z.iso === acum[0] ? ' class="azi"' : ""}><small>${esc(z.scurt)}</small> ${esc(vorba(z.iso, { day: "numeric", month: "short" }))}</th>`).join("");
  const rand = (s) => `<tr><th scope="row">${ORELE[s]}</th>${zile.map((z) => {
    const c = z.locuri[s], trecut = z.iso < acum[0] || (z.iso === acum[0] && s < acum[1]), eAcum = z.iso === acum[0] && s === acum[1];
    const on = c ? deschis?.id === c.id : deschis && !deschis.id && deschis.date === z.iso && deschis.slot === s;
    const cls = `tab-loc${c ? "" : " lib"}${eAcum ? " acum" : ""}${trecut ? " trecut" : ""}${on ? " on" : ""}`;
    if (!c && trecut) return `<td><span class="${cls}"></span></td>`;
    return `<td><button type="button" class="${cls}" ${c ? `data-action="ch-edit" data-chid="${esc(c.id)}"` : `data-action="ch-new" data-date="${z.iso}" data-slot="${s}"`}${c ? ` title="${esc(c.prompt)}"` : ` aria-label="Pune o întrebare ${esc(vorba(z.iso, { weekday: "long", day: "numeric", month: "long" }))}, de la ${ORELE[s]}"`}>${c ? `<span>${esc(c.prompt)}</span>` : I("plus")}</button></td>`;
  }).join("")}</tr>`;
  return `<div class="tab-sapt"><button type="button" class="tab-ico" data-action="ch-sapt" data-pas="-1" aria-label="Săptămâna dinainte">${I("stanga")}</button><b>${esc(vorba(zile[0].iso, { day: "numeric", month: "long" }))} – ${esc(vorba(zile[6].iso, { day: "numeric", month: "long" }))}</b><button type="button" class="tab-ico" data-action="ch-sapt" data-pas="1" aria-label="Săptămâna următoare">${I("dreapta")}</button>${inceput ? `<button type="button" class="tab-lk" data-action="ch-sapt" data-pas="0">Înapoi la azi</button>` : ""}</div>
    <table class="tab-prog"><thead><tr><td></td>${cap}</tr></thead><tbody>${[0, 1, 2].map(rand).join("")}</tbody></table>
    ${deschis ? formularul(deschis, avertisment) : `<p class="tab-mut">Apasă pe un loc liber ca să pui o întrebare ori pe una pusă ca s-o schimbi.</p>`}
    ${neasezate.length && !deschis ? `<section class="tab-cs"><h3>Fără loc în program</h3>${neasezate.map((c) => `<p class="tab-rand"><span>${esc(vorba(c.date, { weekday: "long", day: "numeric", month: "long" }))}: ${esc(c.prompt)}</span><button type="button" class="tab-lk" data-action="ch-edit" data-chid="${esc(c.id)}">Mut-o${I("dreapta")}</button></p>`).join("")}</section>` : ""}
    ${faraData.length && !deschis ? `<section class="tab-cs"><h3>Fără zi</h3>${faraData.map((c) => `<p class="tab-rand"><span>${esc(c.prompt)}</span><button type="button" class="tab-lk" data-action="ch-edit" data-chid="${esc(c.id)}">Pune-i o zi${I("dreapta")}</button></p>`).join("")}</section>` : ""}`;
}

export const fileProvocari = (tab) => `<nav class="tab-fl" aria-label="Provocările">${[["challenges", "Programul"], ["challengeQueue", "Propuse, de ales"]].map(([k, t]) =>
  `<button type="button" class="tab-f${k === tab ? " on" : ""}"${k === tab ? ' aria-current="page"' : ""} data-action="admin-go" data-tab="${k}">${t}</button>`).join("")}</nav>`;

/* =============== ÎNTREBĂRI BONUS =============== */
export function bonusHtml(lista) {
  return `<form class="tab-bara"><label class="tab-cmp lat"><span>Întrebarea nouă</span><input type="text" id="cx-bonus-prompt" maxlength="140" autocomplete="off" /></label>
      <label class="tab-cmp lat"><span>Răspunsuri acceptate, despărțite prin virgulă</span><input type="text" id="cx-bonus-answers" maxlength="200" autocomplete="off" /></label>
      <button type="submit" class="tab-b tab-b--da" data-action="bonus-add">${I("plus")}Adaugă</button></form>
    ${lista.length ? `<table class="tab-tb tab-bon"><thead><tr><th>Întrebare</th><th>Răspunsuri acceptate</th><th class="m">Activă</th><th></th></tr></thead><tbody>${lista.map((q) => `<tr class="tab-bonus" data-id="${esc(q.id)}">
      <td><input type="text" data-f="prompt" data-tine="bp${esc(q.id)}" value="${esc(q.prompt)}" maxlength="140" aria-label="Întrebarea" autocomplete="off" /></td>
      <td><input type="text" data-f="answers" data-tine="ba${esc(q.id)}" value="${esc((q.answers || []).join(", "))}" maxlength="200" aria-label="Răspunsurile acceptate" autocomplete="off" /></td>
      <td class="m">${intrerupator({ on: q.active, act: "bonus-activ", date: `data-id="${esc(q.id)}"`, text: `Activă: ${q.prompt}`, mut: true })}</td>
      <td class="n"><span class="tab-rb"><button type="button" class="tab-b mic tab-salv" data-action="bonus-save" data-id="${esc(q.id)}">Salvează</button><button type="button" class="tab-ico" data-action="bonus-del" data-id="${esc(q.id)}" aria-label="Șterge întrebarea: ${esc(q.prompt)}" title="Șterge">${I("gunoi")}</button></span></td></tr>`).join("")}</tbody></table>`
      : gol("Încă nicio întrebare.", "Scrie prima întrebare mai sus.")}`;
}

/* =============== SETĂRILE SITE-ULUI =============== */
const simulatorul = (nivel, prestigiu, bara) => `<label class="tab-cmp tab-sim"><span>Nivelul <b id="cx-simlevel-out">${nivel}</b></span><input type="range" id="cx-simlevel" min="1" max="${MAX_LEVEL}" value="${nivel}" /></label>
    <label class="tab-cmp tab-sim"><span>Stele de prestigiu <b id="cx-simprestige-out">${prestigiu}</b></span><input type="range" id="cx-simprestige" min="0" max="6" value="${prestigiu}" /></label>
    <div class="xp xp--preview" id="cx-simpreview">${bara}</div>`;

export function setariHtml({ sitePublic, liceu, cuvinte, cfg, baza, nivel, prestigiu, bara, simulat }) {
  const cheie = cfg.drive_api_key || "";
  return `<div class="tab-doua"><section class="tab-cs"><h3>Ce se vede pe site</h3>
      ${intrerupator({ on: sitePublic, act: "gate-toggle", text: "Site-ul e public" })}
      <p class="tab-mut">Oprit, intră numai conturile lăsate de tine; ceilalți văd „în curând”.</p>
      ${liceu == null ? "" : `${intrerupator({ on: liceu, act: "liceu-toggle", text: "Partea de liceu e afișată" })}<p class="tab-mut">Oprită, „L”-ul din bara site-ului îl vezi numai tu.</p>`}
      <h3>Cuvinte oprite pe forum</h3><p class="tab-mut">Postările și comentariile care le conțin așteaptă întâi hotărârea ta.</p>
      <p class="tab-cuv">${cuvinte.map((t) => `<span>${esc(t.term)}<button type="button" data-action="prof-del" data-id="${esc(t.id)}" aria-label="Scoate cuvântul ${esc(t.term)}">${I("x")}</button></span>`).join("") || `<span class="gol">niciunul</span>`}</p>
      <form class="tab-bara"><label class="tab-cmp"><span>Cuvânt nou</span><input type="text" id="cx-prof-term" maxlength="40" autocomplete="off" /></label><button type="submit" class="tab-b" data-action="prof-add">${I("plus")}Adaugă</button></form></section>
    <section class="tab-cs"><h3>Legătura cu Drive</h3><form class="tab-bara"><label class="tab-cmp lat"><span>Cheia din Google Cloud Console. Elevii nu o văd niciodată.</span><input type="text" class="tab-ascunsa" spellcheck="false" id="cx-drive-key" value="${esc(cheie)}" autocomplete="off" /></label><button type="button" class="tab-b" data-action="cheia-arata">Arată</button><button type="submit" class="tab-b" data-action="drive-save-key">Salvează</button></form>
      <h3>Pe prima pagină</h3><p><a class="tab-lk" href="${baza || "/"}">Biletele și citatele se schimbă chiar acolo${I("afara")}</a></p>
      <h3>Cum arată bara cu puncte</h3><p class="tab-mut">O încercare: punctele nimănui nu se schimbă.</p>${simulatorul(nivel, prestigiu, bara)}
      <p class="tab-leg">${simulat ? `<button type="button" class="tab-lk" data-action="sim-reset">Revino la bara adevărată</button>` : ""}<button type="button" class="tab-lk" data-action="admin-go" data-tab="gamification">Toate cele ${MAX_LEVEL} de bare${I("dreapta")}</button></p></section></div>`;
}

/* =============== DE FĂCUT =============== */
/** Cheia paginii („/tabla#x”) înapoi într-o adresă care se poate deschide. */
const adresaPaginii = (cheie) => { const [c, h] = String(cheie || "/").split("#"); return `${/\.html?$/.test(c) ? c : c.replace(/\/?$/, "/")}${h ? `#${h}` : ""}`; };

export function notiteHtml({ note, motiv, gata }) {
  if (!gata) return `<p class="tab-mut">Aduc notițele…</p>`;
  if (motiv) return `<p class="cx-warn" role="alert">Notițele nu s-au putut aduce: ${esc(motiv)}.</p>`;
  const rest = note.filter((t) => !t.done), facute = note.filter((t) => t.done);
  const rand = (t) => `<li><label class="tab-nt"><input type="checkbox" data-action="todo-bifa" data-id="${esc(t.id)}"${t.done ? " checked" : ""} /><span>${esc(t.body)}</span></label>${t.done ? `<button type="button" class="tab-ico" data-action="todo-sterge" data-id="${esc(t.id)}" aria-label="Șterge notița: ${esc(t.body)}" title="Șterge">${I("gunoi")}</button>` : ""}</li>`;
  return `<form class="tab-bara"><label class="tab-cmp lat"><span>Ceva de făcut</span><input type="text" id="todo-nou" maxlength="500" autocomplete="off" /></label><button type="submit" class="tab-b tab-b--da" data-action="todo-adauga">${I("plus")}Adaugă</button></form>
    ${rest.length ? `<div class="tab-pag">${pePagini(rest).map((p) => `<section class="tab-cs"><h3><a class="tab-lk" href="${esc(adresaPaginii(p.path))}">${esc(p.title)}${I("afara")}</a></h3><ul class="tab-nts">${p.note.map(rand).join("")}</ul></section>`).join("")}</div>` : gol("Nimic de făcut.", "Notițele le scrii de aici ori din butonul de pe orice pagină.")}
    ${facute.length ? `<details class="tab-facute" data-tinedeschis="facute"><summary>Făcute (${facute.length})</summary><ul class="tab-nts">${facute.map(rand).join("")}</ul></details>` : ""}`;
}

/* =============== FIȘA ELEVULUI =============== */
/** Drepturile unui elev. Cele cu `numaiMed` se dau numai celor de la meditații. */
export const DREPTURI = [
  { k: "meditatii", nume: "Meditații", lung: "Vine la meditații" },
  { k: "lectii", nume: "Scrie lecții", lung: "Poate scrie lecții" },
  { k: "explicatii", nume: "Explicații Câmpina", lung: "Îmi transmite explicații la Câmpina", numaiMed: true },
  { k: "explicatiiDrept", nume: "Explicații Drept", lung: "Îmi transmite explicații la Drept", numaiMed: true },
  { k: "etichetare", nume: "Etichete la Tablă", lung: "Etichetează cuvinte la Tablă", numaiMed: true },
];
export const dreptul = (d, e, mut) => intrerupator({ on: e[d.k], act: "drept", date: `data-drept="${d.k}" data-elev="${esc(e.uuid)}"`, text: mut ? `${d.lung}: ${e.nume}` : d.lung, mut, inchis: d.numaiMed && !e.meditatii ? "numai la meditații" : "" });

/** `bife`: locul itemilor lucrați (bife-elev.js), numai la cei de la meditații. */
export function fisaHtml(e, { hotarari, bife, runde, baza }) {
  return `<header class="tab-fisa">${e.avatarMare}<div><h2 tabindex="-1">${esc(e.nume)}</h2><p>${esc([e.clasa, e.localitate, `ultima vizită: ${e.vazut}`].filter(Boolean).join(" · "))}</p><p class="tab-mut">${esc(e.email || "")}</p></div>
      <span class="tab-fisa__b"><button type="button" class="tab-b" data-action="msg-to" data-uid="${e.id}">${I("mesaj")}Scrie-i</button><a class="tab-b" href="${esc(e.href)}">${I("elevi")}Pagina publică</a><a class="tab-b" href="${baza}comunitate/catalog/">${I("catalog")}Catalog</a></span></header>
    <div class="tab-cfs">${cifra(nf(e.puncte), plural(e.puncte, "punct", "puncte"), `nivelul ${e.nivel}`)}${cifra(e.vizite == null ? "…" : nf(e.vizite), plural(e.vizite ?? 0, "vizită în 90 de zile", "vizite în 90 de zile"), e.timp || "")}${cifra(e.zile == null ? "…" : nf(e.zile), plural(e.zile ?? 0, "zi activă", "zile active"))}${cifra(e.terminate == null ? "…" : nf(e.terminate), plural(e.terminate ?? 0, "lecție terminată", "lecții terminate"))}${cifra(e.postari == null ? "…" : nf(e.postari), plural(e.postari ?? 0, "postare pe forum", "postări pe forum"))}</div>
    <div class="tab-doua"><section class="tab-cs"><h3>Drepturi</h3>${DREPTURI.map((d) => dreptul(d, e, false)).join("")}</section>
      <section class="tab-cs"><h3>Așteaptă de la tine</h3>${hotarari.length ? `<div class="tab-drs scurt">${hotarari.map(decizieRand).join("")}</div>` : `<p class="tab-mut">Nimic acum.</p>`}</section></div>
    ${bife}
    <section class="tab-cs tab-runde"><h3>La jocuri</h3>${runde}</section>`;
}
