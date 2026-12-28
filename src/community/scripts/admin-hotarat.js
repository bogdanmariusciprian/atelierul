// =========================================================
// „De hotărât”: tot ce vine de la elevi și așteaptă un răspuns de la profesor,
// într-o singură listă, cu un singur număr.
//
// CINCI IZVOARE, O LISTĂ. Greșelile semnalate (la teste, în jocuri, pe forum),
// ce a oprit filtrul de cuvinte, exercițiile, explicațiile și lecțiile propuse
// stăteau pe patru ecrane. Aici fiecare devine o „hotărâre”, cu aceleași câmpuri:
//   cheie   „fel:id”, după care o găsesc și lista, și butoanele
//   titlu   ce a scris elevul, cu vorbele lui
//   da / nu cum se cheamă cele două răspunsuri la felul ăsta
//   iute    se poate hotărî dintr-o privire, fără s-o deschizi
//
// Fișierul face numai listă și desen. Ce se întâmplă la o apăsare (scrisul în
// bază, răgazul pentru „Anulează”) stă în community.js, lângă celelalte.
// Content Romanian, identifiers English.
// =========================================================
import { timeAgo } from "../../shared/scripts/format.js";
import { sanitizeRich } from "../../shared/scripts/rich-text.js";
import { exercisePreviewHtml, exerciseEditFormHtml } from "../../shared/scripts/exercise-form.js";
import { TEST_CAT_BY_SLUG } from "../../site/scripts/test-categories.js";
import { esc, I, gol } from "./admin-tablou.js";

const LITERE = ["A", "B", "C", "D"];

/** Textul gol, fără formatare: postările se păstrează cu tot cu HTML-ul lor. */
function doarText(html) {
  const t = document.createElement("template");
  t.innerHTML = String(html || "");
  return t.content.textContent.replace(/\s+/g, " ").trim();
}
const intreGhilimele = (t) => `„${t}”`;

/* ---------- din ce vine fiecare hotărâre ---------- */
function dinSemnalare(r, itemi) {
  const baza = { cheie: `semnalare:${r.id}`, sursa: r, ic: "steag", autor: r.reporterName, uuid: r.reporterId, la: r.createdAt, poateNota: !!r.reporterId };
  const titlu = r.reason ? intreGhilimele(doarText(r.reason)) : "";
  const joc = r.meta?.flash || r.meta?.verb;
  if (r.targetType === "test_item" || joc) {
    const it = joc ? null : itemi[r.targetId];
    const loc = joc ? (r.meta.flash ? "FlashGame" : "VerbGame")
      : it ? [TEST_CAT_BY_SLUG[it.exam]?.title, it.year, it.itemNo != null ? `itemul ${it.itemNo}` : ""].filter(Boolean).join(", ") : "Item de test";
    return { ...baza, felul: "Greșeală semnalată", titlu: titlu || (it ? doarText(it.question) : "Greșeală semnalată"), loc, da: "Are dreptate", nu: "Nu are dreptate", item: it, joc };
  }
  const CE = { post: "Postare semnalată", comment: "Comentariu semnalat", exercise: "Exercițiu semnalat", message: "Mesaj semnalat" };
  return { ...baza, poateNota: false, felul: CE[r.targetType] || "Semnalare", titlu: titlu || CE[r.targetType] || "Semnalare", loc: r.targetType === "exercise" ? "Exerciții" : "Forum", da: "Am rezolvat", nu: null };
}

const dinFiltru = (h) => ({ cheie: `filtru:${h.kind}:${h.id}`, sursa: h, ic: "scut", felul: "Oprit de filtru", titlu: intreGhilimele(doarText(h.body)), autor: h.authorName, la: h.createdAt,
  loc: h.kind === "comment" ? "Comentariu pe forum" : "Postare pe forum", da: "Publică", nu: "Ascunde", iute: true });

function dinExercitiu(e) {
  const d = e.data || {};
  const rasp = e.kind === "choice" ? d.options?.[d.correct] : e.kind === "fill" ? String(d.answer || "").split("|")[0].trim() : "";
  return { cheie: `exercitiu:${e.id}`, sursa: e, ic: "puzzle", felul: "Exercițiu propus", titlu: doarText(e.prompt), autor: e.name, surogat: e.authorId, cand: e.time, voturi: e.votes,
    loc: `Lecția ${intreGhilimele(e.lessonTitle || e.lessonSlug || "")}`, da: "Aprobă", nu: "Respinge", iute: !!rasp, scurt: rasp ? `răspunsul: ${doarText(rasp)}` : "" };
}

