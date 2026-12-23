// =========================================================
// TEXTELE STUDIATE, lista profesorului („Întrebările FlashGame” → „Textele studiate”).
//
// Aici se schimbă prezentarea pe care o citește elevul înaintea rundei, se adaugă un text ori se scoate
// din joc. Întrebările despre un text se scriu în tabelul cu întrebări, alegându-l la „Despre textul”.
// Titlul schimbat aici se schimbă singur și la întrebările lui: o face baza (0152).
//
// Cum vede elevul prezentarea: joc-flash-text.js. Stilurile de aici: flash-intrebari.css.
// =========================================================
import { scrieTextul } from "../../shared/scripts/flash-repo.js";
import { showToast } from "../../shared/scripts/toast.js";
import { esc } from "./joc-comun.js";
import { prezentareHtml, CLASE, GENURI } from "./joc-flash-text.js";

const GOL = { slug: null, titlu: "", autor: "", clasa: 8, gen: "narativ", prezentare: "## Despre text\n\n## Ce înțelegem\n", ordine: 0, activ: true };

/* „Într-un lac” → „intr-un-lac”, altul decât cele de dinainte: numele textului în adresele jocului. */
function numeDeAdresa(titlu, texte) {
  const curat = titlu.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 34) || "text";
  let slug = curat.length < 2 ? `text-${curat}` : curat;
  for (let i = 2; texte.some((t) => t.slug === slug); i++) slug = `${curat}-${i}`;
  return slug;
}

/** Deschide lista. `intrebari`: toate, ca să se vadă câte are fiecare text; `laSchimbare(texte)` se
 *  cheamă după fiecare salvare. */
