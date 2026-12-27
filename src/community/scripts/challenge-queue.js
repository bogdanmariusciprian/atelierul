// =========================================================
// PROVOCĂRI PROPUSE: ecranul profesorului (Comunitate → Profesor).
//
// Trece prin provocări una câte una: scrie direct pe card ca să le
// îndrepte, apasă „Accept" ori „Nu accept". Ce acceptă intră în COADĂ și
// primește singur locul din program (trei pe zi: 6, 14, 19, ora României);
// ce acceptă ori respinge dispare din „De lucru".
//
// Ca „Lecții propuse", ecranul se descurcă singur: hubul îi lasă un loc gol,
// iar el își ține datele, ascultătorii și desenul. Datele se aduc o singură
// dată; o redesenare a hubului doar îl mută în locul nou.
//
// Paza nu e aici: tabelul și funcțiile din bază cer rolul de profesor (0120).
// Cuprins în română, nume în engleză.
// =========================================================
import { showToast } from "../../shared/scripts/toast.js";
import {
  listProposals, importProposals, acceptProposal, saveProposal, setProposalStatus, ORE_TURE,
} from "../../shared/scripts/challenge-proposals-repo.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const LIT = "ABC";
const CULORI = {
  "Ortografie și punctuație": "#2563eb", "Morfologie": "#088060", "Sintaxă": "#7c3aed",
  "Vocabular și fonetică": "#d97706", "Literatură": "#db2777",
};

const stare = {
  incarcat: false,
  aduc: false,
  lista: [],
  fila: "nou",          // "nou" | "acceptat" | "respins"
  dom: "",
  cauta: "",
  arata: true,          // răspunsurile la vedere
  lucrez: false,        // un import în curs
};
let radacina = null;
let anunta = null; // află hubul că s-a schimbat ceva în program