const dinExplicatie = (p) => ({ cheie: `explicatie:${p.id}`, sursa: p, ic: "creion", felul: "Explicație propusă", titlu: intreGhilimele(doarText(p.text)), autor: p.pupil, la: p.at, item: p.item,
  loc: [TEST_CAT_BY_SLUG[p.item.exam]?.title, p.item.year, p.item.itemNo != null ? `itemul ${p.item.itemNo}` : ""].filter(Boolean).join(", "), da: "Publică", nu: "Respinge" });

const dinLectie = (l) => ({ cheie: `lectie:${l.id}`, sursa: l, ic: "carte", felul: "Lecție propusă", titlu: l.title || "Lecție fără titlu", autor: l.authorName, uuid: l.authorId, la: l.updatedAt || l.createdAt,
  loc: `${l.pages.length} ${l.pages.length === 1 ? "filă" : "file"}`, da: null, nu: null });

/** Toate hotărârile, pe grupe. `ascunse`: cele abia hotărâte, care își așteaptă răgazul. */
export function adunaHotararile({ semnalari = [], itemi = {}, oprite = [], exercitii = [], explicatii = [], lectii = [] }, ascunse = new Set()) {
  return [
    ...semnalari.map((r) => dinSemnalare(r, itemi)),
    ...oprite.map(dinFiltru),
    ...exercitii.filter((e) => e.status === "pending").sort((a, b) => (b.votes || 0) - (a.votes || 0)).map(dinExercitiu),
    ...explicatii.map(dinExplicatie),
    ...lectii.map(dinLectie),
  ].filter((x) => !ascunse.has(x.cheie)).map((x) => ({ ...x, cand: x.cand || timeAgo(x.la) }));
}

/* ---------- desenul ---------- */

function variante(it, alesa, cuIntrebare = true) {
  if (!it) return `<p class="tab-mut">Itemul nu s-a putut aduce.</p>`;
  const corect = it.correct2026 || it.correct;
  return `<div class="tab-item">${cuIntrebare ? `<p class="tab-item__q">${sanitizeRich(it.question)}</p>` : ""}<ul class="tab-var">${LITERE.filter((k) => it.options?.[k]).map((k) =>
    `<li class="${k === corect ? "ok" : ""}${k === alesa ? " ales" : ""}"><b>${k}</b><span>${sanitizeRich(it.options[k])}</span>${k === corect ? "<em>corect</em>" : ""}${k === alesa ? '<em class="e2">răspunsul elevului</em>' : ""}</li>`).join("")}</ul></div>`;
}

function miezul(x, { baza, seEditeaza, avertisment, ciorna, exCiorna }) {
  const s = x.sursa;
  if (x.cheie.startsWith("semnalare:")) {
    if (x.joc) {
      const spre = s.meta.flash ? `?intrebare=${Number(s.meta.flash)}#flashgame-intrebari` : `?verb=${Number(s.meta.verb)}#verbgame-verbe`;
      return `${s.meta.raspuns ? `<p>A răspuns: <b>${esc(s.meta.raspuns)}</b></p>` : ""}<p><a class="tab-lk" target="_blank" rel="noopener" href="${baza}teste/${s.meta.clasa === 12 ? "liceu/clasa-12" : "gimnaziu/clasa-8"}/${spre}">${s.meta.flash ? "Deschide întrebarea" : "Deschide verbul"}${I("afara")}</a></p>`;
    }
    if (s.targetType === "test_item") {
      return `${variante(x.item, s.meta?.chosen)}${x.item ? `<p><a class="tab-lk" target="_blank" rel="noopener" href="${baza}teste/${(TEST_CAT_BY_SLUG[x.item.exam] || TEST_CAT_BY_SLUG["admitere-drept"]).adresa}/?item=${encodeURIComponent(x.item.id)}">Deschide itemul în grilă${I("afara")}</a></p>` : ""}`;
    }
    return `<p><a class="tab-lk" href="#forum">Deschide forumul${I("afara")}</a></p>`;
  }
  if (x.cheie.startsWith("filtru:")) return `<blockquote>${sanitizeRich(s.body)}</blockquote>`;
  if (x.cheie.startsWith("exercitiu:")) {
    if (seEditeaza) return `<div class="tab-form tab-exf">${exerciseEditFormHtml(exCiorna ? { ...s, ...exCiorna } : s)}${avertisment ? `<p class="cx-warn" role="alert">${esc(avertisment)}</p>` : ""}</div>`;
    return `<div class="tab-ex">${exercisePreviewHtml(s, { showAnswer: true })}</div>`;
  }
  if (x.cheie.startsWith("explicatie:")) {
    return `${variante(x.item, null, false)}<label class="tab-cmp"><span>Explicația. O poți rescrie înainte s-o publici.</span><textarea id="hot-text" data-cheie="${esc(x.cheie)}" rows="4" maxlength="2000">${esc(ciorna?.text ?? s.text)}</textarea></label>`;
  }
  const inceput = doarText(s.pages[0]?.body || "").slice(0, 320);
  return inceput ? `<blockquote>${esc(inceput)}${inceput.length === 320 ? "…" : ""}</blockquote>` : "";
}