export function deschideTextele(texte, intrebari, laSchimbare, clasa = 8) {
  const clase = Object.fromEntries(Object.entries(CLASE).filter(([c]) => (Number(c) > 8) === (clasa === 12))); // la liceu, clasele 9–12 (0164)
  const gol = { ...GOL, clasa: clasa === 12 ? 12 : 8 };
  const dlg = document.createElement("dialog");
  dlg.className = "fi-dlg fi-dlg--texte";
  document.body.appendChild(dlg);
  dlg.addEventListener("close", () => dlg.remove());
  let acum = null; // textul care se schimbă; null = lista

  const lista = () => {
    acum = null;
    const randuri = [...texte].sort((a, b) => a.clasa - b.clasa || a.ordine - b.ordine || a.titlu.localeCompare(b.titlu, "ro"));
    dlg.innerHTML = `<div class="fi-texte">
      <header><h2>${clasa === 12 ? "Operele studiate" : "Textele studiate"}</h2><button type="button" class="fi-x" data-t="inchide" aria-label="Închide">✕</button></header>
      <p class="fi-ajutor">Elevul citește prezentarea, apoi joacă o rundă numai despre textul acela. Prezentarea trebuie să ajungă pentru toate întrebările despre el. Un text apare în joc dacă are și prezentare, și întrebări.</p>
      <div class="fi-tabel"><table>
        <thead><tr>${["Titlul", "Autorul", "Clasa", "Felul", "Întrebări", "În joc"].map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead>
        <tbody>${randuri.map((t) => `<tr${t.activ ? "" : ' class="is-oprita"'}>
          <th scope="row"><button type="button" class="fi-deschide" data-t="schimba" data-v="${esc(t.slug)}" title="Schimbă textul">${esc(t.titlu)}</button></th>
          <td>${esc(t.autor)}</td><td>${clase[t.clasa] || CLASE[t.clasa] || t.clasa}</td><td>${esc(GENURI[t.gen])}</td>
          <td>${intrebari.filter((q) => q.text_id === t.slug && q.activ).length}</td><td class="fi-c-activ">${t.activ ? "da" : "nu"}</td></tr>`).join("")}</tbody>
      </table></div>
      <footer><button type="button" class="btn btn--primary btn--sm" data-t="nou">+ Text nou</button></footer>
    </div>`;
  };

  const formular = (t) => {
    acum = t;
    const optiuni = (o, ales) => Object.entries(o).map(([k, n]) => `<option value="${k}"${String(ales) === k ? " selected" : ""}>${esc(n)}</option>`).join("");
    dlg.innerHTML = `<form onsubmit="return false">
      <header><h2>${t.slug ? esc(t.titlu) : "Text nou"}</h2><button type="button" class="fi-x" data-t="inchide" aria-label="Închide">✕</button></header>
      <div class="fi-rand">
        <label class="fi-lat">Titlul <input name="titlu" value="${esc(t.titlu)}" maxlength="60" required /></label>
        <label class="fi-lat">Autorul <input name="autor" value="${esc(t.autor)}" maxlength="60" /></label>
        <label>Clasa <select name="clasa">${optiuni(clase, t.clasa)}</select></label>
        <label>Felul <select name="gen">${optiuni(GENURI, t.gen)}</select></label>
      </div>
      <div class="fi-doua">
        <label>Prezentarea <textarea name="prezentare" rows="18" maxlength="8000">${esc(t.prezentare)}</textarea></label>
        <div><span>Cum se vede</span><div class="fi-cum">${prezentareHtml(t.prezentare)}</div></div>
      </div>
      <p class="fi-ajutor">Fiecare rând e un paragraf. „## Finalul” = subtitlu, „**cuvânt**” = îngroșat. Ultimul subtitlu apare în joc într-o casetă, ca încheiere.</p>
      <label class="fi-bifa"><input type="checkbox" name="activ"${t.activ ? " checked" : ""} /> apare în joc, cu întrebările lui</label>
      <p class="fi-eroare" role="alert"></p>
      <footer><button type="button" class="btn btn--ghost btn--sm" data-t="inapoi">‹ Înapoi la listă</button>
        <button type="button" class="btn btn--primary btn--sm" data-t="salveaza" title="Ctrl + Enter">Salvează</button></footer>
    </form>`;
    if (!t.slug) dlg.querySelector('[name="titlu"]').focus();
  };

  async function salveaza() {
    const f = new FormData(dlg.querySelector("form")), ia = (n) => String(f.get(n) || "").trim();
    const campuri = { titlu: ia("titlu").replace(/\s+/g, " "), autor: ia("autor").replace(/\s+/g, " "), clasa: Number(f.get("clasa")), gen: f.get("gen"),
      prezentare: ia("prezentare").replace(/\r/g, "").replace(/\n{2,}/g, "\n"), activ: f.get("activ") === "on" };
    const spune = (t) => { dlg.querySelector(".fi-eroare").textContent = t; };
    if (!campuri.titlu) return spune("Scrie titlul.");
    if (texte.some((t) => t.slug !== acum.slug && t.titlu === campuri.titlu)) return spune("Mai este un text cu titlul acesta.");
    const rand = await scrieTextul(acum.slug, acum.slug ? campuri : { ...campuri, slug: numeDeAdresa(campuri.titlu, texte), ordine: Math.max(0, ...texte.map((t) => t.ordine)) + 1 });
    if (!rand) return spune("N-am putut salva. Mai încearcă o dată.");
    if (rand.clasa <= 8) intrebari.filter((q) => q.text_id === rand.slug).forEach((q) => { q.tema = rand.titlu; delete q._c; }); // la liceu, tema rămâne a ei
    texte = [...texte.filter((t) => t.slug !== rand.slug), rand];
    laSchimbare(texte);
    showToast(`„${rand.titlu}”, salvat`, { kind: "success" });
    lista();
  }

  dlg.addEventListener("click", (e) => {
    const b = e.target.closest("[data-t]");
    switch (b?.dataset.t) {
      case "inchide": return dlg.close();
      case "inapoi": return lista();
      case "nou": return formular(gol);
      case "schimba": return formular(texte.find((t) => t.slug === b.dataset.v));
      case "salveaza": return void salveaza();
      default: return;
    }
  });
  dlg.addEventListener("input", (e) => { if (e.target.name === "prezentare") dlg.querySelector(".fi-cum").innerHTML = prezentareHtml(e.target.value); });
  dlg.addEventListener("keydown", (e) => { if (acum && e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); salveaza(); } });
  lista();
  dlg.showModal();
}