/* ---------- ora României: locul de acum, ca în bază (challenge_slot_now) ---------- */
function locAcum() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const h = Number(p.hour), azi = `${p.year}-${p.month}-${p.day}`;
  if (h < 6) {
    const d = new Date(`${azi}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1);
    return [d.toISOString().slice(0, 10), 2];
  }
  return [azi, h < 14 ? 0 : h < 19 ? 1 : 2];
}
const dupa = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
function cand(p) {
  if (!p.date || p.slot == null) return "";
  const zi = new Date(`${p.date}T12:00:00`).toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long" });
  const acum = locAcum(), loc = [p.date, p.slot];
  const timp = dupa(loc, acum) ? "apare" : loc[0] === acum[0] && loc[1] === acum[1] ? "e pe site acum" : "a apărut";
  return `${timp}: ${zi}, de la ${ORE_TURE[p.slot]}`;
}

/* ---------- ce s-a schimbat față de textul de la început ---------- */
const original = (p) => p.original || { prompt: p.prompt, options: p.options, correct: p.correct, explanation: p.explanation };
const corectat = (p) => {
  const o = original(p);
  return o.prompt !== p.prompt || o.explanation !== p.explanation || o.correct !== p.correct || JSON.stringify(o.options) !== JSON.stringify(p.options);
};

/* ---------- desenul ---------- */
const ed = (c, txt, extra = "") => `contenteditable="plaintext-only" spellcheck="false" data-c="${c}"${extra}>${esc(txt)}`;

function card(p) {
  const arata = stare.arata, o = original(p), cor = corectat(p);
  const titluOrig = `Inițial:\n${o.prompt}\n${(o.options || []).map((t, k) => `${LIT[k]}) ${t}${k === o.correct ? "  ✓" : ""}`).join("\n")}\n${o.explanation}`;
  const butoane = p.status === "nou"
    ? `<button class="cq-b cq-b--da" data-act="accept" title="Intră în coadă">♥ Accept</button>
       <button class="cq-b cq-b--nu" data-act="respins">✕ Nu accept</button>`
    : p.status === "acceptat"
      ? `<button class="cq-b" data-act="nou" title="Iese din coadă și revine la De lucru">↩ Scoate din coadă</button>
         <button class="cq-b cq-b--nu" data-act="respins">✕ Nu accept</button>`
      : `<button class="cq-b cq-b--da" data-act="accept">♥ Accept</button>
         <button class="cq-b" data-act="nou">↩ Înapoi la De lucru</button>`;
  return `<article class="cq-card cq-card--${p.status}" data-id="${p.id}" style="--c:${CULORI[p.domeniu] || "#555"}">
    <div class="cq-cap"><span class="cq-tag">${esc(p.domeniu)}</span><span class="cq-sub">${esc(p.subiect)}</span><span class="cq-niv">${esc(p.nivel)}</span></div>
    ${p.status === "acceptat" && cand(p) ? `<p class="cq-cand">📅 ${esc(cand(p))}</p>` : ""}
    ${arata
      ? `<p class="cq-q" ${ed("prompt", p.prompt)}</p>
         <div class="cq-var">${p.options.map((t, k) => `<div class="cq-v${k === p.correct ? " ok" : ""}"><button class="cq-lit" data-act="corecta" data-i="${k}" title="${k === p.correct ? "Varianta corectă" : "Clic: fă-o pe aceasta varianta corectă"}">${LIT[k]}</button><span class="cq-vt" ${ed("opt", t, ` data-i="${k}"`)}</span></div>`).join("")}</div>
         <p class="cq-a" ${ed("explanation", p.explanation)}</p>
         <p class="cq-nota" data-ph="📝 Notă pentru mine…" ${ed("nota", p.nota)}</p>`
      : `<p class="cq-q">${esc(p.prompt)}</p>
         <div class="cq-var">${p.options.map((t, k) => `<button class="cq-v" data-act="incearca" data-i="${k}"><span class="cq-lit">${LIT[k]}</span><span>${esc(t)}</span></button>`).join("")}</div>
         <p class="cq-a" hidden>${esc(p.explanation)}</p>`}
    <div class="cq-jos">${butoane}<span class="cq-sp"></span>
      <span class="cq-semn" title="${esc(titluOrig)}"${cor ? "" : " hidden"}>corectată</span>
      <button class="cq-b" data-act="initial" title="Înapoi la textul de la început"${cor ? "" : " hidden"}>Inițial</button>
      <button class="cq-b" data-act="vezi" title="Încearc-o cum o vede elevul">👁</button>
    </div>
  </article>`;
}

function potrivite() {
  const q = stare.cauta.toLocaleLowerCase("ro");
  let l = stare.lista.filter((p) => p.status === stare.fila && (!stare.dom || p.domeniu === stare.dom)
    && (!q || `${p.prompt} ${p.options.join(" ")} ${p.explanation} ${p.subiect}`.toLocaleLowerCase("ro").includes(q)));
  if (stare.fila === "acceptat") l = l.sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.slot ?? 9) - (b.slot ?? 9));
  return l;
}

function desen() {
  if (!radacina) return;
  if (!stare.incarcat) { radacina.innerHTML = `<p class="cq-gol">Aduc provocările propuse…</p>`; return; }
  const nr = (s) => stare.lista.filter((p) => p.status === s).length;
  const doms = [...new Set(stare.lista.map((p) => p.domeniu))];
  const coada = stare.lista.filter((p) => p.status === "acceptat" && p.date && dupa([p.date, p.slot], locAcum()))
    .sort((a, b) => b.date.localeCompare(a.date) || b.slot - a.slot);
  const panaLa = coada.length ? new Date(`${coada[0].date}T12:00:00`).toLocaleDateString("ro-RO", { day: "numeric", month: "long" }) : "";
  const lista = potrivite();
  const gol = !stare.lista.length
    ? `<div class="cq-gol"><p><b>Încă nu e nicio propunere în bază.</b></p><p>Apasă „Încarcă propunerile" și alege fișierul <code>propuneri-700.json</code> din <code>Ateliere/Pagini/provocarea-zilei/lucru</code>. Fișierul rămâne la tine: răspunsurile nu ajung niciodată publice.</p></div>`
    : stare.fila === "nou" ? `<p class="cq-gol">Gata! Le-ai trecut pe toate de aici.</p>`
      : `<p class="cq-gol">Nimic aici${stare.dom || stare.cauta ? " (vezi filtrele)" : ""}.</p>`;
  radacina.innerHTML = `
    <div class="cq-sus">
      <p class="cq-info">Așteaptă în coadă: <b>${coada.length}</b> ${coada.length === 1 ? "provocare" : "provocări"}${panaLa ? `, până pe ${esc(panaLa)}` : ""}. Pe site apar trei pe zi: de la ${ORE_TURE.join(", de la ")}.</p>
      <div class="cq-file">
        ${[["nou", "De lucru"], ["acceptat", "Acceptate"], ["respins", "Respinse"]].map(([k, et]) => `<button class="cq-chip${stare.fila === k ? " on" : ""}" data-fila="${k}">${et} <small>${nr(k)}</small></button>`).join("")}
        <span class="cq-sp"></span>
        <label class="cq-comut"><input type="checkbox" data-arata${stare.arata ? " checked" : ""}> Răspunsurile la vedere</label>
        <button class="cq-b" data-act="import" ${stare.lucrez ? "disabled" : ""} title="Încarcă un fișier JSON: alegerile făcute în pagina HTML de verificare ori provocări noi. Dacă vrei alte provocări mai târziu, cere-i lui Claude să-ți facă un JSON cu itemi noi și încarcă-l de aici.">${stare.lucrez ? "Încarc…" : "⬆ Încarcă propunerile"}</button>
        <input type="file" accept="application/json,.json" data-fisier hidden>
      </div>
      <div class="cq-file">
        <input class="cq-cauta" type="search" placeholder="Caută în întrebări…" value="${esc(stare.cauta)}" data-cauta>
        <button class="cq-chip${!stare.dom ? " on" : ""}" data-dom="">Toate</button>
        ${doms.map((d) => `<button class="cq-chip${stare.dom === d ? " on" : ""}" data-dom="${esc(d)}">${esc(d)}</button>`).join("")}
      </div>
      <p class="cq-ajutor">Corectezi scriind direct în text (Enter ori clic în afară: se salvează); clic pe A, B ori C face varianta aceea corectă.</p>
    </div>
    <div class="cq-grila">${lista.length ? lista.map(card).join("") : gol}</div>
    <div class="cq-prev" hidden></div>`;
}

/* ---------- datele ---------- */
async function aduce() {
  if (stare.aduc) return;
  stare.aduc = true;
  const l = await listProposals();
  stare.aduc = false;
  if (l) { stare.lista = l; stare.incarcat = true; }
  else { stare.incarcat = true; showToast("Nu am putut aduce provocările propuse.", { kind: "error" }); }
  desen();
}
const gaseste = (id) => stare.lista.find((p) => p.id === id);

/* cardul pleacă din fila de acum, cu o mică mișcare */
function pleaca(el, spre) {
  if (!el) return desen();
  el.classList.add("cq-pleaca", `cq-spre-${spre}`);
  setTimeout(desen, 260);
}

async function actiune(el, act, i) {
  const p = gaseste(el.dataset.id); if (!p) return;
  if (act === "corecta") { p.correct = Number(i); await saveProposal(p); return desen(); }
  if (act === "initial") { Object.assign(p, structuredClone(original(p))); await saveProposal(p); return desen(); }
  if (act === "vezi") return previzualizare(p);
  if (act === "incearca") return incearca(el, p, Number(i));
  if (act === "accept") {
    el.classList.add("cq-lucru");
    const r = await acceptProposal(p);
    if (!r) { el.classList.remove("cq-lucru"); return showToast("Nu s-a putut pune în coadă.", { kind: "error" }); }
    Object.assign(p, { status: "acceptat", challengeId: r.challenge_id, date: r.date, slot: r.slot });
    showToast(`În coadă: ${cand(p)}`, { kind: "success" });
    anunta?.();
    return stare.fila === "acceptat" ? desen() : pleaca(el, "da");
  }
  if (act === "respins" || act === "nou") {
    const dinCoada = p.status === "acceptat";
    el.classList.add("cq-lucru");
    const ok = await setProposalStatus(p.id, act);
    if (!ok) { el.classList.remove("cq-lucru"); return showToast("Nu s-a putut salva.", { kind: "error" }); }
    p.status = act;
    if (dinCoada) anunta?.();
    // cele de după ea au urcat un loc: aduc din nou locurile
    if (dinCoada) { pleaca(el, act === "nou" ? "lucru" : "nu"); return aduce(); }
    return pleaca(el, act === "nou" ? "lucru" : "nu");
  }
}

function incearca(card, p, i) {
  if (card.dataset.incercat) return; card.dataset.incercat = "1";
  card.querySelectorAll(".cq-v").forEach((b, j) => { if (j === p.correct) b.classList.add("ok"); else if (j === i) b.classList.add("gresit"); });
  const a = card.querySelector(".cq-a"); if (a) a.hidden = false;
}

function previzualizare(p) {
  const P = radacina.querySelector(".cq-prev");
  P.innerHTML = `<div class="cq-prev__card" data-id="${p.id}">
      <span class="cq-prev__et">Așa o vede elevul (alege o variantă):</span>
      <span class="cq-prev__chip">🎯 Provocarea zilei</span>
      <p class="cq-q">${esc(p.prompt)}</p>
      <div class="cq-var">${p.options.map((t, k) => `<button class="cq-v" data-prev-i="${k}"><span class="cq-lit">${LIT[k]}</span><span>${esc(t)}</span></button>`).join("")}</div>
      <p class="cq-a" hidden>${esc(p.explanation)}</p>
      <button class="cq-b" data-prev-x style="align-self:flex-end">Închide</button>
    </div>`;
  P.hidden = false;
}

/* ---------- încărcarea unui fișier ---------- */
async function incarca(fisier) {
  let j;
  try { j = JSON.parse(await fisier.text()); } catch { return showToast("Fișierul nu e un JSON bun.", { kind: "error" }); }
  stare.lucrez = true; desen();
  try {
    if (j && Array.isArray(j.propuneri)) {
      const r = await importProposals(j.propuneri);
      showToast(r.eroare ? `Au intrat ${r.intrate}; apoi o eroare: ${r.eroare}` : `Au intrat ${r.intrate} propuneri noi.`, { kind: r.eroare ? "error" : "success" });
    } else if (j && j.fel === "atelierul-provocari") {
      // alegerile făcute în fișierul HTML: aceleași provocări, după id-ul lor („ort-001")
      if (!stare.lista.length) await aduce();
      const dupaExt = Object.fromEntries(stare.lista.map((p) => [p.extId, p]));
      let acc = 0, resp = 0, cor = 0;
      for (const a of j.alese || []) {
        const p = dupaExt[a.id]; if (!p || p.status === "acceptat") continue;
        Object.assign(p, { prompt: a.question ?? p.prompt, options: a.variante ?? p.options, correct: a.corecta ?? p.correct, explanation: a.answer ?? p.explanation, nota: a.nota ?? p.nota });
        if (await acceptProposal(p)) acc++;
      }
      for (const r of j.respinse || []) {
        const p = dupaExt[r.id]; if (!p || p.status === "respins") continue;
        if (await setProposalStatus(p.id, "respins", r.nota || null)) resp++;
      }
      for (const c of j.corectateNealese || []) {
        const p = dupaExt[c.id]; if (!p || p.status !== "nou") continue;
        Object.assign(p, { prompt: c.question ?? p.prompt, options: c.variante ?? p.options, correct: c.corecta ?? p.correct, explanation: c.answer ?? p.explanation, nota: c.nota ?? p.nota });
        if (await saveProposal(p)) cor++;
      }
      showToast(`Din fișier: ${acc} acceptate (în coadă), ${resp} respinse, ${cor} corectate.`, { kind: "success", duration: 5000 });
    } else {
      showToast("Fișierul nu pare nici cu propuneri, nici un export din pagina de verificare.", { kind: "error" });
    }
  } finally {
    stare.lucrez = false;
    await aduce();
    anunta?.();
  }
}

/* ---------- ascultătorii ---------- */
function clic(e) {
  const t = e.target;
  const fila = t.closest("[data-fila]"); if (fila) { stare.fila = fila.dataset.fila; return desen(); }
  const dom = t.closest("[data-dom]"); if (dom) { stare.dom = dom.dataset.dom; return desen(); }
  if (t.closest("[data-prev-x]") || t.classList.contains("cq-prev")) { radacina.querySelector(".cq-prev").hidden = true; return; }
  const pv = t.closest("[data-prev-i]");
  if (pv) { const c = pv.closest(".cq-prev__card"); return incearca(c, gaseste(c.dataset.id), Number(pv.dataset.prevI)); }
  const b = t.closest("[data-act]"); if (!b) return;
  if (b.dataset.act === "import") return radacina.querySelector("[data-fisier]").click();
  const el = b.closest(".cq-card"); if (el) actiune(el, b.dataset.act, b.dataset.i);
}
function schimbare(e) {
  if (e.target.matches("[data-arata]")) { stare.arata = e.target.checked; return desen(); }
  if (e.target.matches("[data-fisier]") && e.target.files[0]) { incarca(e.target.files[0]); e.target.value = ""; }
}
let tCauta = 0;
function scris(e) {
  if (e.target.matches("[data-cauta]")) {
    clearTimeout(tCauta);
    const v = e.target.value;
    tCauta = setTimeout(() => { stare.cauta = v.trim(); desen(); const i = radacina.querySelector("[data-cauta]"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
    return;
  }
  const c = e.target.closest?.("[data-c]"); if (!c) return;
  const card = c.closest(".cq-card"), p = gaseste(card.dataset.id), v = c.textContent;
  if (c.dataset.c === "opt") { p.options = [...p.options]; p.options[Number(c.dataset.i)] = v; } else p[c.dataset.c] = v;
  const cor = corectat(p);
  card.querySelector(".cq-semn").hidden = !cor; card.querySelector('[data-act="initial"]').hidden = !cor;
}
/* la ieșirea din câmp: se salvează (și la provocarea din coadă, cât n-a apărut) */
function iesire(e) {
  const c = e.target.closest?.("[data-c]"); if (!c) return;
  const card = c.closest(".cq-card"), p = gaseste(card.dataset.id); if (!p) return;
  const v = c.textContent.trim(); if (v !== c.textContent) c.textContent = v;
  if (c.dataset.c === "opt") p.options[Number(c.dataset.i)] = v; else p[c.dataset.c] = v;
  saveProposal(p).then((ok) => { if (!ok) showToast("Îndreptarea nu s-a salvat.", { kind: "error" }); });
}
function tasta(e) {
  if (e.target.isContentEditable && (e.key === "Enter" || e.key === "Escape")) { e.preventDefault(); e.target.blur(); }
  if (e.key === "Escape" && radacina.querySelector(".cq-prev:not([hidden])")) radacina.querySelector(".cq-prev").hidden = true;
}

/** Hubul cheamă asta după fiecare desen al lui; `loc` e locul gol lăsat de el. */
export function mountChallengeQueue(loc, { onSchimbare = null } = {}) {
  if (!loc) return;
  anunta = onSchimbare;
  if (radacina === loc) return;
  // Ecranul rămâne ACELAȘI nod: o redesenare a hubului îl mută, nu-l reface, ca să nu piardă îndreptarea începută.
  if (radacina) return loc.replaceWith(radacina);
  radacina = loc;
  loc.addEventListener("click", clic);
  loc.addEventListener("change", schimbare);
  loc.addEventListener("input", scris);
  loc.addEventListener("focusout", iesire);
  loc.addEventListener("keydown", tasta);
  desen();
  if (!stare.incarcat) aduce();
}

export const challengeQueueSlot = () => `<div id="cx-challenge-queue" class="cq"></div>`;