function butoanele(x, seEditeaza) {
  const c = `data-cheie="${esc(x.cheie)}"`, id = esc(x.sursa.id);
  if (seEditeaza) return `<button type="button" class="tab-b tab-b--da" data-action="ex-admin-save" data-id="${id}">${I("bifa")}Salvează</button><button type="button" class="tab-b tab-b--nu" data-action="ex-admin-cancel">Renunță</button>`;
  if (x.cheie.startsWith("lectie:")) return `<button type="button" class="tab-b tab-b--da" data-action="hot-lectie" data-id="${id}">${I("carte")}Citește și hotărăște</button>`;
  return `<button type="button" class="tab-b tab-b--da" data-action="hot-da" ${c}>${I("bifa")}${esc(x.da)}</button>${x.nu ? `<button type="button" class="tab-b tab-b--nu" data-action="hot-nu" ${c}>${I("x")}${esc(x.nu)}</button>` : ""}${x.cheie.startsWith("exercitiu:") ? `<button type="button" class="tab-b" data-action="ex-admin-edit" data-id="${id}">${I("creion")}Editează</button>` : ""}`;
}

/** O hotărâre întreagă, cu tot ce trebuie ca să răspunzi. `fisa`: contul celui care a trimis, dacă are fișă. */
export function hotarareHtml(x, opt) {
  const cine = opt.fisa ? `<button type="button" class="tab-lk" data-action="admin-go" data-tab="pupil" data-elev="${esc(opt.fisa)}">${esc(x.autor)}</button>` : `<b>${esc(x.autor || "")}</b>`;
  // La o explicație, titlul mare e întrebarea: ce a scris elevul stă oricum în câmpul de sub ea.
  // Ce a oprit filtrul se citește întreg dedesubt, deci titlul spune numai ce e.
  const oprit = x.cheie.startsWith("filtru:");
  const titlu = oprit ? x.loc : x.cheie.startsWith("explicatie:") && x.item?.question ? doarText(x.item.question) : x.titlu;
  const urmare = !x.poateNota ? "" : x.joc ? "Elevul primește un răspuns de la tine." : "Dacă are dreptate, elevul primește și puncte.";
  return `<article class="tab-hp"><p class="tab-hp__m">${I(x.ic)}<b>${esc(x.felul)}</b>${oprit ? "" : `<span>${esc(x.loc)}</span>`}</p>
    <h2 tabindex="-1"${titlu.length > 110 ? ' class="lung"' : ""}>${esc(titlu)}</h2>
    <p class="tab-hp__c">${cine}<span>${esc(x.cand)}</span>${x.voturi ? `<span>${x.voturi} ${x.voturi === 1 ? "vot" : "voturi"}</span>` : ""}</p>
    ${miezul(x, opt)}
    ${x.poateNota ? `<label class="tab-cmp"><span>Notă pentru elev, dacă vrei. ${urmare}</span><input type="text" id="hot-nota" data-cheie="${esc(x.cheie)}" maxlength="${x.joc ? 500 : 300}" value="${esc(opt.ciorna?.nota || "")}" autocomplete="off" /></label>`
      : x.cheie.startsWith("semnalare:") && x.nu ? `<p class="tab-mut">A semnalat un vizitator fără cont, deci nu poate primi răspuns.</p>` : ""}
    <div class="tab-hp__b">${butoanele(x, opt.seEditeaza)}</div></article>`;
}

/** Ecranul întreg: lista în stânga, hotărârea aleasă în dreapta. */
export function hotarateHtml(lista, aleasa, opt) {
  if (!lista.length) return gol("Nimic de hotărât.", "Când apare ceva, vine aici.");
  return `<div class="tab-h2"><div class="tab-hl tab-sul" data-sul="hot-lista">${lista.map((x) => {
    const on = x.cheie === aleasa.cheie;
    return `<button type="button" class="tab-ha${on ? " on" : ""}"${on ? ' aria-current="true"' : ""} data-action="hot-vezi" data-cheie="${esc(x.cheie)}">${I(x.ic)}<span><b>${esc(x.titlu)}</b><small>${esc([x.felul, x.autor].filter(Boolean).join(" · "))}</small></span></button>`;
  }).join("")}</div><div class="tab-hd tab-sul" data-sul="hot-una:${esc(aleasa.cheie)}">${hotarareHtml(aleasa, opt)}</div></div>`;
}
